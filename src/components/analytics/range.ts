export const RANGES = [7, 30, 90, 120, 365] as const;

export function parseDays(value: string | string[] | undefined) {
  return RANGES.find((days) => String(days) === value) ?? 30;
}
