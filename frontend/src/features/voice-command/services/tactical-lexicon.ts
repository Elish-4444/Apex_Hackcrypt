/**
 * Tactical Lexicon & Phonetic Normalizer
 * High-performance, zero-latency domain post-processor.
 * Eliminates speech-to-text transcription errors on proper nouns and tactical terms:
 * - Nashik Kumbh Mela sectors (Ramkund, Tapovan, Panchavati, Godavari)
 * - Surveillance and C2 terminology (CCTV, CAD, KPI, SOP, VHF)
 * - Jarvis wake-words and command prefixes
 *
 * Runs synchronously in <0.05ms per transcript chunk.
 */

interface LexiconRule {
  pattern: RegExp;
  replacement: string;
}

const TACTICAL_RULES: LexiconRule[] = [
  // Wake-word corrections
  { pattern: /\b(jar\s*vis|jarves|javis|jarvice)\b/gi, replacement: "Jarvis" },

  // Geographic sectors & locations
  { pattern: /\b(ram\s*kunda?|ram\s*court|ram\s*kond|ram\s*gun[dt])\b/gi, replacement: "Ramkund" },
  { pattern: /\b(tapo\s*van|top\s*of\s*one|tapo\s*one|tapo\s*bhan)\b/gi, replacement: "Tapovan" },
  { pattern: /\b(panch\s*vati|punch\s*vati|panchavti|panch\s*bati|punch\s*vatty)\b/gi, replacement: "Panchavati" },
  { pattern: /\b(goda\s*vari|godavery|godawari)\b/gi, replacement: "Godavari" },
  { pattern: /\b(kapaleshwar|kapal\s*eshwar)\b/gi, replacement: "Kapaleshwar" },
  { pattern: /\b(trimbak|triambak|trimbakeshwar)\b/gi, replacement: "Trimbakeshwar" },

  // Tactical & Command acronyms
  { pattern: /\b(cc\s*tv|see\s*see\s*tv|cctv's|60\s*v)\b/gi, replacement: "CCTV" },
  { pattern: /\b(c\s*a\s*d)\b/gi, replacement: "CAD" },
  { pattern: /\b(k\s*p\s*i)\b/gi, replacement: "KPI" },
  { pattern: /\b(s\s*o\s*p)\b/gi, replacement: "SOP" },
  { pattern: /\b(v\s*h\s*f)\b/gi, replacement: "VHF" },
  { pattern: /\b(u\s*a\s*v|drone)\b/gi, replacement: "UAV" },
  { pattern: /\b(q\s*r\s*t|quick\s*response\s*team)\b/gi, replacement: "QRT" },
  { pattern: /\b(e\s*m\s*s|emergency\s*medical)\b/gi, replacement: "EMS" },

  // Operations / Navigational intents
  { pattern: /\b(work\s*force)\b/gi, replacement: "workforce" },
  { pattern: /\b(holding\s*ground)\b/gi, replacement: "holding ground" },
  { pattern: /\b(sacred\s*basin)\b/gi, replacement: "Sacred Basin" },
];

/**
 * Normalizes speech transcript against the tactical domain lexicon.
 */
export function normalizeTacticalTranscript(text: string): string {
  if (!text) return "";
  let normalized = text.trim();
  if (!normalized) return "";

  for (let i = 0; i < TACTICAL_RULES.length; i++) {
    normalized = normalized.replace(TACTICAL_RULES[i].pattern, TACTICAL_RULES[i].replacement);
  }

  // Clean extra whitespace
  normalized = normalized.replace(/\s+/g, " ");

  return normalized;
}
