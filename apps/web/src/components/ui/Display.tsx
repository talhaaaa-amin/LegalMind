import { LoaderCircle } from 'lucide-react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import type { Citation } from '../../types/contracts';
import { Button, type ButtonProps } from './Controls';

export interface CardProps extends ComponentPropsWithoutRef<'div'> {}
export function Card({ className = '', ...props }: CardProps) {
  return <div className={`ui-card ${className}`} {...props} />;
}

export interface BadgeProps extends ComponentPropsWithoutRef<'span'> { tone?: 'neutral' | 'success' | 'warning' | 'danger' }
export function Badge({ tone = 'neutral', className = '', ...props }: BadgeProps) {
  return <span data-tone={tone} className={`ui-badge ${className}`} {...props} />;
}

export interface SkeletonProps extends ComponentPropsWithoutRef<'div'> {}
export function Skeleton({ className = '', ...props }: SkeletonProps) {
  return <div aria-hidden="true" className={`ui-skeleton ${className}`} {...props} />;
}

export interface SpinnerProps extends ComponentPropsWithoutRef<'span'> { label: string }
export function Spinner({ label, ...props }: SpinnerProps) {
  return <span role="status" {...props}><LoaderCircle aria-hidden="true" size={16} /><span className="sr-only">{label}</span></span>;
}

export interface AvatarProps extends ComponentPropsWithoutRef<'span'> { name: string }
export function Avatar({ name, className = '', ...props }: AvatarProps) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('');
  return <span aria-label={name} className={`ui-avatar ${className}`} {...props}>{initials}</span>;
}

export interface EmptyStateProps extends CardProps { heading: string; action?: ReactNode }
export function EmptyState({ heading, children, action, ...props }: EmptyStateProps) {
  return <Card {...props}><h2 className="font-semibold">{heading}</h2>{children}{action}</Card>;
}

export interface CitationChipProps extends Omit<ButtonProps, 'onClick'> {
  citation: Citation;
  onOpenSource: (documentId: string, pageNumber: number) => void;
}
export function CitationChip({ citation, onOpenSource, children, disabled, ...props }: CitationChipProps) {
  return <Button {...props} disabled={disabled || !citation.isAvailable} className={`ui-citation ${props.className ?? ''}`}
    onClick={() => onOpenSource(citation.documentId, citation.physicalPage)}>
    {children ?? `[${citation.sourceId}] ${citation.documentName} · p. ${citation.physicalPage}`}
    {!citation.isAvailable && ' · Source unavailable'}
  </Button>;
}
