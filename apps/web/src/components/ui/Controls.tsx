import { useId, useState, forwardRef, type ComponentPropsWithoutRef } from 'react';

export interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: 'primary' | 'secondary' | 'danger';
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', type = 'button', className = '', ...props }, ref,
) {
  return <button ref={ref} type={type} data-variant={variant} className={`ui-control ${className}`} {...props} />;
});

export interface IconButtonProps extends ButtonProps { 'aria-label': string }
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ className = '', ...props }, ref) {
  return <Button ref={ref} className={`ui-icon ${className}`} {...props} />;
});

export interface InputProps extends ComponentPropsWithoutRef<'input'> {}
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className = '', onInvalid, onChange, onBlur, 'aria-describedby': describedBy, ...props }, ref,
) {
  const errorId = useId();
  const [error, setError] = useState('');
  return <>
    <input {...props} ref={ref} className={`ui-field ${className}`}
      aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={[describedBy, error ? errorId : undefined].filter(Boolean).join(' ') || undefined}
      onInvalid={event => { setError(event.currentTarget.validationMessage); onInvalid?.(event); }}
      onBlur={event => {
        if (event.currentTarget.value || error) setError(event.currentTarget.validationMessage);
        onBlur?.(event);
      }}
      onChange={event => {
        if (error) setError(event.currentTarget.validationMessage);
        onChange?.(event);
      }} />
    {error && <span id={errorId} className="mt-2 block text-sm text-danger" role="alert">{error}</span>}
  </>;
});

export interface TextareaProps extends ComponentPropsWithoutRef<'textarea'> {}
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ className = '', ...props }, ref) {
  return <textarea ref={ref} className={`ui-field ${className}`} {...props} />;
});

export interface SelectProps extends ComponentPropsWithoutRef<'select'> {}
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ className = '', ...props }, ref) {
  return <select ref={ref} className={`ui-field ${className}`} {...props} />;
});
