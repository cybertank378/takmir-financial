"use client";

import clsx from "clsx";
import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  useId,
} from "react";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormHelperText from "@/shared-ui/components/Form/FormHelperText";
import FormLabel from "@/shared-ui/components/Form/FormLabel";

export interface CurrencyFieldProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "value" | "onChange" | "type" | "size"
  > {
  readonly label?: ReactNode;
  readonly helperText?: string;
  readonly error?: boolean | string;
  readonly value?: number | null;
  readonly onChange?: (value: number | null) => void;
  readonly maxAmount?: number;
  readonly wrapperClassName?: string;
}

export function formatRupiahInput(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "";
  }
  const integer = Math.max(0, Math.trunc(value));
  return `Rp ${new Intl.NumberFormat("id-ID").format(integer)}`;
}

export function parseRupiahInput(
  raw: string,
): number | null | "REJECT_NEGATIVE" {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  // Reject negative numbers explicitly
  if (trimmed.includes("-")) {
    return "REJECT_NEGATIVE";
  }

  // Strip Indonesian decimal comma if pasted (e.g. "1000,50" -> "1000")
  const withoutCommaDecimal = trimmed.split(",")[0] ?? "";

  // Strip dot-decimal if user typed a float like "100.5" or "100.25"
  const withoutFloatDot = /^\d+\.\d{1,2}$/.test(withoutCommaDecimal)
    ? (withoutCommaDecimal.split(".")[0] ?? "")
    : withoutCommaDecimal;

  const digitsOnly = withoutFloatDot.replace(/\D/g, "");
  if (digitsOnly.length === 0) {
    return null;
  }

  const parsed = Number.parseInt(digitsOnly, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

const CurrencyField = forwardRef<HTMLInputElement, CurrencyFieldProps>(
  (
    {
      label,
      helperText,
      error,
      value,
      onChange,
      maxAmount = Number.MAX_SAFE_INTEGER,
      className,
      wrapperClassName,
      required,
      disabled,
      placeholder = "Rp 0",
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorMessage = typeof error === "string" ? error : undefined;
    const hasError = Boolean(error);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const parsed = parseRupiahInput(event.target.value);
      if (parsed === "REJECT_NEGATIVE") {
        return;
      }
      if (parsed !== null && parsed > maxAmount) {
        onChange?.(maxAmount);
        return;
      }
      onChange?.(parsed);
    };

    return (
      <FormControl className={wrapperClassName}>
        {label ? (
          <FormLabel htmlFor={inputId}>
            {label}
            {required ? <span className="ml-0.5 text-red-600">*</span> : null}
          </FormLabel>
        ) : null}

        <input
          {...props}
          ref={ref}
          id={inputId}
          type="text"
          inputMode="numeric"
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          value={formatRupiahInput(value)}
          onChange={handleChange}
          aria-invalid={hasError}
          className={clsx(
            "h-11 w-full rounded-lg border bg-white px-3 text-right font-mono text-sm font-semibold tabular-nums text-[var(--color-text-primary)] outline-none transition-colors",
            "placeholder:font-sans placeholder:font-normal placeholder:text-[var(--color-text-muted)]",
            hasError
              ? "border-[var(--color-expense)] focus:ring-2 focus:ring-red-200"
              : "border-[var(--color-border)] focus:border-[var(--color-primary-600)] focus:ring-2 focus:ring-emerald-100",
            disabled && "cursor-not-allowed bg-slate-100 text-slate-400",
            className,
          )}
        />

        {errorMessage ? (
          <FormHelperText error>{errorMessage}</FormHelperText>
        ) : helperText ? (
          <FormHelperText>{helperText}</FormHelperText>
        ) : null}
      </FormControl>
    );
  },
);

CurrencyField.displayName = "CurrencyField";

export default CurrencyField;
