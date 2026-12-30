export const APP_ROUTES = {
  landing:       "/",
  auth:          "/auth",
  dashboard:     "/dashboard",
  commandCenter: "/dashboard",   // alias kept for backward compat
  hospitality:   "/hospitality",
  transport:     "/transport",
  attendee:      "/attendee",
} as const;

export const PRIMARY_NAV_ITEMS = [
  { label: "Command", href: APP_ROUTES.commandCenter },
  { label: "Hospitality", href: APP_ROUTES.hospitality },
  { label: "Transport", href: APP_ROUTES.transport },
  { label: "Attendee", href: APP_ROUTES.attendee },
] as const;
