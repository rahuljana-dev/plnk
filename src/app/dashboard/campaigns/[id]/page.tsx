import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AnalyticsPanel } from "@/components/analytics/analytics-panel";
import { parseDays } from "@/components/analytics/range";
import { ConfirmDelete } from "@/components/confirm-delete";
import { LinkCard } from "@/components/links/link-card";
import { PageHeader } from "@/components/page-header";
import { deleteCampaign } from "@/server/actions/campaigns";
import { getAnalytics, getCampaign, listLinks } from "@/server/queries";
import { requireWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Campaign" };

export default async function CampaignPage({
  params,
  searchParams,
}: PageProps<"/dashboard/campaigns/[id]">) {
  const { canEdit } = await requireWorkspace();
  const campaign = await getCampaign((await params).id);
  const days = parseDays((await searchParams).days);
  const [{ links, total }, analytics] = await Promise.all([
    listLinks({ q: "", status: "all", sort: "clicks", page: 1 }, campaign.id),
    getAnalytics(days, { campaignId: campaign.id }),
  ]);

  return (
    <div className="grid gap-6">
      <Link
        href="/dashboard/campaigns"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> All campaigns
      </Link>
      <PageHeader title={campaign.name}>
        {canEdit && (
          <ConfirmDelete
            title="Delete this campaign?"
            description="Its links keep working. Only the grouping is removed."
            success="Campaign deleted"
            action={deleteCampaign.bind(null, campaign.id)}
            redirectTo="/dashboard/campaigns"
          />
        )}
      </PageHeader>

      <AnalyticsPanel data={analytics} basePath={`/dashboard/campaigns/${campaign.id}`} />

      <section className="grid gap-3">
        <h2 className="text-base font-medium">
          Links ({total > links.length ? `top ${links.length} of ${total}` : total})
        </h2>
        {links.map((link) => (
          <LinkCard key={link.id} link={link} canEdit={canEdit} />
        ))}
        {!links.length && (
          <p className="text-muted-foreground">
            No links yet. Open a link, choose Edit and pick this campaign
          </p>
        )}
      </section>
    </div>
  );
}
