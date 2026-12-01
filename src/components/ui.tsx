import { Check } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { strings } from '../content/strings';

/** Stroke icons on a 24 px grid, stroke-width 1.8, round caps and joins (design system). */
export const ICON = { strokeWidth: 1.8, 'aria-hidden': true } as const;

/** The advisor's icon: a speech bubble with a four-point star. Not in the icon library, so drawn here. */
export function AdvisorIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      <path d="M12 8.2l1.1 2.7 2.7 1.1-2.7 1.1L12 15.8l-1.1-2.7L8.2 12l2.7-1.1Z" />
    </svg>
  );
}

export function delay(ms: number): CSSProperties {
  return { animationDelay: `${ms}ms` };
}

/** Page heading: H1 in navy, with the short brush rule under it where it is the screen's one emphasis. */
export function PageTitle({ title, children, rule = false }: { title: string; children?: ReactNode; rule?: boolean }) {
  return (
    <div className="page-title">
      <h1 className="h1">{title}</h1>
      {rule && <span className="brush-rule" aria-hidden="true" />}
      {children}
    </div>
  );
}

export type TagTone = 'done' | 'next' | 'soon';

/** Status tag. "Done" carries a check icon; the three tones also differ in wording, never by colour alone. */
export function Tag({ tone, children }: { tone: TagTone; children: ReactNode }) {
  return (
    <span className={`tag tag--${tone}`}>
      {tone === 'done' && <Check {...ICON} />}
      {children}
    </span>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className="link" to={to}>
      {children}
    </Link>
  );
}

export function ProgressBar({ label, value, max }: { label: string; value: number; max: number }) {
  const percent = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="stack gap-2">
      <div className="row row--between small">
        <span className="strong">{label}</span>
        <span className="muted ltr">{percent}%</span>
      </div>
      <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function Loading() {
  return (
    <p className="small muted" role="status">
      {strings.common.loading}
    </p>
  );
}

export function LoadError({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="note note--error stack gap-2" role="alert">
      <span>{strings.common.loadFailed}</span>
      {onRetry && (
        <button type="button" className="link" onClick={onRetry}>
          {strings.common.retry}
        </button>
      )}
    </div>
  );
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function SaveIndicator({ status }: { status: SaveStatus }) {
  const text =
    status === 'saving' ? strings.common.saving : status === 'error' ? strings.common.saveFailed : strings.common.savedAuto;
  return (
    <span className="small muted" role="status" style={status === 'error' ? { color: 'var(--color-error)' } : undefined}>
      {text}
    </span>
  );
}
