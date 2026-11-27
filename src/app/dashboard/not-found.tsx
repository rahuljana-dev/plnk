import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid justify-items-center gap-4 py-20 text-center">
      <h1 className="text-xl font-medium">Not found</h1>
      <p className="text-muted-foreground">
        It may have been deleted, or it belongs to another workspace
      </p>
      <Button asChild>
        <Link href="/dashboard">Go to Home</Link>
      </Button>
    </div>
  );
}
