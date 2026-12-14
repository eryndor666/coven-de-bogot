import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Cake, CalendarDays, Save, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCommunityBirthdays, saveCommunityBirthday } from "@/lib/community.functions";
import type { CommunityBirthdayView } from "@/lib/community";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const SABBATS = [
  { name: "Yule", date: "21 dic", day: 355 },
  { name: "Imbolc", date: "1 feb", day: 32 },
  { name: "Ostara", date: "20 mar", day: 79 },
  { name: "Beltane", date: "1 may", day: 121 },
  { name: "Litha", date: "21 jun", day: 172 },
  { name: "Lammas", date: "1 ago", day: 213 },
  { name: "Mabon", date: "22 sep", day: 265 },
  { name: "Samhain", date: "31 oct", day: 304 },
];


const SEASON_INFO = {
  invierno: { title: "Invierno · Yule e Imbolc", subtitle: "El descanso de la tierra y el regreso de la luz", particles: ["❄", "✧", "❅"], festival: "La quietud también es parte del ciclo." },
  primavera: { title: "Primavera · Ostara y Beltane", subtitle: "La tierra despierta, florece y renace", particles: ["✿", "❀", "✧"], festival: "La vida brota y llena el círculo de color." },
  verano: { title: "Verano · Litha y Lammas", subtitle: "La plenitud del sol y la primera cosecha", particles: ["✦", "☼", "✧"], festival: "La luz alcanza su fuerza y madura la cosecha." },
  otono: { title: "Otoño · Mabon y Samhain", subtitle: "La cosecha, el umbral y la memoria", particles: ["❧", "✦", "❋"], festival: "La naturaleza se recoge y honra lo que termina." },
} as const;
type Season = keyof typeof SEASON_INFO;
function seasonForMonth(month: number): Season {
  if ([12, 1, 2].includes(month)) return "invierno";
  if ([3, 4, 5].includes(month)) return "primavera";
  if ([6, 7, 8].includes(month)) return "verano";
  return "otono";
}
function seasonForSabbat(name: string): Season {
  if (["Yule", "Imbolc"].includes(name)) return "invierno";
  if (["Ostara", "Beltane"].includes(name)) return "primavera";
  if (["Litha", "Lammas"].includes(name)) return "verano";
  return "otono";
}
function SeasonalAtmosphere({ season }: { season: Season }) {
  const symbols = SEASON_INFO[season].particles;
  return <div className={`seasonal-atmosphere seasonal-atmosphere--${season}`} aria-hidden="true">
    {Array.from({ length: 24 }, (_, index) => <span key={index} className="seasonal-particle" style={{
      left: `${(index * 37 + 9) % 100}%`, animationDelay: `${(index % 8) * -1.7}s`,
      animationDuration: `${9 + (index % 6) * 2}s`, fontSize: `${10 + (index % 4) * 5}px`,
    }}>{symbols[index % symbols.length]}</span>)}
  </div>;
}

function ordinalDay(month: number, day: number) {
  return MONTH_LENGTHS.slice(0, month - 1).reduce((sum, length) => sum + length, 0) + day;
}
function pointAt(day: number, radius: number) {
  const angle = (day / 365) * Math.PI * 2 - Math.PI / 2;
  return { x: 280 + Math.cos(angle) * radius, y: 280 + Math.sin(angle) * radius };
}
function birthdayDate(month: number, day: number) {
  return `${day} de ${MONTHS[month - 1]}`;
}
function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function WheelOfTheYear({ birthdays, onSeasonSelect, selectedSabbat }: { birthdays: CommunityBirthdayView[]; onSeasonSelect: (season: Season, label: string) => void; selectedSabbat: string }) {
  const monthStarts = MONTH_LENGTHS.map((_, index) => ordinalDay(index + 1, 1));
  const markers = birthdays.map((person, index) => {
    const day = ordinalDay(person.birthday_month, person.birthday_day);
    const sameDay = birthdays.filter((other) => other.birthday_month === person.birthday_month && other.birthday_day === person.birthday_day);
    const offset = sameDay.length > 1 ? (sameDay.indexOf(person) - (sameDay.length - 1) / 2) * 13 : 0;
    const point = pointAt(day, 174 + offset);
    return { ...person, ...point, index };
  });

  return (
    <div className="mx-auto w-full max-w-[620px]">
      <svg viewBox="0 0 560 560" role="img" aria-label="Rueda del año con los cumpleaños ubicados según su día y mes" className="h-auto w-full overflow-visible">
        <defs>
          <radialGradient id="wheel-core">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity=".18" />
            <stop offset="100%" stopColor="hsl(var(--background))" stopOpacity=".96" />
          </radialGradient>
        </defs>
        <circle cx="280" cy="280" r="260" fill="none" stroke="hsl(var(--primary))" strokeOpacity=".65" strokeWidth="2" />
        <circle cx="280" cy="280" r="244" fill="none" stroke="hsl(var(--primary))" strokeOpacity=".45" strokeWidth="1.5" />
        <circle cx="280" cy="280" r="222" fill="none" stroke="hsl(var(--border))" strokeWidth="1.5" />
        <circle cx="280" cy="280" r="202" fill="none" stroke="hsl(var(--primary))" strokeOpacity=".65" strokeWidth="1.5" />
        <circle cx="280" cy="280" r="188" fill="none" stroke="hsl(var(--border))" strokeWidth="1" />
        {monthStarts.map((day, index) => {
          const inner = pointAt(day, 188);
          const outer = pointAt(day, 222);
          const middle = pointAt(day + MONTH_LENGTHS[index] / 2, 205);
          return (
            <g key={MONTHS[index]} role="button" tabIndex={0} aria-label={`Ver ${MONTHS[index]} y su estación`} className="wheel-selectable" onClick={() => onSeasonSelect(seasonForMonth(index + 1), MONTHS[index])} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onSeasonSelect(seasonForMonth(index + 1), MONTHS[index]); }}>
              <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="hsl(var(--border))" strokeWidth="1" />
              <text x={middle.x} y={middle.y} fill="hsl(var(--foreground))" fontSize="11" textAnchor="middle" dominantBaseline="middle" letterSpacing="1">{MONTHS[index].slice(0, 3).toUpperCase()}</text>
            </g>
          );
        })}
        {SABBATS.map((sabbat) => {
          const p = pointAt(sabbat.day, 241);
          const dot = pointAt(sabbat.day, 226);
          return (
            <g key={sabbat.name} role="button" tabIndex={0} aria-label={`Ver ${sabbat.name}`} aria-pressed={selectedSabbat === sabbat.name} className="wheel-selectable" onClick={() => onSeasonSelect(seasonForSabbat(sabbat.name), sabbat.name)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onSeasonSelect(seasonForSabbat(sabbat.name), sabbat.name); }}>
              <circle cx={dot.x} cy={dot.y} r="3.5" fill="hsl(var(--primary))" />
              <text x={p.x} y={p.y} fill="hsl(var(--primary))" fontSize="11" fontWeight="600" textAnchor="middle" dominantBaseline="middle">{sabbat.name}</text>
              <text x={p.x} y={p.y + 12} fill="hsl(var(--muted-foreground))" fontSize="8" textAnchor="middle">{sabbat.date}</text>
            </g>
          );
        })}
        <circle cx="280" cy="280" r="145" fill="url(#wheel-core)" stroke="hsl(var(--primary))" strokeOpacity=".65" strokeWidth="1.5" />
        <circle cx="280" cy="280" r="126" fill="none" stroke="hsl(var(--primary))" strokeOpacity=".3" />
        <path d="M280 163 L311 253 L405 253 L329 308 L358 400 L280 344 L202 400 L231 308 L155 253 L249 253 Z" fill="none" stroke="hsl(var(--primary))" strokeWidth="2.2" strokeLinejoin="round" opacity=".8" />
        <circle cx="280" cy="280" r="4" fill="hsl(var(--primary))" />
        <text x="280" y="270" textAnchor="middle" fill="hsl(var(--foreground))" fontSize="13" letterSpacing="2">RUEDA DEL</text>
        <text x="280" y="291" textAnchor="middle" fill="hsl(var(--foreground))" fontSize="17" fontWeight="600" letterSpacing="2">AÑO</text>
        <text x="280" y="311" textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="9" letterSpacing="1.5">COVEN BOGOTÁ</text>
        {markers.map((person) => (
          <g key={person.user_id}>
            <title>{person.full_name}: {birthdayDate(person.birthday_month, person.birthday_day)}</title>
            <circle cx={person.x} cy={person.y} r="10" fill="hsl(var(--primary))" stroke="hsl(var(--background))" strokeWidth="2" />
            <text x={person.x} y={person.y + 3} fill="hsl(var(--primary-foreground))" fontSize="7" fontWeight="700" textAnchor="middle">{initials(person.full_name)}</text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[10px] uppercase tracking-wider text-muted-foreground">
        {SABBATS.map((sabbat) => <span key={sabbat.name}>{sabbat.name}</span>)}
      </div>
    </div>
  );
}

export function BirthdaysPanel({ fullName }: { fullName: string }) {
  const loadBirthdays = useServerFn(getCommunityBirthdays);
  const saveBirthday = useServerFn(saveCommunityBirthday);
  const [birthdays, setBirthdays] = useState<CommunityBirthdayView[]>([]);
  const [birthdayMonth, setBirthdayMonth] = useState("");
  const [birthdayDay, setBirthdayDay] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [selectedSeason, setSelectedSeason] = useState<Season>(() => seasonForMonth(new Date().getMonth() + 1));
  const [selectedSabbat, setSelectedSabbat] = useState("Estación actual");

  useEffect(() => {
    let active = true;
    void loadBirthdays().then((result) => {
      if (!active) return;
      setBirthdays(result.birthdays);
      if (result.ownBirthday) {
        setBirthdayMonth(String(result.ownBirthday.month));
        setBirthdayDay(String(result.ownBirthday.day));
      }
    }).catch(() => {
      if (active) setNotice("No pudimos cargar los cumpleaños. Inténtalo de nuevo.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadBirthdays]);

  const upcoming = useMemo(() => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const month = Number(parts.find((part) => part.type === "month")?.value);
    const day = Number(parts.find((part) => part.type === "day")?.value);
    return [...birthdays].sort((a, b) => {
      const aKey = (a.birthday_month * 100 + a.birthday_day) < (month * 100 + day) ? (a.birthday_month + 12) * 100 + a.birthday_day : a.birthday_month * 100 + a.birthday_day;
      const bKey = (b.birthday_month * 100 + b.birthday_day) < (month * 100 + day) ? (b.birthday_month + 12) * 100 + b.birthday_day : b.birthday_month * 100 + b.birthday_day;
      return aKey - bKey;
    });
  }, [birthdays]);

  function selectSeason(season: Season, label: string) {
    setSelectedSeason(season);
    setSelectedSabbat(label);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const month = Number(birthdayMonth);
    const day = Number(birthdayDay);
    if (!month || !day || saving) return;
    setSaving(true);
    setNotice("");
    try {
      await saveBirthday({ data: { month, day } });
      const result = await loadBirthdays();
      setBirthdays(result.birthdays);
      setNotice("Tu cumpleaños quedó guardado y ya aparece en la rueda del año.");
    } catch {
      setNotice("No pudimos guardar la fecha. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="seasonal-birthday-page relative isolate space-y-8 overflow-hidden" data-season={selectedSeason}>
      <SeasonalAtmosphere season={selectedSeason} />
      <div className="relative z-10">
        <p className="ornament font-display text-xs uppercase tracking-[0.3em]">Nuestro pequeño aquelarre</p>
        <h2 className="mt-4 text-3xl text-foreground sm:text-4xl">La Rueda del Año · Cumpleaños del Coven</h2>
        <p className="mt-3 max-w-3xl text-muted-foreground">Inspirada en la rueda pagana del año: cada cumpleaños se sitúa en el tramo que le corresponde según su día y mes, junto a los ciclos y festividades estacionales. Los marcadores muestran las iniciales; consulta la lista para encontrar cada nombre. Solo aparecen las fechas que los integrantes registran voluntariamente.</p>
      </div>
      <div className="relative z-10 grid items-start gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        <section className="border border-border bg-card/60 p-4 sm:p-6">
          <div className="mb-3 flex items-center justify-center gap-2 text-xs uppercase tracking-[0.22em] text-primary"><Sparkles className="size-4" /> El ciclo de nuestras vueltas al sol</div>
          <div className="mb-4 text-center"><h3 className="font-display text-xl text-foreground">{SEASON_INFO[selectedSeason].title}</h3><p className="text-sm text-muted-foreground">{selectedSabbat} · {SEASON_INFO[selectedSeason].subtitle}</p><p className="mt-1 text-xs text-muted-foreground">{SEASON_INFO[selectedSeason].festival}</p></div>
          {loading ? <p className="py-16 text-center text-muted-foreground">Consultando la rueda...</p> : <WheelOfTheYear birthdays={birthdays} onSeasonSelect={selectSeason} selectedSabbat={selectedSabbat} />}
        </section>
        <div className="space-y-6">
          <form onSubmit={submit} className="space-y-4 border border-border bg-card/70 p-6">
            <div className="flex items-center gap-3">
              <Cake className="size-5 text-primary" aria-hidden="true" />
              <h3 className="font-display text-lg text-foreground">Añade tu cumpleaños</h3>
            </div>
            <p className="text-sm text-muted-foreground">{fullName}, registra tu día y mes para que el coven pueda situarte en la rueda. No solicitamos ni mostramos el año de nacimiento.</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label htmlFor="community-birthday-day" className="block text-sm text-foreground">Día</label>
                <Input id="community-birthday-day" type="number" min={1} max={31} placeholder="Día" value={birthdayDay} onChange={(event) => setBirthdayDay(event.target.value)} required />
              </div>
              <div className="space-y-2">
                <label htmlFor="community-birthday-month" className="block text-sm text-foreground">Mes</label>
                <select id="community-birthday-month" className="h-10 w-full border border-input bg-background px-3 text-sm text-foreground" value={birthdayMonth} onChange={(event) => setBirthdayMonth(event.target.value)} required>
                  <option value="">Selecciona</option>
                  {MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
                </select>
              </div>
            </div>
            <Button type="submit" disabled={!birthdayMonth || !birthdayDay || saving} className="w-full font-display uppercase tracking-wider">
              <Save aria-hidden="true" /> {saving ? "Guardando..." : "Guardar mi cumpleaños"}
            </Button>
            {notice ? <p role="status" className="text-sm text-muted-foreground">{notice}</p> : null}
          </form>
          <section className="border border-border bg-card/50 p-6">
            <div className="flex items-center gap-3">
              <CalendarDays className="size-5 text-primary" aria-hidden="true" />
              <h3 className="font-display text-lg text-foreground">Próximas vueltas al sol</h3>
            </div>
            {loading ? <p className="mt-5 text-muted-foreground">Consultando el calendario...</p> : upcoming.length ? (
              <ol className="mt-5 divide-y divide-border">
                {upcoming.map((person) => (
                  <li key={person.user_id} className="flex items-center justify-between gap-4 py-4">
                    <span className="text-foreground">{person.full_name}</span>
                    <span className="shrink-0 font-display text-sm text-primary">{birthdayDate(person.birthday_month, person.birthday_day)}</span>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-5 border border-dashed border-border p-6 text-center text-muted-foreground">Todavía no hay cumpleaños compartidos. ¡Puedes ser la primera persona!</p>}
          </section>
        </div>
      </div>
    </section>
  );
}
