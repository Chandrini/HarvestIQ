import json
from functools import lru_cache
from pathlib import Path

import numpy as np

try:
    from ai_edge_litert.interpreter import Interpreter
except ImportError as litert_error:  # pragma: no cover
    try:
        from tflite_runtime.interpreter import Interpreter
    except ImportError:
        raise ImportError(
            f"No TFLite runtime available. ai-edge-litert failed with: {litert_error!r}"
        ) from litert_error

MODELS = Path(__file__).resolve().parent.parent / "models"


def display_name(cls: str) -> str:
    crop, _, disease = cls.partition("___")
    return f"{crop} {disease.replace('_', ' ')}".strip()


class Predictor:
    def __init__(self, model_path: Path, class_path: Path, crops: list[str] | None = None):
        self.interp = Interpreter(model_path=str(model_path))
        self.interp.allocate_tensors()
        self._in = self.interp.get_input_details()[0]["index"]
        self._out = self.interp.get_output_details()[0]["index"]
        self.classes = {int(k): v for k, v in json.loads(class_path.read_text("utf-8")).items()}
        # Restrict to crops that actually grow on the farm (empty = all classes).
        wanted = {c.lower() for c in crops or []}
        self.mask = np.array(
            [(not wanted) or self.classes[i].split("___")[0].lower() in wanted
             for i in range(len(self.classes))]
        )
        if not self.mask.any():
            raise ValueError(f"FARM_CROPS {crops} matches no model class")

    def probs(self, batch: np.ndarray) -> np.ndarray:
        self.interp.set_tensor(self._in, batch.astype(np.float32))
        self.interp.invoke()
        return self.interp.get_tensor(self._out)[0].copy()

    def classify(self, p: np.ndarray, threshold: float, top_k: int = 3) -> dict:
        p = np.where(self.mask, p, 0.0)
        p = p / p.sum() if p.sum() > 0 else p  # renormalise over the farm's classes
        order = np.argsort(p)[::-1][:top_k]
        top = [{"class_name": self.classes[int(i)], "display_name": display_name(self.classes[int(i)]),
                "confidence": round(float(p[i]) * 100, 2)} for i in order]
        best = top[0]
        crop, _, disease = best["class_name"].partition("___")
        confident = p[order[0]] >= threshold
        return {
            "status": "confident" if confident else "uncertain",
            "class_name": best["class_name"], "display_name": best["display_name"],
            "crop": crop, "disease": disease.replace("_", " "),
            "confidence": best["confidence"], "top_predictions": top,
        }


@lru_cache
def get_predictor() -> Predictor:
    from app.config import get_settings
    return Predictor(MODELS / "model.tflite", MODELS / "class_indices.json", get_settings().crops)
