const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const numberFormat = new Intl.NumberFormat("en-US");

export const formatDate = (value: string) => dateFormat.format(new Date(value));
export const formatNumber = (value: number) => numberFormat.format(value);
