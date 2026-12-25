"""Simple UTF-8 byte tokenizer. A subword tokenizer is a future milestone."""

PAD_ID = 256
BOS_ID = 257
EOS_ID = 258
VOCAB_SIZE = 259

class ByteTokenizer:
    def encode(self, text: str, add_bos: bool = False, add_eos: bool = False):
        ids = list(text.encode("utf-8"))
        if add_bos:
            ids.insert(0, BOS_ID)
        if add_eos:
            ids.append(EOS_ID)
        return ids

    def decode(self, ids):
        raw = bytes(int(token) for token in ids if 0 <= int(token) <= 255)
        return raw.decode("utf-8", errors="replace")
