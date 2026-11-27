import type { Metadata } from "next";

import { ShortLink } from "@/components/links/short-link";
import { PageHeader } from "@/components/page-header";
import { QrDesigner } from "@/components/qr/qr-designer";
import { DEFAULT_QR_STYLE } from "@/lib/qr-style";
import { findQrCode, getLink } from "@/server/queries";
import { requireEditor } from "@/server/workspace";

export const metadata: Metadata = { title: "QR Code design" };

export default async function QrDesignPage({
  params,
}: PageProps<"/dashboard/links/[id]/qr">) {
  await requireEditor();
  const link = await getLink((await params).id);
  const code = await findQrCode(link.id);

  return (
    <>
      <PageHeader title={code ? "Customize QR Code" : "Create QR Code"} />
      <p className="-mt-4 mb-5 break-all"><ShortLink slug={link.slug} /></p>
      <QrDesigner
        linkId={link.id}
        slug={link.slug}
        saved={code}
        initial={code ?? DEFAULT_QR_STYLE}
      />
    </>
  );
}
