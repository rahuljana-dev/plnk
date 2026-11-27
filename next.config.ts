import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

// The browser code gets these values at build time, so they can't be added later.
const PUBLIC_VARIABLES = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_APP_URL",
];

function checkPublicVariables() {
  const missing = PUBLIC_VARIABLES.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Set these before building: ${missing.join(", ")}`);
  }
  // Otherwise every short link and QR code would point at the visitor's own machine.
  const appUrl = process.env.NEXT_PUBLIC_APP_URL!;
  if (process.env.VERCEL && /\/\/(localhost|127\.0\.0\.1)/.test(appUrl)) {
    throw new Error("NEXT_PUBLIC_APP_URL must be the public address of the app.");
  }
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        // No other site may put the app in a frame and steer clicks on it.
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
};

export default function config(phase: string): NextConfig {
  // `next typegen` reports the build phase too, but needs none of these values.
  if (phase === PHASE_PRODUCTION_BUILD && process.argv.includes("build")) {
    checkPublicVariables();
  }
  return nextConfig;
}
