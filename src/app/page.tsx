import Link from "next/link";

import { HeroPreview } from "@/components/landing/hero-preview";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";

const features = [
  {
    title: "Short links",
    text: "Turn long URLs into short ones, choose your own back-half and change the destination any time",
  },
  {
    title: "QR Codes",
    text: "Every link can have a QR code you can download as PNG or SVG",
  },
  {
    title: "Analytics",
    text: "See clicks and scans over time, with referrers, locations and devices",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
          <Logo />
          <div className="flex items-center gap-5">
            <Link href="/login" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              Log in
            </Link>
            <Button asChild size="sm">
              <Link href="/signup">Sign up free</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-12 sm:px-8 lg:min-h-[calc(100svh-4rem-12rem)] lg:grid-cols-[5fr_6fr] lg:py-16">
          <div className="grid justify-items-start gap-6 duration-500 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
            <h1 className="text-4xl leading-[1.08] font-medium text-balance sm:text-5xl sm:tracking-[-0.02em]">
              Short links that show where clicks come from
            </h1>
            <p className="max-w-md text-lg leading-7 text-muted-foreground">
              Make a QR code for any link, change the destination any time and
              count scans apart from clicks
            </p>
            <Button asChild size="lg">
              <Link href="/signup">Get started for free</Link>
            </Button>
          </div>
          <HeroPreview />
        </section>

        <section className="mx-auto grid max-w-6xl gap-x-8 px-4 pb-20 sm:px-8 md:grid-cols-3">
          {features.map(({ title, text }) => (
            <div key={title} className="grid content-start gap-2 border-t py-6">
              <h2 className="text-base font-medium">{title}</h2>
              <p className="text-sm leading-6 text-muted-foreground">{text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t py-6 text-center text-[13px] text-faint">
        Inbit. Short links and QR codes
      </footer>
    </div>
  );
}
