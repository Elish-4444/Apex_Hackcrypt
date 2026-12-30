/**
 * Authentic vector icon definitions for Deck.gl IconLayer rendering.
 * Provides high-contrast, beautiful symbols for Hospitals, Hotels, Cameras, and Emergency Units.
 */

function createSvgDataUri(innerSvg: string, bgColor: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="20" fill="${bgColor}" stroke="#ffffff" stroke-width="3"/>
    <g transform="translate(12, 12)" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${innerSvg}
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Red cross medical emblem
export const HOSPITAL_ICON_URL = createSvgDataUri(
  `<path d="M12 4v16M4 12h16" stroke-width="4"/>`,
  "#dc2626"
);

// Emerald hospitality building emblem
export const HOTEL_ICON_URL = createSvgDataUri(
  `<path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01"/>`,
  "#059669"
);

// Blue public CCTV surveillance camera emblem
export const CAMERA_ICON_URL = createSvgDataUri(
  `<path d="M17 6h-4l-2-3H7L5 6H3a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-4z"/><circle cx="12" cy="14" r="4"/>`,
  "#2563eb"
);

// Amber siren / emergency dispatch emblem
export const EMERGENCY_ICON_URL = createSvgDataUri(
  `<path d="M12 2v4M4.93 4.93l2.83 2.83M2 12h4M18 12h4M16.24 7.76l2.83-2.83M6 18h12a2 2 0 0 0 2-2v-4a8 8 0 1 0-16 0v4a2 2 0 0 0 2 2z"/>`,
  "#d97706"
);
