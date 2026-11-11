import { EmptyState } from '../components/ui/Display';
import { Modal } from '../components/ui/Modal';
import { Button, Input, Textarea } from '../components/ui/Controls';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Archive,
  ArrowRight,
  BriefcaseBusiness,
  Clock3,
  Edit3,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import type { Case, CaseDocument } from '../types/contracts';

type CaseForm = { title: string; description: string };

export function CasesPage() {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'grid' | 'list'>(() => {
    try { return localStorage.getItem('legalmind.cases.view') === 'list' ? 'list' : 'grid'; } catch { return 'grid'; }
  });
  useEffect(() => { try { localStorage.setItem('legalmind.cases.view', view); } catch { /* View remains usable. */ } }, [view]);
  const [cases, setCases] = useState<Case[]>([]);
  const [documents, setDocuments] = useState<CaseDocument[]>([]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editingCase, setEditingCase] = useState<Case>();
  const [form, setForm] = useState<CaseForm>({ title: '', description: '' });
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadCases = () => {
    void Promise.all([
      apiClient.listCases(includeArchived),
      apiClient.listDocuments(),
    ]).then(([loadedCases, loadedDocuments]) => {
      setCases(loadedCases);
      setDocuments(loadedDocuments);
    });
  };

  useEffect(() => {
    loadCases();
  }, [includeArchived]);

  const openCreate = () => {
    setEditingCase(undefined);
    setForm({ title: '', description: '' });
    setError('');
    setFormMode('create');
  };

  const openEdit = (caseItem: Case) => {
    setEditingCase(caseItem);
    setForm({ title: caseItem.title, description: caseItem.description });
    setError('');
    setFormMode('edit');
  };

  const closeForm = () => {
    if (!isSaving) setFormMode(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    const request = formMode === 'create'
      ? apiClient.createCase(form)
      : editingCase
        ? apiClient.updateCase(editingCase.id, form)
        : Promise.reject(new Error('No case selected for editing.'));
    void request
      .then(() => {
        setFormMode(null);
        loadCases();
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to save case.'))
      .finally(() => setIsSaving(false));
  };

  const toggleArchived = (caseItem: Case) => {
    void apiClient.setCaseArchived(caseItem.id, !caseItem.archived).then(loadCases);
  };

  const visibleCases = cases.filter(item => [item.title, item.description].some(value => value.toLowerCase().includes(query.toLowerCase())));

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-content-2">Your matters</p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-content-1">Cases</h1>
          <p className="mt-2 text-sm text-content-3">Manage matter context and the documents powering your answers.</p>
        </div>
        <Button variant="primary" type="button" onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-surface-3 px-4 py-2.5 text-sm font-semibold text-content-1 shadow-sm transition hover:bg-surface-3">
          <Plus size={17} /> New case
        </Button>
      </div>

      <div className="mt-8 flex gap-1 rounded-lg bg-surface-2 p-1 text-sm font-medium">
        {[false, true].map((archived) => (
          <Button type="button"
            key={String(archived)}
            aria-pressed={includeArchived === archived}
            onClick={() => setIncludeArchived(archived)}
            className={`rounded-md px-4 py-2 transition ${includeArchived === archived ? 'bg-surface-1 text-content-1 shadow-sm' : 'text-content-3 hover:text-content-3'}`}
          >
            {archived ? 'Archived Cases' : 'Active Cases'}
          </Button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <label className="flex-1 min-w-0"><span className="sr-only">Search cases</span><Input type="search" placeholder="Search cases" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <Button aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Grid</Button>
        <Button aria-pressed={view === 'list'} onClick={() => setView('list')}>List</Button>
      </div>
      <div className={`mt-5 grid gap-5 case-grid ${view === 'grid' ? 'md:grid-cols-2' : ''}`}>
        {visibleCases.map((item) => {
          const caseDocuments = documents.filter((document) => document.caseId === item.id);
          const readyCount = caseDocuments.filter((document) => document.status === 'ready').length;
          return (
            <div key={item.id} className="rounded-xl border border-line-1 bg-surface-1 p-6 shadow-sm transition hover:border-line-2 hover:shadow-md">
              <div className="flex items-start justify-between">
                <Link aria-label={`Open ${item.title}`} to={`/cases/${item.id}`} className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-3 text-content-2">
                  <BriefcaseBusiness size={19} />
                </Link>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${item.archived ? 'bg-surface-2 text-content-3' : 'bg-surface-2 text-success'}`}>
                  {item.archived ? 'Archived' : 'Active'}
                </span>
              </div>
              <Link to={`/cases/${item.id}`} className="group block">
                <div className="mt-6 flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-content-1 group-hover:text-content-2">{item.title}</h2>
                  <ArrowRight size={18} className="shrink-0 text-content-3 transition group-hover:text-content-2" />
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-content-3">{item.description || 'No description provided.'}</p>
              </Link>
              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-line-1 pt-4 text-xs text-content-3">
                <span>{caseDocuments.length} documents</span>
                <span>{readyCount} indexed</span>
                <span className="ml-auto flex items-center gap-1"><Clock3 size={13} /> {new Date(item.updatedAt).toLocaleDateString()}</span>
              </div>
              <div className="mt-4 flex gap-2">
                <Button type="submit" onClick={() => openEdit(item)} className="flex items-center gap-1.5 rounded-md border border-line-1 px-2.5 py-1.5 text-xs font-medium text-content-3 hover:border-line-2 hover:text-content-2">
                  <Edit3 size={13} /> Edit
                </Button>
                <Button type="submit" onClick={() => toggleArchived(item)} className="flex items-center gap-1.5 rounded-md border border-line-1 px-2.5 py-1.5 text-xs font-medium text-content-3 hover:border-line-2 hover:text-content-2">
                  {item.archived ? <RotateCcw size={13} /> : <Archive size={13} />}
                  {item.archived ? 'Restore' : 'Archive'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      {visibleCases.length === 0 && (
        <EmptyState className="mt-5" heading={query ? 'No matching cases' : includeArchived ? 'No archived cases' : 'No active cases yet'} action={<Button onClick={openCreate}>Create a case</Button>} />
      )}

      {formMode && (
        <Modal heading={formMode === 'create' ? 'Create a case' : 'Update case details'} onClose={closeForm}>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block text-sm font-medium text-content-3">Title
                <Input aria-label="Title" aria-describedby={error ? "case-form-error" : undefined} required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-2 w-full rounded-lg border border-line-1 px-3 py-2.5 outline-none focus:border-line-2 focus:ring-2 focus:ring-accent" placeholder="Case title" />
              </label>
              <label className="block text-sm font-medium text-content-3">Description
                <Textarea aria-label="Description" aria-describedby={error ? "case-form-error" : undefined} required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={4} className="mt-2 w-full resize-none rounded-lg border border-line-1 px-3 py-2.5 outline-none focus:border-line-2 focus:ring-2 focus:ring-accent" placeholder="What is this matter about?" />
              </label>
              {error && <p id="case-form-error" role="alert" className="text-sm text-danger">{error}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" onClick={closeForm} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-content-3 hover:bg-surface-2">Cancel</Button>
                <Button variant="primary" type="submit" disabled={isSaving} className="rounded-lg bg-surface-3 px-4 py-2.5 text-sm font-semibold text-content-1 hover:bg-surface-3 disabled:opacity-50">{isSaving ? 'Saving...' : 'Save case'}</Button>
              </div>
            </form>
        </Modal>
      )}
    </section>
  );
}
