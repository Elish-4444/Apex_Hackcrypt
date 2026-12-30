/**
 * Kokoro TTS Service (Hexgrad Kokoro-82M)
 * Dual-mode audio generation:
 * 1. Kokoro-82M ONNX WebAssembly local synthesis via kokoro-js (Voice: bm_lewis / British Jarvis)
 * 2. Instant fallback to Web Speech API (speechSynthesis) for zero startup delay and offline safety
 */

export interface KokoroAudioOptions {
  voice?: string;
  speed?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: unknown) => void;
}

export class KokoroAudioService {
  private static instance: KokoroAudioService;
  private ttsInstance: { generate: (text: string, options: Record<string, unknown>) => Promise<{ toBlob: () => Blob }> } | null = null;
  private isInitializing: boolean = false;
  private isReady: boolean = false;
  private activeAudio: HTMLAudioElement | null = null;
  private defaultVoice: string = "bm_lewis"; // British Male (Jarvis personality)

  private constructor() {}

  public static getInstance(): KokoroAudioService {
    if (!KokoroAudioService.instance) {
      KokoroAudioService.instance = new KokoroAudioService();
    }
    return KokoroAudioService.instance;
  }

  /**
   * Lazily initialize KokoroTTS model in the browser
   */
  public async initialize(): Promise<boolean> {
    if (typeof window === "undefined" || process.env.NODE_ENV === "test") {
      return false;
    }
    if (this.isReady) return true;
    if (this.isInitializing) return false;

    this.isInitializing = true;
    try {
      const { KokoroTTS } = await import("kokoro-js");
      this.ttsInstance = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
        dtype: "q8",
        device: "wasm",
      });
      this.isReady = true;
      return true;
    } catch (err) {
      console.warn("Kokoro TTS local engine initialization deferred; Web Speech fallback active:", err);
      this.isReady = false;
      return false;
    } finally {
      this.isInitializing = false;
    }
  }

  public get isEngineReady(): boolean {
    return this.isReady;
  }

  public get activeVoice(): string {
    return this.defaultVoice;
  }

  public setVoice(voice: string): void {
    this.defaultVoice = voice;
  }

  /**
   * Synthesize and play speech with dual-mode fallback
   */
  public async speak(text: string, options: KokoroAudioOptions = {}): Promise<void> {
    const voice = options.voice || this.defaultVoice;
    this.stop();

    // In non-browser or test environments, mock immediate completion
    if (typeof window === "undefined" || process.env.NODE_ENV === "test") {
      options.onStart?.();
      options.onEnd?.();
      return;
    }

    // Try Kokoro-82M ONNX model if initialized
    if (this.isReady && this.ttsInstance) {
      try {
        options.onStart?.();
        const audio = await this.ttsInstance.generate(text, {
          voice,
          speed: options.speed || 1.0,
        });

        if (audio && typeof audio.toBlob === "function") {
          const blob = audio.toBlob();
          const audioUrl = URL.createObjectURL(blob);
          const player = new Audio(audioUrl);
          this.activeAudio = player;

          player.onended = () => {
            URL.revokeObjectURL(audioUrl);
            this.activeAudio = null;
            options.onEnd?.();
          };

          player.onerror = (e) => {
            URL.revokeObjectURL(audioUrl);
            this.activeAudio = null;
            options.onError?.(e);
            this.speakWithWebSpeechFallback(text, options);
          };

          await player.play();
          return;
        }
      } catch (err) {
        console.warn("Kokoro generation encountered error, transitioning to Web Speech fallback:", err);
      }
    }

    // Fallback: Web Speech API for instantaneous zero-latency voice delivery
    this.speakWithWebSpeechFallback(text, options);
  }

  private speakWithWebSpeechFallback(text: string, options: KokoroAudioOptions): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      options.onEnd?.();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = options.speed || 1.05;
      utterance.pitch = 0.95; // Slightly lower pitch for crisp Jarvis tactical presence

      // Select an English voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("UK") || v.name.includes("British") || v.name.includes("Daniel") || v.name.includes("Natural"))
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
   * Stop any currently playing audio
   */
  public stop(): void {
    if (this.activeAudio) {
      this.activeAudio.pause();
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
}

export const kokoroTtsService = KokoroAudioService.getInstance();
