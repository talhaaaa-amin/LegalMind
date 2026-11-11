import { useId, useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Controls';

export interface ModalProps extends Omit<ComponentPropsWithoutRef<'dialog'>, 'open' | 'onClose'> {
  heading: string;
  onClose: () => void;
}
export function Modal({ heading, children, onClose, className = '', ...props }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog {...props} ref={ref} aria-modal="true" aria-labelledby={titleId}
    className={`ui-modal ${className}`} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="flex items-center justify-between gap-3"><h2 id={titleId}>{heading}</h2>
      <IconButton aria-label="Close dialog" onClick={onClose}><X size={18} /></IconButton>
    </header>{children}
  </dialog>;
}
