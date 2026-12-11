export function minutesUntil(iso) {
  return Math.round((new Date(iso).getTime() - Date.now()) / 60000);
}

export function formatCountdown(iso) {
  const mins = minutesUntil(iso);
  if (mins <= 0) return "expired";
  if (mins < 60) return `${mins}m left`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m left` : `${h}h left`;
}

export function urgencyLevel(iso) {
  const mins = minutesUntil(iso);
  if (mins <= 0) return "expired";
  if (mins <= 60) return "critical";
  if (mins <= 180) return "soon";
  return "fresh";
}

export const URGENCY_LABEL = {
  fresh: "Fresh window",
  soon: "Going soon",
  critical: "Claim now",
  expired: "Expired",
};
