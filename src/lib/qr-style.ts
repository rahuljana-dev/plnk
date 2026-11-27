import QRCode from "qrcode";
import { z } from "zod";

import { shortUrl } from "@/lib/links";

export const DOT_STYLES = ["square", "rounded", "dots"] as const;
export const CORNER_STYLES = ["square", "rounded"] as const;
export const LOGO_MAX_LENGTH = 100_000;

export type QrStyle = {
  foreground: string;
  background: string;
  dot_style: (typeof DOT_STYLES)[number];
  corner_style: (typeof CORNER_STYLES)[number];
  logo: string | null;
};

export const DEFAULT_QR_STYLE: QrStyle = {
  foreground: "#171717",
  background: "#ffffff",
  dot_style: "square",
  corner_style: "square",
  logo: null,
};

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const c = parseInt(hex.slice(start, start + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Scanners need a dark code on a clearly lighter background. */
export function contrastProblem(foreground: string, background: string) {
  const fg = luminance(foreground);
  const bg = luminance(background);
  if (fg >= bg) return "Make the code darker than the background.";
  if ((bg + 0.05) / (fg + 0.05) < 4) {
    return "These colours are too similar to scan reliably.";
  }
  return null;
}

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour.");

export const qrStyleSchema = z
  .object({
    foreground: color,
    background: color,
    dot_style: z.enum(DOT_STYLES),
    corner_style: z.enum(CORNER_STYLES),
    logo: z
      .string()
      .max(LOGO_MAX_LENGTH, "That logo is too large.")
      .regex(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/, "Use a PNG or JPEG logo.")
      .nullable(),
  })
  .superRefine(({ foreground, background }, ctx) => {
    const message = contrastProblem(foreground, background);
    if (message) ctx.addIssue({ code: "custom", message });
  });

const MARGIN = 2;

/**
 * Draws the QR code for a short link as SVG. Every value placed in the markup
 * is validated by qrStyleSchema or the database first.
 */
export function renderQrSvg(slug: string, style: QrStyle) {
  // The marker lets analytics tell scans apart from clicks.
  const { modules } = QRCode.create(`${shortUrl(slug)}?qr=1`, {
    // A logo hides part of the code, so use the strongest error correction.
    errorCorrectionLevel: style.logo ? "H" : "M",
  });
  const count = modules.size;
  const size = count + MARGIN * 2;
  const { foreground, background, dot_style, corner_style, logo } = style;

  const corners = [
    [0, 0],
    [count - 7, 0],
    [0, count - 7],
  ];
  const inCorner = (x: number, y: number) =>
    corners.some(([cx, cy]) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7);

  let data = "";
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (!modules.get(y, x) || inCorner(x, y)) continue;
      const px = x + MARGIN;
      const py = y + MARGIN;
      if (dot_style === "square") data += `M${px} ${py}h1v1h-1z`;
      else if (dot_style === "dots") {
        data += `M${px} ${py + 0.5}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0z`;
      } else {
        data += `M${px + 0.35} ${py}h.3q.35 0 .35 .35v.3q0 .35 -.35 .35h-.3q-.35 0 -.35 -.35v-.3q0 -.35 .35 -.35z`;
      }
    }
  }

  const rounded = corner_style === "rounded";
  const finders = corners
    .map(([cx, cy]) => {
      const x = cx + MARGIN;
      const y = cy + MARGIN;
      return (
        `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="${rounded ? 1.8 : 0}" fill="none" stroke="${foreground}"/>` +
        `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${rounded ? 0.9 : 0}" fill="${foreground}"/>`
      );
    })
    .join("");

  let center = "";
  if (logo) {
    const box = count * 0.22;
    const at = (size - box) / 2;
    center =
      `<rect x="${at - 0.5}" y="${at - 0.5}" width="${box + 1}" height="${box + 1}" rx="1" fill="${background}"/>` +
      `<image x="${at}" y="${at}" width="${box}" height="${box}" href="${logo}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="1024" height="1024">` +
    `<rect width="${size}" height="${size}" fill="${background}"/>` +
    `<path d="${data}" fill="${foreground}"/>${finders}${center}</svg>`
  );
}

export const qrDataUrl = (slug: string, style: QrStyle) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderQrSvg(slug, style))}`;
