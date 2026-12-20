"use client";

import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Globe,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { FeatureGate } from "@/shared-ui/components/FeatureGate";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import { Modal } from "@/shared-ui/components/Modal";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";
import TextField from "@/shared-ui/components/TextField";
import { showSuccessToast } from "@/shared-ui/components/Toast";

export interface CustomDomainCardProps {
  readonly mosque: MosqueResponseDTO;
  readonly baseDomain?: string;
  readonly compact?: boolean;
  readonly isLoading?: boolean;
  readonly canManage?: boolean;
  readonly verifyError?: string | null;
  readonly onSaveDomain: (domain: string) => Promise<void> | void;
  readonly onVerifyDomain: () => Promise<void> | void;
  readonly onRemoveDomain: () => Promise<void> | void;
}

const DEFAULT_BASE_DOMAIN =
  process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com";

function getDomainStatusPill(status: MosqueResponseDTO["customDomainStatus"]): {
  label: string;
  tone: "slate" | "amber" | "emerald" | "red";
} {
  switch (status) {
    case "VERIFIED":
      return { label: "Aktif (SSL Terverifikasi)", tone: "emerald" };
    case "PENDING_DNS":
      return { label: "Menunggu Verifikasi DNS", tone: "amber" };
    case "FAILED":
      return { label: "Verifikasi DNS Gagal", tone: "red" };
    default:
      return { label: "Belum Dikonfigurasi", tone: "slate" };
  }
}

export function CustomDomainCard({
  mosque,
  baseDomain = DEFAULT_BASE_DOMAIN,
  compact = false,
  isLoading = false,
  canManage = true,
  verifyError = null,
  onSaveDomain,
  onVerifyDomain,
  onRemoveDomain,
}: CustomDomainCardProps) {
  const [domainInput, setDomainInput] = useState(mosque.customDomain ?? "");
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  const defaultSubdomainUrl = `https://${mosque.slug}.${baseDomain}`;
  const cnameTarget = `cname.${baseDomain}`;
  const statusPill = getDomainStatusPill(mosque.customDomainStatus);
  const activeDomain = mosque.customDomain ?? "";

  const copyToClipboard = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showSuccessToast(`${label} berhasil disalin.`);
    } catch {
      showSuccessToast(`${label}: ${value}`);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = domainInput.trim().toLowerCase();
    if (!cleaned) return;
    await onSaveDomain(cleaned);
  };

  const handleConfirmRemove = async () => {
    await onRemoveDomain();
    setDomainInput("");
    setConfirmRemoveOpen(false);
  };

  return (
    <>
      <Card
        title="Subdomain & Custom Domain Masjid"
        subtitle="Kelola alamat portal transparansi masjid Anda melalui subdomain default atau domain resmi milik masjid."
        headerAction={
          <StatusPill label={statusPill.label} tone={statusPill.tone} />
        }
      >
        <div className={compact ? "space-y-4" : "space-y-6"}>
          {/* Default MVP Subdomain */}
          {compact ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/50 px-3.5 py-2.5 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-semibold text-[#065F46]">
                  Subdomain Bawaan:
                </span>
                <span className="truncate font-mono font-semibold text-slate-900">
                  {defaultSubdomainUrl}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<Copy className="h-3.5 w-3.5" />}
                onClick={() =>
                  void copyToClipboard(defaultSubdomainUrl, "Tautan subdomain")
                }
                className="min-h-8 shrink-0 px-2.5"
              >
                Salin
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold tracking-wide text-[#065F46] uppercase">
                    Subdomain Default Masjid (MVP)
                  </p>
                  <p className="truncate font-mono text-sm font-semibold text-slate-900">
                    {defaultSubdomainUrl}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Copy className="h-4 w-4" />}
                  onClick={() =>
                    void copyToClipboard(
                      defaultSubdomainUrl,
                      "Tautan subdomain",
                    )
                  }
                  className="min-h-11 w-full sm:w-auto"
                >
                  Salin Tautan
                </Button>
              </div>
            </div>
          )}

          {/* Custom Domain Section — Feature Gated (PRO / ENTERPRISE) */}
          <FeatureGate
            feature="custom_domain"
            planCode={mosque.planCode}
            subscriptionStatus={mosque.subscriptionStatus}
          >
            {/* Verified State */}
            {mosque.customDomainStatus === "VERIFIED" && activeDomain ? (
              <div className="space-y-4 rounded-xl border border-emerald-200 bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-[#059669]" />
                      <span className="font-mono text-base font-bold text-slate-900">
                        {activeDomain}
                      </span>
                      <Badge color="success" variant="soft">
                        Aktif (SSL Terverifikasi)
                      </Badge>
                    </div>
                    {mosque.customDomainVerifiedAt && (
                      <p className="text-xs text-slate-500">
                        Terverifikasi pada {mosque.customDomainVerifiedAt}
                      </p>
                    )}
                  </div>

                  {canManage && (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      loading={isLoading}
                      leftIcon={<Trash2 className="h-4 w-4" />}
                      onClick={() => setConfirmRemoveOpen(true)}
                      className="min-h-11 w-full sm:w-auto"
                    >
                      Hapus Custom Domain
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              /* Input Form for Setting Custom Domain */
              <form onSubmit={handleSubmit} className="space-y-4">
                <FormControl>
                  <TextField
                    label="Custom Domain (Opsional)"
                    placeholder="keuangan.masjidalikhlas.or.id"
                    helperText={`Masukkan FQDN tanpa http:// atau https:// dan bukan subdomain *.${baseDomain}.`}
                    leftIcon={Globe}
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    disabled={isLoading || !canManage}
                  />
                </FormControl>

                {canManage && (
                  <FormActions align="right" className="border-t-0 pt-0">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={isLoading}
                      disabled={!domainInput.trim()}
                      className="min-h-11 w-full sm:w-auto"
                    >
                      Simpan Custom Domain
                    </Button>
                  </FormActions>
                )}
              </form>
            )}

            {/* Pending DNS Verification Instructions */}
            {(mosque.customDomainStatus === "PENDING_DNS" ||
              mosque.customDomainStatus === "FAILED") &&
              activeDomain && (
                <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-slate-900">
                      Instruksi Konfigurasi DNS
                    </h3>
                    <p className="text-xs text-slate-600">
                      Tambahkan dua record DNS berikut pada penyedia domain Anda
                      (Cloudflare, Niagahoster, Rumahweb, dll.), lalu klik
                      tombol verifikasi.
                    </p>
                    <p className="text-xs font-medium text-amber-900">
                      Catatan CNAME: arahkan CNAME ke{" "}
                      <span className="font-mono font-semibold">
                        {cnameTarget}
                      </span>{" "}
                      (jika menggunakan Cloudflare pada domain masjid, matikan
                      proxy / pilih DNS Only - awan abu-abu saat verifikasi).
                    </p>
                  </div>

                  {verifyError || mosque.customDomainStatus === "FAILED" ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <div className="space-y-0.5">
                        <p className="font-semibold">
                          Verifikasi DNS Gagal (DNS_VERIFICATION_FAILED)
                        </p>
                        <p>
                          {verifyError ||
                            "Record TXT atau CNAME belum terdeteksi pada DNS domain Anda. Pastikan propagasi DNS selesai dan proxy Cloudflare dimatikan (DNS Only)."}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  <div className="overflow-x-auto">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeaderCell>Type</TableHeaderCell>
                          <TableHeaderCell>Host / Name</TableHeaderCell>
                          <TableHeaderCell>Value / Target</TableHeaderCell>
                          <TableHeaderCell className="text-right">
                            Salin
                          </TableHeaderCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        <TableRow>
                          <TableCell>
                            <Badge color="info" variant="soft">
                              CNAME
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {activeDomain}
                          </TableCell>
                          <TableCell className="font-mono text-xs font-semibold text-slate-900">
                            {cnameTarget}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              leftIcon={<Copy className="h-3.5 w-3.5" />}
                              onClick={() =>
                                void copyToClipboard(
                                  cnameTarget,
                                  "Target CNAME",
                                )
                              }
                              className="min-h-11"
                            >
                              Salin
                            </Button>
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>
                            <Badge color="warning" variant="soft">
                              TXT
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            _takmiramanah-verify.{activeDomain}
                          </TableCell>
                          <TableCell className="font-mono text-xs font-semibold text-slate-900">
                            {mosque.customDomainVerifyToken ??
                              "takmiramanah-verify-pending"}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              leftIcon={<Copy className="h-3.5 w-3.5" />}
                              onClick={() =>
                                void copyToClipboard(
                                  mosque.customDomainVerifyToken ?? "",
                                  "Token TXT",
                                )
                              }
                              className="min-h-11"
                            >
                              Salin
                            </Button>
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>

                  {canManage && (
                    <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                      <Button
                        type="button"
                        variant="primary"
                        loading={isLoading}
                        leftIcon={<RefreshCw className="h-4 w-4" />}
                        onClick={() => void onVerifyDomain()}
                        className="min-h-11 w-full sm:w-auto"
                      >
                        Verifikasi DNS Sekarang
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => setConfirmRemoveOpen(true)}
                        className="min-h-11 w-full sm:w-auto"
                      >
                        Batalkan Domain
                      </Button>
                    </div>
                  )}
                </div>
              )}
          </FeatureGate>
        </div>
      </Card>

      <Modal
        open={confirmRemoveOpen}
        onClose={() => setConfirmRemoveOpen(false)}
        onSubmit={() => void handleConfirmRemove()}
        title="Hapus Custom Domain"
        subtitle="Portal masjid akan tetap dapat diakses melalui subdomain default."
        submitText="Ya, Hapus Custom Domain"
        cancelText="Batal"
        submitColor="error"
        submitLoading={isLoading}
        size="sm"
      >
        <p className="text-sm text-slate-700">
          Apakah Anda yakin ingin melepas custom domain{" "}
          <span className="font-mono font-semibold text-slate-900">
            {activeDomain}
          </span>
          ? Alamat default{" "}
          <span className="font-mono font-semibold text-[#065F46]">
            {defaultSubdomainUrl}
          </span>{" "}
          tetap aktif.
        </p>
      </Modal>
    </>
  );
}
