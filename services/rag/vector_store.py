from pathlib import Path
from typing import Any

from qdrant_client import QdrantClient
from qdrant_client.http import models

from app.config import QDRANT_COLLECTION, QDRANT_PATH


class VectorStore:
    def __init__(self, path: Path = QDRANT_PATH):
        path.mkdir(parents=True, exist_ok=True)
        self.client = QdrantClient(path=str(path))

    def _ensure_collection(self, dimensions: int) -> None:
        collections = {item.name for item in self.client.get_collections().collections}
        if QDRANT_COLLECTION not in collections:
            self.client.create_collection(
                collection_name=QDRANT_COLLECTION,
                vectors_config=models.VectorParams(size=dimensions, distance=models.Distance.COSINE),
            )

    def upsert(self, chunks: list[dict[str, Any]], vectors: list[list[float]]) -> None:
        if len(chunks) != len(vectors):
            raise RuntimeError("Chunk/vector count mismatch during indexing.")
        if not chunks:
            return
        self._ensure_collection(len(vectors[0]))
        points = [
            models.PointStruct(
                id=chunk["pointId"],
                vector=vector,
                payload={key: value for key, value in chunk.items() if key != "pointId"},
            )
            for chunk, vector in zip(chunks, vectors)
        ]
        self.client.upsert(collection_name=QDRANT_COLLECTION, points=points, wait=True)

    def search(self, vector: list[float], owner_id: str, case_id: str, document_ids: list[str], limit: int = 3) -> list[dict[str, Any]]:
        query_filter = models.Filter(
            must=[
                models.FieldCondition(key="ownerId", match=models.MatchValue(value=owner_id)),
                models.FieldCondition(key="caseId", match=models.MatchValue(value=case_id)),
                models.FieldCondition(key="documentId", match=models.MatchAny(any=document_ids)),
            ]
        )
        result = self.client.query_points(
            collection_name=QDRANT_COLLECTION,
            query=vector,
            query_filter=query_filter,
            limit=limit,
            with_payload=True,
        )
        return [
            {"score": float(point.score), **(point.payload or {})}
            for point in result.points
        ]


vector_store = VectorStore()
