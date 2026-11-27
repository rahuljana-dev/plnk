import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { PageForm } from "@/components/pages/page-form";
import { APP_URL } from "@/lib/env";
import { requireEditor } from "@/server/workspace";

export const metadata: Metadata = { title: "Create a page" };

export default async function NewPage() {
  await requireEditor();

  return (
    <>
      <PageHeader title="Create a page" />
      <PageForm prefix={`${APP_URL.replace(/^https?:\/\//, "")}/p/`} />
    </>
  );
}
