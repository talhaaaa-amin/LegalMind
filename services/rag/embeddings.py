import json
from urllib import error, request
from typing import Sequence

from app.config import EMBEDDING_DIMENSIONS, EMBEDDING_MODEL, EMBEDDING_TIMEOUT_SECONDS, OLLAMA_URL


def _embed(inputs: Sequence[str]) -> list[list[float]]:
    payload = json.dumps({"model": EMBEDDING_MODEL, "input": list(inputs)}).encode()
    http_request = request.Request(
        f"{OLLAMA_URL.rstrip('/')}/api/embed",
        data=payload,
        headers={"content-type": "application/json"},
        method="POST",
    )
    try:
        with request.urlopen(http_request, timeout=EMBEDDING_TIMEOUT_SECONDS) as response:
            body = json.loads(response.read())
    except (OSError, error.URLError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Ollama embedding request failed: {exc}") from exc
    vectors = body.get("embeddings")
    if not isinstance(vectors, list) or len(vectors) != len(inputs):
        raise RuntimeError(
            f"Ollama returned {len(vectors) if isinstance(vectors, list) else 0} embeddings for {len(inputs)} inputs."
        )
    if not vectors or any(not isinstance(vector, list) or not vector for vector in vectors):
        raise RuntimeError("Ollama returned an invalid embedding vector.")
    dimensions = len(vectors[0])
    if any(len(vector) != dimensions for vector in vectors):
        raise RuntimeError("Ollama returned embedding vectors with inconsistent dimensions.")
    if EMBEDDING_DIMENSIONS and dimensions != EMBEDDING_DIMENSIONS:
        raise RuntimeError(
            f"Ollama returned {dimensions}-dimensional vectors; expected {EMBEDDING_DIMENSIONS}."
        )
    return [[float(value) for value in vector] for vector in vectors]


def embed_texts(texts: Sequence[str], batch_size: int = 32) -> list[list[float]]:
    vectors: list[list[float]] = []
    for offset in range(0, len(texts), batch_size):
        vectors.extend(_embed(texts[offset : offset + batch_size]))
    return vectors


def embed_query(question: str) -> list[float]:
    vectors = _embed([question])
    return vectors[0]
