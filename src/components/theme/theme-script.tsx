"use client";

import { THEME_SCRIPT } from "@/lib/theme";

/**
 * Runs from the server's HTML only. When React draws the page in the browser,
 * as it does for some "not found" pages, the type stops it warning about a
 * script it won't run. It must be a Client Component for the type to differ.
 */
export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
    />
  );
}
