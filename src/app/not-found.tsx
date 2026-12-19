import { Compass, Home, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--color-bg-canvas,#F8FAFC)] px-4 py-10">
      <Card className="w-full max-w-lg space-y-5 p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-[#065F46]">
          <Compass className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <div className="flex justify-center">
            <Badge color="secondary" variant="soft">
              404 · Halaman Tidak Ditemukan
            </Badge>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Halaman Tidak Tersedia di TakmirAmanah
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Alamat URL yang Anda tuju mungkin telah dipindahkan, dihapus, atau
            memerlukan hak akses workspace tertentu.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href={ROUTES.DASHBOARD}>
            <Button
              type="button"
              variant="filled"
              color="primary"
              leftIcon={<LayoutDashboard className="h-4 w-4" />}
              className="min-h-11 w-full sm:w-auto"
            >
              Ke Dashboard
            </Button>
          </Link>
          <Link href={ROUTES.HOME}>
            <Button
              type="button"
              variant="outline"
              color="secondary"
              leftIcon={<Home className="h-4 w-4" />}
              className="min-h-11 w-full sm:w-auto"
            >
              Portal Transparansi
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
