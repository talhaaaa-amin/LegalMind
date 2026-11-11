import { Tabs } from '../components/ui/Tabs';
import { Skeleton, Spinner } from '../components/ui/Display';
import { Modal } from '../components/ui/Modal';
import { Button, Input, Textarea } from '../components/ui/Controls';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Archive,
  ArrowLeft,
  Edit3,
  FileText,
  RefreshCw,
  RotateCcw,
  Save,
  TriangleAlert,
} from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { DocumentStatusBadge } from '../components/DocumentStatusBadge';
import { DocumentUpload, simulateDocumentLifecycle } from '../components/DocumentUpload';
import { AskDocumentsPanel } from '../components/AskDocumentsPanel';
import { SourceViewer } from '../components/SourceViewer';
import type { Case, CaseDocument, QuestionResponse, SavedAnswer } from '../types/contracts';

type WorkspaceTab = 'documents' | 'ask' | 'saved';

export function CaseDetailPage() {
  const { caseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab: WorkspaceTab = requestedTab === 'ask' || requestedTab === 'saved' ? requestedTab : 'documents';
  const [caseItem, setCaseItem] = useState<Case>();
  const [documents, setDocuments] = useState<CaseDocument[]>([]);
  const [responses, setResponses] = useState<QuestionResponse[]>([]);
  const [savedAnswers, setSavedAnswers] = useState<SavedAnswer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ title: '', description: '' });
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [sourceDocumentId, setSourceDocumentId] = useState(searchParams.get('doc') ?? '');
  const [sourcePage, setSourcePage] = useState(Number(searchParams.get('page')) || 1);

  const loadWorkspace = () => {
    if (!caseId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    void Promise.all([
      apiClient.getCase(caseId),
      apiClient.listDocuments(caseId),
      apiClient.listResponses(caseId),
      apiClient.listSavedAnswers(caseId),
    ]).then(([loadedCase, loadedDocuments, loadedResponses, loadedSavedAnswers]) => {
      setCaseItem(loadedCase);
      setDocuments(loadedDocuments);
      setResponses(loadedResponses);
      setSavedAnswers(loadedSavedAnswers);
    }).finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadWorkspace();
  }, [caseId]);

  useEffect(() => {
    if (activeTab !== 'saved' || !caseId) return;
    void apiClient.listSavedAnswers(caseId).then(setSavedAnswers);
  }, [activeTab, caseId]);

  const setTab = (tab: WorkspaceTab) => {
    setSearchParams(tab === 'documents' ? {} : { tab });
  };

  const openSource = (documentId: string, pageNumber = 1) => {
    setSourceDocumentId(documentId);
    setSourcePage(pageNumber);
    setSearchParams({ tab: activeTab, doc: documentId, page: String(pageNumber) });
  };

  const updateDocument = (updatedDocument: CaseDocument) => {
    setDocuments((current) => current.some((item) => item.id === updatedDocument.id)
      ? current.map((item) => item.id === updatedDocument.id ? updatedDocument : item)
      : [...current, updatedDocument]);
  };

  const retryDocument = (document: CaseDocument) => {
    void apiClient.retryDocumentJob(document.id)
      .then((queuedDocument) => {
        updateDocument(queuedDocument);
        return simulateDocumentLifecycle(queuedDocument, updateDocument);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to retry document processing.'));
  };

  const deleteDocument = (document: CaseDocument) => {
    if (!window.confirm(`Delete ${document.originalName}? Its citations will remain visible but unavailable.`)) return;
    void apiClient.deleteDocument(document.id).then(() => {
      setDocuments((current) => current.filter((item) => item.id !== document.id));
      if (sourceDocumentId === document.id) {
        setSourceDocumentId('');
        setSearchParams({ tab: activeTab });
      }
    }).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to delete document.'));
  };

  const openEdit = () => {
    if (!caseItem) return;
    setForm({ title: caseItem.title, description: caseItem.description });
    setError('');
    setIsEditing(true);
  };

  const handleEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!caseItem) return;
    setIsSaving(true);
    setError('');
    void apiClient.updateCase(caseItem.id, form)
      .then((updatedCase) => {
        setCaseItem(updatedCase);
        setIsEditing(false);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to save case.'))
      .finally(() => setIsSaving(false));
  };

  const toggleArchived = () => {
    if (!caseItem) return;
    void apiClient.setCaseArchived(caseItem.id, !caseItem.archived).then(setCaseItem);
  };

  if (isLoading) {
    return <div className="space-y-4"><Spinner label="Loading workspace" /><Skeleton /><Skeleton className="h-48" /></div>;
  }

  if (!caseItem) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-line-1 bg-surface-1 p-10 text-center shadow-sm">
        <TriangleAlert className="mx-auto text-warning" size={30} />
        <h1 className="mt-4 font-semibold tracking-tight text-3xl text-content-1">Case Inaccessible or Not Found</h1>
        <p className="mt-3 text-sm leading-6 text-content-3">This matter does not exist or you do not have permission to access it.</p>
        <Link to="/cases" className="mt-6 inline-flex rounded-lg bg-surface-3 px-4 py-2.5 text-sm font-semibold text-content-1 hover:bg-surface-3">Back to cases</Link>
      </div>
    );
  }

  const tabs: { id: WorkspaceTab; label: string }[] = [
    { id: 'documents', label: 'Documents' },
    { id: 'ask', label: 'Ask Documents' },
    { id: 'saved', label: 'Saved Answers' },
  ];

  return (
    <section>
      <Link to="/cases" className="inline-flex items-center gap-2 text-sm font-medium text-content-3 hover:text-content-2">
        <ArrowLeft size={16} /> All cases
      </Link>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-5">
        <div>
          <div className="flex items-center gap-3">
            <p className="text-sm font-semibold text-content-2">Case workspace</p>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${caseItem.archived ? 'bg-surface-2 text-content-3' : 'bg-surface-2 text-success'}`}>
              {caseItem.archived ? 'Archived' : 'Active'}
            </span>
          </div>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-content-1">{caseItem.title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-content-3">{caseItem.description || 'No description provided.'}</p>
        </div>
        <div className="flex gap-2">
          <Button type="submit" onClick={openEdit} className="flex items-center gap-2 rounded-lg border border-line-1 bg-surface-1 px-3 py-2.5 text-sm font-semibold text-content-3 hover:border-line-2 hover:text-content-2"><Edit3 size={15} /> Edit Matter</Button>
          <Button type="submit" onClick={toggleArchived} className="flex items-center gap-2 rounded-lg border border-line-1 bg-surface-1 px-3 py-2.5 text-sm font-semibold text-content-3 hover:border-line-2 hover:text-content-2">
            {caseItem.archived ? <RotateCcw size={15} /> : <Archive size={15} />} {caseItem.archived ? 'Restore' : 'Archive'}
          </Button>
        </div>
      </div>

      <div className="mt-9 border-b border-line-1">
        <Tabs aria-label="Case workspace tabs" selected={activeTab}
          onChange={id => setTab(id as WorkspaceTab)}
          items={tabs.map(tab => ({ ...tab, panelId: `case-${tab.id}` }))} />
      </div>

      <div className="mt-6" role="tabpanel" tabIndex={0} id={`case-${activeTab}`} aria-labelledby={`case-${activeTab}-tab`}>
        {activeTab === 'documents' && (
          <div className="rounded-xl border border-line-1 bg-surface-1 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-content-1">Documents</h2>
              <span className="text-xs text-content-3">{documents.length} files</span>
            </div>
            <div className="mt-5">
              <DocumentUpload caseId={caseItem.id} onUploaded={updateDocument} />
            </div>
            <div className="mt-5 divide-y divide-line-1">
              {documents.map((document) => (
                <div key={document.id} className="document-row grid items-center gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-content-3"><FileText size={17} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-content-3">{document.originalName}</p>
                    <p className="mt-1 text-xs text-content-3">{document.pageCount} pages · Version {document.activeVersion}</p>
                  </div>
                  <div className="document-actions flex flex-wrap items-center gap-2">
                    <DocumentStatusBadge document={document} />
                    {document.status === 'failed' && <Button type="submit" onClick={() => retryDocument(document)} className="flex items-center gap-1 text-xs font-semibold text-content-2 hover:underline"><RefreshCw size={13} /> Retry</Button>}
                    {document.status !== 'deleting' && <Button type="submit" onClick={() => openSource(document.id, 1)} className="text-xs font-semibold text-content-3 hover:text-content-2">View Source</Button>}
                    <Button type="submit" onClick={() => deleteDocument(document)} className="text-xs font-semibold text-danger hover:underline">Delete</Button>
                  </div>
                </div>
              ))}
            </div>
            {error && <p className="mt-4 text-sm text-danger">{error}</p>}
          </div>
        )}

        {activeTab === 'ask' && (
          <AskDocumentsPanel
            caseItem={caseItem}
            documents={documents}
            initialResponses={responses}
            onOpenSource={openSource}
          />
        )}

        {activeTab === 'saved' && (
          <div className="rounded-xl border border-line-1 bg-surface-1 p-6 shadow-sm">
            <h2 className="font-semibold text-content-1">Saved answers</h2>
            {savedAnswers.length === 0 ? <p className="mt-5 text-sm text-content-3">Saved answers from your research will appear here.</p> : (
              <div className="mt-5 space-y-4">
                {savedAnswers.map((answer) => (
                  <div key={answer.id} className="rounded-lg bg-surface-2 p-4">
                    <p className="text-sm font-medium leading-5 text-content-3">{answer.question}</p>
                    <p className="mt-2 text-sm leading-6 text-content-3">{answer.answer}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {answer.citations.map((citation) => citation.isAvailable ? (
                        <Button type="submit" key={citation.sourceId} onClick={() => openSource(citation.documentId, citation.physicalPage)} className="rounded-md bg-surface-3 px-2 py-1 text-[11px] font-semibold text-content-2 hover:bg-surface-3">
                          [{citation.sourceId}] {citation.documentName} · p. {citation.physicalPage}
                        </Button>
                      ) : (
                        <span key={citation.sourceId} className="rounded-md bg-surface-2 px-2 py-1 text-[11px] font-semibold text-content-3">
                          [{citation.sourceId}] Source unavailable
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {isEditing && (
        <Modal heading="Update case details" onClose={() => setIsEditing(false)}>
            <form onSubmit={handleEdit} className="mt-6 space-y-4">
              <label className="block text-sm font-medium text-content-3">Title
                <Input aria-label="Title" aria-describedby={error ? "case-form-error" : undefined} required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-2 w-full rounded-lg border border-line-1 px-3 py-2.5 outline-none focus:border-line-2 focus:ring-2 focus:ring-accent" />
              </label>
              <label className="block text-sm font-medium text-content-3">Description
                <Textarea aria-label="Description" aria-describedby={error ? "case-form-error" : undefined} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={4} className="mt-2 w-full resize-none rounded-lg border border-line-1 px-3 py-2.5 outline-none focus:border-line-2 focus:ring-2 focus:ring-accent" />
              </label>
              {error && <p id="case-form-error" role="alert" className="text-sm text-danger">{error}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" onClick={() => setIsEditing(false)} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-content-3 hover:bg-surface-2">Cancel</Button>
                <Button variant="primary" type="submit" disabled={isSaving} className="flex items-center gap-2 rounded-lg bg-surface-3 px-4 py-2.5 text-sm font-semibold text-content-1 hover:bg-surface-3 disabled:opacity-50"><Save size={15} /> {isSaving ? 'Saving...' : 'Save changes'}</Button>
              </div>
            </form>
        </Modal>
      )}
      {sourceDocumentId && (
        <SourceViewer
          documentId={sourceDocumentId}
          pageNumber={sourcePage}
          onPageChange={(pageNumber) => {
            setSourcePage(pageNumber);
            setSearchParams({ tab: activeTab, doc: sourceDocumentId, page: String(pageNumber) });
          }}
          onClose={() => {
            setSourceDocumentId('');
            setSearchParams({ tab: activeTab });
          }}
        />
      )}
    </section>
  );
}
