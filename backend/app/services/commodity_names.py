def commodity_key(value):
    key = " ".join(value.split()).casefold()
    if key in {"cucumber", "cucumbers", "cucumbar(kheera)", "cucumber(kheera)", "kheera"}:
        return "cucumber"
    return key
