"use client";


import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { APP_ROUTES } from '@/lib/constants/routes';

/**
 * Vantage root landing page — single viewport, no scroll.
 * Radar + eagle hero, wordmark in Bricolage Grotesque, CTA → /auth.
 */
export default function LandingPage() {
  const radarRef = useRef<HTMLDivElement>(null);
  const svgRef   = useRef<SVGSVGElement>(null);
  const router   = useRouter();

  useEffect(() => {
    /* Inject 36 radar tick marks (every 10°, major at 30°) */
    const radar = radarRef.current;
    if (radar) {
      for (let i = 0; i < 36; i++) {
        const t = document.createElement('div');
        t.className = `vl-tick ${i % 3 === 0 ? 'vl-tick-lg' : 'vl-tick-sm'}`;
        t.style.transform = `rotate(${i * 10}deg)`;
        radar.appendChild(t);
      }
    }

    /* prefers-reduced-motion: pause SMIL eagle animations */
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const applyPref = (mq: MediaQueryList | MediaQueryListEvent) => {
      const svg = svgRef.current as SVGSVGElement | null;
      if (!svg) return;
      mq.matches ? svg.pauseAnimations() : svg.unpauseAnimations();
    };
    mql.addEventListener('change', applyPref);
    applyPref(mql);
    return () => mql.removeEventListener('change', applyPref);
  }, []);

  return (
    <>
      <style>{`
        /* Bring in Bricolage Grotesque (display wordmark) + IBM Plex Sans (body) */
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=IBM+Plex+Sans:wght@300;400;500&display=swap');

        .vl-root {
          --bg:        #F4F1E8;
          --ink:       #14181F;
          --ink-2:     #7B7666;
          --orange:    #FF6A2B;
          --orange-dk: #E55A1F;
          --border:    #E4DFD1;
          --R:         clamp(138px, 22vmin, 208px);
        }
        .vl-root {
          display: flex;
          flex-direction: column;
          height: 100dvh;
          overflow: hidden;
          background: var(--bg);
          background-image: radial-gradient(
            ellipse 85% 70% at 50% 38%,
            #F9F6EE 0%, var(--bg) 55%, #EDE9DB 100%
          );
          font-family: 'IBM Plex Sans', system-ui, sans-serif;
          -webkit-font-smoothing: antialiased;
        }

        /* NAV */
        .vl-nav {
          flex-shrink: 0;
          height: 54px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 clamp(20px, 5vw, 52px);
          border-bottom: 1px solid rgba(20,24,31,.06);
        }
        .vl-brand {
          display: flex;
          align-items: center;
          gap: 9px;
          text-decoration: none;
        }
        .vl-brand svg { width: 24px; height: 24px; flex-shrink: 0; }
        .vl-brand-name {
          font-family: 'Bricolage Grotesque', system-ui, sans-serif;
          font-weight: 700;
          font-size: 16px;
          letter-spacing: .04em;
          color: var(--ink);
        }
        .vl-nav-link {
          font-size: 12.5px;
          color: var(--ink-2);
          text-decoration: none;
          border: 1px solid var(--border);
          padding: 6px 17px;
          border-radius: 999px;
          letter-spacing: .01em;
          background: transparent;
          cursor: pointer;
          font-family: inherit;
          transition: color .18s, border-color .18s;
        }
        .vl-nav-link:hover { color: var(--orange); border-color: var(--orange); }

        /* MAIN */
        .vl-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: clamp(14px, 2.8vh, 30px);
          padding: 0 16px clamp(0px, 1.5vh, 18px);
        }

        /* COMPOSITION */
        .vl-comp {
          position: relative;
          width: calc(var(--R) * 2);
          height: calc(var(--R) * 2);
        }

        /* RADAR */
        .vl-radar {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 1px solid rgba(255,106,43,.22);
          overflow: hidden;
        }
        .vl-radar::before {
          content: '';
          position: absolute;
          inset: 16.7%;
          border-radius: 50%;
          border: 1px solid rgba(255,106,43,.13);
        }
        .vl-radar::after {
          content: '';
          position: absolute;
          inset: 33.3%;
          border-radius: 50%;
          border: 1px solid rgba(255,106,43,.07);
        }
        .vl-ch { position: absolute; background: rgba(255,106,43,.09); pointer-events: none; }
        .vl-ch-h { top: calc(50% - .5px); left: 6%; right: 6%; height: 1px; }
        .vl-ch-v { left: calc(50% - .5px); top: 6%; bottom: 6%; width: 1px; }
        .vl-ch-d1, .vl-ch-d2 { top: 50%; left: 50%; width: 88%; height: 1px; }
        .vl-ch-d1 { transform: translate(-50%,-50%) rotate(45deg); }
        .vl-ch-d2 { transform: translate(-50%,-50%) rotate(-45deg); }

        .vl-tick {
          position: absolute;
          top: 0;
          left: calc(50% - .5px);
          width: 1px;
          background: rgba(255,106,43,.22);
          transform-origin: 50% var(--R);
        }
        .vl-tick-sm { height: 5px; }
        .vl-tick-lg { height: 9px; }

        .vl-sweep {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: conic-gradient(
            from 0deg,
            transparent           0deg,
            transparent           293deg,
            rgba(255,106,43,.030) 307deg,
            rgba(255,106,43,.090) 324deg,
            rgba(255,106,43,.200) 344deg,
            rgba(255,106,43,.360) 357deg,
            rgba(255,106,43,.520) 359.5deg,
            transparent           360deg
          );
          animation: vlSweep 9s linear infinite;
        }
        @keyframes vlSweep { to { transform: rotate(360deg); } }

        /* EAGLE */
        .vl-eagle-wrap {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2;
          overflow: visible;
        }
        .vl-eagle-svg {
          width: min(calc(var(--R) * 2.45), 96vw);
          height: auto;
          overflow: visible;
          filter: drop-shadow(0 3px 18px rgba(20,14,8,.13));
          animation: vlBob 1.45s ease-in-out infinite;
        }
        @keyframes vlBob {
          0%, 100% { transform: translateY(0); }
          27%       { transform: translateY(5px); }
          74%       { transform: translateY(-2px); }
        }

        /* COPY */
        .vl-copy {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: clamp(8px, 1.3vh, 15px);
        }
        .vl-headline {
          font-family: 'Bricolage Grotesque', system-ui, sans-serif;
          font-weight: 800;
          font-size: clamp(30px, 5.8vw, 64px);
          letter-spacing: .20em;
          padding-left: .20em;
          color: var(--ink);
          line-height: 1;
        }
        .vl-tagline {
          font-weight: 300;
          font-size: clamp(12px, 1.3vw, 14.5px);
          letter-spacing: .045em;
          color: var(--ink-2);
        }
        .vl-cta {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-family: inherit;
          font-weight: 500;
          font-size: 13.5px;
          letter-spacing: .03em;
          color: #fff;
          background: var(--orange);
          border: none;
          padding: 10px 28px;
          border-radius: 999px;
          cursor: pointer;
          box-shadow: 0 2px 14px rgba(255,106,43,.32);
          transition: background .18s, transform .14s, box-shadow .18s;
        }
        .vl-cta:hover {
          background: var(--orange-dk);
          transform: translateY(-1px);
          box-shadow: 0 5px 22px rgba(255,106,43,.42);
        }
        .vl-arr { display: inline-block; transition: transform .18s; }
        .vl-cta:hover .vl-arr { transform: translateX(3px); }

        @media (prefers-reduced-motion: reduce) {
          .vl-sweep, .vl-eagle-svg { animation: none !important; }
        }
      `}</style>

      <div className="vl-root">
        {/* NAV */}
        <nav className="vl-nav">
          <a className="vl-brand" href="/">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12,12 Q6.5,9.5 1,13 Q4.5,11.5 8.5,12.5 L12,12Z"    fill="#14181F"/>
              <path d="M12,12 Q17.5,9.5 23,13 Q19.5,11.5 15.5,12.5 L12,12Z" fill="#14181F"/>
              <ellipse cx="12" cy="7.4" rx="3.1" ry="3.7" fill="#14181F"/>
              <path d="M14.2,7.8 L17,9.1 L14.4,9.9Z" fill="#FF6A2B"/>
              <path d="M11.1,11.2 L10.6,20 L12,18.6 L13.4,20 L12.9,11.2Z" fill="#14181F"/>
            </svg>
            <span className="vl-brand-name">Vantage</span>
          </a>
          <button
            className="vl-nav-link"
            onClick={() => router.push(APP_ROUTES.auth)}
          >
            Request access →
          </button>
        </nav>

        {/* MAIN */}
        <main className="vl-main">
          <div className="vl-comp">
            {/* RADAR SCOPE */}
            <div className="vl-radar" ref={radarRef}>
              <div className="vl-ch vl-ch-h" />
              <div className="vl-ch vl-ch-v" />
              <div className="vl-ch vl-ch-d1" />
              <div className="vl-ch vl-ch-d2" />
              <div className="vl-sweep" />
            </div>

            {/* EAGLE */}
            <div className="vl-eagle-wrap">
              {/*
                ViewBox 0 0 500 310.
                Shoulder pivots: left (220,138) right (280,138).
                SMIL animateTransform rotate(angle,cx,cy) — same for both axes.
                Timing: downstroke 0→27% (fast), hold, upstroke 40→78% (slow), hold, return.
              */}
              <svg
                ref={svgRef}
                className="vl-eagle-svg"
                viewBox="0 0 500 310"
                xmlns="http://www.w3.org/2000/svg"
                overflow="visible"
                aria-label="Eagle in flight"
                role="img"
              >
                <defs>
                  <linearGradient id="vl-gl" gradientUnits="userSpaceOnUse"
                                  x1="220" y1="138" x2="40"  y2="215">
                    <stop offset="0%"   stopColor="#13100A"/>
                    <stop offset="60%"  stopColor="#1B1510"/>
                    <stop offset="100%" stopColor="#221C14"/>
                  </linearGradient>
                  <linearGradient id="vl-gr" gradientUnits="userSpaceOnUse"
                                  x1="280" y1="138" x2="460" y2="215">
                    <stop offset="0%"   stopColor="#13100A"/>
                    <stop offset="60%"  stopColor="#1B1510"/>
                    <stop offset="100%" stopColor="#221C14"/>
                  </linearGradient>
                </defs>

                {/* LEFT WING — pivot (220,138) */}
                <g id="vl-wl">
                  <path fill="url(#vl-gl)" d="
                    M 220,138
                    C 192,132 153,129 116,133
                    C  88,136  62,149  43,167
                    C  28,180  16,196  11,214
                    L   7,226
                    L  18,234  L  26,218
                    L  37,237  L  46,221
                    L  57,239  L  65,223
                    L  77,240  L  83,224
                    L  94,238  L  98,224
                    C 114,215 137,203 160,192
                    C 183,181 210,167 220,153
                    Z
                  "/>
                  <animateTransform
                    attributeName="transform" type="rotate"
                    values="-4,220,138; -26,220,138; -24,220,138; 22,220,138; 20,220,138; -4,220,138"
                    keyTimes="0; 0.27; 0.40; 0.78; 0.90; 1"
                    dur="1.45s" repeatCount="indefinite"
                    calcMode="spline"
                    keySplines="0.38 0 0.82 0.5; 0.50 0 0.50 1; 0.18 0.5 0.60 1; 0.50 0 0.50 1; 0.40 0 0.60 1"/>
                </g>

                {/* RIGHT WING — pivot (280,138), mirror x′=500−x */}
                <g id="vl-wr">
                  <path fill="url(#vl-gr)" d="
                    M 280,138
                    C 308,132 347,129 384,133
                    C 412,136 438,149 457,167
                    C 472,180 484,196 489,214
                    L 493,226
                    L 482,234  L 474,218
                    L 463,237  L 454,221
                    L 443,239  L 435,223
                    L 423,240  L 417,224
                    L 406,238  L 402,224
                    C 386,215 363,203 340,192
                    C 317,181 290,167 280,153
                    Z
                  "/>
                  <animateTransform
                    attributeName="transform" type="rotate"
                    values="4,280,138; 26,280,138; 24,280,138; -22,280,138; -20,280,138; 4,280,138"
                    keyTimes="0; 0.27; 0.40; 0.78; 0.90; 1"
                    dur="1.45s" repeatCount="indefinite"
                    calcMode="spline"
                    keySplines="0.38 0 0.82 0.5; 0.50 0 0.50 1; 0.18 0.5 0.60 1; 0.50 0 0.50 1; 0.40 0 0.60 1"/>
                </g>

                {/* BODY — rendered above wings */}
                <g id="vl-body">
                  <path fill="#13100A" d="
                    M 238,216 C 232,234 226,251 221,263
                    L 234,255 L 240,267 L 248,258
                    L 250,270
                    L 252,258 L 260,267 L 266,255
                    L 279,263
                    C 274,251 268,234 262,216 Z
                  "/>
                  <ellipse cx="250" cy="173" rx="22" ry="47" fill="#13100A"/>
                  <ellipse cx="252" cy="103" rx="20" ry="23" fill="#13100A"/>
                  <path fill="#13100A" d="
                    M 240,121 Q 250,128 260,121
                    L 258,139 Q 250,144 242,139 Z
                  "/>
                  <path fill="#D49B0C" d="
                    M 264,99 C 272,98 282,104 281,111
                    C 281,117 276,121 273,122
                    L 265,115 C 268,111 269,105 264,99 Z
                  "/>
                  <ellipse cx="268" cy="101" rx="3" ry="1.8" fill="#C48908" opacity=".60"/>
                  <circle cx="261" cy="102" r="2.8" fill="#070504"/>
                  <circle cx="262" cy="101" r=".85"  fill="rgba(255,255,255,.18)"/>
                </g>
              </svg>
            </div>
          </div>

          {/* COPY */}
          <div className="vl-copy">
            <h1 className="vl-headline">VANTAGE</h1>
            <p className="vl-tagline">
              An eagle&rsquo;s-eye view of every corridor, every signal, every second.
            </p>
            <button
              className="vl-cta"
              type="button"
              onClick={() => router.push(APP_ROUTES.auth)}
            >
              Get access <span className="vl-arr">→</span>
            </button>
          </div>
        </main>
      </div>
    </>
  );
}
