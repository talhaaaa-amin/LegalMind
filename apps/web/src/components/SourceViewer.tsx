import { Modal } from './ui/Modal';
import { Button, Input } from './ui/Controls';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { apiClient } from '../api/client';
import type { CaseDocument } from '../types/contracts';

interface SourceViewerProps {
  documentId: string;
  pageNumber: number;
  onPageChange: (pageNumber: number) => void;
  onClose: () => void;
}

export function SourceViewer({ documentId, pageNumber, onPageChange, onClose }: SourceViewerProps) {
  const [document, setDocument] = useState<CaseDocument>();
  const [totalPages, setTotalPages] = useState(0);
  const [pdfUrl, setPdfUrl] = useState('');
  const [inputPage, setInputPage] = useState(String(pageNumber));
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setInputPage(String(pageNumber));
    setIsLoading(true);
    setError('');
    let nextPdfUrl = '';
    let active = true;
    void Promise.all([
      apiClient.getDocumentPageContent(documentId, pageNumber),
      apiClient.getDocumentPdf(documentId),
    ]).then(([page, pdf]) => {
        if (!active) return;
        setDocument(page.document);
        setTotalPages(page.totalPages);
        nextPdfUrl = URL.createObjectURL(pdf);
        setPdfUrl(nextPdfUrl);
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load this source.'); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => {
      active = false;
      if (nextPdfUrl) URL.revokeObjectURL(nextPdfUrl);
    };
  }, [documentId, pageNumber]);

  const goToPage = (value: string) => {
    const nextPage = Number(value);
    if (Number.isInteger(nextPage) && nextPage >= 1 && nextPage <= totalPages) {
      onPageChange(nextPage);
    } else {
      setInputPage(String(pageNumber));
    }
  };

  return (
    <Modal heading="PDF source" onClose={onClose} className="source-modal">
      <div className="flex items-start justify-between border-b border-line-1 px-6 py-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-content-2"><FileText size={14} /> Source viewer</div>
          <h2 className="mt-2 truncate text-sm font-semibold text-content-1">{document?.originalName ?? 'Document source'}</h2>
          {document && <span className="mt-1 inline-block rounded bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-content-3">Version {document.activeVersion}</span>}
        </div>
      </div>
      <div className="flex items-center justify-between border-b border-line-1 px-6 py-3">
        <Button type="submit" disabled={pageNumber <= 1 || isLoading} onClick={() => onPageChange(pageNumber - 1)} className="flex items-center gap-1 text-xs font-semibold text-content-3 disabled:opacity-30"><ChevronLeft size={15} /> Prev</Button>
        <label className="flex items-center gap-2 text-xs text-content-3">Page <Input type="number" min={1} max={totalPages} value={inputPage} onChange={(event) => setInputPage(event.target.value)} onBlur={(event) => goToPage(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') goToPage(event.currentTarget.value); }} className="w-14 rounded border border-line-1 px-2 py-1 text-center text-sm text-content-3 outline-none focus:border-line-2" /> of {totalPages || '—'}</label>
        <Button type="submit" disabled={!totalPages || pageNumber >= totalPages || isLoading} onClick={() => onPageChange(pageNumber + 1)} className="flex items-center gap-1 text-xs font-semibold text-content-3 disabled:opacity-30">Next <ChevronRight size={15} /></Button>
      </div>
      <div className="flex-1 overflow-y-auto bg-surface-2 p-6">
        {isLoading && <div className="rounded-lg bg-surface-1 p-8 text-center text-sm text-content-3">Loading source page...</div>}
        {!isLoading && error && <div className="rounded-lg border border-line-1 bg-surface-2 p-6 text-center text-sm text-danger">{error}</div>}
        {!isLoading && !error && (
          <article className="mx-auto min-h-[400px] bg-surface-1 p-1 shadow-md ring-1 ring-line-1">
            {pdfUrl ? (
              <iframe
                title={`${document?.originalName ?? 'PDF'} page ${pageNumber}`}
                src={`${pdfUrl}#page=${pageNumber}&view=FitH`}
                className="h-[65dvh] w-full border-0"
              />
            ) : (
              <div className="p-8 text-center text-sm text-content-3">The original PDF is unavailable.</div>
            )}
          </article>
        )}
      </div>
    </Modal>
  );
}
