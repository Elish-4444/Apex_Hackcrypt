/**
 * Telnyx Ultra TTS Service
 * High-performance cloud neural text-to-speech for Vantage Jarvis HUD:
 * 1. Low-latency streaming via Telnyx Ultra neural engine (Voice: 12e85709-099c-480a-ba3e-875c41a9611a / Arlo)
 * 2. Next.js server-side route relay to keep API credentials secure
 * 3. Client-side audio blob caching for 0ms replay of frequent tactical responses
 * 4. Resilient fallback to browser SpeechSynthesis if offline
 */

export interface TelnyxAudioOptions {
  voice?: string;
  speed?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: unknown) => void;
}

export class TelnyxAudioService {
  private static instance: TelnyxAudioService;
  private activeAudio: HTMLAudioElement | null = null;
  private defaultVoice: string = "12e85709-099c-480a-ba3e-875c41a9611a";
  private audioCache: Map<string, string> = new Map();
  private maxCacheSize: number = 30;

  private constructor() {}

  public static getInstance(): TelnyxAudioService {
    if (!TelnyxAudioService.instance) {
      TelnyxAudioService.instance = new TelnyxAudioService();
    }
    return TelnyxAudioService.instance;
  }

  /**
   * Cloud engine is instant-ready without massive WASM weight downloads.
   */
  public async initialize(): Promise<boolean> {
    return true;
  }

  public get isEngineReady(): boolean {
    return true;
  }

  public get activeVoice(): string {
    return this.defaultVoice;
  }

  public setVoice(voice: string): void {
    if (voice && voice.trim()) {
      this.defaultVoice = voice.trim();
    }
  }

  /**
   * Synthesize and play speech via Telnyx Ultra route with automatic audio caching & fallback
   */
  public async speak(text: string, options: TelnyxAudioOptions = {}): Promise<void> {
    const rawText = text.trim();
    if (!rawText) {
      options.onEnd?.();
      return;
    }

    const voice = options.voice || this.defaultVoice;
    this.stop();

    // In non-browser or test environments, mock immediate completion
    if (typeof window === "undefined" || process.env.NODE_ENV === "test") {
      options.onStart?.();
      options.onEnd?.();
      return;
    }

    const cacheKey = `${voice}:${rawText}`;

    try {
      let audioUrl = this.audioCache.get(cacheKey);

      if (!audioUrl) {
        // Fetch audio stream from Next.js server route
        const res = await fetch("/api/voice-command/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: rawText,
            voice,
          }),
        });

        if (!res.ok) {
          throw new Error(`TTS server route returned HTTP ${res.status}`);
        }

        const blob = await res.blob();
        audioUrl = URL.createObjectURL(blob);

        // Keep cache bounded
        if (this.audioCache.size >= this.maxCacheSize) {
          const firstKey = this.audioCache.keys().next().value;
          if (firstKey) {
            const oldUrl = this.audioCache.get(firstKey);
            if (oldUrl) URL.revokeObjectURL(oldUrl);
            this.audioCache.delete(firstKey);
          }
        }
        this.audioCache.set(cacheKey, audioUrl);
      }

      const player = new Audio(audioUrl);
      this.activeAudio = player;

      player.onplay = () => {
        options.onStart?.();
      };

      player.onended = () => {
        this.activeAudio = null;
        options.onEnd?.();
      };

      player.onerror = (e) => {
        this.activeAudio = null;
        console.warn("Telnyx audio player error, falling back to Web Speech:", e);
        options.onError?.(e);
        this.speakWithWebSpeechFallback(rawText, options);
      };

      await player.play();
    } catch (err) {
      console.warn("Telnyx TTS request error, falling back to Web Speech:", err);
      this.speakWithWebSpeechFallback(rawText, options);
    }
  }

  /**
   * High-reliability fallback to browser SpeechSynthesis if network is interrupted
   */
  private speakWithWebSpeechFallback(text: string, options: TelnyxAudioOptions): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      options.onEnd?.();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = options.speed || 1.05;
      utterance.pitch = 0.95;

      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("Natural") ||
            v.name.includes("UK") ||
            v.name.includes("British") ||
            v.name.includes("Daniel") ||
            v.name.includes("Australia"))
      ) || voices.find((v) => v.lang.startsWith("en"));

      if (preferred) {
        utterance.voice = preferred;
      }

      utterance.onstart = () => options.onStart?.();
      utterance.onend = () => options.onEnd?.();
      utterance.onerror = (e) => options.onError?.(e);

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      options.onError?.(err);
      options.onEnd?.();
    }
  }

  /**
   * Stop any currently playing audio stream immediately
   */
  public stop(): void {
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Safe ignore
      }
    }
  }

  /**
   * Clear in-memory blob cache
   */
  public clearCache(): void {
    this.audioCache.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    });
    this.audioCache.clear();
  }
}

export const telnyxTtsService = TelnyxAudioService.getInstance();
// Compatibility alias
export const kokoroTtsService = telnyxTtsService;
