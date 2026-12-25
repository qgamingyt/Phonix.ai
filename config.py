from dataclasses import dataclass

@dataclass
class ModelConfig:
    # 256 byte IDs + PAD/BOS/EOS
    vocab_size: int = 259
    d_model: int = 256
    n_heads: int = 4
    n_layers: int = 4
    max_seq_len: int = 256
    dropout: float = 0.1

    def validate(self) -> None:
        if self.d_model % self.n_heads:
            raise ValueError("d_model must be divisible by n_heads")
        if min(self.vocab_size, self.d_model, self.n_heads,
               self.n_layers, self.max_seq_len) <= 0:
            raise ValueError("Model dimensions must be positive")
