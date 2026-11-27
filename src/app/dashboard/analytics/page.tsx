import type { Metadata } from "next";

import { AnalyticsPanel } from "@/components/analytics/analytics-panel";
import { parseDays } from "@/components/analytics/range";
import { PageHeader } from "@/components/page-header";
import { getAnalytics } from "@/server/queries";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage({
  searchParams,
}: PageProps<"/dashboard/analytics">) {
  const days = parseDays((await searchParams).days);
  const analytics = await getAnalytics(days);

  return (
    <>
      <PageHeader title="Analytics" />
      <AnalyticsPanel data={analytics} basePath="/dashboard/analytics" />
    </>
  );
}
