"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { whisperSttService } from "../services/whisper-stt-service";
import { normalizeTacticalTranscript } from "../services/tactical-lexicon";

export interface SpeechRecognitionOptions {
  onFinalTranscript?: (transcript: string) => void;
  lang?: string;
  continuous?: boolean;
  autoSilenceTimeoutMs?: number;
}

export function useSpeechRecognition({
  onFinalTranscript,
  lang = "en-US",
  continuous = true,
  autoSilenceTimeoutMs = 1400,
}: SpeechRecognitionOptions = {}) {
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>("");
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<any>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const accumulatedRef = useRef<string>("");
  const useWhisperRef = useRef<boolean>(false);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const onFinalCallbackRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalCallbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognitionClass =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const hasMediaDevices = Boolean(navigator?.mediaDevices?.getUserMedia);
      const hasMediaRecorder = typeof MediaRecorder !== "undefined";
      setIsSupported(Boolean(SpeechRecognitionClass || (hasMediaDevices && hasMediaRecorder)));
    }

    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const stopListening = useCallback(async () => {
    setIsListening(false);
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    // 1. Immediately extract and normalize currently accumulated text
    const currentText = normalizeTacticalTranscript(accumulatedRef.current.trim());

    // 2. Stop Web Speech recognition
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }

    // 3. Stop hardware tracks in background
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    // 4. FAST PATH (Zero latency): If Web Speech already produced valid recognized speech,
    // dispatch immediately without waiting for media buffer flushes or fallback pipelines!
    if (currentText && currentText.length > 0) {
      if (onFinalCallbackRef.current) {
        onFinalCallbackRef.current(currentText);
      }
      // Asynchronously stop recorder in background
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      return;
    }

    // 5. SLOW PATH (Fallback when Web Speech is unsupported or returned empty):
    // Stop MediaRecorder and transcribe via Whisper
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      await new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
        try {
          recorder.stop();
        } catch {
          resolve();
        }
      });
    }

    if (audioChunksRef.current.length > 0) {
      try {
        setIsTranscribing(true);
        const mimeType = recorder?.mimeType || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const whisperText = await whisperSttService.transcribe(audioBlob);
        const normalizedWhisper = normalizeTacticalTranscript(whisperText);

        if (normalizedWhisper) {
          setTranscript(normalizedWhisper);
          if (onFinalCallbackRef.current) {
            onFinalCallbackRef.current(normalizedWhisper);
          }
          return;
        }
      } catch (whisperErr) {
        console.error("Whisper transcription fallback error:", whisperErr);
      } finally {
        setIsTranscribing(false);
      }
    }

    if (currentText && onFinalCallbackRef.current) {
      onFinalCallbackRef.current(currentText);
    }
  }, []);

  const startListening = useCallback(async () => {
    setTranscript("");
    accumulatedRef.current = "";
    audioChunksRef.current = [];
    useWhisperRef.current = false;
    setError(null);

    if (typeof window === "undefined") return;

    // 1. Request hardware microphone stream
    let stream: MediaStream | null = null;
    if (navigator?.mediaDevices?.getUserMedia) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
      } catch (mediaErr: any) {
        if (mediaErr.name === "NotAllowedError" || mediaErr.name === "PermissionDeniedError") {
          setError("Microphone permission denied. Please allow microphone access in your browser settings.");
          setIsListening(false);
          return;
        }
      }
    }

    // 2. Initialize in-browser MediaRecorder for background lossless audio capture
    if (typeof MediaRecorder !== "undefined" && stream) {
      try {
        let mimeType = "audio/webm";
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
          mimeType = "audio/webm;codecs=opus";
        } else if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/webm")) {
          mimeType = "audio/webm";
        } else if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/mp4")) {
          mimeType = "audio/mp4";
        }

        const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data && event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start(250);
      } catch (recErr) {
        console.warn("MediaRecorder start warning:", recErr);
      }
    }

    // 3. Initialize Web Speech API for real-time live preview text & instant transcription
    const SpeechRecognitionClass =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognitionClass) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }

      try {
        const recognition = new SpeechRecognitionClass();
        recognition.continuous = continuous;
        recognition.interimResults = true;
        recognition.lang = lang;

        recognition.onstart = () => {
          setIsListening(true);
          setError(null);
        };

        recognition.onresult = (event: any) => {
          let finalChunk = "";
          let interimChunk = "";

          for (let i = 0; i < event.results.length; ++i) {
            const item = event.results[i];
            if (item.isFinal) {
              finalChunk += item[0].transcript + " ";
            } else {
              interimChunk += item[0].transcript;
            }
          }

          const rawText = (finalChunk + interimChunk).trim();
          const normalized = normalizeTacticalTranscript(rawText);
          accumulatedRef.current = normalized;
          setTranscript(normalized);

          // Reset silence timer on every speech event
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }

          // Hands-free VAD: When user speaks a tactical sentence and pauses, auto-finalize
          if (normalized.length >= 6 && autoSilenceTimeoutMs > 0) {
            silenceTimerRef.current = setTimeout(() => {
              stopListening();
            }, autoSilenceTimeoutMs);
          }
        };

        recognition.onerror = (event: any) => {
          if (event.error === "not-allowed") {
            setError("Microphone access blocked. Click the lock/tune icon in the browser URL bar to allow microphone.");
            setIsListening(false);
          } else if (event.error === "network") {
            // Chrome Web Speech API network error: mark fallback so recorded audio is transcribed by Whisper
            console.warn("SpeechRecognition cloud service unreachable (network error). Engaging Whisper fallback.");
            useWhisperRef.current = true;
            setError(null);
          } else if (event.error !== "no-speech" && event.error !== "aborted") {
            console.warn("SpeechRecognition non-fatal event:", event.error);
          }
        };

        recognition.onend = () => {
          if (!mediaRecorderRef.current || mediaRecorderRef.current.state === "inactive") {
            setIsListening(false);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err: any) {
        console.warn("SpeechRecognition initialization failed, using Whisper recorder fallback:", err);
        useWhisperRef.current = true;
      }
    } else {
      useWhisperRef.current = true;
    }

    setIsListening(true);
  }, [lang, continuous, autoSilenceTimeoutMs, stopListening]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  return {
    isListening,
    isTranscribing,
    transcript,
    isSupported,
    error,
    startListening,
    stopListening,
    toggleListening,
  };
}
