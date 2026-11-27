import Link from "next/link";

import { ClicksChart } from "@/components/analytics/clicks-chart";
import { RANGES } from "@/components/analytics/range";
import { StatStrip } from "@/components/analytics/stat-strip";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Analytics } from "@/server/queries";

const breakdowns = [
  { key: "referrers", title: "Referrers" },
  { key: "countries", title: "Countries" },
  { key: "cities", title: "Cities" },
  { key: "devices", title: "Devices" },
  { key: "browsers", title: "Browsers" },
  { key: "systems", title: "Operating systems" },
];

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code: string) {
  return /^[A-Z]{2}$/.test(code) ? (regionNames.of(code) ?? code) : code;
}

export function AnalyticsPanel({
  data,
  basePath,
}: {
  data: Analytics;
  basePath: string;
}) {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-medium">Performance</h2>
        <nav aria-label="Date range" className="flex flex-wrap gap-0.5 rounded-xl border bg-card p-1">
          {RANGES.map((range) => (
            <Link
              key={range}
              href={`${basePath}?days=${range}`}
              scroll={false}
              aria-current={range === data.days ? "true" : undefined}
              className={cn(
                "rounded-md px-3 py-1 text-[13px] transition-colors",
                range === data.days
                  ? "bg-muted font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {range} days
            </Link>
          ))}
        </nav>
      </div>

      <StatStrip
        stats={[
          { label: "Total engagements", value: data.total },
          { label: "Link clicks", value: data.total - data.scans },
          { label: "QR scans", value: data.scans },
        ]}
      />

      <section className="rounded-xl border bg-card p-5">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-medium">Engagements over time</h3>
          <span className="font-mono text-xs text-faint">UTC</span>
        </div>
        <ClicksChart data={data.series} />
      </section>

      {data.total === 0 ? (
        <p className="rounded-xl border border-dashed px-5 py-8 text-center text-sm text-muted-foreground">
          Referrers, places, devices and browsers show up after the first click or scan
        </p>
      ) : (
      <div className="grid gap-4 md:grid-cols-2">
        {breakdowns.map(({ key, title }) => {
            const rows = data.breakdowns[key] ?? [];
          const max = Math.max(...rows.map((row) => row.clicks), 1);

          return (
            <section key={key} className="rounded-xl border bg-card p-5">
              <h3 className="mb-3 text-sm font-medium">{title}</h3>
              {rows.length ? (
                <ul className="grid gap-1">
                  {rows.map((row, index) => (
                    <li key={row.label} className="relative flex h-8 items-center justify-between gap-3 px-2 text-sm">
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-y-0 left-0 rounded-md",
                          index === 0 ? "bg-brand/10" : "bg-muted",
                        )}
                        style={{ width: `${(row.clicks / max) * 100}%` }}
                      />
                      <span className="relative truncate">
                        {key === "countries" ? countryName(row.label) : row.label}
                      </span>
                      <span className="relative font-mono text-[13px]">{formatNumber(row.clicks)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No data for this period</p>
              )}
            </section>
          );
        })}
      </div>
      )}
    </div>
  );
}
