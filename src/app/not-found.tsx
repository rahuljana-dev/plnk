import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-content-center justify-items-center gap-4 p-6 text-center">
      <h1 className="text-[28px] font-medium">Page not found</h1>
      <Button asChild>
        <Link href="/">Go home</Link>
      </Button>
    </main>
  );
}
