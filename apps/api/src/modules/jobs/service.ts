import type { Repository } from '../../db/connection.js';
import { claimNext, update } from './model.js';
import { env } from '../../config/env.js';

const MAX_ATTEMPTS = 3;
const INDEX_TIMEOUT_MS = 120_000;

async function indexWithPython(document: {
  id: string; caseId: string; ownerId: string; activeVersion: number; storageKey?: string;
}) {
  if (!document.storageKey) {
    throw new Error('DOCUMENT_STORAGE_UNAVAILABLE');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), INDEX_TIMEOUT_MS);
  try {
    const response = await fetch(`${env.RAG_SERVICE_URL}/internal/index`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        documentId: document.id,
        caseId: document.caseId,
        ownerId: document.ownerId,
        version: document.activeVersion,
        storageKey: document.storageKey,
      }),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => undefined) as
      | { detail?: { code?: string; message?: string } }
      | { chunkCount: number; pageCount: number; pages: Record<string, { sectionTitle: string; content: string }>; chunks: unknown[] }
      | undefined;
    if (!response.ok) {
      const detail = payload && 'detail' in payload ? payload.detail : undefined;
      throw new Error(detail && typeof detail === 'object'
        ? `${detail.code ?? 'PYTHON_INDEXING_FAILED'}: ${detail.message ?? 'Python indexing failed.'}`
        : 'PYTHON_INDEXING_FAILED');
    }
    return payload as { chunkCount: number; pageCount: number; pages: Record<string, { sectionTitle: string; content: string }>; chunks: unknown[] };
  } finally {
    clearTimeout(timeout);
  }
}

export async function processNextJob(repository: Repository): Promise<boolean> {
  const job = await claimNext(repository);
  if (!job) return false;

  try {
    const workspace = await repository.read();
    const document = workspace.documents.find((candidate) =>
      candidate.id === job.documentId && !candidate.deletedAt);
    if (!document || document.activeVersion !== job.version) {
      await update(repository, job.id, {
        state: 'failed',
        errorCode: 'DOCUMENT_VERSION_UNAVAILABLE',
        leaseUntil: undefined,
      });
      return true;
    }

    const currentJob = workspace.jobs.find((candidate) => candidate.id === job.id);
    if (!currentJob) return true;
    document.status = 'extracting';
    currentJob.state = 'extracting';
    currentJob.updatedAt = new Date().toISOString();
    await repository.write(workspace);

    const indexed = await indexWithPython(document);
    const indexedWorkspace = await repository.read();
    const indexedDocument = indexedWorkspace.documents.find((candidate) => candidate.id === document.id);
    const indexedJob = indexedWorkspace.jobs.find((candidate) => candidate.id === job.id);
    if (!indexedDocument || !indexedJob) return true;
    indexedWorkspace.pageContents[document.id] = indexed.pages;
    indexedWorkspace.chunks = indexedWorkspace.chunks.filter((chunk) => chunk.documentId !== document.id);
    indexedWorkspace.chunks.push(...indexed.chunks as typeof indexedWorkspace.chunks);
    indexedDocument.status = 'ready';
    indexedDocument.pageCount = indexed.pageCount;
    delete indexedDocument.errorCode;
    indexedJob.state = 'ready';
    indexedJob.leaseUntil = undefined;
    indexedJob.updatedAt = new Date().toISOString();
    await repository.write(indexedWorkspace);
    return true;
  } catch (error) {
    const attempts = job.attemptCount + 1;
    await update(repository, job.id, {
      attemptCount: attempts,
      state: attempts >= MAX_ATTEMPTS ? 'failed' : 'queued',
      errorCode: attempts >= MAX_ATTEMPTS ? 'PROCESSING_FAILED' : undefined,
      leaseUntil: undefined,
    });
    console.error(`Document job ${job.id} failed.`, error);
    return true;
  }
}
