"use client";

import { Send } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { CopyButton } from "@/components/links/copy-button";
import { Button } from "@/components/ui/button";
import { testWebhook } from "@/server/actions/developers";

/** Test button and signing secret for one webhook. */
export function WebhookTools({ id, secret }: { id: string; secret: string }) {
  const [shown, setShown] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Signing secret</span>
        <code className="min-w-0 font-mono break-all">
          {shown ? secret : `${secret.slice(0, 10)}…`}
        </code>
        <Button variant="ghost" size="sm" onClick={() => setShown(!shown)}>
          {shown ? "Hide" : "Show"}
        </Button>
        <CopyButton value={secret} message="Secret copied" />
      </div>
      <Button
        variant="outline"
        size="sm"
        className="w-fit"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const { status } = await testWebhook(id);
            if (/^HTTP 2\d\d$/.test(status)) toast.success(`Test delivered (${status})`);
            else toast.error(`Test failed: ${status}`);
          })
        }
      >
        <Send /> {pending ? "Sending…" : "Send test"}
      </Button>
    </>
  );
}
