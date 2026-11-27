import { after, NextResponse, userAgent, type NextRequest } from "next/server";

import { APP_URL } from "@/lib/env";
import { getLinkStatus } from "@/lib/links";
import { SLUG_PATTERN } from "@/lib/slug";
import { createAdminClient } from "@/lib/supabase/admin";
import { deliver, linkPayload } from "@/server/webhooks";

/** Resolves a short link, redirects, then records the click. */
export async function GET(request: NextRequest, { params }: RouteContext<"/[slug]">) {
  const { slug } = await params;
  if (!SLUG_PATTERN.test(slug)) return notFound();

  const supabase = createAdminClient();
  if (!supabase) {
    return page(503, "Short links aren't set up yet", "Add your Supabase keys to run redirects.");
  }

  const { data: link, error } = await supabase
    .from("links")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("Short link lookup failed:", error.message);
    return page(503, "Something went wrong", "Please try this link again shortly.");
  }
  if (!link) return notFound();

  if (getLinkStatus(link) !== "active") {
    return page(410, "This link is no longer available", "It was disabled or has expired.");
  }

  const destination = new URL(link.destination_url);
  // A link pointing back at this app would loop.
  if (destination.host === new URL(APP_URL).host) return notFound();

  if (isRealVisit(request)) {
    const click = describeClick(request);
    after(async () => {
      const { error } = await supabase.rpc("record_click", { p_link_id: link.id, ...click });
      if (error) console.error("Click not recorded:", error.message);
      if (link.workspace_id) {
        await deliver(link.workspace_id, "link.clicked", [
          {
            link: linkPayload({ ...link, click_count: link.click_count + 1 }),
            click: Object.fromEntries(
              Object.entries(click).map(([key, value]) => [key.slice(2), value]),
            ),
          },
        ]);
      }
    });
  }

  // Temporary and uncached, so edits apply and every visit reaches us.
  return NextResponse.redirect(destination, {
    status: 302,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/** Skips HEAD requests, browser prefetches and known bots. */
function isRealVisit(request: NextRequest) {
  const purpose =
    request.headers.get("sec-purpose") ?? request.headers.get("purpose") ?? "";
  return (
    request.method === "GET" &&
    !purpose.includes("prefetch") &&
    !userAgent(request).isBot
  );
}

/** Coarse visit details only. IP addresses are never stored. */
function describeClick(request: NextRequest) {
  const { headers, nextUrl } = request;
  const { device, browser, os } = userAgent(request);
  const hasAgent = Boolean(headers.get("user-agent"));

  return {
    p_is_qr: nextUrl.searchParams.get("qr") === "1",
    p_referrer: referrerHost(headers.get("referer")),
    p_country: clean(headers.get("x-vercel-ip-country") ?? headers.get("cf-ipcountry")),
    p_city: clean(decode(headers.get("x-vercel-ip-city"))),
    p_device:
      device.type === "mobile" ? "Mobile"
      : device.type === "tablet" ? "Tablet"
      : hasAgent && !device.type ? "Desktop"
      : null,
    p_browser: clean(browser.name),
    p_os: clean(os.name),
  };
}

const clean = (value: string | null | undefined) => value?.slice(0, 100) || null;

function decode(value: string | null) {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function referrerHost(referrer: string | null) {
  if (!referrer) return null;
  try {
    return clean(new URL(referrer).hostname.replace(/^www\./, ""));
  } catch {
    return null;
  }
}

const notFound = () =>
  page(404, "Link not found", "Check the address and try again.");

/** A small standalone page; only fixed strings are interpolated. */
function page(status: number, title: string, message: string) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${title} | Inbit</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;
background:#fafafa;color:#171717;font-family:system-ui,sans-serif}a{color:#bc440e;font-weight:500}</style>
</head><body><main><h1>${title}</h1><p>${message}</p><p><a href="/">Go to Inbit</a></p></main></body></html>`;

  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}
