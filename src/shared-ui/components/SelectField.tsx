// Files: src/shared-ui/component/SelectField.tsx

"use client";

import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import {
  forwardRef,
  type ReactNode,
  type SelectHTMLAttributes,
  useId,
} from "react";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormHelperText from "@/shared-ui/components/Form/FormHelperText";
import FormLabel from "@/shared-ui/components/Form/FormLabel";

type Variant = "outlined" | "filled" | "custom";
type Size = "lg" | "md" | "sm";

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

interface Props extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label?: ReactNode;
  helperText?: string;
  variant?: Variant;
  size?: Size;
  options?: readonly SelectOption[];
  placeholder?: string;

  // Sama seperti TextField
  error?: boolean | string;

  success?: boolean;
  className?: string;
  wrapperClassName?: string;
}

const sizeMap: Record<Size, string> = {
  lg: "h-12 px-4 text-base",
  md: "h-11 px-3 text-sm",
  sm: "h-9 px-2 text-xs",
};

const variantMap: Record<Variant, string> = {
  outlined: "border bg-white",
  filled: "border border-transparent bg-gray-100",
  custom: "rounded-xl border bg-white",
};

const SelectField = forwardRef<HTMLSelectElement, Props>(
  (
    {
      label,
      helperText,
      variant = "outlined",
      size = "md",
      error,
      success,
      className,
      wrapperClassName,
      children,
      options,
      placeholder,
      disabled,
      name,
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const externalErrorMessage = typeof error === "string" ? error : null;

    const finalError =
      typeof error === "boolean" ? error : Boolean(externalErrorMessage);

    return (
      <FormControl
        error={finalError}
        success={success}
        disabled={disabled}
        className={wrapperClassName}
      >
        {label && <FormLabel htmlFor={selectId}>{label}</FormLabel>}

        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            suppressHydrationWarning
            name={name}
            data-field={name}
            disabled={disabled}
            className={clsx(
              "w-full appearance-none rounded-lg pr-10 text-gray-800 outline-none transition-all",
              sizeMap[size],
              variantMap[variant],
              finalError && "border-red-500 focus:ring-2 focus:ring-red-200",
              success &&
                !finalError &&
                "border-green-500 focus:ring-2 focus:ring-green-200",
              !finalError &&
                !success &&
                "border-gray-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20",
              disabled && "cursor-not-allowed bg-gray-100 text-gray-400",
              className,
            )}
            {...props}
          >
            {placeholder ? <option value="">{placeholder}</option> : null}
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-500">
            <ChevronDown size={16} />
          </div>
        </div>

        <div className="mt-1 space-y-1">
          {externalErrorMessage && (
            <FormHelperText error>{externalErrorMessage}</FormHelperText>
          )}

          {!externalErrorMessage && helperText && (
            <FormHelperText success={success}>{helperText}</FormHelperText>
          )}
        </div>
      </FormControl>
    );
  },
);

SelectField.displayName = "SelectField";

export { SelectField };
export default SelectField;
