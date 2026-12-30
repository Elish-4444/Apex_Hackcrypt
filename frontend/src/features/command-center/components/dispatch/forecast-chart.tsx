"use client";

import type { DetailedZone } from "@/mock/vantage.mock";

type ForecastChartProps = {
  zone: DetailedZone;
};

export function ForecastChart({ zone }: ForecastChartProps) {
  // Zone-adaptive Y scale
  const isLargeZone = (zone?.estimatedCrowd || 0) > 10000;
  const yLabels = isLargeZone ? ["30K", "20K", "10K", "0"] : ["6K", "4K", "2K", "0"];

  return (
    <div className="forecast-chart-container" aria-label="Forecasted crowd trend chart">
      <svg
        viewBox="0 0 250 115"
        className="forecast-chart-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Horizontal gridlines */}
        <line x1="28" y1="22" x2="242" y2="22" stroke="rgba(119, 123, 116, 0.2)" strokeWidth="1" />
        <line x1="28" y1="46" x2="242" y2="46" stroke="rgba(119, 123, 116, 0.2)" strokeWidth="1" />
        <line x1="28" y1="70" x2="242" y2="70" stroke="rgba(119, 123, 116, 0.2)" strokeWidth="1" />
        <line x1="28" y1="94" x2="242" y2="94" stroke="rgba(119, 123, 116, 0.35)" strokeWidth="1" />

        {/* Y-axis labels */}
        <text x="22" y="25" textAnchor="end" className="chart-axis-label">{yLabels[0]}</text>
        <text x="22" y="49" textAnchor="end" className="chart-axis-label">{yLabels[1]}</text>
        <text x="22" y="73" textAnchor="end" className="chart-axis-label">{yLabels[2]}</text>
        <text x="22" y="96" textAnchor="end" className="chart-axis-label">{yLabels[3]}</text>

        {/* Confidence Interval Fan (uncertainty cone after Now) */}
        <path
          d="M 82 66 C 120 54, 155 36, 190 30 C 215 28, 230 34, 242 42 L 242 76 C 220 70, 185 64, 150 67 C 120 70, 100 68, 82 66 Z"
          fill="rgba(216, 68, 48, 0.16)"
        />

        {/* Historical Curve (up to Now) */}
        <path
          d="M 32 86 Q 58 76 82 66"
          stroke="#C8342D"
          strokeWidth="2"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />

        {/* Projected Forecast Curve (after Now) */}
        <path
          d="M 82 66 C 120 56, 155 42, 190 38 C 215 36, 230 42, 242 49"
          stroke="#C8342D"
          strokeWidth="2"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />

        {/* Intermediate horizon dots on trajectory */}
        <circle cx="138" cy="48" r="2.5" fill="#C8342D" />
        <circle cx="190" cy="38" r="2.5" fill="#C8342D" />
        <circle cx="240" cy="48" r="2.5" fill="#C8342D" />

        {/* Vertical reference line at NOW (x = 82) */}
        <line
          x1="82"
          y1="18"
          x2="82"
          y2="94"
          stroke="#5E625D"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />

        {/* "Now" Marker and Label */}
        <text x="82" y="12" textAnchor="middle" className="chart-now-label">Now</text>
        <polygon points="82,15 85,18 82,21 79,18" fill="#171A1E" />
        <circle cx="82" cy="66" r="3.5" fill="#C8342D" stroke="#FFFFFF" strokeWidth="1" />

        {/* X-axis time labels */}
        <text x="32" y="107" textAnchor="middle" className="chart-axis-label">14:00</text>
        <text x="82" y="107" textAnchor="middle" className="chart-axis-label">14:30</text>
        <text x="135" y="107" textAnchor="middle" className="chart-axis-label">15:00</text>
        <text x="188" y="107" textAnchor="middle" className="chart-axis-label">15:30</text>
        <text x="238" y="107" textAnchor="middle" className="chart-axis-label">16:00</text>
      </svg>
    </div>
  );
}




