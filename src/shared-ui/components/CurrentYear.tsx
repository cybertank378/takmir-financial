"use client";

import { useEffect, useState } from "react";
import { getCurrentJakartaYear } from "@/libs/DateUtils";

export function CurrentYear() {
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => {
    setYear(getCurrentJakartaYear());
  }, []);

  return <span suppressHydrationWarning>{year ?? ""}</span>;
}
