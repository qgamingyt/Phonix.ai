import logging
import os
from pathlib import Path

import torch
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .config import ModelConfig
from .model import PhoenixModel
from .tokenizer import ByteTokenizer

logger = logging.getLogger("phoenix.api")

app = FastAPI(title="Phoenix AI", version="0.2.1")
origins = [
    item.strip()
    for item in os.getenv(
        "PHOENIX_ALLOWED_ORIGINS",
        "https://qgamingyt.github.io,http://localhost:8000,http://127.0.0.1:8000",
    ).split(",")
    if item.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

tokenizer = ByteTokenizer()
device = "cuda" if torch.cuda.is_available() else "cpu"
model = None
load_error = False

checkpoint_path = Path(os.getenv("PHOENIX_CHECKPOINT", "checkpoints/phoenix-small.pt"))
if checkpoint_path.is_file():
    try:
        try:
            checkpoint = torch.load(checkpoint_path, map_location=device, weights_only=True)
        except TypeError:  # Compatibility with older supported PyTorch releases.
            checkpoint = torch.load(checkpoint_path, map_location=device)
        config = ModelConfig(**checkpoint["config"])
        model = PhoenixModel(config).to(device)
        model.load_state_dict(checkpoint["model_state"])
        model.eval()
    except Exception:
        logger.exception("Phoenix checkpoint could not be loaded")
        load_error = True


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    max_new_tokens: int = Field(default=80, ge=1, le=256)


@app.get("/health")
def health():
    if model is not None:
        model_status = "ready"
    else:
        model_status = "checkpoint_invalid" if load_error else "checkpoint_missing"
    return {
        "project": "Phoenix Artificial Intelligence",
        "version": "0.2.1",
        "device": device,
        "model_loaded": model is not None,
        "model_status": model_status,
    }


@app.post("/chat")
def chat(request: ChatRequest, authorization: str | None = Header(default=None)):
    expected = os.getenv("PHOENIX_API_KEY", "").strip()
    if not expected:
        raise HTTPException(status_code=503, detail="API authentication is not configured on the server.")
    if authorization != f"Bearer {expected}":
        raise HTTPException(status_code=401, detail="Invalid or missing API key.")
    if model is None:
        raise HTTPException(status_code=503, detail="No trained Phoenix checkpoint loaded.")

    ids = tokenizer.encode(request.message)
    input_ids = torch.tensor([ids], dtype=torch.long, device=device)
    output = model.generate(input_ids, max_new_tokens=request.max_new_tokens)
    generated = output[0, len(ids):].tolist()
    return {"response": tokenizer.decode(generated), "model": "phoenix-small-v0.2"}
