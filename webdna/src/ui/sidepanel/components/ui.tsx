import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { copyText } from '../lib/format';

export type Variant = 'primary' | 'ghost' | 'subtle' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-accent text-white hover:bg-accent-hi active:scale-[0.98] shadow-[0_1px_8px_rgba(109,123,255,0.25)]',
  ghost: 'bg-transparent text-muted hover:text-fg hover:bg-bg-2 border border-transparent',
  subtle: 'bg-bg-3 text-fg hover:bg-bg-4 border border-line',
  danger: 'bg-bg-3 text-bad hover:bg-bad/10 border border-line'
};

export function Button({
  variant = 'subtle',
  className = '',
  children,
  onClick,
  disabled,
  title,
  type = 'button'
}: {
  variant?: Variant;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-40 disabled:pointer-events-none ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function IconButton({
  title,
  onClick,
  children,
  className = ''
}: {
  title: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-bg-3 hover:text-fg ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({
  title,
  subtitle,
  action,
  children,
  className = '',
  pad = true
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  pad?: boolean;
}) {
  return (
    <section className={`rounded-xl border border-line bg-bg-1 ${pad ? 'p-3' : ''} ${className}`}>
      {(title || action) && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            {title && <h3 className="text-[12.5px] font-semibold text-fg">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-[11px] text-faint">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Badge({
  children,
  tone = 'neutral',
  className = ''
}: {
  children: ReactNode;
  tone?: 'neutral' | 'accent' | 'good' | 'warn' | 'bad';
  className?: string;
}) {
  const tones = {
    neutral: 'bg-bg-3 text-muted border-line',
    accent: 'bg-accent-dim text-accent-hi border-accent/20',
    good: 'bg-good/10 text-good border-good/20',
    warn: 'bg-warn/10 text-warn border-warn/20',
    bad: 'bg-bad/10 text-bad border-bad/20'
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-bg-1 p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
            value === o.id ? 'bg-bg-4 text-fg shadow-sm' : 'text-faint hover:text-muted'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Progress({ value, className = '' }: { value: number; className?: string }) {
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-bg-3 ${className}`}>
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function Notice({
  tone = 'info',
  children,
  className = ''
}: {
  tone?: 'info' | 'warn' | 'error' | 'good';
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    info: 'border-accent/25 bg-accent-dim/30 text-accent-hi',
    warn: 'border-warn/25 bg-warn/10 text-warn',
    error: 'border-bad/25 bg-bad/10 text-bad',
    good: 'border-good/25 bg-good/10 text-good'
  };
  return (
    <div className={`rounded-lg border px-3 py-2 text-[12px] leading-relaxed ${tones[tone]} ${className}`}>
      {children}
    </div>
  );
}

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} />;
}

export function Empty({
  icon,
  title,
  body,
  action
}: {
  icon: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-bg-2 text-muted">
        {icon}
      </div>
      <div className="text-[14px] font-medium text-fg">{title}</div>
      {body && <div className="max-w-[280px] text-[12.5px] leading-relaxed text-faint">{body}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-1.5 flex items-center justify-between">
      <h4 className="text-[10.5px] font-semibold uppercase tracking-wider text-faint">{children}</h4>
      {right}
    </div>
  );
}

export function CheckLine({ label, done }: { label: string; done: boolean }) {
  return (
    <div className={`flex items-center gap-2 text-[12.5px] ${done ? 'text-fg' : 'text-faint'}`}>
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
          done ? 'border-good/40 bg-good/15 text-good' : 'border-line bg-bg-3'
        }`}
      >
        {done && <Check className="h-2.5 w-2.5" />}
      </span>
      {label}
    </div>
  );
}

export function QualityRing({ score, size = 46 }: { score: number; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * c;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#26262f" strokeWidth="4" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#6d7bff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-fg">
        {score}
      </div>
    </div>
  );
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    if (copied) t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <Button
      variant="subtle"
      onClick={async () => {
        const ok = await copyText(text);
        if (ok) setCopied(true);
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-good" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : label}
    </Button>
  );
}
