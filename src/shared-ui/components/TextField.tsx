"use client";

import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import { Eye, EyeOff } from "lucide-react";
import React, {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  useId,
  useState,
} from "react";

import FormControl from "@/shared-ui/components/Form/FormControl";
import FormHelperText from "@/shared-ui/components/Form/FormHelperText";
import FormLabel from "@/shared-ui/components/Form/FormLabel";

type Variant = "outlined" | "filled" | "custom";

type Size = "lg" | "md" | "sm";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: ReactNode;
  helperText?: string;
  variant?: Variant;
  size?: Size;
  error?: boolean | string;
  success?: boolean;
  leftIcon?: LucideIcon | React.ComponentType<{ className?: string }>;
  rightIcon?: LucideIcon | React.ComponentType<{ className?: string }>;
  onRightIconClick?: () => void;
  enablePasswordToggle?: boolean;
  maxLengthValue?: number;
  minLengthValue?: number;
  showCounter?: boolean;
}

const sizeMap: Record<Size, string> = {
  lg: "h-12 text-base px-4",
  md: "h-11 text-sm px-3",
  sm: "h-9 text-xs px-2",
};

const variantMap: Record<Variant, string> = {
  outlined: "border bg-white",
  filled: "bg-gray-100 border border-transparent",
  custom: "border rounded-xl bg-white",
};

const TextField = forwardRef<HTMLInputElement, Props>(
  (
    {
      label,
      helperText,
      variant = "outlined",
      size = "md",
      error,
      success,
      leftIcon: LeftIcon,
      rightIcon: RightIcon,
      onRightIconClick,
      enablePasswordToggle,
      type = "text",
      disabled,
      className,
      maxLengthValue,
      minLengthValue,
      showCounter,
      onChange,
      value,
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    const [showPassword, setShowPassword] = useState(false);
    const [internalError, setInternalError] = useState<string | null>(null);

    const isPassword = type === "password";
    const inputType =
      enablePasswordToggle && isPassword
        ? showPassword
          ? "text"
          : "password"
        : type;
    const ToggleIcon = showPassword ? EyeOff : Eye;

    const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
      const newValue = e.target.value;

      if (maxLengthValue && newValue.length > maxLengthValue) {
        return;
      }

      if (minLengthValue && newValue.length < minLengthValue) {
        setInternalError(`Minimal ${minLengthValue} karakter`);
      } else {
        setInternalError(null);
      }

      onChange?.(e);
    };

    const externalErrorMessage = typeof error === "string" ? error : null;
    const externalErrorBoolean =
      typeof error === "boolean" ? error : !!externalErrorMessage;
    const finalError = externalErrorBoolean || !!internalError;
    const finalMessage = internalError ?? externalErrorMessage ?? null;

    return (
      <FormControl error={finalError} success={success} disabled={disabled}>
        {label && <FormLabel htmlFor={inputId}>{label}</FormLabel>}

        <div className="relative flex items-center">
          {LeftIcon && (
            <LeftIcon size={16} className="absolute left-3 text-gray-400" />
          )}

          <input
            ref={ref}
            id={inputId}
            type={inputType}
            disabled={disabled}
            value={value}
            onChange={handleChange}
            maxLength={maxLengthValue}
            suppressHydrationWarning
            className={clsx(
              "w-full rounded-lg outline-none transition-all",
              "text-gray-800",
              "placeholder:text-gray-600",
              sizeMap[size],
              variantMap[variant],
              finalError && "border-red-500 focus:ring-2 focus:ring-red-200",
              success &&
                !finalError &&
                "border-green-500 focus:ring-2 focus:ring-green-200",
              !finalError &&
                !success &&
                "border-gray-300 focus:border-[var(--color-primary-600)] focus:ring-2 focus:ring-emerald-500/20",
              LeftIcon && "pl-9",
              (RightIcon || (enablePasswordToggle && isPassword)) && "pr-11",
              disabled && "bg-gray-100 text-gray-400 cursor-not-allowed",
              className,
            )}
            {...props}
          />

          {enablePasswordToggle && isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
              }
              className="absolute right-1.5 flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-md text-gray-400 hover:text-gray-600"
              tabIndex={-1}
            >
              <ToggleIcon size={18} />
            </button>
          )}

          {!enablePasswordToggle && RightIcon && (
            <button
              type="button"
              onClick={onRightIconClick}
              className="absolute right-3 text-gray-400 hover:text-gray-600 cursor-pointer"
              tabIndex={-1}
            >
              <RightIcon size={16} />
            </button>
          )}
        </div>

        <div className="mt-1 space-y-1">
          {finalMessage && (
            <FormHelperText error>{finalMessage}</FormHelperText>
          )}

          {!finalMessage && helperText && (
            <FormHelperText success={success}>{helperText}</FormHelperText>
          )}

          {showCounter && maxLengthValue && (
            <div className="text-right text-xs text-gray-400">
              {String(value ?? "").length} / {maxLengthValue}
            </div>
          )}
        </div>
      </FormControl>
    );
  },
);

TextField.displayName = "TextField";

export default TextField;
