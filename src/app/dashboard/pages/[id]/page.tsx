import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { PageForm } from "@/components/pages/page-form";
import { APP_URL } from "@/lib/env";
import { getPage } from "@/server/queries";
import { requireEditor } from "@/server/workspace";

export const metadata: Metadata = { title: "Edit page" };

export default async function EditPage({
  params,
}: PageProps<"/dashboard/pages/[id]">) {
  await requireEditor();
  const page = await getPage((await params).id);

  return (
    <>
      <PageHeader title="Edit page" />
      <PageForm
        key={page.updated_at}
        page={page}
        prefix={`${APP_URL.replace(/^https?:\/\//, "")}/p/`}
      />
    </>
  );
}
