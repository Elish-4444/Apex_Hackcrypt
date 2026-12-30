"use client";

import Link from "next/link";
import { ArrowRight, Activity, ShieldCheck, Route, Siren } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-[#09090B] text-[#F4F4F5] flex flex-col">
      {/* Subtle geometric grid + scanlines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(rgba(39,39,42,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(39,39,42,0.5) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div className="vantage-scanlines absolute inset-0" />

      {/* Header */}
      <header className="relative z-10 flex h-16 items-center justify-between border-b border-[#27272A] px-6 md:px-12 bg-[#09090B]/85 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#3F3F46] bg-[#111114] text-sm font-bold text-[#10B981]">
            △
          </div>
          <div>
            <div className="text-sm font-bold tracking-[0.18em]">VANTAGE</div>
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#71717A]">
              Apex HackCrypt · PS-03
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#27272A] bg-[#111114] px-3 py-1 font-mono-tech text-[10px] text-[#A1A1AA]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            SIMULATION MODE ACTIVE
          </span>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-md border border-[#FF244F]/60 bg-[#FF244F]/15 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#FF244F]/25"
          >
            Open Console
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Hero */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-6 flex items-center gap-4 font-mono-tech text-[11px] uppercase tracking-[0.22em] text-[#A1A1AA]">
          <span className="text-[#10B981]">○ Clear</span>
          <span className="text-[#3F3F46]">/</span>
          <span className="text-[#F59E0B]">△ Advisory</span>
          <span className="text-[#3F3F46]">/</span>
          <span className="text-[#FF244F]">□ Human Gate</span>
        </div>

        <h1 className="max-w-4xl text-5xl font-bold tracking-[0.12em] text-white sm:text-7xl">
          VANTAGE
        </h1>
        <p className="mt-4 max-w-2xl text-base font-medium text-[#E4E4E7] sm:text-lg">
          Autonomous Urban Traffic Intelligence &amp; Emergency Corridor Engine
        </p>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#A1A1AA]">
          Connected traffic sensing, deterministic congestion prediction, Webster adaptive
          signal optimisation, anti-herding route distribution, counterfactual simulation,
          and SHA-256 audited human approval gates.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2.5 rounded-lg bg-[#FF244F] px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-[#FF244F]/20 transition hover:bg-[#e11d48]"
          >
            Launch Command Console
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard?view=simulation"
            className="inline-flex items-center gap-2 rounded-lg border border-[#3F3F46] bg-[#111114] px-6 py-3 text-sm font-medium text-[#E4E4E7] transition hover:border-[#10B981]/60 hover:text-white"
          >
            Open Simulation Lab
          </Link>
        </div>

        {/* 4 Core Pillars */}
        <div className="mt-14 grid w-full max-w-5xl grid-cols-1 gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Activity,
              accent: "#FF244F",
              title: "Predictive Flow Engine",
              desc: "BPR + Greenshields deterministic forecast (+15/+30/+60m) with upstream spillover awareness.",
            },
            {
              icon: Route,
              accent: "#10B981",
              title: "Anti-Herding Routing",
              desc: "Capacity-weighted route splits stop diverted traffic from collapsing a single alternate road.",
            },
            {
              icon: Siren,
              accent: "#F59E0B",
              title: "Emergency Corridors",
              desc: "Multi-intersection pre-emption planning for ambulances & fire units with ETA impact simulation.",
            },
            {
              icon: ShieldCheck,
              accent: "#10B981",
              title: "Human-in-the-Loop",
              desc: "LIVE → PREDICT → SIMULATE → APPROVE → ACT → VERIFY chained to a SHA-256 audit ledger.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-[#27272A] bg-[#111114]/90 p-5"
              >
                <Icon className="h-5 w-5" style={{ color: item.accent }} />
                <h2 className="mt-3 text-sm font-semibold text-white">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </main>

      {/* Footer Benchmark Note */}
      <footer className="relative z-10 border-t border-[#27272A] bg-[#09090B]/90 px-6 py-3 text-center font-mono-tech text-[10px] text-[#71717A]">
        APEX HACKCRYPT · TEAM APEX · PS-03 &nbsp;|&nbsp; External Mumbai benchmark (TomTom Traffic
        Index): 63.2% avg congestion · 126 hrs/yr lost · 16.9 km/h evening rush speed &nbsp;|&nbsp;
        Interactive platform operates in clearly labeled Simulation Mode
      </footer>
    </div>
  );
}
