export type LtmnuRegistrationTier = "T1" | "T2" | "T3";

export const LTMNU_TIER_BADGE_LABELS: Readonly<
  Record<LtmnuRegistrationTier, string>
> = {
  T1: "T1 · Terverifikasi",
  T2: "T2 · Terpublikasi + QR LTMNU",
  T3: "T3 · Terpasang Papanisasi",
};

const DEFAULT_TAKMIR_DIGITAL_ORIGIN =
  "https://takmirdigital.ltmnukotatangerang.com";

export function isValidLtmnuCode(ltmnuCode?: string | null): boolean {
  const trimmed = ltmnuCode?.trim() ?? "";
  return trimmed.length > 0 && trimmed !== "-";
}

export function isMosqueQrEligible(
  verificationStatus?: string | null,
  ltmnuCode?: string | null,
): boolean {
  return (
    verificationStatus?.trim().toUpperCase() === "TERVERIFIKASI" &&
    isValidLtmnuCode(ltmnuCode)
  );
}

export function parseLtmnuRegistrationTier(
  ltmnuCode?: string | null,
  verificationStatus?: string | null,
  publicationStatus?: string | null,
): LtmnuRegistrationTier {
  const upperCode = ltmnuCode?.trim().toUpperCase() ?? "";
  if (/(?:^|[\s-])T3(?:$|[\s-])/.test(upperCode)) {
    return "T3";
  }
  if (/(?:^|[\s-])T2(?:$|[\s-])/.test(upperCode)) {
    return "T2";
  }
  if (/(?:^|[\s-])T1(?:$|[\s-])/.test(upperCode)) {
    return "T1";
  }

  const ver = verificationStatus?.trim().toUpperCase() ?? "";
  const pub = publicationStatus?.trim().toUpperCase() ?? "";
  if (ver === "TERVERIFIKASI" && pub === "DISETUJUI") {
    return "T2";
  }
  return "T1";
}

export function buildTakmirDigitalPublicProfileUrl(
  ltmnuCode?: string | null,
  backendProvidedUrl?: string | null,
): string | null {
  const explicit = backendProvidedUrl?.trim();
  if (explicit) {
    return explicit;
  }
  if (!isValidLtmnuCode(ltmnuCode)) {
    return null;
  }
  const baseOrigin = (
    (typeof process !== "undefined"
      ? process.env?.NEXT_PUBLIC_TAKMIR_DIGITAL_URL
      : undefined) || DEFAULT_TAKMIR_DIGITAL_ORIGIN
  ).replace(/\/$/, "");
  return `${baseOrigin}/profil/${encodeURIComponent((ltmnuCode ?? "").trim())}`;
}
