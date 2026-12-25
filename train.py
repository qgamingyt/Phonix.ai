import argparse
from pathlib import Path
import torch
from .config import ModelConfig
from .model import PhoenixModel
from .tokenizer import ByteTokenizer

def main():
    parser = argparse.ArgumentParser(description="Train Phoenix byte-level LM")
    parser.add_argument("--data", required=True)
    parser.add_argument("--steps", type=int, default=2000)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--seq-len", type=int, default=256)
    parser.add_argument("--learning-rate", type=float, default=3e-4)
    parser.add_argument("--output", default="checkpoints/phoenix-small.pt")
    parser.add_argument("--log-every", type=int, default=100)
    args = parser.parse_args()

    text = Path(args.data).read_text(encoding="utf-8")
    ids = torch.tensor(ByteTokenizer().encode(text), dtype=torch.long)
    if len(ids) <= args.seq_len + 1:
        raise SystemExit("Training text is too short; provide more UTF-8 text.")
    device = "cuda" if torch.cuda.is_available() else "cpu"
    config = ModelConfig(max_seq_len=args.seq_len)
    model = PhoenixModel(config).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)

    def batch():
        starts = torch.randint(0, len(ids) - args.seq_len - 1, (args.batch_size,))
        x = torch.stack([ids[s:s+args.seq_len] for s in starts]).to(device)
        y = torch.stack([ids[s+1:s+args.seq_len+1] for s in starts]).to(device)
        return x, y

    model.train()
    for step in range(1, args.steps + 1):
        x, y = batch()
        _, loss = model(x, y)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
        if step % args.log_every == 0 or step == 1:
            print(f"step={step} loss={loss.item():.4f} device={device}")

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"model_state": model.state_dict(), "config": config.__dict__}, output)
    print(f"Saved checkpoint: {output}")

if __name__ == "__main__":
    main()
