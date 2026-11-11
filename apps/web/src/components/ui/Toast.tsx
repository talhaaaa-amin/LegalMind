import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Controls';

export interface ToastProps { message: string; onDismiss: () => void }
export function Toast({ message, onDismiss }: ToastProps) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(onDismiss, 6000);
    return () => window.clearTimeout(timer);
  }, [paused, onDismiss]);
  return <div className="ui-toast" data-paused={paused} onFocus={() => setPaused(true)}
    onBlur={event => setPaused(event.currentTarget.matches(':hover'))}
    onMouseEnter={() => setPaused(true)} onMouseLeave={event => setPaused(event.currentTarget.matches(':focus-within'))}>
    <span>{message}</span><IconButton aria-label="Dismiss message" onClick={onDismiss}><X size={16} /></IconButton>
  </div>;
}

const ToastContext = createContext<((message: string) => void) | undefined>(undefined);
export function ToastProvider({ children }: { children: ReactNode }) {
  const sequence = useRef(0);
  const [queue, setQueue] = useState<{ id: number; message: string }[]>([]);
  const notify = useCallback((message: string) => {
    const entry = { id: ++sequence.current, message };
    setQueue(current => [...current, entry]);
  }, []);
  const dismiss = useCallback(() => setQueue(current => current.slice(1)), []);
  return <ToastContext.Provider value={notify}>{children}
    <div aria-live="polite" aria-atomic="true" className="ui-toast-region">
      {queue[0] && <Toast key={queue[0].id} message={queue[0].message} onDismiss={dismiss} />}
    </div></ToastContext.Provider>;
}
export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error('useToast requires ToastProvider.');
  return notify;
}
