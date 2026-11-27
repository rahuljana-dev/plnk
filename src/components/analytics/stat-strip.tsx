import { formatNumber } from "@/lib/format";

/** A few related figures on one surface, divided by hairlines. */
export function StatStrip({ stats }: { stats: { label: string; value: number }[] }) {
  return (
    <dl className="grid grid-cols-3 divide-x rounded-xl border bg-card">
      {stats.map(({ label, value }) => (
        <div key={label} className="flex flex-col justify-between gap-2 px-3 py-4 sm:px-5">
          <dt className="text-[13px] text-muted-foreground">{label}</dt>
          <dd className="text-2xl leading-none font-medium sm:text-3xl">{formatNumber(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
