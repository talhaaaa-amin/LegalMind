import { CitationChip } from './ui/Display';
import { useToast } from './ui/Toast';
import { Button, Textarea, Select } from './ui/Controls';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Bookmark, CheckCircle2, FileSearch, Info, RotateCcw, Send, ShieldAlert } from 'lucide-react';
import { apiClient } from '../api/client';
import { ConversationList } from './ConversationList';
import type { AnswerStatus, Case, CaseDocument, Citation, QuestionResponse, SavedAnswer } from '../types/contracts';

type Simulation = 'auto' | AnswerStatus;

interface AskDocumentsPanelProps {
  caseItem: Case;
  documents: CaseDocument[];
  initialResponses: QuestionResponse[];
  onOpenSource: (documentId: string, pageNumber: number) => void;
}

const simulationOptions: { value: Simulation; label: string }[] = [
  { value: 'auto', label: 'Auto (based on question & docs)' },
  { value: 'partial', label: 'Force Partial Answer' },
  { value: 'insufficient_evidence', label: 'Force Insufficient Evidence' },
  { value: 'error', label: 'Force Service Error' },
];

function statusLabel(status: AnswerStatus) {
  return status === 'insufficient_evidence' ? 'Insufficient evidence' : status === 'error' ? 'Generation error' : status === 'answered' ? 'Answered' : 'Partial answer';
}

function AnswerText({ answer, citations, onOpenSource }: { answer: string; citations: Citation[]; onOpenSource: AskDocumentsPanelProps['onOpenSource'] }) {
  return (
    <p className="text-sm leading-7 text-content-3">
      {answer.split(/(\[S\d+\])/g).map((part, index) => {
        const citation = citations.find((item) => item.sourceId === part.slice(1, -1));
        if (!citation) return <span key={`${part}-${index}`}>{part}</span>;
        return <CitationChip key={`${part}-${index}`} citation={citation} onOpenSource={onOpenSource}>{part}</CitationChip>;
      })}
    </p>
  );
}

export function AskDocumentsPanel({ caseItem, documents, initialResponses, onOpenSource }: AskDocumentsPanelProps) {
  const notify = useToast();
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const readyDocuments = useMemo(() => documents.filter((document) => document.status === 'ready' && !document.deletedAt), [documents]);
  const unavailableDocuments = documents.filter((document) => document.status === 'indexing' || document.status === 'failed');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [question, setQuestion] = useState('');
  useEffect(() => {
    const composer = composerRef.current;
    if (composer) {
      composer.style.height = 'auto';
      composer.style.height = Math.min(composer.scrollHeight, 280) + 'px';
    }
  }, [question]);
  const [simulation, setSimulation] = useState<Simulation>('auto');
  const [responses, setResponses] = useState(initialResponses);
  const [latestResponse, setLatestResponse] = useState<QuestionResponse>();
  const [serviceError, setServiceError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastQuestion, setLastQuestion] = useState('');
  const [selectedResponseId, setSelectedResponseId] = useState<string>();
  const [savedResponseIds, setSavedResponseIds] = useState<string[]>([]);
  const [saveError, setSaveError] = useState('');
  const requestSequence = useRef(0);

  useEffect(() => {
    setSelectedIds(readyDocuments.map((document) => document.id));
  }, [readyDocuments.map((document) => document.id).join(',')]);

  const ask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitQuestion(question);
  };

  const submitQuestion = (submittedQuestion: string) => {
    const requestId = requestSequence.current + 1;
    requestSequence.current = requestId;
    setIsSubmitting(true);
    setServiceError('');
    setLastQuestion(submittedQuestion);
    void apiClient.askQuestion(caseItem.id, {
      question: submittedQuestion,
      documentIds: selectedIds,
      simulateOutcome: simulation === 'auto' ? undefined : simulation,
    }).then((response) => {
      if (requestId !== requestSequence.current) return;
      setResponses((current) => [response, ...current]);
      setLatestResponse(response);
      setSelectedResponseId(response.id);
      setLastQuestion(submittedQuestion);
      setQuestion('');
    }).catch((reason: unknown) => {
      if (requestId !== requestSequence.current) return;
      setServiceError(reason instanceof Error ? reason.message : 'The RAG service could not answer this question.');
    }).finally(() => {
      if (requestId === requestSequence.current) setIsSubmitting(false);
    });
  };

  const retry = () => {
    if (lastQuestion) submitQuestion(lastQuestion);
  };

  const toggleDocument = (documentId: string) => {
    setSelectedIds((current) => current.includes(documentId) ? current.filter((id) => id !== documentId) : [...current, documentId]);
  };

  const displayResponse = latestResponse ?? responses[0];

  const saveResponse = async (response: QuestionResponse) => {
    setSaveError('');
    try {
      const lawyer = await apiClient.getCurrentLawyer();
      if (!lawyer) throw new Error('Sign in to save an answer.');
      const saved: SavedAnswer = {
        id: `saved-${Date.now()}`,
        caseId: response.caseId,
        ownerId: lawyer.id,
        question: response.question,
        answer: response.answer,
        citations: response.citations,
        createdAt: new Date().toISOString(),
      };
      await apiClient.saveAnswer(saved);
      notify("Answer saved");
      setSavedResponseIds((current) => [...current, response.id]);
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : 'Unable to save answer.');
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
      <ConversationList
        responses={responses}
        selectedId={selectedResponseId ?? displayResponse?.id}
        onSelect={(response) => {
          setLatestResponse(response);
          setSelectedResponseId(response.id);
          setServiceError('');
        }}
        onFollowUp={() => {
          setLatestResponse(undefined);
          setSelectedResponseId(undefined);
          setQuestion('');
        }}
      />
      <div className="space-y-5">
      <div className="rounded-xl border border-line-1 bg-surface-1 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2"><FileSearch size={17} className="text-content-2" /><span className="text-sm font-semibold text-content-1">Search scope</span><span className="rounded-full bg-surface-3 px-2.5 py-1 text-xs font-semibold text-content-2">{caseItem.title}</span></div>
          <span className="text-xs text-content-3">{selectedIds.length} of {readyDocuments.length} ready sources selected</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {readyDocuments.map((document) => (
            <Button type="submit" key={document.id} aria-pressed={selectedIds.includes(document.id)} onClick={() => toggleDocument(document.id)} className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${selectedIds.includes(document.id) ? 'border-line-2 bg-surface-3 text-content-2' : 'border-line-1 text-content-3'}`}>
              {selectedIds.includes(document.id) ? '✓ ' : ''}{document.originalName}
            </Button>
          ))}
          {!readyDocuments.length && <span className="text-xs text-content-3">No ready documents are available for search.</span>}
        </div>
        {unavailableDocuments.length > 0 && <p className="mt-4 flex items-center gap-2 text-xs text-content-3"><Info size={14} className="text-warning" /> {unavailableDocuments.length} document{unavailableDocuments.length === 1 ? '' : 's'} still indexing or failed; excluded from search scope.</p>}
      </div>

      <div className="rounded-xl border border-line-1 bg-surface-1 p-5 shadow-sm">

        <form onSubmit={ask} className="mt-4">
          <label htmlFor="document-question" className="mb-2 block text-sm font-semibold">Your question</label>
          <Textarea id="document-question" ref={composerRef} required value={question} onChange={(event) => setQuestion(event.target.value)} rows={4} placeholder="Ask a question about the documents in this case..." className="w-full resize-none rounded-lg border border-line-1 px-4 py-3 text-sm outline-none focus:border-line-2 focus:ring-2 focus:ring-accent" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-content-3">Developer test outcome
              <Select aria-label="Developer test outcome" value={simulation} onChange={(event) => setSimulation(event.target.value as Simulation)} className="rounded-md border border-line-1 bg-surface-1 px-2 py-1.5 text-xs outline-none focus:border-line-2">
                {simulationOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Select>
            </label>
            <Button variant="primary" type="submit" disabled={isSubmitting || !selectedIds.length} className="flex items-center gap-2 rounded-lg bg-surface-3 px-4 py-2.5 text-sm font-semibold text-content-1 hover:bg-surface-3 disabled:opacity-50"><Send size={15} /> {isSubmitting ? 'Searching...' : 'Ask Documents'}</Button>
          </div>
        </form>
      </div>

      {serviceError && <div className="flex items-center justify-between rounded-xl border border-line-1 bg-surface-2 p-4 text-sm text-danger"><span className="flex items-center gap-2"><AlertCircle size={17} /> {serviceError}</span><Button type="submit" onClick={retry} className="flex items-center gap-1 font-semibold hover:underline"><RotateCcw size={14} /> Retry Question</Button></div>}

      {displayResponse && !serviceError && (
        <div className="answer-enter rounded-xl border border-line-1 bg-surface-1 p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
            {displayResponse.status === 'answered' ? <CheckCircle2 size={17} className="text-success" /> : displayResponse.status === 'partial' ? <Info size={17} className="text-warning" /> : <ShieldAlert size={17} className="text-content-3" />}
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${displayResponse.status === 'answered' ? 'bg-surface-2 text-success' : displayResponse.status === 'partial' ? 'bg-surface-2 text-warning' : displayResponse.status === 'error' ? 'bg-surface-2 text-danger' : 'bg-surface-2 text-content-3'}`}>{statusLabel(displayResponse.status)}</span>
            </div>
            <Button type="submit" disabled={savedResponseIds.includes(displayResponse.id)} onClick={() => void saveResponse(displayResponse)} className="flex items-center gap-1.5 rounded-lg border border-line-1 px-2.5 py-1.5 text-xs font-semibold text-content-3 hover:border-line-2 hover:text-content-2 disabled:opacity-60">
              <Bookmark size={14} className={savedResponseIds.includes(displayResponse.id) ? 'fill-current text-content-2' : ''} /> {savedResponseIds.includes(displayResponse.id) ? 'Saved' : 'Save Answer'}
            </Button>
          </div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-content-3">{displayResponse.question}</p>
          {displayResponse.status === 'insufficient_evidence' && <div className="mt-4 rounded-lg bg-surface-2 p-4 text-sm text-content-3">LegalMind abstained because the selected sources do not contain enough directly relevant evidence.</div>}
          {displayResponse.status === 'error' && <div className="mt-4 rounded-lg border border-line-1 bg-surface-2 p-4 text-sm text-danger">Qwen could not produce a validated answer. The matching passages below remain available.</div>}
          <div className="mt-4"><AnswerText answer={displayResponse.answer} citations={displayResponse.citations} onOpenSource={onOpenSource} /></div>
          {displayResponse.limitations && <div className="mt-4 rounded-lg border border-line-1 bg-surface-2 p-3 text-xs leading-5 text-warning"><strong>Limitation:</strong> {displayResponse.limitations}</div>}
          {displayResponse.matches && displayResponse.matches.length > 0 && <div className="mt-6 border-t border-line-1 pt-5"><h3 className="text-xs font-bold uppercase tracking-wider text-content-3">Matching passages</h3><div className="mt-3 space-y-3">{displayResponse.matches.map((match) => <Button type="submit" key={`${match.documentId}-${match.chunkId}`} disabled={!match.isAvailable} onClick={() => match.isAvailable && onOpenSource(match.documentId, match.physicalPage)} className="block w-full rounded-lg border border-line-1 bg-surface-1 p-4 text-left shadow-sm transition hover:border-line-2 hover:bg-surface-3 disabled:cursor-not-allowed disabled:opacity-60"><div className="flex items-center justify-between gap-3"><span className="text-xs font-bold text-content-2">{match.documentName}</span><span className="text-[11px] text-content-3">Score {match.score.toFixed(3)} · Page {match.physicalPage}</span></div><p className="mt-2 text-xs leading-5 text-content-3">“{match.excerpt}”</p><span className="mt-2 inline-block text-[11px] font-semibold text-content-3">{match.isAvailable ? 'Open source page' : 'Source unavailable'}</span></Button>)}</div></div>}
          {displayResponse.citations.length > 0 && <div className="mt-6 border-t border-line-1 pt-5"><h3 className="text-xs font-bold uppercase tracking-wider text-content-3">Supporting evidence & citations</h3><div className="mt-3 space-y-3">{displayResponse.citations.map((citation) => <Button type="submit" key={citation.sourceId} disabled={!citation.isAvailable} onClick={() => citation.isAvailable && onOpenSource(citation.documentId, citation.physicalPage)} className={`block w-full rounded-lg p-4 text-left ${citation.isAvailable ? 'bg-surface-2 hover:bg-surface-3' : 'bg-surface-2 opacity-70'}`}><div className="flex items-center justify-between gap-3"><span className="text-xs font-bold text-content-2">[{citation.sourceId}] {citation.documentName}</span><span className="text-[11px] text-content-3">Version {citation.version} · Page {citation.physicalPage}</span></div><p className="mt-2 text-xs leading-5 text-content-3">“{citation.excerpt}”</p><span className="mt-2 inline-block text-[11px] font-semibold text-content-3">{citation.isAvailable ? 'View source' : 'Source unavailable'}</span></Button>)}</div></div>}
        </div>
      )}
      {saveError && <p className="text-xs text-danger">{saveError}</p>}
      </div>
    </div>
  );
}
