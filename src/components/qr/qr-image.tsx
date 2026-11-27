import { qrDataUrl, type QrStyle } from "@/lib/qr-style";

export function QrImage({
  slug,
  style,
  className,
}: {
  slug: string;
  style: QrStyle;
  className?: string;
}) {
  return (
    // A generated data URL; next/image adds nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={qrDataUrl(slug, style)} alt={`QR code for ${slug}`} className={className} />
  );
}
