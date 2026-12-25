import base64

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool

from app.config import get_settings
from app.core.limits import consume, model_call
from app.core.security import current_user_email
from app.database import get_db
from app.services import crop_scan, farm_agent
from app.services.disease_service import get_disease_info
from app.services.predictor import get_predictor
from app.utils.preprocess import BadImage, preprocess_image

router = APIRouter(prefix="/api/disease", tags=["Disease detection"])


@router.post("/predict")
async def predict(file: UploadFile = File(...), owner=Depends(current_user_email), db=Depends(get_db)):
    await consume(db, f"scan:{owner}", get_settings().scan_per_minute)
    s = get_settings()
    data = await file.read(s.max_upload_mb * 1024 * 1024 + 1)
    if len(data) > s.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"Image larger than {s.max_upload_mb} MB")
    try:
        batch = await run_in_threadpool(preprocess_image, data)
    except BadImage as e:
        raise HTTPException(422, str(e)) from e

    await model_call(db)
    pred = get_predictor()
    result = pred.classify(await run_in_threadpool(pred.probs, batch), s.disease_confidence_threshold)
    confident = result["status"] == "confident"
    return {
        "success": True,
        "status": result["status"],
        "message": None if confident else
        "Not sure about this one. Retake in daylight, one leaf filling the frame, in focus.",
        "prediction": result,
        "disease_info": get_disease_info(result["class_name"]) if confident else None,
    }


@router.post("/scan")
async def scan(file: UploadFile = File(...), crop: str = Form("", max_length=100),
               symptoms: str = Form("", max_length=1000),
               owner=Depends(current_user_email),
               db=Depends(get_db)):
    await consume(db, f"scan:{owner}", get_settings().scan_per_minute)
    limit = get_settings().max_upload_mb * 1024 * 1024
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, "Image too large")
    image = base64.b64encode(await run_in_threadpool(farm_agent.photo_bytes, data)).decode()
    farm = await db.farms.find_one({"_id": owner}) or {}
    facts = [{"kind": f["kind"], "value": f["value"]} for f in farm.get("facts", [])
                 if f["kind"] in {"crop", "practice", "condition", "location"}]
    references = crop_scan.retrieve(crop)
    if not crop:
        references = crop_scan.REFERENCES
    await model_call(db)
    result = await farm_agent.model(
        "Inspect the actual image for plant symptoms. Use the supplied crop and farm context only as hints. "
        "Give up to three differential possibilities in likelihood order with visible reasons. "
        "If the picture is unclear or not a plant, use unclear and no possibilities. "
        "If no issue is evident use no_visible_issue, without claiming the plant is healthy. "
        "Never invent visible symptoms, probabilities, chemical prescriptions or source IDs. "
        "Use reference IDs only if directly relevant and give useful next inspection steps. "
        "Other crops are allowed; mark unsupported hypotheses by leaving reference_ids empty.",
        {"message": "Inspect this crop photo.", "crop_hint": crop, "reported_symptoms": symptoms,
         "farm_facts": facts, "references": references},
        images=[image], schema=crop_scan.Inspection)
    allowed = {r["id"]: r for r in crop_scan.retrieve(crop or result.crop)}
    if result.status != "possible_issue":
        result.possibilities = []
    for finding in result.possibilities:
        finding.reference_ids = [i for i in finding.reference_ids if i in allowed]
    used = {i for f in result.possibilities for i in f.reference_ids}
    report = {**result.model_dump(), "references": [allowed[i] for i in allowed if i in used],
              "time": farm_agent.local_now().isoformat()}
    await db.crop_scans.insert_one({"owner": owner, **report})
    return report
