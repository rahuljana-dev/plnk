import type { Metadata } from "next";

import { LinkForm } from "@/components/links/link-form";
import { PageHeader } from "@/components/page-header";
import { APP_URL } from "@/lib/env";
import { getLink, listCampaigns } from "@/server/queries";
import { requireEditor } from "@/server/workspace";

export const metadata: Metadata = { title: "Edit link" };

export default async function EditLinkPage({
  params,
}: PageProps<"/dashboard/links/[id]/edit">) {
  await requireEditor();
  const link = await getLink((await params).id);
  const campaigns = await listCampaigns();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Edit link" />
      <LinkForm
        key={link.updated_at}
        link={link}
        domain={new URL(APP_URL).host}
        campaigns={campaigns}
      />
    </div>
  );
}
