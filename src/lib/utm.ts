export const UTM_FIELDS = [
  { key: "utm_source", label: "Source", placeholder: "newsletter" },
  { key: "utm_medium", label: "Medium", placeholder: "email" },
  { key: "utm_campaign", label: "Campaign", placeholder: "spring-sale" },
  { key: "utm_term", label: "Term", placeholder: "running shoes" },
  { key: "utm_content", label: "Content", placeholder: "header-button" },
] as const;

/** The URL being typed, with https:// assumed. Null until it is usable. */
export function parseDestination(input: string) {
  const value = input.trim();
  if (!value) return null;
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withProtocol);
    return url.hostname.includes(".") || url.hostname === "localhost" ? url : null;
  } catch {
    return null;
  }
}

/** Sets or removes one parameter and returns the new destination. */
export function setUtm(input: string, key: string, value: string) {
  const url = parseDestination(input);
  if (!url) return input;
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  return url.toString();
}
