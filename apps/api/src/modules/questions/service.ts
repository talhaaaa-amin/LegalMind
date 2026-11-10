import { env } from '../../config/env.js';
import type { Repository } from '../../db/connection.js';
import { AppError } from '../../errors/AppError.js';
import type { QuestionResponse, SearchMatch } from '../../types/domain.js';
import { create, list } from './model.js';
const RETRIEVAL_CONFIG_VERSION = 'embeddinggemma-qdrant-v1';

async function requireCase(repository: Repository, ownerId: string, caseId: string) {
  const workspace = await repository.read();
  if (!workspace.cases.some((item) => item.id === caseId && item.ownerId === ownerId)) {
    throw new AppError(404, 'CASE_NOT_FOUND', 'Case not found or inaccessible.');
  }
  return workspace;
}

function availableResponse(response: QuestionResponse, workspace: Awaited<ReturnType<Repository['read']>>) {
  return {
    ...response,
    citations: response.citations.map((citation) => {
      if (typeof citation !== 'object' || citation === null || !('documentId' in citation)) return citation;
      const document = workspace.documents.find((item) => item.id === citation.documentId);
      return { ...citation, isAvailable: Boolean(document && !document.deletedAt && document.status === 'ready') };
    }),
    matches: response.matches?.map((match) => {
      const document = workspace.documents.find((item) => item.id === match.documentId);
      return { ...match, isAvailable: Boolean(document && !document.deletedAt && document.status === 'ready') };
    }),
  };
}

export async function listQuestions(repository: Repository, ownerId: string, caseId: string) {
  const workspace = await requireCase(repository, ownerId, caseId);
  return (await list(repository, caseId, ownerId)).map((response) => availableResponse(response, workspace));
}

async function askRemote(caseId: string, ownerId: string, question: string, documentIds: string[]) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetch(`${env.RAG_SERVICE_URL}/internal/answer`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        caseId,
        question,
        documentIds,
        scope: { ownerId },
      }),
      signal: controller.signal,
    });
    const body = await response.json().catch(() => undefined) as { detail?: { code?: string; message?: string } } | undefined;
    if (!response.ok) {
      const detail = body?.detail;
      throw new AppError(503, detail?.code ?? 'RAG_SERVICE_FAILED', detail?.message ?? 'Semantic search failed.');
    }
    return body as Partial<QuestionResponse> & { matches?: SearchMatch[] };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(503, 'RAG_SERVICE_UNAVAILABLE', 'Semantic search service is unavailable. Please retry.');
  } finally {
    clearTimeout(timeout);
  }
}

export async function askQuestion(repository: Repository, ownerId: string, caseId: string, input: {
  question: unknown; documentIds?: unknown; simulateOutcome?: unknown;
}) {
  const workspace = await requireCase(repository, ownerId, caseId);
  if (typeof input.question !== 'string' || !input.question.trim()) {
    throw new AppError(400, 'INVALID_INPUT', 'question is required.');
  }
  const caseDocuments = workspace.documents.filter((item) => item.caseId === caseId && item.ownerId === ownerId);
  const requestedIds = input.documentIds === undefined
    ? caseDocuments.filter((item) => !item.deletedAt && item.status === 'ready').map((item) => item.id)
    : Array.isArray(input.documentIds) ? input.documentIds.filter((id): id is string => typeof id === 'string') : [];
  const eligible = requestedIds.map((id) => caseDocuments.find((item) => item.id === id));
  if (eligible.some((item) => !item || item.deletedAt || item.status !== 'ready')) {
    throw new AppError(400, 'INVALID_DOCUMENT_SCOPE', 'Every selected document must belong to this case and be ready for search.');
  }
  const readyDocuments = eligible.filter((item): item is NonNullable<typeof item> => Boolean(item));
  if (input.simulateOutcome === 'error') {
    throw new AppError(503, 'RAG_SERVICE_UNAVAILABLE', 'Semantic search service is unavailable. Please retry.');
  }
  const remote = await askRemote(caseId, ownerId, input.question.trim(), requestedIds);
  const base = { id: `response-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, caseId, ownerId, question: input.question.trim(), retrievalConfigVersion: RETRIEVAL_CONFIG_VERSION, createdAt: new Date().toISOString() };
  let response: QuestionResponse;
  if (remote && typeof remote.answer === 'string' && Array.isArray(remote.citations)) {
    const citations = remote.citations.map((citation, index) => {
      if (typeof citation !== 'object' || citation === null) return null;
      const candidate = citation as unknown as Record<string, unknown>;
      const remoteDocument = typeof candidate.documentId === 'string'
        ? readyDocuments.find((item) => item.id === candidate.documentId)
        : undefined;
      const physicalPage = typeof candidate.physicalPage === 'number' ? candidate.physicalPage : undefined;
      if (!remoteDocument || physicalPage === undefined || candidate.version !== remoteDocument.activeVersion) return null;
      return {
        sourceId: `S${index + 1}`,
        documentId: remoteDocument.id,
        documentName: remoteDocument.originalName,
        version: remoteDocument.activeVersion,
        chunkId: typeof candidate.chunkId === 'string' ? candidate.chunkId : `${remoteDocument.id}-page-${physicalPage}`,
        physicalPage,
        excerpt: typeof candidate.excerpt === 'string' ? candidate.excerpt : '',
        isAvailable: true,
      };
    }).filter((citation): citation is NonNullable<typeof citation> => citation !== null);
    const matches = (Array.isArray(remote.matches) ? remote.matches : []).map((match, index) => {
      if (typeof match !== 'object' || match === null) return null;
      const candidate = match as unknown as Record<string, unknown>;
      const document = typeof candidate.documentId === 'string'
        ? readyDocuments.find((item) => item.id === candidate.documentId)
        : undefined;
      if (!document || candidate.version !== document.activeVersion ||
        typeof candidate.physicalPage !== 'number' || typeof candidate.score !== 'number') return null;
      return {
        sourceId: `S${index + 1}`,
        documentId: document.id,
        documentName: document.originalName,
        version: document.activeVersion,
        chunkId: typeof candidate.chunkId === 'string' ? candidate.chunkId : `${document.id}-page-${candidate.physicalPage}`,
        physicalPage: candidate.physicalPage,
        excerpt: typeof candidate.excerpt === 'string' ? candidate.excerpt : '',
        score: candidate.score,
        isAvailable: true,
      };
    }).filter((match): match is SearchMatch => match !== null);
    response = {
      ...base,
      status: remote.status === 'error' ? 'error' : remote.status === 'insufficient_evidence' ? 'insufficient_evidence' : input.simulateOutcome === 'partial' ? 'partial' : 'answered',
      answer: remote.answer,
      citations,
      matches,
      limitations: remote.limitations,
      retrievalConfigVersion: typeof remote.retrievalConfigVersion === 'string'
        ? remote.retrievalConfigVersion
        : base.retrievalConfigVersion,
    };
  } else {
    throw new AppError(503, 'RAG_SERVICE_INVALID_RESPONSE', 'Semantic search returned an invalid response.');
  }
  return create(repository, response);
}
