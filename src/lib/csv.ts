/** Escapes one CSV field per RFC 4180, and defuses spreadsheet formula injection. */
export function csvField(value: string | number | null | undefined): string {
  if (value == null) return "";
  let s = String(value);
  // A cell starting with = + - @ runs as a formula in Excel and Sheets.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(headers: string[], rows: Array<Array<string | number | null>>): string {
  return [headers, ...rows].map((row) => row.map(csvField).join(",")).join("\r\n") + "\r\n";
}
