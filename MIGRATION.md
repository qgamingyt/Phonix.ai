# Repository migration notes

The published GitHub Pages URL currently renders the project README rather than a chat interface. Add the static frontend files to the repository root so Pages can find `index.html`.

The current repository listing has Python modules at the top level, while the project documentation expects the importable package `phoenix`. For a consistent backend layout, place `api.py`, `config.py`, `model.py`, `tokenizer.py`, and `train.py` inside a `phoenix/` directory, and place `test_model.py` inside `tests/`. The matching project files are included in this release ZIP.

Do not upload trained checkpoints, API credentials, private training data, or `.env` files to GitHub.
