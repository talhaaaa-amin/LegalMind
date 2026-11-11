import os
from pathlib import Path

from dotenv import load_dotenv

SERVICE_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(SERVICE_ROOT / ".env")


def _path_from_env(name: str, default: str) -> Path:
    value = os.getenv(name, default)
    path = Path(value)
    return path if path.is_absolute() else (SERVICE_ROOT / path).resolve()


PORT = int(os.getenv("PORT", "8000"))
STORAGE_DIR = _path_from_env("STORAGE_DIR", "../../apps/api/storage/private")
SHARED_DB_PATH = _path_from_env("SHARED_DB_PATH", "../../apps/api/storage/db.json")
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://host.docker.internal:11434")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "embeddinggemma")
EMBEDDING_TIMEOUT_SECONDS = float(os.getenv("EMBEDDING_TIMEOUT_SECONDS", "60"))
QDRANT_PATH = _path_from_env("QDRANT_PATH", "./storage/qdrant")
QDRANT_COLLECTION = os.getenv("QDRANT_COLLECTION", "legalmind_chunks")
EMBEDDING_DIMENSIONS = int(os.getenv("EMBEDDING_DIMENSIONS", "0"))
GENERATION_MODEL = os.getenv("GENERATION_MODEL", "qwen3.5:4b-q4_K_M")
GENERATION_TIMEOUT_SECONDS = float(os.getenv("GENERATION_TIMEOUT_SECONDS", "180"))
GENERATION_OUTPUT_TOKENS = int(os.getenv("GENERATION_OUTPUT_TOKENS", "512"))
GENERATION_THINKING = os.getenv("GENERATION_THINKING", "false").strip().lower() in {"1", "true", "yes", "on"}
