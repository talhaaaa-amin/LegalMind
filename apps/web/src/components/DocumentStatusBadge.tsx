import { AlertTriangle, CheckCircle2, LoaderCircle, UploadCloud } from 'lucide-react';
import type { CaseDocument } from '../types/contracts';

const labels: Record<CaseDocument['status'], string> = {
  uploaded: 'Uploaded',
  queued: 'Queued',
  extracting: 'Extracting',
  indexing: 'Indexing',
  ready: 'Ready',
  failed: 'Failed',
  deleting: 'Deleting',
};

export function DocumentStatusBadge({ document }: { document: CaseDocument }) {
  const isFailed = document.status === 'failed';
  const isReady = document.status === 'ready';
  return (
    <span
      title={isFailed ? document.errorCode ?? 'Document processing failed' : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        isReady
          ? 'bg-surface-2 text-success'
          : isFailed
            ? 'bg-surface-2 text-danger'
            : document.status === 'deleting'
              ? 'bg-surface-2 text-content-3'
              : 'bg-surface-2 text-warning'
      }`}
    >
      {isReady ? <CheckCircle2 size={13} /> : isFailed ? <AlertTriangle size={13} /> : document.status === 'uploaded' ? <UploadCloud size={13} /> : <LoaderCircle size={13} className={document.status === 'deleting' ? undefined : ''} />}
      <span>{labels[document.status]}</span>
      {isFailed && document.errorCode && <span className="font-normal">· {document.errorCode}</span>}
    </span>
  );
}
