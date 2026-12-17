// Files: src/shared-ui/components/SearchField.tsx

"use client";

import clsx from "clsx";
import { Search, X } from "lucide-react";
import {
  type ChangeEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import Button from "@/shared-ui/components/Button";

//////////////////////////////////////////////////////////////
// TYPES
//////////////////////////////////////////////////////////////

type Size = "sm" | "md" | "lg";

/**
 * - `outlined`: white field with a gray border (forms, list filters).
 * - `subtle`: tinted field that turns white on focus (topbar, toolbars).
 */
type Variant = "outlined" | "subtle";

//////////////////////////////////////////////////////////////
// PROPS
//////////////////////////////////////////////////////////////

interface Props {
  value: string;

  onChange: (value: string) => void;

  placeholder?: string;

  size?: Size;

  debounce?: number;

  autoFocus?: boolean;

  className?: string;

  variant?: Variant;

  /** Accessible name for the input. Falls back to `placeholder`. */
  ariaLabel?: string;

  /** Accessible name for the clear button. */
  clearLabel?: string;
}

//////////////////////////////////////////////////////////////
// SIZE MAP
//////////////////////////////////////////////////////////////

const sizeMap: Record<Size, string> = {
  sm: "h-9 text-sm",

  md: "h-11 text-sm",

  lg: "h-12 text-base",
};

//////////////////////////////////////////////////////////////
// COMPONENT
//////////////////////////////////////////////////////////////

export default function SearchField({
  value,
  onChange,
  placeholder = "Search...",
  size = "md",
  debounce = 0,
  autoFocus = false,
  className,
  variant = "outlined",
  ariaLabel,
  clearLabel = "Hapus pencarian",
}: Props) {
  ////////////////////////////////////////////////////////////
  // STATE
  ////////////////////////////////////////////////////////////

  const [internalValue, setInternalValue] = useState(value);

  ////////////////////////////////////////////////////////////
  // REFS
  ////////////////////////////////////////////////////////////

  const inputRef = useRef<HTMLInputElement>(null);

  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  ////////////////////////////////////////////////////////////
  // SYNC EXTERNAL VALUE
  ////////////////////////////////////////////////////////////

  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  ////////////////////////////////////////////////////////////
  // AUTO FOCUS
  ////////////////////////////////////////////////////////////

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  ////////////////////////////////////////////////////////////
  // CLEANUP
  ////////////////////////////////////////////////////////////

  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  ////////////////////////////////////////////////////////////
  // CHANGE
  ////////////////////////////////////////////////////////////

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.value;

    setInternalValue(newValue);

    if (!debounce) {
      onChange(newValue);

      return;
    }

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      onChange(newValue);
    }, debounce);
  };

  ////////////////////////////////////////////////////////////
  // ESCAPE
  ////////////////////////////////////////////////////////////

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Escape") {
      return;
    }

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    setInternalValue("");

    onChange("");

    inputRef.current?.blur();
  };

  ////////////////////////////////////////////////////////////
  // CLEAR
  ////////////////////////////////////////////////////////////

  const handleClear = () => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    setInternalValue("");

    onChange("");

    inputRef.current?.focus();
  };

  ////////////////////////////////////////////////////////////
  // COMPUTED
  ////////////////////////////////////////////////////////////

  const hasValue = internalValue.trim().length > 0;

  ////////////////////////////////////////////////////////////
  // RENDER
  ////////////////////////////////////////////////////////////

  const isSubtle = variant === "subtle";

  return (
    <div
      className={clsx(
        "flex items-center transition-colors duration-200 focus-within:outline-none",
        isSubtle
          ? "gap-2 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 focus-within:border-emerald-600 focus-within:bg-white"
          : "gap-3 rounded-lg border border-gray-300 bg-white px-4 focus-within:border-emerald-600",
        sizeMap[size],
        className,
      )}
    >
      <Search
        size={isSubtle ? 15 : 18}
        className={clsx(
          "shrink-0",
          isSubtle ? "text-slate-400" : "text-gray-500",
        )}
        aria-hidden="true"
      />

      <input
        ref={inputRef}
        type="text"
        suppressHydrationWarning
        value={internalValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={clsx(
          "min-w-0 flex-1 border-0 bg-transparent outline-none ring-0",
          isSubtle
            ? "text-xs font-medium text-slate-700 placeholder:text-slate-400"
            : "text-sm text-gray-800 placeholder:text-gray-400",
        )}
      />

      {hasValue && (
        <Button
          type="button"
          variant="text"
          color="secondary"
          iconOnly
          size="sm"
          onClick={handleClear}
          aria-label={clearLabel}
          className="text-gray-400 hover:text-gray-600"
        >
          <X size={16} aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
