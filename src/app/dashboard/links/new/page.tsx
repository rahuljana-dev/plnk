import type { Metadata } from "next";

import { LinkForm } from "@/components/links/link-form";
import { PageHeader } from "@/components/page-header";
import { APP_URL } from "@/lib/env";
import { requireEditor } from "@/server/workspace";
import { listCampaigns } from "@/server/queries";

export const metadata: Metadata = { title: "Create a link" };

export default async function NewLinkPage() {
  await requireEditor();
  const campaigns = await listCampaigns();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Create a new link" />
      <LinkForm domain={new URL(APP_URL).host} campaigns={campaigns} />
    </div>
  );
}
