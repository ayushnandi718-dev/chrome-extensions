import React, { useEffect, useState } from 'react';

export function Card({
  children,
  className = '',
  id
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`glass card-hover p-4 ${className}`}>
      {children}
    </section>
  );
}

export function SectionTitle({
  title,
  sub,
  right
}: {
  title: string;
  sub?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-2 mb-3">
      <div>
        <h2 className="text-[13px] font-semibold tracking-wide text-white">{title}</h2>
        {sub && <p className="text-[11px] text-white/45 mt-0.5">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Badge({
  tone,
  children
}: {
  tone: 'good' | 'warn' | 'bad' | 'info' | 'neutral';
  children: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    good: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
    warn: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
    bad: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
    info: 'bg-blue-500/15 text-blue-300 border-blue-500/25',
    neutral: 'bg-white/8 text-white/60 border-white/10'
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function SeverityDot({ severity }: { severity: 'critical' | 'improvement' | 'passed' }) {
  const map = {
    critical: 'bg-rose-500',
    improvement: 'bg-amber-500',
    passed: 'bg-emerald-500'
  } as const;
  return <span className={`inline-block size-2 rounded-full ${map[severity]}`} aria-hidden="true" />;
}

export function Stat({
  label,
  value,
  hint
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl bg-white/[0.04] border border-white/8 px-3 py-2.5">
      <div className="text-[15px] font-semibold text-white leading-tight">{value}</div>
      <div className="text-[10.5px] text-white/45 mt-0.5">{label}</div>
      {hint && <div className="text-[10px] text-white/30 mt-0.5">{hint}</div>}
    </div>
  );
}

export function ProgressBar({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'good' | 'warn' | 'bad' }) {
  const colors = {
    accent: 'bg-accent-500',
    good: 'bg-emerald-400',
    warn: 'bg-amber-400',
    bad: 'bg-rose-400'
  } as const;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8" role="progressbar" aria-valuenow={value}>
      <div
        className={`h-full rounded-full ${colors[tone]} transition-all duration-500`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink-800 px-2 py-1 text-[10.5px] text-white/85 opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
        {label}
      </span>
    </span>
  );
}

export function EmptyState({ icon, title, body }: { icon?: string; title: string; body?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
      <div className="text-2xl">{icon ?? '🔍'}</div>
      <div className="mt-2 text-sm font-medium text-white/85">{title}</div>
      {body && <div className="mt-1 max-w-[260px] text-[11.5px] text-white/45">{body}</div>}
    </div>
  );
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton h-10 w-full" />
      ))}
    </div>
  );
}

export function useTheme(theme: 'dark' | 'light' | 'system') {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.body.classList.toggle('light', !dark);
    };
    apply();
    if (theme === 'system') {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [theme]);
}

export function useCountUp(target: number, duration = 1200): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf: number;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

export function Collapsible({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-white/8 rounded-xl bg-white/[0.03]">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left"
        aria-expanded={open}
      >
        <span className="text-[12px] font-medium text-white/80">{title}</span>
        <span className={`text-white/50 text-[10px] transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
      </button>
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  );
}
