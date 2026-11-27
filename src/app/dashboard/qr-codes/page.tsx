import { Palette } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

import { ConfirmDelete } from "@/components/confirm-delete";
import { ShortLink } from "@/components/links/short-link";
import { PageHeader } from "@/components/page-header";
import { QrDownloads } from "@/components/qr/qr-downloads";
import { QrImage } from "@/components/qr/qr-image";
import { Button } from "@/components/ui/button";
import { linkTitle } from "@/lib/links";
import { deleteQrCode } from "@/server/actions/qr";
import { listQrCodes, PAGE_SIZE } from "@/server/queries";
import { requireWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "QR Codes" };

export default async function QrCodesPage({
  searchParams,
}: PageProps<"/dashboard/qr-codes">) {
  const page = z.coerce.number().int().min(1).max(100_000).catch(1)
    .parse((await searchParams).page);
  const { canEdit } = await requireWorkspace();
  const { codes, total } = await listQrCodes(page);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader title="QR Codes">
        {canEdit && (
          <Button asChild>
            <Link href="/dashboard/links/new">Create link</Link>
          </Button>
        )}
      </PageHeader>

      {codes.length ? (
        <div className="grid gap-3">
          {codes.map(({ link, ...code }) => (
            <article key={link.id} className="flex flex-wrap items-center gap-5 rounded-xl border bg-card p-4 sm:p-5">
              <QrImage slug={link.slug} style={code} className="size-28 rounded-md border" />
              <div className="grid min-w-0 flex-1 basis-52 gap-1">
                <h2 className="truncate text-[15px] font-medium">
                  <Link href={`/dashboard/links/${link.id}`} className="hover:underline">
                    {linkTitle(link)}
                  </Link>
                </h2>
                <p className="truncate text-sm"><ShortLink slug={link.slug} /></p>
                <p className="truncate text-sm text-muted-foreground">{link.destination_url}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <QrDownloads slug={link.slug} style={code} />
                {canEdit && (
                  <>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/dashboard/links/${link.id}/qr`}>
                      <Palette /> Customize
                    </Link>
                  </Button>
                  <ConfirmDelete
                    title="Delete this QR Code?"
                    description="The short link and printed copies keep working. You can create it again from the link."
                    success="QR Code deleted"
                    action={deleteQrCode.bind(null, link.id)}
                  />
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed bg-card px-4 py-12 text-center font-medium">
          No QR codes yet. Open a link and choose Create QR Code.
        </p>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-4">
          {page > 1 && (
            <Button asChild variant="outline">
              <Link href={`/dashboard/qr-codes?page=${page - 1}`}>Previous</Link>
            </Button>
          )}
          <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
          {page < pages && (
            <Button asChild variant="outline">
              <Link href={`/dashboard/qr-codes?page=${page + 1}`}>Next</Link>
            </Button>
          )}
        </nav>
      )}
    </>
  );
}
