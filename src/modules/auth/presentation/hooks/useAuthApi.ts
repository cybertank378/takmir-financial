"use client";

import { useCallback, useState } from "react";
import type {
  ChangePasswordRequestDTO,
  DemoLoginRequestDTO,
  DemoPersonaKey,
  ForgotPasswordRequestDTO,
  LoginRequestDTO,
  RegisterTenantRequestDTO,
  ResetPasswordRequestDTO,
  VerifyEmailRequestDTO,
} from "@/modules/auth/domain/dto/AuthRequestDTO";
import type {
  AuthMessageResponseDTO,
  AuthSessionResponseDTO,
  DemoPersonaDTO,
  PublicTenantIdentityDTO,
} from "@/modules/auth/domain/dto/AuthResponseDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";
import { clearPwaCaches } from "@/shared/lib/pwa/registerServiceWorker";

const authApi = createApiExecutor("/api/auth");

export function useAuthApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async <T>(fn: () => Promise<T>): Promise<T> => {
    setIsLoading(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Terjadi kesalahan autentikasi";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(
    (payload: LoginRequestDTO) =>
      run(async () => {
        const res = await authApi.post<AuthSessionResponseDTO, LoginRequestDTO>(
          "/login",
          payload,
        );
        return res.data;
      }),
    [run],
  );

  const register = useCallback(
    (payload: RegisterTenantRequestDTO) =>
      run(async () => {
        const res = await authApi.post<
          AuthSessionResponseDTO,
          RegisterTenantRequestDTO
        >("/register", payload);
        return res.data;
      }),
    [run],
  );

  const refreshToken = useCallback(
    () =>
      run(async () => {
        const res = await authApi.post<AuthSessionResponseDTO>(
          "/refresh-token",
          {},
          { skipAuthRefresh: true },
        );
        return res.data;
      }),
    [run],
  );

  const logout = useCallback(
    () =>
      run(async () => {
        const res = await authApi.post<{ loggedOut: boolean }>(
          "/logout",
          {},
          {
            skipAuthRefresh: true,
          },
        );
        await clearPwaCaches();
        return res.data;
      }),
    [run],
  );

  const verifyEmail = useCallback(
    (payload: VerifyEmailRequestDTO) =>
      run(async () => {
        const res = await authApi.post<
          AuthMessageResponseDTO,
          VerifyEmailRequestDTO
        >("/verify-email", payload);
        return res.data;
      }),
    [run],
  );

  const forgotPassword = useCallback(
    (payload: ForgotPasswordRequestDTO) =>
      run(async () => {
        const res = await authApi.post<
          AuthMessageResponseDTO,
          ForgotPasswordRequestDTO
        >("/forgot-password", payload);
        return res.data;
      }),
    [run],
  );

  const resetPassword = useCallback(
    (payload: ResetPasswordRequestDTO) =>
      run(async () => {
        const res = await authApi.post<
          AuthMessageResponseDTO,
          ResetPasswordRequestDTO
        >("/reset-password", payload);
        return res.data;
      }),
    [run],
  );

  const changePassword = useCallback(
    (payload: ChangePasswordRequestDTO) =>
      run(async () => {
        const res = await authApi.post<
          AuthMessageResponseDTO,
          ChangePasswordRequestDTO
        >("/change-password", payload);
        return res.data;
      }),
    [run],
  );

  const getTenantContext = useCallback(
    (slug?: string) =>
      run(async () => {
        const qs = slug ? `?slug=${encodeURIComponent(slug)}` : "";
        const res = await authApi.get<PublicTenantIdentityDTO | null>(
          `/tenant-context${qs}`,
          { skipAuthRefresh: true },
        );
        return res.data;
      }),
    [run],
  );

  const fetchDemoPersonas = useCallback(
    () =>
      run(async () => {
        const res = await authApi.get<DemoPersonaDTO[]>("/demo-personas", {
          skipAuthRefresh: true,
        });
        return res.data;
      }),
    [run],
  );

  const loginWithDemoPersona = useCallback(
    (persona: DemoPersonaKey) =>
      run(async () => {
        const res = await authApi.post<
          AuthSessionResponseDTO,
          DemoLoginRequestDTO
        >("/demo-login", { persona }, { skipAuthRefresh: true });
        return res.data;
      }),
    [run],
  );

  return {
    isLoading,
    error,
    login,
    register,
    refreshToken,
    logout,
    verifyEmail,
    forgotPassword,
    resetPassword,
    changePassword,
    getTenantContext,
    fetchDemoPersonas,
    loginWithDemoPersona,
  };
}
