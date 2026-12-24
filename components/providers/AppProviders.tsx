"use client";

import type { ReactNode } from "react";
import { AppToaster } from "@/components/providers/AppToaster";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { DataProvider } from "@/context/DataContext";
import { AuthProvider } from "@/context/AuthContext";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <QueryProvider>
        <DataProvider>
          <AuthProvider>
            {children}
            <AppToaster />
          </AuthProvider>
        </DataProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
