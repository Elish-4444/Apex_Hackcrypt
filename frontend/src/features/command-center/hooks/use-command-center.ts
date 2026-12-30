"use client";

import { useEffect, useState } from "react";
import type { VantageMockState } from "@/mock";
import { vantageMockSnapshot } from "@/mock/vantage.mock";
import { clientEnv } from "@/lib/env";
import { vantageApiClient } from "@/services/api-client";
import { createVantageDataSource } from "@/services/data-source";

type CommandCenterState =
  | { status: "ready"; snapshot: VantageMockState }
  | { status: "unconfigured"; message: string };

export function useCommandCenter(): CommandCenterState {
  const [state, setState] = useState<CommandCenterState>(() => {
    if (clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
      return { status: "ready", snapshot: vantageMockSnapshot };
    }
    return {
      status: "unconfigured",
      message: "Connecting to the live Vantage service…",
    };
  });

  useEffect(() => {
    let isMounted = true;
    const source = createVantageDataSource<VantageMockState>({
      useMockData: clientEnv.NEXT_PUBLIC_USE_MOCK_DATA,
      live: {
        getSnapshot: () =>
          vantageApiClient.operations.getSnapshot() as unknown as Promise<VantageMockState>,
      },
      mock: {
        getSnapshot: async () => vantageMockSnapshot,
      },
    });

    source
      .getSnapshot()
      .then((data) => {
        if (isMounted && data && data.zones) {
          setState({ status: "ready", snapshot: data });
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setState({
            status: "unconfigured",
            message:
              error instanceof Error
                ? `Live data unavailable: ${error.message}`
                : "Live data unavailable",
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
}
