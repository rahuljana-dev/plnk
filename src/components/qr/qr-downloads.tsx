"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { qrDataUrl, type QrStyle } from "@/lib/qr-style";

function save(href: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
}

/** Draws the SVG on a canvas to produce a 1024px PNG. */
async function toPng(source: string) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  canvas.getContext("2d")!.drawImage(image, 0, 0, 1024, 1024);
  return canvas.toDataURL("image/png");
}

export function QrDownloads({ slug, style }: { slug: string; style: QrStyle }) {
  async function download(format: "png" | "svg") {
    try {
      const svg = qrDataUrl(slug, style);
      save(format === "svg" ? svg : await toPng(svg), `inbit-${slug}.${format}`);
    } catch {
      toast.error("Could not create the file. Please try again.");
    }
  }

  return (
    <div className="flex gap-2">
      {(["png", "svg"] as const).map((format) => (
        <Button key={format} variant="outline" size="sm" onClick={() => download(format)}>
          <Download /> {format.toUpperCase()}
        </Button>
      ))}
    </div>
  );
}
