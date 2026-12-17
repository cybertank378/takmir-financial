export interface CsvColumn<T> {
  header: string;
  key: keyof T | ((row: T) => unknown);
}

const UTF8_BOM = "\uFEFF";

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  let str = value instanceof Date ? value.toISOString() : String(value);

  // Neutralize spreadsheet formula injection (=, +, -, @)
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

export const CsvExportAdapter = {
  generate<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
    const headerRow = columns.map((col) => escapeCsvCell(col.header)).join(",");

    const dataRows = rows.map((row) =>
      columns
        .map((col) => {
          const rawValue =
            typeof col.key === "function" ? col.key(row) : row[col.key];
          return escapeCsvCell(rawValue);
        })
        .join(","),
    );

    return `${UTF8_BOM}${[headerRow, ...dataRows].join("\r\n")}`;
  },

  toResponse(csvContent: string, filename: string): Response {
    const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "Cache-Control": "no-store",
      },
    });
  },
};
