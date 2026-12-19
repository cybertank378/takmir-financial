"use client";

import Image from "next/image";
import { type FC, useState } from "react";

export type AvatarSize = "sm" | "md" | "lg" | "xl";

export interface AvatarProps {
  readonly name?: string | null;
  readonly image?: string | null;
  readonly size?: AvatarSize;
  readonly className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-20 w-20 text-2xl",
};

function toSafeText(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "";
}

function getInitials(rawName: unknown): string {
  const safeName = toSafeText(rawName);
  const cleaned = safeName.replace(/^\s+|\s+$/g, "");
  if (!cleaned) {
    return "";
  }

  const words = cleaned.split(/\s+/).filter((word) => word.length > 0);
  if (words.length === 0) {
    return "";
  }

  if (words.length === 1) {
    return (words[0]?.charAt(0) ?? "").toUpperCase();
  }

  const firstInitial = words[0]?.charAt(0) ?? "";
  const lastInitial = words[words.length - 1]?.charAt(0) ?? "";

  return `${firstInitial}${lastInitial}`.toUpperCase();
}

export const Avatar: FC<AvatarProps> = ({
  name,
  image,
  size = "md",
  className = "",
}) => {
  const [failedImageSrc, setFailedImageSrc] = useState<string | null>(null);

  const safeName = toSafeText(name);
  const trimmedName = safeName.replace(/^\s+|\s+$/g, "");
  const safeImage = toSafeText(image).replace(/^\s+|\s+$/g, "");

  const initials = getInitials(trimmedName);
  const hasImage = safeImage.length > 0 && failedImageSrc !== safeImage;
  const altText = trimmedName.length > 0 ? trimmedName : "Avatar";

  return (
    <div
      className={[
        "relative inline-flex items-center justify-center",
        "overflow-hidden rounded-full",
        hasImage ? "bg-transparent" : "bg-[#059669]",
        "font-semibold text-white select-none",
        sizeClasses[size],
        className,
      ].join(" ")}
    >
      {hasImage ? (
        <Image
          src={safeImage}
          alt={altText}
          width={80}
          height={80}
          unoptimized
          className="h-full w-full object-cover"
          onError={() => setFailedImageSrc(safeImage)}
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};

export default Avatar;
