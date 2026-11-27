import type { Metadata } from "next";
import Link from "next/link";

import { CampaignForm } from "@/components/campaigns/campaign-form";
import { PageHeader } from "@/components/page-header";
import { formatDate, formatNumber } from "@/lib/format";
import { listCampaigns } from "@/server/queries";
import { requireWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Campaigns" };

export default async function CampaignsPage() {
  const { canEdit } = await requireWorkspace();
  const campaigns = await listCampaigns();

  return (
    <div className="grid gap-4">
      <PageHeader title="Campaigns" />
      {canEdit && <CampaignForm />}

      {campaigns.map((campaign) => (
        <article key={campaign.id} className="rounded-xl border bg-card p-5">
          <h2 className="text-[15px] font-medium break-words">
            <Link href={`/dashboard/campaigns/${campaign.id}`} className="hover:underline">
              {campaign.name}
            </Link>
          </h2>
          <p className="text-sm text-muted-foreground">
            {formatNumber(campaign.linkCount)}{" "}
            {campaign.linkCount === 1 ? "link" : "links"} · Created{" "}
            {formatDate(campaign.created_at)}
          </p>
        </article>
      ))}

      {!campaigns.length && (
        <p className="rounded-xl border border-dashed bg-card px-4 py-12 text-center font-medium">
          Create a campaign, then add links to it from their edit page
        </p>
      )}
    </div>
  );
}
