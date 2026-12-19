"use client";

import type { ReactNode } from "react";
import { ToastViewport } from "@/shared-ui/components/Toast";
import "react-toastify/dist/ReactToastify.css";

export interface AppToastProviderProps {
  readonly children: ReactNode;
}

export function AppToastProvider({ children }: AppToastProviderProps) {
  return (
    <>
      {children}
      <ToastViewport
        position="top-right"
        autoClose={3500}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="light"
      />
    </>
  );
}

export default AppToastProvider;
