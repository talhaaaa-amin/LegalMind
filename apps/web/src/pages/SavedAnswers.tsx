import { Skeleton, Spinner } from '../components/ui/Display';
import { Button, Input } from '../components/ui/Controls';
import { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, ExternalLink, TriangleAlert } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import { SourceViewer } from '../components/SourceViewer';
import type { Case, SavedAnswer } from '../types/contracts';

export function SavedAnswers() {
  const [query, setQuery] = useState('');
  const { caseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [caseItem, setCaseItem] = useState<Case>();
  const [answers, setAnswers] = useState<SavedAnswer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const sourceDocumentId = searchParams.get('doc') ?? '';
  const sourcePage = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    if (!caseId) {
      setIsLoading(false);
      return;
    }
    void Promise.all([apiClient.getCase(caseId), apiClient.listSavedAnswers(caseId)])
      .then(([loadedCase, loadedAnswers]) => {
        setCaseItem(loadedCase);
        setAnswers(loadedAnswers);
      })
      .finally(() => setIsLoading(false));
  }, [caseId]);

  if (isLoading) return <div className="space-y-4"><Spinner label="Loading workspace" /><Skeleton /><Skeleton className="h-48" /></div>;
  if (!caseItem || !caseId) {
    return <div className="mx-auto max-w-lg rounded-2xl border border-line-1 bg-surface-1 p-10 text-center shadow-sm"><TriangleAlert className="mx-auto text-warning" size={30} /><h1 className="mt-4 font-semibold tracking-tight text-3xl text-content-1">Case Inaccessible or Not Found</h1><Link to="/cases" className="mt-6 inline-flex rounded-lg bg-surface-3 px-4 py-2.5 text-sm font-semibold text-content-1">Back to cases</Link></div>;
  }

  const filteredAnswers = answers.filter(answer => [answer.question, answer.answer].some(value => value.toLowerCase().includes(query.toLowerCase())));

  return (
    <section>
      <Link to={`/cases/${caseId}?tab=saved`} className="inline-flex items-center gap-2 text-sm font-medium text-content-3 hover:text-content-2"><ArrowLeft size={16} /> Back to case workspace</Link>
      <div className="mt-6"><p className="text-sm font-semibold text-content-2">Case workspace</p><h1 className="mt-2 font-semibold tracking-tight text-4xl text-content-1">Saved Answers</h1><p className="mt-2 text-sm text-content-3">{caseItem.title}</p></div>
      <label className="mt-6 block"><span className="sr-only">Search saved answers</span><Input type="search" placeholder="Search saved answers" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <div className="mt-8 space-y-4">
        {filteredAnswers.length === 0 && <div className="rounded-xl border border-dashed border-line-1 bg-surface-1 p-10 text-center text-sm text-content-3">{query ? "No saved answers match your search." : "Saved answers for this case will appear here."}</div>}
        {filteredAnswers.map((answer) => (
          <article key={answer.id} className="rounded-xl border border-line-1 bg-surface-1 p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-content-2">Saved question</p><h2 className="mt-2 text-base font-semibold text-content-1">{answer.question}</h2></div><Bookmark size={18} className="fill-current text-content-2" /></div>
            <p className="mt-4 text-sm leading-7 text-content-3">{answer.answer}</p>
            <p className="mt-4 text-xs text-content-3">{new Date(answer.createdAt).toLocaleString()}</p>
            {answer.citations.length > 0 && <div className="mt-5 border-t border-line-1 pt-4"><h3 className="text-xs font-bold uppercase tracking-wider text-content-3">Cited sources</h3><div className="mt-3 space-y-2">{answer.citations.map((citation) => <Button type="submit" key={citation.sourceId} disabled={!citation.isAvailable} onClick={() => citation.isAvailable && setSearchParams({ doc: citation.documentId, page: String(citation.physicalPage) })} className={`flex w-full items-center justify-between rounded-lg p-3 text-left text-xs ${citation.isAvailable ? 'bg-surface-2 hover:bg-surface-3' : 'bg-surface-2 text-danger'}`}><span><strong className="text-content-2">[{citation.sourceId}]</strong> {citation.documentName}<span className="ml-2 text-content-3">Page {citation.physicalPage}</span></span><span className="flex items-center gap-1 font-semibold">{citation.isAvailable ? <><ExternalLink size={13} /> View source</> : 'Source unavailable'}</span></Button>)}</div></div>}
          </article>
        ))}
      </div>
      {sourceDocumentId && <SourceViewer documentId={sourceDocumentId} pageNumber={sourcePage} onPageChange={(page) => setSearchParams({ doc: sourceDocumentId, page: String(page) })} onClose={() => setSearchParams({})} />}
    </section>
  );
}
