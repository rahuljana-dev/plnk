import type { Metadata } from "next";

import { BulkForm } from "@/components/links/bulk-form";
import { PageHeader } from "@/components/page-header";
import { requireEditor } from "@/server/workspace";

export const metadata: Metadata = { title: "Bulk create" };

export default async function BulkPage() {
  await requireEditor();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Bulk create" />
      <BulkForm />
    </div>
  );
}
