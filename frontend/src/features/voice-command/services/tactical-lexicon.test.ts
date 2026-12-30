import { describe, expect, it } from "vitest";
import { normalizeTacticalTranscript } from "./tactical-lexicon";

describe("normalizeTacticalTranscript — High-Speed Tactical Domain Lexicon Normalizer", () => {
  it("normalizes common phonetic mis-recognitions of Indian geospatial sectors", () => {
    expect(normalizeTacticalTranscript("focus on ram kund")).toBe("focus on Ramkund");
    expect(normalizeTacticalTranscript("focus on ram kunda sacred basin")).toBe("focus on Ramkund Sacred Basin");
    expect(normalizeTacticalTranscript("show tapo van holding ground")).toBe("show Tapovan holding ground");
    expect(normalizeTacticalTranscript("navigate to punch vati")).toBe("navigate to Panchavati");
    expect(normalizeTacticalTranscript("check goda vari river bank")).toBe("check Godavari river bank");
  });

  it("normalizes tactical military and surveillance acronyms", () => {
    expect(normalizeTacticalTranscript("turn on cc tv cameras")).toBe("turn on CCTV cameras");
    expect(normalizeTacticalTranscript("switch to apollo hospital c a d")).toBe("switch to apollo hospital CAD");
    expect(normalizeTacticalTranscript("check k p i metrics and s o p guidelines")).toBe(
      "check KPI metrics and SOP guidelines"
    );
    expect(normalizeTacticalTranscript("tune into v h f tactical channel")).toBe(
      "tune into VHF tactical channel"
    );
  });

  it("corrects Jarvis wake name phonetics", () => {
    expect(normalizeTacticalTranscript("jarvis status report")).toBe("Jarvis status report");
    expect(normalizeTacticalTranscript("jarves focus on ramkund")).toBe("Jarvis focus on Ramkund");
  });

  it("handles empty and cleanly formatted strings gracefully", () => {
    expect(normalizeTacticalTranscript("")).toBe("");
    expect(normalizeTacticalTranscript("   ")).toBe("");
    expect(normalizeTacticalTranscript("Already clean text")).toBe("Already clean text");
  });

  it("executes in sub-millisecond time (<1ms)", () => {
    const start = performance.now();
    for (let i = 0; i < 100; i++) {
      normalizeTacticalTranscript("jarvis, focus on ram kunda and turn on cc tv and check c a d");
    }
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(50); // 100 runs in under 50ms
  });
});
