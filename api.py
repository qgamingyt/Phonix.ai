import os
from pathlib import Path
import torch
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from .config import ModelConfig
from .model import PhoenixModel
from .tokenizer import ByteTokenizer

app = FastAPI(title="Phoenix AI", version="0.1.0")
tokenizer = ByteTokenizer()
device = "cuda" if torch.cuda.is_available() else "cpu"
model = None
load_error = None

checkpoint_path = os.getenv("PHOENIX_CHECKPOINT", "checkpoints/phoenix-small.pt")
if Path(checkpoint_path).exists():
    try:
        checkpoint = torch.load(checkpoint_path, map_location=device, weights_only=True)
        config = ModelConfig(**checkpoint["config"])
        model = PhoenixModel(config).to(device)
        model.load_state_dict(checkpoint["model_state"])
        model.eval()
    except Exception as exc:
        load_error = str(exc)

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    max_new_tokens: int = Field(default=80, ge=1, le=256)

@app.get("/health")
def health():
    return {
        "project": "Phoenix Artificial Intelligence",
        "version": "0.1.0",
        "device": device,
        "model_loaded": model is not None,
        "load_error": load_error,
    }

@app.post("/chat")
def chat(request: ChatRequest, authorization: str | None = Header(default=None)):
    expected = os.getenv("PHOENIX_API_KEY")
    if expected and authorization != f"Bearer {expected}":
        raise HTTPException(status_code=401, detail="Invalid or missing API key")
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="No trained Phoenix checkpoint loaded. Train the model and set PHOENIX_CHECKPOINT."
        )
    ids = tokenizer.encode(request.message)
    if not ids:
        raise HTTPException(status_code=400, detail="Message contains no encodable text")
    input_ids = torch.tensor([ids], dtype=torch.long, device=device)
    output = model.generate(input_ids, max_new_tokens=request.max_new_tokens)
    generated = output[0, len(ids):].tolist()
    return {"response": tokenizer.decode(generated), "model": "phoenix-small-v0.1"}
