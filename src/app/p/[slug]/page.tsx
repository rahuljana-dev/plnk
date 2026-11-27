import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { after, userAgent } from "next/server";
import { cache } from "react";

import { PageView } from "@/components/pages/page-view";
import { createAdminClient } from "@/lib/supabase/admin";

/** Visitors aren't signed in, so only published pages are looked up. */
const findPage = cache(async (slug: string) => {
  const admin = createAdminClient();
  if (!admin || !/^[a-z0-9_-]{3,50}$/.test(slug)) return null;

  const { data, error } = await admin
    .from("pages")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error("Could not load this page.");
  return data;
});

export async function generateMetadata({
  params,
}: PageProps<"/p/[slug]">): Promise<Metadata> {
  const page = await findPage((await params).slug.toLowerCase());
  return page
    ? { title: page.title, description: page.description ?? undefined }
    : { title: "Page not found" };
}

export default async function PublicPage({ params }: PageProps<"/p/[slug]">) {
  const page = await findPage((await params).slug.toLowerCase());
  if (!page) notFound();

  const request = await headers();
  const purpose = request.get("sec-purpose") ?? request.get("purpose") ?? "";
  if (!purpose.includes("prefetch") && !userAgent({ headers: request }).isBot) {
    after(async () => {
      await createAdminClient()?.rpc("record_page_view", { p_page_id: page.id });
    });
  }

  return (
    <main className="flex min-h-screen flex-col">
      <PageView page={page} />
    </main>
  );
}
