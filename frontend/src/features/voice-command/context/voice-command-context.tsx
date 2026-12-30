"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import type {
  UIAction,
  UIStateSnapshot,
  VoiceCommandResult,
  VoiceHudStatus,
} from "../types/voice-command.types";
import { useSpeechRecognition } from "../hooks/use-speech-recognition";
import { telnyxTtsService } from "../services/telnyx-tts-service";
import { whisperSttService } from "../services/whisper-stt-service";
import { VoiceAgentService } from "../services/voice-agent-service";

interface VoiceCommandContextValue {
  status: VoiceHudStatus;
  transcript: string;
  speechError: string | null;
  lastResult: VoiceCommandResult | null;
  actionHistory: UIAction[];
  isVoiceMuted: boolean;
  activeVoice: string;
  isEngineReady: boolean;
  startListening: () => void;
  stopListening: () => void;
  toggleListening: () => void;
  toggleMute: () => void;
  setVoice: (voice: string) => void;
  executeCommand: (text: string) => Promise<VoiceCommandResult | null>;
  registerActionHandler: (handler: (action: UIAction) => void) => () => void;
  registerUiStateProvider: (provider: () => Partial<UIStateSnapshot>) => void;
}

const VoiceCommandContext = createContext<VoiceCommandContextValue | null>(null);

export function VoiceCommandProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<VoiceHudStatus>("idle");
  const [lastResult, setLastResult] = useState<VoiceCommandResult | null>(null);
  const [actionHistory, setActionHistory] = useState<UIAction[]>([]);
  const [isVoiceMuted, setIsVoiceMuted] = useState<boolean>(false);
  const [activeVoice, setActiveVoice] = useState<string>("12e85709-099c-480a-ba3e-875c41a9611a");
  const [isEngineReady, setIsEngineReady] = useState<boolean>(true);

  const actionHandlersRef = useRef<Set<(action: UIAction) => void>>(new Set());
  const uiStateProviderRef = useRef<(() => Partial<UIStateSnapshot>) | null>(null);

  // Initialize Telnyx Ultra TTS and Whisper STT engines lazily in background
  useEffect(() => {
    if (typeof window !== "undefined") {
      telnyxTtsService.initialize().then((ready) => {
        setIsEngineReady(ready);
      });
      // Pre-warm local Whisper STT pipeline so it's ready when recording stops
      whisperSttService.initialize().catch(() => {});
    }
  }, []);

  const registerActionHandler = useCallback((handler: (action: UIAction) => void) => {
    actionHandlersRef.current.add(handler);
    return () => {
      actionHandlersRef.current.delete(handler);
    };
  }, []);

  const registerUiStateProvider = useCallback((provider: () => Partial<UIStateSnapshot>) => {
    uiStateProviderRef.current = provider;
  }, []);

  const toggleMute = useCallback(() => {
    setIsVoiceMuted((prev) => {
      const next = !prev;
      if (next) {
        telnyxTtsService.stop();
      }
      return next;
    });
  }, []);

  const setVoice = useCallback((v: string) => {
    setActiveVoice(v);
    telnyxTtsService.setVoice(v);
  }, []);

  /**
   * Execute tactical command string:
   * 1. Updates status to 'analyzing'
   * 2. Queries Next.js API route or local VoiceAgentService
   * 3. Dispatches resulting UI actions
   * 4. Speaks response via Telnyx Ultra TTS
   */
  const executeCommand = useCallback(
    async (text: string): Promise<VoiceCommandResult | null> => {
      if (!text.trim()) return null;

      setStatus("analyzing");
      const currentState = uiStateProviderRef.current ? uiStateProviderRef.current() : {};

      try {
        const result = await VoiceAgentService.processCommand(text, currentState);

        setLastResult(result);
        setStatus("executing");

        // Dispatch each action to registered UI components
        if (result.actions && result.actions.length > 0) {
          result.actions.forEach((action) => {
            actionHandlersRef.current.forEach((handler) => {
              try {
                handler(action);
              } catch (err) {
                console.error("Error executing tactical UI action:", err);
              }
            });
          });

          setActionHistory((prev) => [...result.actions, ...prev].slice(0, 10));
        }

        // Voice output via Telnyx Ultra TTS
        if (!isVoiceMuted && result.spokenResponse) {
          setStatus("speaking");
          await telnyxTtsService.speak(result.spokenResponse, {
            voice: activeVoice,
            onStart: () => setStatus("speaking"),
            onEnd: () => setStatus("idle"),
            onError: () => setStatus("idle"),
          });
        } else {
          setTimeout(() => setStatus("idle"), 1200);
        }

        return result;
      } catch (err) {
        console.error("Jarvis Execution Error:", err);
        setStatus("error");
        setTimeout(() => setStatus("idle"), 2500);
        return null;
      }
    },
    [activeVoice, isVoiceMuted]
  );

  // Hook up Web Speech Recognition with continuous toggle recording & Whisper fallback
  const {
    isListening,
    isTranscribing,
    transcript,
    error: speechError,
    startListening: rawStartListening,
    stopListening: rawStopListening,
    toggleListening: rawToggleListening,
  } = useSpeechRecognition({
    continuous: true,
    onFinalTranscript: (finalText) => {
      if (finalText.trim()) {
        executeCommand(finalText.trim());
      } else {
        setStatus("idle");
      }
    },
  });

  const startListening = useCallback(() => {
    telnyxTtsService.stop();
    setStatus("listening");
    rawStartListening();
  }, [rawStartListening]);

  const stopListening = useCallback(() => {
    rawStopListening();
  }, [rawStopListening]);

  const toggleListening = useCallback(() => {
    if (status === "listening" || isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [status, isListening, startListening, stopListening]);

  // Sync listening & transcribing status with speech hook
  useEffect(() => {
    if (isTranscribing) {
      setStatus("analyzing");
    } else if (isListening && status !== "listening") {
      setStatus("listening");
    } else if (!isListening && !isTranscribing && status === "listening") {
      // If speech engine stopped and we are not executing/analyzing, return to idle
      setStatus((prev) => (prev === "listening" ? "idle" : prev));
    }
  }, [isListening, isTranscribing, status]);

  // Global Keyboard Shortcut: Ctrl+J, Cmd+J, or Ctrl+Space to toggle Jarvis listening on/off
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrlJ = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j";
      const isCtrlSpace = (e.ctrlKey || e.metaKey) && e.code === "Space";

      if (isCtrlJ || isCtrlSpace) {
        e.preventDefault();
        e.stopPropagation();
        toggleListening();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [toggleListening]);

  return (
    <VoiceCommandContext.Provider
      value={{
        status,
        transcript,
        speechError,
        lastResult,
        actionHistory,
        isVoiceMuted,
        activeVoice,
        isEngineReady,
        startListening,
        stopListening,
        toggleListening,
        toggleMute,
        setVoice,
        executeCommand,
        registerActionHandler,
        registerUiStateProvider,
      }}
    >
      {children}
    </VoiceCommandContext.Provider>
  );
}

export function useVoiceCommand() {
  const context = useContext(VoiceCommandContext);
  if (!context) {
    throw new Error("useVoiceCommand must be used within a VoiceCommandProvider");
  }
  return context;
}
