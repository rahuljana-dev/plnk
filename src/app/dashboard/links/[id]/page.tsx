import { ArrowLeft, CalendarDays, CornerDownRight, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AnalyticsPanel } from "@/components/analytics/analytics-panel";
import { parseDays } from "@/components/analytics/range";
import { CopyButton } from "@/components/links/copy-button";
import { LinkMenu } from "@/components/links/link-menu";
import { QrDownloads } from "@/components/qr/qr-downloads";
import { QrImage } from "@/components/qr/qr-image";
import { ShortLink } from "@/components/links/short-link";
import { StatusBadge } from "@/components/links/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatDate, formatNumber } from "@/lib/format";
import { linkTitle, shortLabel, shortUrl } from "@/lib/links";
import { findQrCode, getAnalytics, getLink } from "@/server/queries";
import { requireWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Link details" };

export default async function LinkPage({
  params,
  searchParams,
}: PageProps<"/dashboard/links/[id]">) {
  const { canEdit } = await requireWorkspace();
  const link = await getLink((await params).id);
  const query = await searchParams;
  const days = parseDays(query.days);
  const [analytics, qr] = await Promise.all([
    getAnalytics(days, { linkId: link.id }),
    findQrCode(link.id),
  ]);

  return (
    <div className="grid gap-6">
      <Link
        href="/dashboard/links"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to list
      </Link>

      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="min-w-0 flex-1 basis-60 text-xl font-medium break-words">
            {linkTitle(link)}
          </h1>
          <div className="flex gap-2">
            <CopyButton value={shortUrl(link.slug)} />
            {canEdit && (
              <>
              <Button asChild variant="outline" size="sm">
                <Link href={`/dashboard/links/${link.id}/edit`}>
                  <Pencil /> Edit
                </Link>
              </Button>
              <LinkMenu
                id={link.id}
                label={shortLabel(link.slug)}
                isActive={link.is_active}
                redirectAfterDelete="/dashboard/links"
              />
              </>
            )}
          </div>
        </div>
        <a
          href={shortUrl(link.slug)}
          target="_blank"
          rel="noreferrer"
          className="mt-3 block text-lg break-all underline-offset-4 hover:underline"
        >
          <ShortLink slug={link.slug} />
        </a>
        <p className="mt-1 flex gap-2 break-all">
          <CornerDownRight className="mt-1 size-4 shrink-0" />
          {link.destination_url}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-sm text-muted-foreground">
          <span>{formatNumber(link.click_count)} engagements all time</span>
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4" /> Created {formatDate(link.created_at)}
          </span>
          {link.expires_at && <span>Expires {formatDate(link.expires_at)} (UTC)</span>}
          <StatusBadge link={link} />
        </div>
      </section>

      {query.notice === "qr" && !qr && (
        <Alert role="status">
          <AlertDescription>
            Your link was created, but the QR code wasn&apos;t. Use Create QR Code below to try again.
          </AlertDescription>
        </Alert>
      )}

      <section className="flex flex-wrap items-center gap-5 rounded-xl border bg-card p-5 sm:p-6">
        {qr && <QrImage slug={link.slug} style={qr} className="size-36 rounded-md border" />}
        <div className="grid gap-3">
          <h2 className="text-base font-medium">QR Code</h2>
          <p className="text-sm text-muted-foreground">
            Scans are counted separately from clicks
          </p>
          <div className="flex flex-wrap gap-2">
            {qr && <QrDownloads slug={link.slug} style={qr} />}
            {canEdit && (
              <Button asChild variant={qr ? "outline" : "default"} size="sm">
                <Link href={`/dashboard/links/${link.id}/qr`}>
                  {qr ? "Customize" : "Create QR Code"}
                </Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <AnalyticsPanel data={analytics} basePath={`/dashboard/links/${link.id}`} />
    </div>
  );
}
