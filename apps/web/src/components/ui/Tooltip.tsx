import { cloneElement, useId, useState, type ReactElement, type HTMLAttributes } from 'react';
export interface TooltipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  label: string;
  children: ReactElement<{ 'aria-describedby'?: string; disabled?: boolean }>;
}
export function Tooltip({ label, children, className = '', ...props }: TooltipProps) {
  const id = useId();
  const [dismissed, setDismissed] = useState(false);
  return <span {...props} className={`ui-tip ${className}`} data-dismissed={dismissed}
    tabIndex={children.props.disabled ? 0 : undefined} aria-describedby={children.props.disabled ? id : undefined}
    onMouseEnter={event => { setDismissed(false); props.onMouseEnter?.(event); }}
    onFocus={event => { setDismissed(false); props.onFocus?.(event); }}
    onKeyDown={event => { if (event.key === 'Escape') setDismissed(true); props.onKeyDown?.(event); }}>
    {cloneElement(children, { 'aria-describedby': [children.props['aria-describedby'], id].filter(Boolean).join(' ') })}
    <span role="tooltip" id={id}>{label}</span>
  </span>;
}
