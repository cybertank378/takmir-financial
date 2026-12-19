import { describe, expect, it } from "vitest";
import { MosqueSlug } from "./MosqueSlug";

describe("MosqueSlug", () => {
  it("normalizes valid slugs", () => {
    const res = MosqueSlug.create("  Masjid-Al-Ikhlas-01 ");
    expect(res.isSuccess).toBe(true);
    expect(res.getValue().value).toBe("masjid-al-ikhlas-01");
  });

  it("rejects reserved or malformed slugs", () => {
    expect(MosqueSlug.create("takmirdigital").isFailure).toBe(true);
    expect(MosqueSlug.create("ab").isFailure).toBe(true);
    expect(MosqueSlug.create("-bad-slug").isFailure).toBe(true);
    expect(MosqueSlug.create("bad_slug").isFailure).toBe(true);
  });
});
