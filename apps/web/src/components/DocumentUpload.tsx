import { Input } from './ui/Controls';
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { FileUp, LoaderCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import type { CaseDocument } from '../types/contracts';

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const lifecycle: CaseDocument['status'][] = ['extracting', 'indexing', 'ready'];

export async function simulateDocumentLifecycle(
  document: CaseDocument,
  onUpdate: (document: CaseDocument) => void,
  simulateFailure = false,
) {
  let current = document;
  for (let index = 0; index < lifecycle.length; index += 1) {
    await new Promise((resolve) => window.setTimeout(resolve, 750));
    if (simulateFailure && index === 0) {
      current = await apiClient.updateDocumentStatus(current.id, 'failed', 'EXTRACTION_OCR_REQUIRED');
      onUpdate(current);
      return;
    }
    current = await apiClient.updateDocumentStatus(current.id, lifecycle[index]);
    onUpdate(current);
  }
}

interface DocumentUploadProps {
  caseId: string;
  onUploaded: (document: CaseDocument) => void;
}

export function DocumentUpload({ caseId, onUploaded }: DocumentUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleFile = async (file?: File) => {
    if (!file || isUploading) return;
    setError('');
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Choose a PDF file with application/pdf type or a .pdf extension.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('PDF files must be 20 MB or smaller.');
      return;
    }
    setIsUploading(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = '';
      bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
      const document = await apiClient.uploadDocument(caseId, {
        name: file.name,
        size: file.size,
        type: file.type,
        content: `base64:${window.btoa(binary)}`,
        simulateFailure,
      });
      onUploaded(document);
      void simulateDocumentLifecycle(document, onUploaded, simulateFailure).catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'Document processing failed.');
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to upload document.');
    } finally {
      setIsUploading(false);
    }
  };

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  };

  return (
    <div className="rounded-xl border border-dashed border-line-1 bg-surface-2 p-5">
      <div
        role="button"
        tabIndex={isUploading ? -1 : 0}
        aria-label="Choose a PDF to upload"
        aria-disabled={isUploading}
        onKeyDown={event => { if (!isUploading && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); inputRef.current?.click(); } }}
        onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => { if (!isUploading) inputRef.current?.click(); }}
        className={`cursor-pointer rounded-lg border-2 border-dashed px-5 py-7 text-center transition ${isDragging ? 'border-line-2 bg-surface-3' : 'border-line-1 bg-surface-1 hover:border-line-2'}`}
      >
        {isUploading ? <LoaderCircle className="mx-auto  text-content-2" size={24} /> : <FileUp className="mx-auto text-content-2" size={24} />}
        <p className="mt-3 text-sm font-semibold text-content-3">Drop a PDF here or click to browse</p>
        <p className="mt-1 text-xs text-content-3">PDF only · Maximum 20 MB</p>
        <Input aria-label="PDF file" disabled={isUploading} ref={inputRef} type="file" accept=".pdf,application/pdf" onChange={onInputChange} className="hidden" />
      </div>
      <label className="mt-4 flex items-center gap-2 text-xs text-content-3">
        <Input type="checkbox" checked={simulateFailure} onChange={(event) => setSimulateFailure(event.target.checked)} className="rounded border-line-1 text-content-2 focus:ring-accent" />
        Simulate extraction failure (for testing retry)
      </label>
      {error && <p className="mt-3 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
