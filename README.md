# Phoenix Artificial Intelligence — Foundation v0.1

A from-scratch, Persian-first small decoder-only Transformer foundation.
This release contains model code, a UTF-8 byte tokenizer, a training pipeline,
a FastAPI inference service, and a tiny smoke test.

## Important scope

This is an engineering foundation, not a trained assistant. The model starts
with random weights and will not produce useful Persian answers until trained
on a properly licensed, cleaned Persian corpus. It does not call OpenAI,
Gemini, or another hosted language-model API.

## Requirements

- Python 3.10+
- PyTorch 2.x (use the official PyTorch selector for the correct CUDA build)
- A cloud GPU for practical training; CPU is suitable only for smoke tests.
- Several GB of disk for datasets/checkpoints. GPU memory needs depend on
  batch size and sequence length.

## Setup

```bash
python -m venv .venv
# Linux/macOS:
source .venv/bin/activate
# Windows PowerShell:
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

For a CUDA cloud machine, install the PyTorch build matching its CUDA driver
from https://pytorch.org/get-started/locally/ before installing the remaining
requirements if needed.

## Data format

Put UTF-8 plain text files in `data/`. The starter trainer concatenates all
`.txt` files and trains next-byte prediction. Start with a small, legally
usable corpus for pipeline validation. For assistant-style behavior, later
prepare curated instruction/response conversations and add supervised
fine-tuning rather than relying only on raw text.

Do not collect private messages, credentials, or personal data without
permission. Keep source, license, language, and preprocessing records for
every dataset.

## Train

```bash
python -m phoenix.train --data data/train.txt --steps 2000
```

Optional flags:
```bash
python -m phoenix.train --data data/train.txt --steps 2000 \
  --batch-size 16 --seq-len 256 --learning-rate 3e-4
```

Checkpoints are written to `checkpoints/phoenix-small.pt`.

The default model is intentionally small:
- byte vocabulary: 256 UTF-8 byte values + 3 special tokens
- 4 Transformer blocks
- 4 attention heads
- 256-dimensional embeddings
- context length: 256 bytes

This is a prototype configuration, not a claim of competitive language-model
quality. Persian UTF-8 byte sequences use multiple tokens per character; a
subword tokenizer should be considered after the first end-to-end training run.

## Run the API

```bash
uvicorn phoenix.api:app --host 0.0.0.0 --port 8000
```

Set `PHOENIX_CHECKPOINT=checkpoints/phoenix-small.pt` to load trained weights.
Set `PHOENIX_API_KEY` to require bearer-token authentication. Do not expose an
unauthenticated development server to the public internet.

Health:
```bash
curl http://localhost:8000/health
```

Chat:
```bash
curl -X POST http://localhost:8000/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"سلام، خودت را معرفی کن.","max_new_tokens":80}'
```

If `PHOENIX_API_KEY` is configured, add:
`-H 'Authorization: Bearer YOUR_KEY'`

## Project layout

```text
phoenix/
  __init__.py
  config.py
  tokenizer.py
  model.py
  train.py
  api.py
tests/
  test_model.py
data/
  .gitkeep
checkpoints/
  .gitkeep
```

## Roadmap

1. Validate training/inference on a tiny corpus.
2. Build a Persian subword tokenizer and data-quality pipeline.
3. Assemble a licensed Persian dataset with documented provenance.
4. Scale training, track validation loss, and save reproducible checkpoints.
5. Add supervised instruction tuning, evaluation, and safety testing.
6. Add retrieval-based knowledge, user memory with consent, and a polished UI.

## Security and operations

- Keep API keys and cloud credentials in environment variables or a secret manager.
- Never commit datasets containing personal information or secrets.
- Add rate limits, request-size limits, monitoring, backups, and access controls
  before production deployment.
- A model trained on raw text may reproduce biases or unsafe content; evaluate
  and apply safeguards before making it available to users.
