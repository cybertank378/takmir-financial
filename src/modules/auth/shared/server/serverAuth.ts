import { getAuthContext, type SessionUser } from "@/security/AuthContext";

export async function getCurrentUser(): Promise<SessionUser | null> {
  return getAuthContext();
}
