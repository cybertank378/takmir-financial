# GEMINI.md

File ini merujuk langsung ke buku panduan utama **`AGENTS.md`**.
Seluruh instruksi, perintah build/test (`biome`, `vitest`, `prisma`), aturan mutlak Hexagonal DDD, dan kewajiban penggunaan komponen `src/shared-ui/components/*.tsx` di `AGENTS.md` berlaku penuh untuk Gemini.

## Ringkasan Cepat Sebelum Mengubah Kode
1. Baca `AGENTS.md`, `docs/ARCHITECTURE.md`, dan `docs/MEMORY.md` terlebih dahulu.
2. Cek `docs/PHASES.md` untuk mengetahui item tugas yang sedang aktif.
3. Jangan pernah membuat UI mentah tanpa `src/shared-ui/components/*.tsx`.
4. Jangan pernah menaruh logika bisnis di `src/app/**/route.ts` atau `src/app/**/page.tsx`.
5. Jalankan `npx biome check .`, `npm run typecheck`, dan `npm run test` sebelum menandai tugas selesai.
