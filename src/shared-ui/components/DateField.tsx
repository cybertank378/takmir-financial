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

export interface DateFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  readonly label?: ReactNode;
  readonly helperText?: string;
  readonly error?: boolean | string;
  readonly wrapperClassName?: string;
}

const DateField = forwardRef<HTMLInputElement, DateFieldProps>(
  (
    {
      label,
      helperText,
      error,
      className,
      wrapperClassName,
      required,
      disabled,
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorMessage = typeof error === "string" ? error : undefined;
    const hasError = Boolean(error);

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
          type="date"
          disabled={disabled}
          required={required}
          aria-invalid={hasError}
          className={clsx(
            "h-11 w-full rounded-lg border bg-white px-3 text-sm tabular-nums text-[var(--color-text-primary)] outline-none transition-colors",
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

DateField.displayName = "DateField";

export default DateField;
