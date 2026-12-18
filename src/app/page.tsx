import { redirect } from "next/navigation";
import { Suspense } from "react";
import { redirectByRole } from "@/libs/utils";
import { getCurrentUser } from "@/modules/auth/shared/server/serverAuth";

async function RootRedirect(): Promise<null> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  redirect(redirectByRole(user.role));
}

export default function RootPage() {
  return (
    <Suspense fallback={null}>
      <RootRedirect />
    </Suspense>
  );
}
