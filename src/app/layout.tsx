import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { ThemeScript } from "@/components/theme/theme-script";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Inbit — Short links and QR codes", template: "%s | Inbit" },
  description: "Shorten links, create QR codes and see where clicks come from.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // The head script may add the "dark" class before React hydrates.
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body>
        {children}
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
