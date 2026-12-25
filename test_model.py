import torch
from phoenix.config import ModelConfig
from phoenix.model import PhoenixModel
from phoenix.tokenizer import ByteTokenizer

def test_byte_tokenizer_round_trip():
    text = "سلام Phoenix"
    tokenizer = ByteTokenizer()
    assert tokenizer.decode(tokenizer.encode(text)) == text

def test_model_forward_shape_and_loss():
    config = ModelConfig(d_model=64, n_heads=4, n_layers=2, max_seq_len=32)
    model = PhoenixModel(config)
    x = torch.randint(0, config.vocab_size, (2, 16))
    y = torch.randint(0, config.vocab_size, (2, 16))
    logits, loss = model(x, y)
    assert logits.shape == (2, 16, config.vocab_size)
    assert loss is not None and torch.isfinite(loss)
