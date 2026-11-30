import io

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

IMG_SIZE = 384


class BadImage(ValueError):
    pass


def preprocess_image(data: bytes) -> np.ndarray:
    """bytes -> (1, 384, 384, 3) float32 in 0..255 (the model rescales internally).
    EXIF orientation is applied first, because phone photos are often stored rotated."""
    try:
        img = Image.open(io.BytesIO(data))
        img = ImageOps.exif_transpose(img).convert("RGB").resize((IMG_SIZE, IMG_SIZE))
    except (UnidentifiedImageError, OSError) as e:
        raise BadImage("File is not a readable image") from e
    return np.expand_dims(np.asarray(img, dtype=np.float32), 0)
