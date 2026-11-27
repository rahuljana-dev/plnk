import QRCode from "qrcode";

import { ShortLink } from "@/components/links/short-link";
import { APP_URL } from "@/lib/env";
import { formatNumber } from "@/lib/format";

// Example figures. The two totals add up to the daily series.
const daily = [62, 71, 58, 84, 96, 79, 88, 117, 134, 121, 142, 168, 173, 203];
const stats = [
  { label: "Link clicks", value: 1284 },
  { label: "QR scans", value: 312 },
];
const referrers = [
  { label: "Newsletter", value: 642 },
  { label: "Direct", value: 418 },
  { label: "instagram.com", value: 224 },
];

const points = daily
  .map((value, day) => `${(day / (daily.length - 1)) * 400},${100 - (value / 220) * 100}`)
  .join(" ");

/** One short link with its QR code and results, as the product shows them. */
export async function HeroPreview() {
  // Scanning the example opens Inbit itself, never somebody's real short link.
  const qr = await QRCode.toString(APP_URL, {
    type: "svg",
    margin: 0,
    color: { dark: "#171717", light: "#ffffff" },
  });

  return (
    <figure
      aria-label="Example of a short link with its QR code and clicks"
      className="overflow-hidden rounded-2xl border bg-card shadow-[0_8px_24px_rgb(0_0_0/0.06)]"
    >
      <div className="flex flex-wrap items-center gap-5 p-5 sm:p-6">
        <div className="grid min-w-0 flex-1 basis-48 gap-2">
          <p className="truncate font-mono text-xs text-faint line-through">
            https://example.com/collections/spring-2026?utm_source=newsletter
          </p>
          <p className="text-xl break-all sm:text-2xl">
            <ShortLink slug="spring-sale" />
          </p>
          <p className="text-[13px] text-muted-foreground">Spring sale announcement</p>
        </div>
        <div
          aria-hidden
          className="size-24 shrink-0 rounded-lg border bg-white p-2 [&>svg]:size-full"
          dangerouslySetInnerHTML={{ __html: qr }}
        />
      </div>

      <dl className="grid grid-cols-2 divide-x border-y">
        {stats.map(({ label, value }) => (
          <div key={label} className="flex flex-col gap-2 px-5 py-4 sm:px-6">
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="text-3xl leading-none font-medium">{formatNumber(value)}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 p-5 sm:p-6">
        <svg
          viewBox="0 0 400 100"
          preserveAspectRatio="none"
          aria-hidden
          className="h-28 w-full overflow-visible text-brand"
        >
          {[0, 50, 100].map((y) => (
            <line key={y} x1="0" x2="400" y1={y} y2={y} className="stroke-border" vectorEffect="non-scaling-stroke" />
          ))}
          <polygon points={`0,100 ${points} 400,100`} fill="currentColor" opacity="0.08" />
          <polyline
            points={points}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <ul className="grid gap-1">
          {referrers.map(({ label, value }) => (
            <li key={label} className="flex h-6 items-center justify-between gap-3 text-[13px]">
              <span className="truncate text-muted-foreground">{label}</span>
              <span className="font-mono">{formatNumber(value)}</span>
            </li>
          ))}
        </ul>
        <figcaption className="font-mono text-xs text-faint">Example data, last 14 days</figcaption>
      </div>
    </figure>
  );
}
