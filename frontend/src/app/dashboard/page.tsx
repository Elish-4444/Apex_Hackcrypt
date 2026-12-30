"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { ChunkErrorBoundary } from "@/features/command-center/components/common/chunk-error-boundary";

function DarkLoadingState() {
  return (
    <div className="flex h-dvh w-screen flex-col items-center justify-center gap-3 bg-[#09090B] text-[#F4F4F5]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#27272A] border-t-[#10B981]" />
      <div className="text-xs font-bold tracking-[0.2em]">VANTAGE</div>
      <div className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#71717A]">
        Initialising urban traffic command console…
      </div>
    </div>
  );
}

const TrafficCommandShell = dynamic(
  () =>
    import("@/features/traffic/components/command-shell").then(
      (mod) => mod.TrafficCommandShell
    ),
  {
    ssr: false,
    loading: () => <DarkLoadingState />,
  }
);

export default function DashboardPage() {
  return (
    <ChunkErrorBoundary fallbackTitle="VANTAGE Command Console Interrupted">
      <Suspense fallback={<DarkLoadingState />}>
        <TrafficCommandShell />
      </Suspense>
    </ChunkErrorBoundary>
  );
}
