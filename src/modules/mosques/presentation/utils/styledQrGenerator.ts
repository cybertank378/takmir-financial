"use client";

import QRCodeStyling from "qr-code-styling";

export async function generateStyledLtmnuQrDataUrl(
  url: string,
  size = 280,
): Promise<string> {
  const qr = new QRCodeStyling({
    width: size,
    height: size,
    type: "canvas",
    data: url,
    margin: Math.max(4, Math.round(size * 0.03)),
    qrOptions: {
      typeNumber: 0,
      mode: "Byte",
      errorCorrectionLevel: "H",
    },
    dotsOptions: {
      color: "#064d36",
      type: "extra-rounded",
    },
    cornersSquareOptions: {
      type: "extra-rounded",
      gradient: {
        type: "linear",
        rotation: Math.PI / 4,
        colorStops: [
          { offset: 0, color: "#16734f" },
          { offset: 1, color: "#064d36" },
        ],
      },
    },
    cornersDotOptions: {
      color: "#064d36",
      type: "dot",
    },
    backgroundOptions: {
      color: "#ffffff",
    },
  });

  const raw = await qr.getRawData("png");
  if (!raw) {
    throw new Error("Gagal menghasilkan gambar QR Code LTMNU.");
  }

  const blob =
    raw instanceof Blob
      ? raw
      : new Blob([new Uint8Array(raw)], { type: "image/png" });

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal mengonversi QR Code ke data URL."));
      }
    };
    reader.onerror = () => reject(new Error("Gagal membaca blob QR Code."));
    reader.readAsDataURL(blob);
  });
}
