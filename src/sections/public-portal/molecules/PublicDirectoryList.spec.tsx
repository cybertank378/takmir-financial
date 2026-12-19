// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PublicMosqueDirectoryDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { PublicDirectoryList } from "@/sections/public-portal/molecules/PublicDirectoryList";

const MOCK_ITEMS: PublicMosqueDirectoryDTO[] = [
  {
    slug: "demo-al-ikhlas",
    name: "Masjid Agung Al-Ikhlas (Demo)",
    address: "Jl. Raya Merdeka No. 12",
    regionCode: "367101",
    ltmnuCode: "LTMNU-MA-T2 36710100001",
    mosqueType: "MASJID",
    districtName: "Tangerang",
    subDistrictName: "Sukasari",
    typology: "Masjid Agung",
    capacity: 1500,
  },
  {
    slug: "musholla-birulwalidain",
    name: "Mushollah Birulwalidain",
    address: "Jl. H. Djanim No. 99",
    regionCode: "367112",
    ltmnuCode: "LTMNU-MU-T2 367112100300002",
    mosqueType: "MUSHOLLA",
    districtName: "Karang Tengah",
    subDistrictName: "Karang Timur",
    typology: "Musholla Perumahan",
    capacity: 250,
  },
];

describe("PublicDirectoryList (Triple-A)", () => {
  it("merender kode LTMNU, jenis rumah ibadah, wilayah, dan tautan Layar TV /public/<slug>/tv", () => {
    // Arrange
    const onSelectSlug = vi.fn();
    const onMosqueTypeChange = vi.fn();

    // Act
    render(
      <PublicDirectoryList
        items={MOCK_ITEMS}
        totalItems={2}
        page={1}
        pageSize={9}
        search=""
        mosqueType=""
        district=""
        isLoading={false}
        onSearchChange={vi.fn()}
        onMosqueTypeChange={onMosqueTypeChange}
        onDistrictChange={vi.fn()}
        onPageChange={vi.fn()}
        onSelectSlug={onSelectSlug}
      />,
    );

    // Assert
    expect(screen.getByText("LTMNU-MA-T2 36710100001")).toBeTruthy();
    expect(screen.getByText("Sukasari, Tangerang")).toBeTruthy();
    expect(screen.getByText("MASJID")).toBeTruthy();
    expect(screen.getByText("MUSHOLLA")).toBeTruthy();

    const tvLinks = screen.getAllByRole("link");
    expect(
      tvLinks.some(
        (a) => a.getAttribute("href") === "/public/demo-al-ikhlas/tv",
      ),
    ).toBe(true);

    fireEvent.change(screen.getByLabelText("Filter jenis rumah ibadah"), {
      target: { value: "MUSHOLLA" },
    });
    expect(onMosqueTypeChange).toHaveBeenCalledWith("MUSHOLLA");
  });

  it("menampilkan EmptyState saat daftar direktori kosong", () => {
    // Arrange & Act
    render(
      <PublicDirectoryList
        items={[]}
        totalItems={0}
        page={1}
        pageSize={9}
        search="tidak-ada"
        isLoading={false}
        onSearchChange={vi.fn()}
        onPageChange={vi.fn()}
        onSelectSlug={vi.fn()}
      />,
    );

    // Assert
    expect(screen.getByText("Belum ada masjid ditemukan")).toBeTruthy();
  });
});
