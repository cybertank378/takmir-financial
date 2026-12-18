"use client";

import { useCallback, useState } from "react";
import type {
  ForgotPasswordRequestDTO,
  LoginRequestDTO,
  RegisterTenantRequestDTO,
  ResetPasswordRequestDTO,
  VerifyEmailRequestDTO,
} from "@/modules/auth/domain/dto/AuthRequestDTO";
import type {
  AuthMessageResponseDTO,
  AuthSessionResponseDTO,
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
  };
}
