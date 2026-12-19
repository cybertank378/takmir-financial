import { readFile } from "node:fs/promises";

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }

  if (inQuotes) {
    throw new Error("Format CSV rusak: tanda kutip tidak ditutup");
  }

  cells.push(current.trim());
  return cells;
}

export function parseCsvContent(raw: string): Record<string, string>[] {
  const withoutBom = raw.replace(/^\uFEFF/, "");
  const lines = withoutBom
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    throw new Error("File CSV kosong atau tidak memiliki header");
  }

  const headers = parseCsvLine(lines[0] ?? "");
  if (headers.some((h) => h.length === 0)) {
    throw new Error("Header CSV tidak valid: terdapat nama kolom kosong");
  }

  const rows: Record<string, string>[] = [];
  for (let idx = 1; idx < lines.length; idx += 1) {
    const values = parseCsvLine(lines[idx] ?? "");
    if (values.length !== headers.length) {
      throw new Error(
        `Format CSV rusak pada baris ${idx + 1}: jumlah kolom (${values.length}) tidak sesuai header (${headers.length})`,
      );
    }

    const row: Record<string, string> = {};
    for (let c = 0; c < headers.length; c += 1) {
      const key = headers[c] ?? "";
      row[key] = values[c] ?? "";
    }
    rows.push(row);
  }

  return rows;
}

export async function readCsvFile(
  filePath: string,
): Promise<Record<string, string>[]> {
  const content = await readFile(filePath, "utf8");
  return parseCsvContent(content);
}
