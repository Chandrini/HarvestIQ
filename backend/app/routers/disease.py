from fastapi import APIRouter, UploadFile, File

from app.services.predictor import predict
from app.services.disease_service import get_disease_info

router = APIRouter()


@router.post("/predict")
async def disease_prediction(
    file: UploadFile = File(...)
):
    # Get model prediction
    prediction = predict(file.file)

    # Get disease details from diseases.json
    disease_info = get_disease_info(
        prediction["class_name"]
    )

    # Return everything together
    return {
        "success": True,
        "prediction": prediction,
        "disease_info": disease_info
    }