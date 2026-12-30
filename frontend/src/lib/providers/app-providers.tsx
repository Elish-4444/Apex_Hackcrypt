"use client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryProvider } from "@/lib/providers/query-provider";
import { AuthProvider } from "@/context/auth-context";
import { VoiceCommandProvider } from "@/features/voice-command/context/voice-command-context";
import type { PropsWithChildren } from "react";

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <AuthProvider>
      <QueryProvider>
        <VoiceCommandProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </VoiceCommandProvider>
      </QueryProvider>
    </AuthProvider>
  );
}
