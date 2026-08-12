import { useCountUp } from './ui';

const R = 64;
const CIRC = 2 * Math.PI * R;

export function ScoreRing({
  score,
  label,
  delta
}: {
  score: number;
  label: string;
  delta: number | null;
}) {
  const animated = useCountUp(score, 1300);
  const pct = Math.max(0, Math.min(100, animated)) / 100;
  const color = score >= 85 ? '#34d399' : score >= 70 ? '#ff9f2e' : score >= 50 ? '#fbbf24' : '#fb7185';

  return (
    <div className="flex flex-col items-center fade-up">
      <div className="relative" style={{ width: 160, height: 160 }}>
        <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label={`SEO score ${score} out of 100`}>
          <circle cx="80" cy="80" r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="12" />
          <circle
            cx="80"
            cy="80"
            r={R}
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - pct)}
            transform="rotate(-90 80 80)"
            style={{ transition: 'stroke-dashoffset 0.1s linear' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-[38px] font-bold leading-none text-white" style={{ color }}>
            {animated}
          </div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.2em] text-white/45">/100</div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className="rounded-full bg-white/8 px-3 py-1 text-[12px] font-medium text-white/85">{label}</span>
        {delta != null && (
          <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${delta >= 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
            {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)} since last
          </span>
        )}
      </div>
      <div className="mt-2 text-[10px] text-white/35">SEO Content Score — heuristic estimate</div>
    </div>
  );
}
