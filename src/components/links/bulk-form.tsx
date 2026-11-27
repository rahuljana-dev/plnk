"use client";

import { Download } from "lucide-react";
import { useActionState, useState } from "react";

import { submitWithoutReset } from "@/components/submit-without-reset";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { BULK_LIMIT, parseBulkRows, toCsv } from "@/lib/csv";
import { createBulk, type BulkResult, type BulkState } from "@/server/actions/bulk";

function downloadResults(results: BulkResult[]) {
  const csv = toCsv([
    ["url", "short_url", "problem"],
    ...results.map((r) => [r.url, r.shortUrl ?? "", r.error ?? ""]),
  ]);
  const href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = "inbit-links.csv";
  anchor.click();
  URL.revokeObjectURL(href);
}

export function BulkForm() {
  const [state, action, pending] = useActionState<BulkState, FormData>(createBulk, {});
  const [text, setText] = useState("");
  const [createQr, setCreateQr] = useState(false);
  const [fileError, setFileError] = useState("");
  const count = parseBulkRows(text).length;
  const created = state.results?.filter((r) => r.shortUrl).length ?? 0;

  return (
    <div className="grid gap-5">
      {(state.error || fileError) && (
        <Alert variant="destructive" role="status">
          <AlertDescription>{state.error || fileError}</AlertDescription>
        </Alert>
      )}

      <form
        action={action}
        onSubmit={submitWithoutReset(action)}
        className="grid gap-5 rounded-xl border bg-card p-5 sm:p-6"
      >
        <div className="grid gap-2">
          <Label htmlFor="file">Upload a CSV file</Label>
          <Input
            id="file"
            type="file"
            accept=".csv,text/csv,text/plain"
            className="bg-card py-2"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              if (file.size > 300_000) return setFileError("That file is too large.");
              setFileError("");
              setText(await file.text());
            }}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="rows">Or paste rows: URL, title, back-half</Label>
          <Textarea
            id="rows"
            name="rows"
            rows={8}
            className="max-h-96 bg-card font-mono"
            spellCheck={false}
            placeholder={"https://example.com/one,First page,my-first\nhttps://example.com/two"}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            Title and back-half are optional. {count} of {BULK_LIMIT} rows.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="create_qr"
            name="create_qr"
            checked={createQr}
            onCheckedChange={(value) => setCreateQr(value === true)}
          />
          <Label htmlFor="create_qr">Also create a QR Code for each link</Label>
        </div>
        <Button
          type="submit"
          className="w-fit"
          disabled={pending || count === 0 || count > BULK_LIMIT}
        >
          {pending ? "Creating…" : "Create links"}
        </Button>
      </form>

      {state.results && (
        <section className="grid gap-3 rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-medium">
              Created {created} of {state.results.length} links
            </h2>
            <Button variant="outline" size="sm" onClick={() => downloadResults(state.results!)}>
              <Download /> Download results
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Destination</TableHead>
                <TableHead>Short link</TableHead>
                <TableHead>Problem</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.results.map((result, index) => (
                <TableRow key={index}>
                  <TableCell className="max-w-64 truncate">{result.url}</TableCell>
                  <TableCell className="font-mono text-brand">
                    {result.shortUrl?.replace(/^https?:\/\//, "") ?? "—"}
                  </TableCell>
                  <TableCell className="min-w-48 whitespace-normal text-destructive">
                    {result.error}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </div>
  );
}
