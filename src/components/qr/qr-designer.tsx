"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { QrDownloads } from "@/components/qr/qr-downloads";
import { QrImage } from "@/components/qr/qr-image";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  contrastProblem,
  CORNER_STYLES,
  DOT_STYLES,
  LOGO_MAX_LENGTH,
  type QrStyle,
} from "@/lib/qr-style";
import { saveQrCode } from "@/server/actions/qr";

const names = { square: "Square", rounded: "Rounded", dots: "Dots" };

/** Shrinks an image to a small PNG data URL that fits the size limit. */
async function readLogo(file: File) {
  const bitmap = await createImageBitmap(file);
  for (const max of [240, 180, 120]) {
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/png");
    if (url.length <= LOGO_MAX_LENGTH) return url;
  }
  throw new Error("too large");
}

function StyleSelect<T extends keyof typeof names>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(next) => onChange(next as T)}>
        <SelectTrigger id={id} className="w-full bg-card px-3">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="start">
          {options.map((option) => (
            <SelectItem key={option} value={option} className="py-2">
              {names[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function QrDesigner({
  linkId,
  slug,
  saved,
  initial,
}: {
  linkId: string;
  slug: string;
  saved: QrStyle | null;
  initial: QrStyle;
}) {
  const router = useRouter();
  const [style, setStyle] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const warning = contrastProblem(style.foreground, style.background);
  const set = (change: Partial<QrStyle>) => {
    setError(null);
    setStyle((current) => ({ ...current, ...change }));
  };

  const submit = () =>
    startTransition(async () => {
      const result = await saveQrCode(linkId, style);
      if (result.error) {
        setError(result.error);
        return;
      }
      toast.success(saved ? "QR Code saved" : "QR Code created");
      router.push(`/dashboard/links/${linkId}`);
    });

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
      <div className="grid gap-5 rounded-xl border bg-card p-5 sm:p-6">
        {(error || warning) && (
          <Alert variant="destructive" role="status">
            <AlertDescription>{error ?? warning}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {([
            ["foreground", "Code colour"],
            ["background", "Background colour"],
          ] as const).map(([key, label]) => (
            <div key={key} className="grid gap-2">
              <Label htmlFor={key}>{label}</Label>
              <Input
                id={key}
                type="color"
                className="h-9 w-full cursor-pointer bg-card p-1"
                value={style[key]}
                onChange={(event) => set({ [key]: event.target.value })}
              />
            </div>
          ))}
        </div>

        <div className="grid gap-4 border-t pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <StyleSelect
              id="dot_style"
              label="Pattern"
              value={style.dot_style}
              options={DOT_STYLES}
              onChange={(dot_style) => set({ dot_style })}
            />
            <StyleSelect
              id="corner_style"
              label="Corners"
              value={style.corner_style}
              options={CORNER_STYLES}
              onChange={(corner_style) => set({ corner_style })}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="logo">Logo (PNG or JPEG)</Label>
            <Input
              id="logo"
              type="file"
              accept="image/png,image/jpeg"
              className="bg-card py-2"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                // Cleared so the same file can be chosen again after removing it.
                event.target.value = "";
                if (!file) return;
                try {
                  set({ logo: await readLogo(file) });
                } catch {
                  setError("Could not use that image. Try a smaller PNG or JPEG.");
                }
              }}
            />
          </div>
          {style.logo && (
            <Button variant="outline" size="sm" className="w-fit" onClick={() => set({ logo: null })}>
              Remove logo
            </Button>
          )}
        </div>
      </div>

      <aside className="grid justify-items-center gap-4 rounded-xl border bg-card p-5">
        <QrImage slug={slug} style={style} className="size-56 rounded-md border" />
        <p className="text-center text-sm text-muted-foreground">
          Scan the code with your phone before printing it
        </p>
        {saved && <QrDownloads slug={slug} style={saved} />}
        <div className="flex w-full gap-2">
          <Button asChild variant="ghost" className="flex-1">
            <Link href={`/dashboard/links/${linkId}`}>Cancel</Link>
          </Button>
          <Button className="flex-1" onClick={submit} disabled={pending || Boolean(warning)}>
            {pending ? "Saving…" : saved ? "Save design" : "Create QR Code"}
          </Button>
        </div>
        {saved && <p className="text-xs text-muted-foreground">Downloads use the saved design</p>}
      </aside>
    </div>
  );
}
