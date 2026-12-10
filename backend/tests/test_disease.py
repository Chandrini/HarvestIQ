import io
import json

import numpy as np
import pytest
from PIL import Image

from app.services.predictor import MODELS, Predictor, get_predictor


def png(size=(300, 200), color=(40, 120, 40)) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, "PNG")
    return buf.getvalue()


@pytest.fixture(scope="module")
def pred():
    return Predictor(MODELS / "model.tflite", MODELS / "class_indices.json")


def test_every_model_class_has_treatment_info():
    classes = set(json.loads((MODELS / "class_indices.json").read_text()).values())
    from app.services.disease_service import DISEASE_DB
    assert classes <= set(DISEASE_DB)


def test_uncertain_below_threshold(pred):
    p = np.full(38, 1 / 38, dtype=np.float32)
    assert pred.classify(p, 0.6)["status"] == "uncertain"


def test_confident_above_threshold(pred):
    p = np.full(38, 0.001, dtype=np.float32)
    p[10] = 0.9
    out = pred.classify(p, 0.6)
    assert out["status"] == "confident" and out["class_name"] == "Corn___healthy"


def test_farm_crop_filter_renormalises():
    pr = Predictor(MODELS / "model.tflite", MODELS / "class_indices.json", ["Tomato"])
    p = np.full(38, 0.001, dtype=np.float32)
    p[0] = 0.9  # model says Apple scab, but the farm only grows tomato
    out = pr.classify(p, 0.0)
    assert out["crop"] == "Tomato"
    assert all(t["class_name"].startswith("Tomato") for t in out["top_predictions"])


def test_unknown_farm_crop_fails_loudly():
    with pytest.raises(ValueError):
        Predictor(MODELS / "model.tflite", MODELS / "class_indices.json", ["Banana"])


async def test_real_model_smoke_via_api(client):
    get_predictor.cache_clear()
    r = await client.post("/api/disease/predict", files={"file": ("leaf.png", png(), "image/png")})
    assert r.status_code == 200
    body = r.json()
    assert body["status"] in {"confident", "uncertain"}
    assert len(body["prediction"]["top_predictions"]) == 3
    assert (body["disease_info"] is None) == (body["status"] == "uncertain")


async def test_rejects_non_image(client):
    r = await client.post("/api/disease/predict", files={"file": ("x.txt", b"hello", "text/plain")})
    assert r.status_code == 422


async def test_rejects_oversize(client, monkeypatch):
    from app.config import get_settings
    monkeypatch.setattr(get_settings(), "max_upload_mb", 0)
    r = await client.post("/api/disease/predict", files={"file": ("a.png", png(), "image/png")})
    assert r.status_code == 413


async def test_scan_filters_unrelated_sources(client, monkeypatch):
    import io
    from PIL import Image
    from app.services import farm_agent, crop_scan

    async def inspect(prompt, context, images=None, schema=None):
        assert images and schema is crop_scan.Inspection
        return crop_scan.Inspection(crop="Cucumber", observations=["Yellow patches"],
            status="possible_issue", possibilities=[crop_scan.Finding(name="Downy mildew",
            reason="Angular patches", reference_ids=["cucumber-mildew", "amla-rust", "invented"])],
            next_checks=["Inspect underside"])

    monkeypatch.setattr(farm_agent, "model", inspect)
    photo = io.BytesIO()
    Image.new("RGB", (32, 32)).save(photo, "PNG")
    res = await client.post("/api/disease/scan", data={"crop": "Cucumber"},
                            files={"file": ("leaf.png", photo.getvalue(), "image/png")})
    assert res.status_code == 200, res.text
    assert [r["id"] for r in res.json()["references"]] == ["cucumber-mildew"]
