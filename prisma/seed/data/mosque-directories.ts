export interface SeedMosqueDirectory {
  readonly tenantId: string;
  readonly slug: string;
  readonly name: string;
  readonly address: string;
  readonly regionCode: string;
  readonly isPublic: boolean;
}

export const MOSQUE_DIRECTORY_DATA: readonly SeedMosqueDirectory[] = [
  {
    tenantId: "10000000-0000-4000-8000-000000000001",
    slug: "masjid-agung-tangerang",
    name: "Masjid Raya Al-Azhom Kota Tangerang",
    address: "Jl. Satria Sudirman, Sukaasih, Kec. Tangerang, Kota Tangerang",
    regionCode: "36.71.01",
    isPublic: true,
  },
  {
    tenantId: "10000000-0000-4000-8000-000000000002",
    slug: "masjid-al-ikhlas-cipondoh",
    name: "Masjid Jami Al-Ikhlas Cipondoh",
    address: "Jl. KH. Hasyim Ashari No. 45, Cipondoh, Kota Tangerang",
    regionCode: "36.71.05",
    isPublic: true,
  },
  {
    tenantId: "10000000-0000-4000-8000-000000000003",
    slug: "musholla-nurul-huda-karawaci",
    name: "Musholla Nurul Huda Karawaci",
    address: "Perumahan Karawaci Baru Blok C, Kec. Karawaci, Kota Tangerang",
    regionCode: "36.71.07",
    isPublic: true,
  },
];
