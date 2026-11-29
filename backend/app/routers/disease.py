from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool

from app.config import get_settings
from app.services.disease_service import get_disease_info
from app.services.predictor import get_predictor
from app.utils.preprocess import BadImage, preprocess_image

router = APIRouter(prefix="/api/disease", tags=["Disease detection"])


@router.post("/predict")
async def predict(file: UploadFile = File(...)):
    s = get_settings()
    data = await file.read(s.max_upload_mb * 1024 * 1024 + 1)
    if len(data) > s.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"Image larger than {s.max_upload_mb} MB")
    try:
        batch = preprocess_image(data)
    except BadImage as e:
        raise HTTPException(422, str(e)) from e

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
