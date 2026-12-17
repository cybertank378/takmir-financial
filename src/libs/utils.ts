export function formatRupiah(amount: number): string {
  const isNegative = amount < 0;
  const absAmount = Math.round(Math.abs(amount));
  const formatted = new Intl.NumberFormat("id-ID").format(absAmount);
  return isNegative ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
