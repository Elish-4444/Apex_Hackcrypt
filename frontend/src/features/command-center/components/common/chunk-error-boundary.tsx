"use client";

import React, { Component, type ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ChunkErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ChunkErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
  errorMessage: string;
}

export class ChunkErrorBoundary extends Component<ChunkErrorBoundaryProps, ChunkErrorBoundaryState> {
  constructor(props: ChunkErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, isChunkError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ChunkErrorBoundaryState {
    const isChunk =
      error?.name === "ChunkLoadError" ||
      error?.message?.includes("Failed to load chunk") ||
      error?.message?.includes("Loading chunk");

    return {
      hasError: true,
      isChunkError: isChunk,
      errorMessage: error?.message || "An unexpected error occurred while loading this view.",
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ChunkErrorBoundary caught error:", error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, isChunkError: false, errorMessage: "" });
    if (this.state.isChunkError && typeof window !== "undefined") {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
            width: "100%",
            padding: "32px",
            backgroundColor: "var(--surface-canvas, #F7F5F0)",
            color: "var(--ink-charcoal, #1C1B1A)",
            textAlign: "center",
            gap: "16px",
            fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          }}
        >
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              backgroundColor: "rgba(244, 91, 19, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--action-orange, #F45B13)",
            }}
          >
            <AlertCircle size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: "18px", fontWeight: 750, margin: "0 0 6px 0" }}>
              {this.props.fallbackTitle || "Unable to Load Module"}
            </h2>
            <p
              style={{
                fontSize: "13px",
                color: "var(--ink-muted, #706E6B)",
                maxWidth: "460px",
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              {this.state.isChunkError
                ? "A new version of this module was deployed or your connection was interrupted. Please retry to load the latest module."
                : this.state.errorMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleRetry}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "9px 18px",
              borderRadius: "8px",
              backgroundColor: "var(--ink-charcoal, #1C1B1A)",
              color: "#FFFFFF",
              border: "none",
              fontSize: "13px",
              fontWeight: 650,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            }}
          >
            <RefreshCw size={14} />
            <span>Reload Module</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
