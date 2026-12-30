"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Mic,
  Volume2,
  VolumeX,
  Send,
  Sparkles,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Terminal,
} from "lucide-react";
import { useVoiceCommand } from "../context/voice-command-context";

export function TacticalVoiceHud() {
  const {
    status,
    transcript,
    speechError,
    lastResult,
    isVoiceMuted,
    toggleListening,
    toggleMute,
    executeCommand,
  } = useVoiceCommand();

  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [typedInput, setTypedInput] = useState<string>("");

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    executeCommand(typedInput.trim());
    setTypedInput("");
  };

  const quickPrompts = [
    "Focus Ramkund Sacred Basin",
    "Status report on Ramkund",
    "Show medical and police units",
    "Simulate +30 min surge",
    "Switch to Apollo Hospital CAD",
    "Launch AI response planner",
  ];

  const getStatusColor = () => {
    switch (status) {
      case "listening":
        return "#059669"; // Tactical Emerald
      case "analyzing":
        return "#D97706"; // Amber
      case "executing":
        return "#F45B13"; // Vantage Action Orange
      case "speaking":
        return "#7C3AED"; // Tactical Violet
      case "error":
        return "#DC2626"; // Critical Red
      default:
        return "#F45B13"; // Vantage Action Orange
    }
  };

  const getStatusLabel = () => {
    switch (status) {
      case "listening":
        return "Recording Commander Voice...";
      case "analyzing":
        return "Jarvis analyzing tactical intent...";
      case "executing":
        return "Executing UI dispatch...";
      case "speaking":
        return "Jarvis speaking (Telnyx Ultra)...";
      case "error":
        return "Command Fault";
      default:
        return "Vantage Jarvis Tactical Voice HUD";
    }
  };

  return (
    <>
      <style>{`
        .vantage-voice-chip {
          background: #FFFFFF;
          border: 1px solid #E4DFD1;
          border-radius: 16px;
          padding: 5px 12px;
          font-size: 11px;
          font-weight: 600;
          color: #171A1E;
          cursor: pointer;
          transition: all 0.15s ease;
          box-shadow: 0 1px 2px rgba(23, 26, 30, 0.04);
        }
        .vantage-voice-chip:hover {
          background: #FFF7ED;
          border-color: rgba(244, 91, 19, 0.45);
          color: #C2410C;
          transform: translateY(-1px);
          box-shadow: 0 3px 8px rgba(244, 91, 19, 0.12);
        }
        .vantage-voice-util-btn {
          background: rgba(0, 0, 0, 0.04);
          color: #5E625D;
          border: 1px solid rgba(0, 0, 0, 0.08);
          border-radius: 8px;
          padding: 6px 8px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }
        .vantage-voice-util-btn:hover {
          background: rgba(244, 91, 19, 0.08);
          color: #F45B13;
          border-color: rgba(244, 91, 19, 0.25);
        }
        .vantage-voice-input-form:focus-within {
          border-color: #F45B13 !important;
          box-shadow: 0 0 0 3px rgba(244, 91, 19, 0.15) !important;
        }
      `}</style>

      <div
        style={{
          position: "fixed",
          bottom: "18px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          pointerEvents: "none",
        }}
      >
        <div style={{ pointerEvents: "auto", width: isExpanded ? "640px" : "auto", maxWidth: "94vw" }}>
          {/* Main Glassmorphism HUD Bar — Vantage Warm Ivory & Orange Tactical Aesthetic */}
          <motion.div
            layout
            style={{
              background: "rgba(254, 252, 248, 0.94)",
              backdropFilter: "blur(28px)",
              WebkitBackdropFilter: "blur(28px)",
              border: status === "listening"
                ? "1px solid rgba(5, 150, 105, 0.5)"
                : "1px solid rgba(228, 223, 209, 0.95)",
              boxShadow: status === "listening"
                ? "0 16px 44px -8px rgba(5, 150, 105, 0.22), 0 4px 16px rgba(0, 0, 0, 0.06), 0 0 0 1px rgba(5, 150, 105, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.95)"
                : "0 16px 44px -8px rgba(23, 26, 30, 0.16), 0 4px 16px rgba(244, 91, 19, 0.14), 0 0 0 1px rgba(244, 91, 19, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)",
              borderRadius: "24px",
              padding: isExpanded ? "14px 20px" : "10px 16px",
              color: "#171A1E",
              fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
              transition: "border-color 0.3s ease, box-shadow 0.3s ease",
            }}
          >
            {/* Header Row: Jarvis Orb, Status, and Controls */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                {/* Jarvis Glowing Tactical Orb */}
                <motion.button
                  type="button"
                  onClick={toggleListening}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.94 }}
                  title="Toggle Voice Listening (Ctrl + J or Ctrl + Space)"
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "50%",
                    background:
                      status === "listening"
                        ? "linear-gradient(135deg, #10B981, #059669)"
                        : status === "analyzing"
                        ? "linear-gradient(135deg, #F59E0B, #D97706)"
                        : status === "speaking"
                        ? "linear-gradient(135deg, #8B5CF6, #6D28D9)"
                        : status === "error"
                        ? "linear-gradient(135deg, #EF4444, #DC2626)"
                        : "linear-gradient(135deg, #FF6A2B, #F45B13)",
                    border: "2px solid rgba(255, 255, 255, 0.9)",
                    boxShadow:
                      status === "listening"
                        ? "0 0 16px rgba(16, 185, 129, 0.55), 0 2px 8px rgba(5, 150, 105, 0.35)"
                        : "0 0 16px rgba(244, 91, 19, 0.45), 0 2px 8px rgba(189, 63, 9, 0.35)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    color: "#FFFFFF",
                  }}
                >
                  {status === "listening" ? (
                    <motion.div
                      animate={{ scale: [1, 1.25, 1] }}
                      transition={{ repeat: Infinity, duration: 1.2 }}
                    >
                      <Mic size={20} />
                    </motion.div>
                  ) : (
                    <Sparkles size={20} />
                  )}
                </motion.button>

                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        background: getStatusColor(),
                        boxShadow: `0 0 8px ${getStatusColor()}90`,
                      }}
                    />
                    <span style={{ fontSize: "13px", fontWeight: 750, letterSpacing: "0.2px", color: "#171A1E" }}>
                      {getStatusLabel()}
                    </span>
                    <span
                      style={{
                        fontSize: "10px",
                        background: "rgba(244, 91, 19, 0.08)",
                        border: "1px solid rgba(244, 91, 19, 0.22)",
                        color: "#C2410C",
                        padding: "2px 7px",
                        borderRadius: "5px",
                        fontWeight: 700,
                        letterSpacing: "0.02em",
                      }}
                    >
                      Ctrl + J / Space
                    </span>
                  </div>

                  {/* Subtitle / Live Transcript Display */}
                  <div style={{ fontSize: "12px", color: "#5E625D", marginTop: "2px" }}>
                    {transcript ? (
                      <span style={{ color: "#C2410C", fontWeight: 600 }}>&ldquo;{transcript}&rdquo;</span>
                    ) : status === "listening" ? (
                      <span style={{ color: "#047857", fontWeight: 600 }}>
                        Speak now... press Ctrl+J, Ctrl+Space, or tap orb to dispatch
                      </span>
                    ) : lastResult?.tacticalSummary ? (
                      <span style={{ color: "#2B6F52", fontWeight: 500 }}>{lastResult.tacticalSummary}</span>
                    ) : (
                      <span>Command the entire UI by speaking naturally</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Utility Buttons */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="vantage-voice-util-btn"
                  title={isVoiceMuted ? "Unmute Jarvis Voice (Telnyx Ultra)" : "Mute Jarvis Voice"}
                  style={{
                    background: isVoiceMuted ? "rgba(239, 68, 68, 0.1)" : "rgba(0, 0, 0, 0.04)",
                    color: isVoiceMuted ? "#DC2626" : "#5E625D",
                    border: isVoiceMuted ? "1px solid rgba(239, 68, 68, 0.25)" : "1px solid rgba(0, 0, 0, 0.08)",
                  }}
                >
                  {isVoiceMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>

                <button
                  type="button"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="vantage-voice-util-btn"
                >
                  {isExpanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                </button>
              </div>
            </div>

            {/* Microphone Permission Warning / Speech Error Banner */}
            {speechError && (
              <div
                data-testid="speech-error-banner"
                style={{
                  marginTop: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "rgba(239, 68, 68, 0.08)",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  borderRadius: "10px",
                  padding: "8px 12px",
                  fontSize: "11.5px",
                  color: "#DC2626",
                }}
              >
                <AlertCircle size={15} color="#DC2626" style={{ flexShrink: 0 }} />
                <span>{speechError}</span>
              </div>
            )}

            {/* Expanded Drawer: Action feedback, Quick Chips & Text Command Bar */}
            {isExpanded && (
              <div
                style={{ marginTop: "14px", display: "flex", flexDirection: "column", gap: "10px" }}
              >
                {/* Last Actions Feedback Pill */}
                {lastResult?.actions && lastResult.actions.length > 0 && (
                  <div
                    data-testid="executed-actions-pill"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "rgba(16, 185, 129, 0.08)",
                      border: "1px solid rgba(16, 185, 129, 0.28)",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      fontSize: "12px",
                    }}
                  >
                    <CheckCircle2 size={15} color="#059669" />
                    <span style={{ fontWeight: 600, color: "#065F46" }}>
                      Executed: {lastResult.actions.map((a) => a.label || a.type).join(" • ")}
                    </span>
                  </div>
                )}

                {/* Quick Suggestion Chips */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {quickPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="vantage-voice-chip"
                      onClick={() => executeCommand(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {/* Text Fallback Command Input */}
                <form
                  onSubmit={handleTextSubmit}
                  className="vantage-voice-input-form"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    background: "#FFFFFF",
                    border: "1px solid rgba(228, 223, 209, 0.95)",
                    borderRadius: "12px",
                    padding: "4px 6px 4px 12px",
                    boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.03)",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Terminal size={14} color="#F45B13" style={{ flexShrink: 0 }} />
                  <input
                    type="text"
                    value={typedInput}
                    onChange={(e) => setTypedInput(e.target.value)}
                    placeholder="Or type a tactical voice command for Jarvis..."
                    style={{
                      flex: 1,
                      background: "transparent",
                      border: "none",
                      outline: "none",
                      color: "#171A1E",
                      fontSize: "12.5px",
                      fontFamily: "inherit",
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      background: "linear-gradient(135deg, #F45B13, #D9480F)",
                      border: "none",
                      borderRadius: "8px",
                      color: "#FFFFFF",
                      padding: "6px 12px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "11.5px",
                      fontWeight: 700,
                      boxShadow: "0 2px 8px rgba(244, 91, 19, 0.32)",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <span>Execute</span>
                    <Send size={12} />
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </>
  );
}
