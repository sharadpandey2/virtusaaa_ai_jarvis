export function StatCard({
  label,
  value,
  hint,
  tone = "text-slate-900",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl border border-white/80 bg-white/75 p-4 shadow-lg shadow-sky-100/50 backdrop-blur-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-right font-mono text-2xl font-semibold tabular-nums ${tone}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-right text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}
