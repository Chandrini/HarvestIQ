from PIL import Image
import numpy as np


IMG_SIZE = 384


def preprocess_image(image_file):
    """
    Converts uploaded image into model input tensor.

    Output Shape:
    (1, 384, 384, 3)

    dtype:
    float32
    """

    # Open image
    image = Image.open(image_file).convert("RGB")

    # Resize
    image = image.resize((IMG_SIZE, IMG_SIZE))

    # Convert to numpy
    image = np.array(image).astype(np.float32)

    # Normalize
    # PlantVillage EfficientNet models generally expect values in [0,1]

    # Add batch dimension
    image = np.expand_dims(image, axis=0)

    return image