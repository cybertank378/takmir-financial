import type { NextRequest } from "next/server";
import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { ApiError } from "@/core/errors/ApiError";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { CONSTANTS_API } from "@/libs/constants/api";
import {
  REQUEST_ID_HEADER,
  TENANT_ID_HEADER,
  TENANT_SLUG_HEADER,
} from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type {
  RamadanDailyReportDTO,
  RamadanDailyTransactionDTO,
} from "@/modules/reports/domain/dto/ReportDTO";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

interface BackendRamadanTxRaw {
  id?: string;
  description?: string;
  fund_name?: string;
  fundName?: string;
  type?: string;
  amount?: number;
  inflow?: number;
  outflow?: number;
}

interface BackendRamadanRaw {
  gregorian_date?: string;
  gregorianDate?: string;
  date?: string;
  hijri_date?: {
    formatted?: string;
    is_ramadan?: boolean;
    ramadan_day?: number;
  };
  hijri_date_formatted?: string;
  hijriDateFormatted?: string;
  is_ramadan?: boolean;
  isRamadan?: boolean;
  ramadan_day?: number;
  ramadanDay?: number;
  hijri_offset?: number;
  hijriOffset?: number;
  total_income?: number;
  total_inflow?: number;
  totalIncome?: number;
  total_expense?: number;
  total_outflow?: number;
  totalExpense?: number;
  net_balance?: number;
  closing_balance?: number;
  netBalance?: number;
  transactions?: BackendRamadanTxRaw[];
}

export async function GET(req: NextRequest) {
  return runWithRequestContext(req, async () => {
    const session = await getAuthContext();
    const guard = assertTenantAutonomousAccess(session);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }

    const url = new URL(req.url);
    const date = (url.searchParams.get("date") ?? "").trim();
    const offsetRaw = Number.parseInt(
      url.searchParams.get("hijri_offset") ??
        url.searchParams.get("hijriOffset") ??
        "0",
      10,
    );
    const hijriOffset = Number.isFinite(offsetRaw)
      ? Math.max(-2, Math.min(2, offsetRaw))
      : 0;

    const upstreamParams = new URLSearchParams();
    if (date) upstreamParams.set("date", date);
    upstreamParams.set("hijri_offset", String(hijriOffset));

    const baseUrl = env.BACKEND_API_URL.replace(/\/$/, "");
    const ctx = getRequestContext();
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
      ...(session?.tenantId ? { [TENANT_ID_HEADER]: session.tenantId } : {}),
      ...(session?.tenantSlug
        ? { [TENANT_SLUG_HEADER]: session.tenantSlug }
        : {}),
      ...(session?.accessToken
        ? {
            Authorization: `Bearer ${session.accessToken}`,
            Cookie: `${env.TAKMIR_SESSION_COOKIE_NAME}=${session.accessToken}`,
          }
        : {}),
    };

    try {
      const upstreamRes = await fetch(
        `${baseUrl}${CONSTANTS_API.REPORTS.RAMADAN_DAILY}?${upstreamParams.toString()}`,
        {
          method: "GET",
          headers,
          cache: "no-store",
        },
      );

      const json = (await upstreamRes.json().catch(() => null)) as {
        data?: BackendRamadanRaw;
        error?: { message?: string; code?: string };
        message?: string;
      } | null;

      if (!upstreamRes.ok) {
        return HttpResultHandler.fromError(
          new ApiError(
            json?.error?.message ??
              json?.message ??
              "Gagal mengambil laporan kas harian Ramadan.",
            {
              statusCode: upstreamRes.status,
              code: json?.error?.code ?? "ERR_RAMADAN_REPORT",
            },
          ),
        );
      }

      const raw = json?.data ?? {};
      const totalIncome = Math.round(
        raw.total_income ?? raw.total_inflow ?? raw.totalIncome ?? 0,
      );
      const totalExpense = Math.round(
        raw.total_expense ?? raw.total_outflow ?? raw.totalExpense ?? 0,
      );
      const transactions: RamadanDailyTransactionDTO[] = (
        raw.transactions ?? []
      ).map((tx, idx) => {
        const inflow = Math.round(tx.inflow ?? 0);
        const outflow = Math.round(tx.outflow ?? 0);
        const type: "INCOME" | "EXPENSE" =
          tx.type?.toUpperCase() === "EXPENSE" || outflow > 0
            ? "EXPENSE"
            : "INCOME";
        return {
          id: tx.id ?? `ramadan-tx-${idx}`,
          description: tx.description ?? "-",
          fundName: tx.fund_name ?? tx.fundName ?? "Dana Masjid",
          type,
          amount: Math.round(
            tx.amount ?? (type === "INCOME" ? inflow : outflow),
          ),
        };
      });

      const dto: RamadanDailyReportDTO = {
        gregorianDate:
          raw.gregorian_date ??
          raw.gregorianDate ??
          raw.date ??
          date ??
          new Date().toISOString().slice(0, 10),
        hijriDateFormatted:
          raw.hijri_date?.formatted ??
          raw.hijri_date_formatted ??
          raw.hijriDateFormatted ??
          "-",
        isRamadan: Boolean(
          raw.hijri_date?.is_ramadan ??
            raw.is_ramadan ??
            raw.isRamadan ??
            false,
        ),
        ramadanDay: Math.round(
          raw.hijri_date?.ramadan_day ?? raw.ramadan_day ?? raw.ramadanDay ?? 0,
        ),
        hijriOffset: raw.hijri_offset ?? raw.hijriOffset ?? hijriOffset,
        totalIncome,
        totalExpense,
        netBalance: Math.round(
          raw.net_balance ??
            raw.closing_balance ??
            raw.netBalance ??
            totalIncome - totalExpense,
        ),
        transactions,
      };

      return HttpResultHandler.fromResult(Result.ok(dto), {
        message: "Laporan kas harian Ramadan berhasil diambil",
      });
    } catch {
      return HttpResultHandler.fromError(
        new ApiError("Tidak dapat menghubungi layanan Reporting API Gateway.", {
          statusCode: 503,
          code: "ERR_RAMADAN_NETWORK",
        }),
      );
    }
  });
}
