/** Parses CSV, including quoted fields with commas, quotes and line breaks. */
export function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') field += text[++i];
      else quoted = false;
    } else if (char === '"' && !field) quoted = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += char;
  }
  row.push(field);
  rows.push(row);

  return rows.filter((cells) => cells.some((cell) => cell.trim()));
}

/** Quotes a cell and stops spreadsheets from running it as a formula. */
export function toCsv(rows: string[][]) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const safe = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
          return `"${safe.replaceAll('"', '""')}"`;
        })
        .join(","),
    )
    .join("\r\n");
}

export const BULK_LIMIT = 100;

/** Rows of url, title, back-half. A header line is optional. */
export function parseBulkRows(text: string) {
  const rows = parseCsv(text.replace(/^﻿/, ""));
  if (/^(destination_)?url$/i.test(rows[0]?.[0]?.trim() ?? "")) rows.shift();

  return rows.map(([url = "", title = "", slug = ""]) => ({
    url: url.trim(),
    title: title.trim(),
    slug: slug.trim(),
  }));
}
