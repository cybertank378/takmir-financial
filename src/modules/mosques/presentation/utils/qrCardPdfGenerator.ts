"use client";

import {
  LTMNU_TIER_BADGE_LABELS,
  type LtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";
import { generateStyledLtmnuQrDataUrl } from "@/modules/mosques/presentation/utils/styledQrGenerator";

export interface QrCardPdfInput {
  readonly mosqueName: string;
  readonly mosqueType: string;
  readonly ltmnuCode: string;
  readonly districtName?: string | null;
  readonly subDistrictName?: string | null;
  readonly verifiedAt?: string | null;
  readonly ltmnuTier: LtmnuRegistrationTier;
  readonly publicProfileUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat gambar untuk PDF."));
    img.src = src;
  });
}

function buildSingleImageLandscapePdfBlob(
  jpegBase64: string,
  imgWidthPx: number,
  imgHeightPx: number,
): Blob {
  const binary = atob(jpegBase64);
  const imgBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    imgBytes[i] = binary.charCodeAt(i);
  }

  // Landscape A5 (595.28 x 420.94 pt)
  const pageW = 595.28;
  const pageH = 420.94;
  const encoder = new TextEncoder();

  const header = "%PDF-1.4\n";
  const obj1 = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
  const obj2 = "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n";
  const obj3 = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`;
  const obj4Head = `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidthPx} /Height ${imgHeightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`;
  const obj4Tail = "\nendstream\nendobj\n";
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  const obj5 = `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`;

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    cursor += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    cursor += b.length;
  };

  pushStr(header);
  offsets.push(cursor);
  pushStr(obj1);
  offsets.push(cursor);
  pushStr(obj2);
  offsets.push(cursor);
  pushStr(obj3);
  offsets.push(cursor);
  pushStr(obj4Head);
  pushBytes(imgBytes);
  pushStr(obj4Tail);
  offsets.push(cursor);
  pushStr(obj5);

  const xrefOffset = cursor;
  let xref = `xref\n0 6\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  pushStr(xref);

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const output = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    output.set(c, pos);
    pos += c.length;
  }

  return new Blob([output], { type: "application/pdf" });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function downloadOfficialQrCardPdf(
  input: QrCardPdfInput,
): Promise<void> {
  const width = 1480;
  const height = 1046;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas tidak didukung pada browser ini.");
  }

  // Background
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, width, height);

  // Outer card
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#064d36";
  ctx.lineWidth = 8;
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 32);
  ctx.fill();
  ctx.stroke();

  // Emerald Header Band
  ctx.save();
  drawRoundedRect(ctx, 36, 36, width - 72, 200, 32);
  ctx.clip();
  const grad = ctx.createLinearGradient(36, 36, width - 36, 236);
  grad.addColorStop(0, "#064d36");
  grad.addColorStop(1, "#0f766e");
  ctx.fillStyle = grad;
  ctx.fillRect(36, 36, width - 72, 210);
  ctx.restore();

  // Header Typography
  ctx.fillStyle = "#a7f3d0";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(
    "LEMBAGA TA'MIR MASJID NAHDLATUL ULAMA (LTMNU) KOTA TANGERANG",
    96,
    108,
  );
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText("KARTU QR REGISTRASI RESMI MASJID & MUSHOLLA", 96, 174);

  // Left Info Block
  ctx.fillStyle = "#059669";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("TERDAFTAR & TERVERIFIKASI", 96, 320);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 52px sans-serif";
  ctx.fillText(input.mosqueName.slice(0, 34), 96, 392);

  const regionLine = [
    input.mosqueType === "MUSHOLLA" ? "Musholla" : "Masjid",
    input.subDistrictName,
    input.districtName ? `Kec. ${input.districtName}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  ctx.fillStyle = "#475569";
  ctx.font = "28px sans-serif";
  ctx.fillText(regionLine || "Kota Tangerang", 96, 444);

  // Metadata Box
  ctx.fillStyle = "#f1f5f9";
  drawRoundedRect(ctx, 96, 500, 740, 290, 24);
  ctx.fill();

  ctx.fillStyle = "#64748b";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("ID REGISTRASI LTMNU", 136, 558);
  ctx.fillStyle = "#064d36";
  ctx.font = "bold 36px monospace";
  ctx.fillText(input.ltmnuCode, 136, 610);

  const regYear = input.verifiedAt
    ? new Date(input.verifiedAt).getFullYear()
    : new Date().getFullYear();
  ctx.fillStyle = "#64748b";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("TAHUN REGISTRASI", 136, 682);
  ctx.fillText("TINGKAT SERTIFIKASI", 436, 682);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText(String(Number.isFinite(regYear) ? regYear : 2026), 136, 732);
  ctx.fillText(LTMNU_TIER_BADGE_LABELS[input.ltmnuTier], 436, 732);

  // Footer URL
  ctx.fillStyle = "#64748b";
  ctx.font = "22px sans-serif";
  ctx.fillText(
    "Pindai QR untuk melihat profil resmi & transparansi di:",
    96,
    860,
  );
  ctx.fillStyle = "#064d36";
  ctx.font = "bold 22px monospace";
  ctx.fillText(input.publicProfileUrl.slice(0, 68), 96, 902);

  // Right QR Box ("SCAN DI SINI")
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 900, 290, 480, 580, 28);
  ctx.fill();
  ctx.stroke();

  const qrDataUrl = await generateStyledLtmnuQrDataUrl(
    input.publicProfileUrl,
    380,
  );
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, 950, 330, 380, 380);

  // Center emblem badge on QR (rounded square #064d36 with white NU mark)
  ctx.fillStyle = "#064d36";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 1104, 484, 72, 72, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("NU", 1140, 528);

  // Dark emerald code pill below QR
  ctx.fillStyle = "#064d36";
  drawRoundedRect(ctx, 932, 732, 416, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px monospace";
  ctx.fillText(input.ltmnuCode, 1140, 765);

  ctx.fillStyle = "#475569";
  ctx.font = "20px sans-serif";
  ctx.fillText("Scan QR Code untuk melihat profil data masjid", 1140, 822);
  ctx.textAlign = "left";

  // Bottom dark emerald footer bar
  ctx.save();
  drawRoundedRect(ctx, 36, height - 110, width - 72, 74, 24);
  ctx.clip();
  ctx.fillStyle = "#064d36";
  ctx.fillRect(36, height - 110, width - 72, 74);
  ctx.fillStyle = "#ecfdf5";
  ctx.font = "italic 22px sans-serif";
  ctx.fillText(
    '"Bersama Takmir; Menjaga Tradisi, Menggerakkan Peradaban"',
    96,
    height - 64,
  );
  ctx.textAlign = "right";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("www.ltmnukotatangerang.com", width - 96, height - 64);
  ctx.textAlign = "left";
  ctx.restore();

  const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.94);
  const base64 = jpegDataUrl.split(",")[1] ?? "";
  const pdfBlob = buildSingleImageLandscapePdfBlob(base64, width, height);

  const objectUrl = URL.createObjectURL(pdfBlob);
  const link = document.createElement("a");
  const safeCode = input.ltmnuCode.replace(/[^a-zA-Z0-9_-]+/g, "-");
  link.href = objectUrl;
  link.download = `Kartu-QR-${safeCode}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}
