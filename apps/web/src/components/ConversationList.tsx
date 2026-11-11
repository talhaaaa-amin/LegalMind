import { Button } from './ui/Controls';
import { MessageSquarePlus } from 'lucide-react';
import type { QuestionResponse } from '../types/contracts';

interface ConversationListProps {
  responses: QuestionResponse[];
  selectedId?: string;
  onSelect: (response: QuestionResponse) => void;
  onFollowUp: () => void;
}

export function ConversationList({ responses, selectedId, onSelect, onFollowUp }: ConversationListProps) {
  return (
    <aside className="rounded-xl border border-line-1 bg-surface-1 p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-content-1">Conversation history</h2>
        <Button type="submit" onClick={onFollowUp} className="flex items-center gap-1 text-xs font-semibold text-content-2 hover:underline">
          <MessageSquarePlus size={14} /> Follow up
        </Button>
      </div>
      <div className="mt-4 space-y-1">
        {responses.length === 0 && <p className="py-4 text-xs leading-5 text-content-3">Questions asked in this case will appear here.</p>}
        {responses.map((response) => (
          <Button type="button"
            key={response.id}
            onClick={() => onSelect(response)}
            className={`flex-col items-start w-full rounded-lg px-3 py-2.5 text-left text-xs leading-5 transition ${selectedId === response.id ? 'bg-surface-3 font-semibold text-content-2' : 'text-content-3 hover:bg-surface-2'}`}
          >
            <span className="line-clamp-2">{response.question}</span>
            <span className="mt-1 block text-[10px] font-normal text-content-3">{new Date(response.createdAt).toLocaleString()}</span>
          </Button>
        ))}
      </div>
    </aside>
  );
}
