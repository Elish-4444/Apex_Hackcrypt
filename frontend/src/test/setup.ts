import "@testing-library/jest-dom/vitest";
import fs from "node:fs";
import path from "node:path";

// Load environment variables from .env and .env.local for test runner
try {
  for (const envFile of [".env", ".env.local"]) {
    const envPath = path.resolve(process.cwd(), envFile);
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#")) {
          const idx = trimmed.indexOf("=");
          if (idx !== -1) {
            const key = trimmed.slice(0, idx).trim();
            const val = trimmed.slice(idx + 1).trim();
            if (!process.env[key] || envFile === ".env.local") {
              process.env[key] = val;
            }
          }
        }
      }
    }
  }
} catch {}

// Ensure deterministic test execution by defaulting to mock data in test harness
process.env.NEXT_PUBLIC_USE_MOCK_DATA = "true";
