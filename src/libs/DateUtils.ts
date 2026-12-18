export const JAKARTA_TIMEZONE = "Asia/Jakarta";
export const INDONESIA_LOCALE = "id-ID";

function toDate(input: Date | string | number): Date {
  return input instanceof Date ? input : new Date(input);
}

export function formatJakartaDate(
  input: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = toDate(input);
  return new Intl.DateTimeFormat(INDONESIA_LOCALE, {
    timeZone: JAKARTA_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatJakartaDateTime(input: Date | string | number): string {
  const date = toDate(input);
  return new Intl.DateTimeFormat(INDONESIA_LOCALE, {
    timeZone: JAKARTA_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function toJakartaDateString(input: Date | string | number): string {
  const date = toDate(input);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function nowJakarta(): Date {
  return new Date();
}

export function getCurrentJakartaYear(referenceDate?: Date): number {
  const date = referenceDate ?? new Date();
  const yearStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIMEZONE,
    year: "numeric",
  }).format(date);
  return Number.parseInt(yearStr, 10);
}
