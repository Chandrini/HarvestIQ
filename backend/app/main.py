from fastapi import FastAPI

app = FastAPI(title="HarvestIQ API")


@app.get("/")
def home():
    return {
        "message": "Welcome to HarvestIQ 🌾"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }