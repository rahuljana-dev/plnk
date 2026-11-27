"use client";

import { Button } from "@/components/ui/button";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div className="grid justify-items-center gap-4 py-20 text-center">
      <h1 className="text-xl font-medium">Something went wrong</h1>
      <p className="text-muted-foreground">
        We couldn&apos;t load this page. Check your connection and try again.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
