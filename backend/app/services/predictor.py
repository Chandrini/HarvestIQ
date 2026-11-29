import json
import numpy as np
import tensorflow as tf
from pathlib import Path

from app.utils.preprocess import preprocess_image

BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "model.tflite"
CLASS_PATH = BASE_DIR / "models" / "class_indices.json"

# Load TFLite model once
interpreter = tf.lite.Interpreter(model_path=str(MODEL_PATH))
interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

with open(CLASS_PATH, "r", encoding="utf-8") as f:
    class_indices = json.load(f)

# Convert JSON keys to integers
idx_to_class = {int(k): v for k, v in class_indices.items()}


def format_display_name(class_name: str):
    """
    Converts:
    Tomato___Late_blight
    ->
    Tomato Late Blight
    """
    crop, disease = class_name.split("___")
    disease = disease.replace("_", " ")
    return f"{crop} {disease}"


def predict(image_file):
    image = preprocess_image(image_file)

    interpreter.set_tensor(
        input_details[0]["index"],
        image.astype(np.float32)
    )

    interpreter.invoke()

    predictions = interpreter.get_tensor(
        output_details[0]["index"]
    )[0]

    # Top prediction
    pred_idx = int(np.argmax(predictions))
    pred_class = idx_to_class[pred_idx]

    confidence = float(predictions[pred_idx] * 100)

    crop, disease = pred_class.split("___")

    # Top 5 predictions
    top5_idx = np.argsort(predictions)[-5:][::-1]

    top_predictions = []

    for idx in top5_idx:
        class_name = idx_to_class[int(idx)]

        top_predictions.append(
            {
                "class_name": class_name,
                "display_name": format_display_name(class_name),
                "confidence": round(float(predictions[idx] * 100), 2)
            }
        )

    return {
        "class_name": pred_class,
        "display_name": format_display_name(pred_class),
        "crop": crop,
        "disease": disease.replace("_", " "),
        "confidence": round(confidence, 2),
        "top_predictions": top_predictions
    }