"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/shared-ui/components/Button";

const SHOW_THRESHOLD_PX = 240;

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > SHOW_THRESHOLD_PX);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleScrollTop = () => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <div
      className={[
        "fixed right-5 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-40 transition-all duration-300 motion-reduce:transition-none sm:right-6",
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0",
      ].join(" ")}
    >
      <Button
        type="button"
        shape="circle"
        variant="filled"
        color="primary"
        iconOnly
        aria-label="Kembali ke atas halaman"
        onClick={handleScrollTop}
        leftIcon={ArrowUp}
        className="h-12 w-12 shadow-lg ring-2 ring-white/80 hover:-translate-y-0.5"
      />
    </div>
  );
}
