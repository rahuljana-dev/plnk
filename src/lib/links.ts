import type { Link } from "@/lib/database.types";
import { APP_URL } from "@/lib/env";

export type LinkStatus = "active" | "disabled" | "expired";

export function getLinkStatus(
  link: Pick<Link, "is_active" | "expires_at">,
  now = new Date(),
): LinkStatus {
  if (!link.is_active) return "disabled";
  if (link.expires_at && new Date(link.expires_at) <= now) return "expired";
  return "active";
}

export const shortUrl = (slug: string) => `${APP_URL}/${slug}`;

/** The short link without its protocol, for display. */
export const shortLabel = (slug: string) =>
  shortUrl(slug).replace(/^https?:\/\//, "");

export function linkTitle(link: Pick<Link, "title" | "destination_url">) {
  if (link.title) return link.title;
  const url = new URL(link.destination_url);
  return `${url.hostname}${url.pathname === "/" ? "" : url.pathname}`;
}
