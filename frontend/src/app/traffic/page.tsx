"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { ChunkErrorBoundary } from "@/features/command-center/components/common/chunk-error-boundary";

const TrafficCommandShell = dynamic(
  () =>
    import("@/features/traffic/components/command-shell").then(
      (mod) => mod.TrafficCommandShell
    ),
  { ssr: false }
);

export default function TrafficLabPage() {
  return (
    <ChunkErrorBoundary fallbackTitle="PS-03 Traffic Engine Lab Interrupted">
      <Suspense fallback={null}>
        <TrafficCommandShell />
      </Suspense>
    </ChunkErrorBoundary>
  );
}
