"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";

export interface PortalSlideItem {
  readonly id: string;
  readonly tag: string;
  readonly title: string;
  readonly caption: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

const PORTAL_SLIDES: readonly PortalSlideItem[] = [
  {
    id: "isak35",
    tag: "Standar ISAK 35",
    title: "Pemisahan Dana Tidak Terikat & Dana Terikat",
    caption:
      "Setiap pemasukan infaq, wakaf, dan bantuan pembangunan langsung tercatat dalam pembukuan double-entry yang seimbang.",
    imageSrc: "/images/portal/slide-isak35.jpg",
    imageAlt:
      "Ilustrasi pembukuan masjid berbasis ISAK 35 yang memisahkan Dana Tidak Terikat dan Dana Terikat",
  },
  {
    id: "tv-mode",
    tag: "Layar TV 16:9",
    title: "Transparansi Saldo Real-Time di Ruang Masjid",
    caption:
      "Tampilkan posisi kas Jumat, 5 transaksi terakhir, dan kode QRIS resmi masjid pada layar TV kontras tinggi.",
    imageSrc: "/images/portal/slide-tv-transparency.jpg",
    imageAlt:
      "Ilustrasi layar TV transparansi keuangan masjid 16:9 dengan ringkasan saldo dan kode QRIS",
  },
  {
    id: "reconciliation",
    tag: "Audit & Rekonsiliasi",
    title: "Rekonsiliasi Mutasi Bank CSV & Kwitansi Digital",
    caption:
      "Cocokkan mutasi rekening koran bank dengan jurnal POSTED serta terbitkan kwitansi resmi untuk setiap donatur.",
    imageSrc: "/images/portal/slide-reconciliation.jpg",
    imageAlt:
      "Ilustrasi meja bendahara masjid dengan tablet rekonsiliasi mutasi bank dan kwitansi donatur digital",
  },
];

const AUTO_ADVANCE_MS = 6000;

export function PortalHeroSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const totalSlides = PORTAL_SLIDES.length;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % PORTAL_SLIDES.length);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex(
      (prev) => (prev - 1 + PORTAL_SLIDES.length) % PORTAL_SLIDES.length,
    );
  }, []);

  useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(goNext, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [goNext, isPaused]);

  const activeSlide = PORTAL_SLIDES[activeIndex] ?? PORTAL_SLIDES[0];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Sorotan fitur utama TakmirAmanah"
      className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-md shadow-slate-900/5"
    >
      {/* Viewport Gambar dengan Transisi Halus */}
      <div className="relative aspect-[16/10] max-h-[400px] w-full overflow-hidden bg-slate-50">
        {PORTAL_SLIDES.map((slide, index) => {
          const isActive = index === activeIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={[
                "absolute inset-0 transition-all duration-500 ease-out motion-reduce:transition-none",
                isActive
                  ? "z-10 translate-x-0 opacity-100"
                  : "pointer-events-none z-0 translate-x-4 opacity-0",
              ].join(" ")}
            >
              <Image
                src={slide.imageSrc}
                alt={slide.imageAlt}
                width={1280}
                height={720}
                priority={index === 0}
                className="h-full w-full object-cover"
              />
            </div>
          );
        })}

        {/* Kontrol Navigasi & Pause (Aksesibel, >= 44px) */}
        <div className="absolute right-3 bottom-3 z-20 flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/90 p-1 backdrop-blur-xs">
          <Button
            type="button"
            variant="ghost"
            color="secondary"
            size="sm"
            iconOnly
            aria-label="Slide sebelumnya"
            onClick={goPrev}
            leftIcon={ChevronLeft}
            className="min-h-11 min-w-11 text-slate-700 hover:bg-slate-100"
          />
          <Button
            type="button"
            variant="ghost"
            color="secondary"
            size="sm"
            iconOnly
            aria-label={
              isPaused ? "Lanjutkan slide otomatis" : "Jeda slide otomatis"
            }
            onClick={() => setIsPaused((prev) => !prev)}
            leftIcon={isPaused ? Play : Pause}
            className="min-h-11 min-w-11 text-slate-700 hover:bg-slate-100"
          />
          <Button
            type="button"
            variant="ghost"
            color="secondary"
            size="sm"
            iconOnly
            aria-label="Slide berikutnya"
            onClick={goNext}
            leftIcon={ChevronRight}
            className="min-h-11 min-w-11 text-slate-700 hover:bg-slate-100"
          />
        </div>
      </div>

      {/* Caption & Pemilih Slide */}
      <div className="space-y-4 border-t border-slate-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge color="success" variant="soft">
            {activeSlide.tag}
          </Badge>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            0{activeIndex + 1} / 0{totalSlides}
          </span>
        </div>

        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            {activeSlide.title}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            {activeSlide.caption}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pilih ilustrasi fitur"
          className="grid grid-cols-3 gap-2 pt-1"
        >
          {PORTAL_SLIDES.map((slide, index) => {
            const isSelected = index === activeIndex;
            return (
              <Button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                variant={isSelected ? "primary" : "outline"}
                color={isSelected ? "primary" : "secondary"}
                size="sm"
                onClick={() => setActiveIndex(index)}
                className="min-h-11 w-full truncate text-xs"
              >
                {slide.tag}
              </Button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
