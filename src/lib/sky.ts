// Calendar and sky maths for the site. "Today" is always the date in Bogotá (UTC-5, no DST),
// so the server and every visitor agree on it.

export type Season = "invierno" | "primavera" | "verano" | "otono";
export type DayDate = { year: number; month: number; day: number };

const BOGOTA_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function bogotaDate(timestamp: number): DayDate {
  const d = new Date(timestamp - BOGOTA_OFFSET_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function formatDay(d: { month: number; day: number }): string {
  return `${d.day} ${MONTHS[d.month - 1] ?? ""}`;
}

export const SEASON_LABELS: Record<Season, string> = {
  invierno: "Invierno",
  primavera: "Primavera",
  verano: "Verano",
  otono: "Otoño",
};

// Seasons of the wheel of the year (northern wheel): each starts at a solstice or equinox sabbat.
export function seasonFor(d: { month: number; day: number }): Season {
  const key = d.month * 100 + d.day;
  if (key >= 1221 || key < 320) return "invierno";
  if (key < 621) return "primavera";
  if (key < 922) return "verano";
  return "otono";
}

const SABBATS = [
  { name: "Imbolc", month: 2, day: 1, text: "Fuego nuevo, purificación y siembra de intenciones." },
  { name: "Ostara", month: 3, day: 20, text: "Equinoccio de primavera: equilibrio entre la sombra y el día." },
  { name: "Beltane", month: 5, day: 1, text: "Celebración del fuego, el deseo y la vida que florece." },
  { name: "Litha", month: 6, day: 21, text: "Solsticio de verano: el sol en su mayor fuerza." },
  { name: "Lughnasadh", month: 8, day: 1, text: "Primera cosecha: gratitud por lo que ha madurado." },
  { name: "Mabon", month: 9, day: 22, text: "Equinoccio de otoño: segunda cosecha y balance." },
  { name: "Samhain", month: 10, day: 31, text: "El velo se adelgaza: honramos a quienes partieron." },
  { name: "Yule", month: 12, day: 21, text: "Solsticio de invierno: la noche más larga y el regreso de la luz." },
] as const;

export type UpcomingSabbat = {
  name: string;
  text: string;
  year: number;
  month: number;
  day: number;
  daysUntil: number;
};

/** The eight sabbats in the order they come, starting from today (a sabbat today counts, at 0 days). */
export function upcomingSabbats(today: DayDate): UpcomingSabbat[] {
  const start = Date.UTC(today.year, today.month - 1, today.day);
  return SABBATS.map((s) => {
    const passed = s.month * 100 + s.day < today.month * 100 + today.day;
    const year = passed ? today.year + 1 : today.year;
    const daysUntil = Math.round((Date.UTC(year, s.month - 1, s.day) - start) / DAY_MS);
    return { name: s.name, text: s.text, year, month: s.month, day: s.day, daysUntil };
  }).sort((a, b) => a.daysUntil - b.daysUntil);
}

const SYNODIC_DAYS = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // new moon of 6 Jan 2000

const PHASE_NAMES = [
  "Luna nueva",
  "Luna creciente",
  "Cuarto creciente",
  "Gibosa creciente",
  "Luna llena",
  "Gibosa menguante",
  "Cuarto menguante",
  "Luna menguante",
] as const;

export type Moon = {
  /** 0 = new, 0.5 = full, back to 1 = new. */
  phase: number;
  /** Lit share of the disc, 0 to 1. */
  illumination: number;
  waxing: boolean;
  name: string;
};

export function moonAt(timestamp: number): Moon {
  const cycles = (timestamp - KNOWN_NEW_MOON) / DAY_MS / SYNODIC_DAYS;
  const phase = cycles - Math.floor(cycles);
  const illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  const name = PHASE_NAMES[Math.floor(phase * 8 + 0.5) % 8] ?? "Luna nueva";
  return { phase, illumination, waxing: phase < 0.5, name };
}

/** Today's moon, taken at noon in Bogotá so it stays the same all day. */
export function moonForDay(d: DayDate): Moon {
  return moonAt(Date.UTC(d.year, d.month - 1, d.day, 12) + BOGOTA_OFFSET_MS);
}
