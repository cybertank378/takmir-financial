import { describe, expect, it } from "vitest";
import { CsvExportAdapter } from "./CsvExportAdapter";

describe("CsvExportAdapter", () => {
  it("generates CSV with UTF-8 BOM prefix, proper escaping, and formula injection protection", () => {
    const rows = [
      {
        date: "2026-12-17",
        description: 'Infaq Jumat, Kotak "Utama"',
        amount: 2500000,
        note: "=SUM(A1:A2)",
      },
      {
        date: "2026-12-18",
        description: "Bayar Listrik",
        amount: 450000,
        note: null,
      },
    ];

    const csv = CsvExportAdapter.generate(rows, [
      { header: "Tanggal", key: "date" },
      { header: "Keterangan", key: "description" },
      { header: "Nominal", key: (row) => `Rp ${row.amount}` },
      { header: "Catatan", key: "note" },
    ]);

    expect(csv.startsWith("\uFEFF")).toBe(true);

    const lines = csv.slice(1).split("\r\n");
    expect(lines).toEqual([
      "Tanggal,Keterangan,Nominal,Catatan",
      '2026-12-17,"Infaq Jumat, Kotak ""Utama""",Rp 2500000,\'=SUM(A1:A2)',
      "2026-12-18,Bayar Listrik,Rp 450000,",
    ]);
  });

  it("creates downloadable CSV Response with UTF-8 charset", async () => {
    const csv = CsvExportAdapter.generate(
      [{ a: 1 }],
      [{ header: "A", key: "a" }],
    );
    const response = CsvExportAdapter.toResponse(csv, "laporan jumat.csv");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/csv; charset=utf-8",
    );
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="laporan_jumat.csv"',
    );
  });
});
