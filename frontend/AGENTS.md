# FRONTEND AGENT 

Project Name: Vantage

Techstack:
1. Next js - 16 - typescript
2. shadcn - latest (radix u.i) and tailwindcss
3. zustand
4. tanstack query

## Core Directives & Protocols
- **Mandatory Phase-Wise Execution**: Always analyze requirements, think through system implications, create a phase-wise implementation plan, and verify changes before updating code and codebase.
- **Strict Light Theme Only**: No dark theme or AI slop UI allowed. The entire platform must use crisp, high-visibility light themes with harmonious pastel accents suitable for daytime command centers and emergency officers.
- **Natural Human Language & Simplicity**: Avoid all technical jargon (e.g., density metrics like persons per square meter) in user-facing interfaces. Use simple, direct, easy-to-understand human language.
- **Modular & Future-Proof**: Write clean, scalable code without duplication. Follow vertical scaling principles and maintain strict folder organization.

## Development Phases
1. **Phase 1 (Mock Data & Shell)**: Build using local mock data governed by `NEXT_PUBLIC_USE_MOCK_DATA=true`. Do not touch backend services or hooks in this phase.
2. **Phase 2 (Service Integration)**: Implement services, TanStack Query hooks, and API integration once backend schemas are defined.

## Documentation & Memory
- Always update `MEMORY.md` and `KNOWLEDGE_GRAPH.md` after each session execution.
