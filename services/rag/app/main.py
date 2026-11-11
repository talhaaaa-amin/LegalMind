import json
import re
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from .config import SHARED_DB_PATH, STORAGE_DIR
from embeddings import embed_query, embed_texts
from generation import generate_answer
from ingestion.chunk import chunk_pages
from ingestion.extract import OCRRequiredError, extract_pdf_or_raise
from vector_store import vector_store

app = FastAPI(title="LegalMind RAG Service")


class IndexRequest(BaseModel):
    documentId: str
    caseId: str
    ownerId: str
    version: int
    storageKey: str


class IndexResponse(BaseModel):
    documentId: str
    version: int
    chunkCount: int
    pageCount: int
    pages: dict[str, dict[str, str]]
    chunks: list[dict[str, Any]]


class AnswerRequest(BaseModel):
    caseId: str
    question: str
    documentIds: list[str] = Field(default_factory=list)
    scope: dict[str, Any] = Field(default_factory=dict)


class SearchMatch(BaseModel):
    sourceId: str
    documentId: str
    documentName: str
    version: int
    chunkId: str
    physicalPage: int
    excerpt: str
    score: float
    isAvailable: bool = True


class Citation(BaseModel):
    sourceId: str
    documentId: str
    documentName: str
    version: int
    chunkId: str
    physicalPage: int
    excerpt: str
    isAvailable: bool = True


class AnswerResponse(BaseModel):
    status: str
    answer: str
    citations: list[Citation]
    matches: list[SearchMatch] = Field(default_factory=list)
    limitations: str | None = None
    retrievalConfigVersion: str = "embeddinggemma-qdrant-v1"


def _citation_ids(answer: str) -> set[str]:
    return {f"S{number}" for number in re.findall(r"\[S(\d+)\]", answer)}


def _document_path(storage_key: str) -> Path:
    candidate = (STORAGE_DIR / storage_key).resolve()
    if STORAGE_DIR.resolve() not in candidate.parents or not candidate.is_file():
        raise HTTPException(status_code=404, detail="Private PDF is unavailable.")
    return candidate


def _point_id(document_id: str, version: int, chunk_id: str) -> str:
    import uuid

    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"legalmind:{document_id}:{version}:{chunk_id}"))


@app.get("/health")
def health() -> dict[str, Any]:
    return {"ok": True, "service": "legalmind-rag"}


@app.post("/internal/index", response_model=IndexResponse)
def index_document(request: IndexRequest) -> IndexResponse:
    try:
        pages = extract_pdf_or_raise(_document_path(request.storageKey))
    except OCRRequiredError as error:
        raise HTTPException(status_code=422, detail={"code": "OCR_REQUIRED", "message": str(error)}) from error
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=422, detail={"code": "PDF_EXTRACTION_FAILED", "message": str(error)}) from error

    chunks = chunk_pages(
        pages,
        document_id=request.documentId,
        version=request.version,
        case_id=request.caseId,
        owner_id=request.ownerId,
    )
    if not chunks:
        raise HTTPException(
            status_code=422,
            detail={"code": "OCR_REQUIRED", "message": "OCR required: this PDF contains no extractable text."},
        )
    try:
        vectors = embed_texts([chunk["text"] for chunk in chunks])
        for chunk in chunks:
            chunk["pointId"] = _point_id(request.documentId, request.version, chunk["id"])
        vector_store.upsert(chunks, vectors)
    except Exception as error:
        raise HTTPException(status_code=503, detail={"code": "EMBEDDING_INDEXING_FAILED", "message": str(error)}) from error

    page_payload = {
        str(page.physical_page): {"sectionTitle": page.section_title, "content": page.text}
        for page in pages
        if page.text.strip()
    }
    return IndexResponse(
        documentId=request.documentId,
        version=request.version,
        chunkCount=len(chunks),
        pageCount=len(pages),
        pages=page_payload,
        chunks=[{key: value for key, value in chunk.items() if key != "pointId"} for chunk in chunks],
    )


@app.post("/internal/answer", response_model=AnswerResponse)
def answer(request: AnswerRequest) -> AnswerResponse:
    question = request.question.strip()
    owner_id = request.scope.get("ownerId")
    if not question:
        raise HTTPException(status_code=400, detail="question is required")
    if not isinstance(owner_id, str) or not owner_id:
        raise HTTPException(status_code=400, detail="scope.ownerId is required")
    if not request.documentIds:
        return AnswerResponse(
            status="insufficient_evidence",
            answer="No documents were selected for semantic search.",
            citations=[],
            limitations="Select at least one ready document.",
        )

    try:
        workspace = json.loads(SHARED_DB_PATH.read_text())
        documents = [
            document for document in workspace.get("documents", [])
            if document.get("id") in request.documentIds
            and document.get("caseId") == request.caseId
            and document.get("ownerId") == owner_id
            and document.get("status") == "ready"
            and not document.get("deletedAt")
        ]
        if {document["id"] for document in documents} != set(request.documentIds):
            raise HTTPException(status_code=400, detail="One or more selected documents are not authorized and ready.")
        matches = vector_store.search(
            embed_query(question),
            owner_id=owner_id,
            case_id=request.caseId,
            document_ids=request.documentIds,
            limit=3,
        )
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=503, detail={"code": "SEMANTIC_SEARCH_FAILED", "message": str(error)}) from error

    document_by_id = {document["id"]: document for document in documents}
    matches = [
        match for match in matches
        if match.get("documentId") in document_by_id
        and match.get("version") == document_by_id[match["documentId"]].get("activeVersion")
    ]
    search_matches: list[SearchMatch] = []
    citations: list[Citation] = []
    for index, match in enumerate(matches, start=1):
        document = document_by_id[match["documentId"]]
        source_id = f"S{index}"
        values = {
            "sourceId": source_id,
            "documentId": document["id"],
            "documentName": document["originalName"],
            "version": int(document.get("activeVersion", 1)),
            "chunkId": str(match["id"]),
            "physicalPage": int(match.get("physicalPageStart", 1)),
            "excerpt": str(match.get("text", ""))[:2000],
            "isAvailable": True,
        }
        search_matches.append(SearchMatch(**values, score=float(match["score"])))
        citations.append(Citation(**values))

    if not search_matches:
        return AnswerResponse(
            status="insufficient_evidence",
            answer="No sufficiently similar passage was found in the selected case documents.",
            citations=[],
            matches=[],
            limitations="Semantic search found no relevant evidence in the authorized scope.",
        )

    try:
        generated = generate_answer(question, [match.model_dump() for match in search_matches])
    except Exception as error:
        return AnswerResponse(
            status="error",
            answer="Answer generation failed. The matching passages are still available for review.",
            citations=citations,
            matches=search_matches,
            limitations=str(error),
        )

    if generated == "INSUFFICIENT_EVIDENCE":
        return AnswerResponse(
            status="insufficient_evidence",
            answer="The selected passages do not establish an answer to this question.",
            citations=citations,
            matches=search_matches,
            limitations="Qwen found no supported answer in the retrieved evidence.",
        )
    allowed_ids = {match.sourceId for match in search_matches}
    referenced_ids = _citation_ids(generated)
    if not referenced_ids or not referenced_ids.issubset(allowed_ids):
        return AnswerResponse(
            status="error",
            answer="Answer generation returned unsupported citations. The matching passages are still available for review.",
            citations=citations,
            matches=search_matches,
            limitations="The generated answer did not cite only the supplied evidence labels.",
        )
    return AnswerResponse(
        status="answered",
        answer=generated,
        citations=citations,
        matches=search_matches,
    )
