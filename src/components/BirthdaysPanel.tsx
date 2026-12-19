import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Sparkles, Trash2 } from "lucide-react";
import { deleteCommunityBirthday, getCommunityAccess, getCommunityBirthdays } from "@/lib/community.functions";
import type { CommunityBirthdayView } from "@/lib/community";
import { bogotaDate, seasonFor, type Season } from "@/lib/sky";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const SABBATS = [
  { name: "Yule", date: "21 dic", day: 355 },
  { name: "Imbolc", date: "1 feb", day: 32 },
  { name: "Ostara", date: "20 mar", day: 79 },
  { name: "Beltane", date: "1 may", day: 121 },
  { name: "Litha", date: "21 jun", day: 172 },
  { name: "Lughnasadh", date: "1 ago", day: 213 },
  { name: "Mabon", date: "22 sep", day: 265 },
  { name: "Samhain", date: "31 oct", day: 304 },
];


const SEASON_INFO = {
  invierno: { title: "Invierno · Yule e Imbolc", subtitle: "El descanso de la tierra y el regreso de la luz", particles: ["❄", "✧", "❅"], festival: "La quietud también es parte del ciclo." },
  primavera: { title: "Primavera · Ostara y Beltane", subtitle: "La tierra despierta, florece y renace", particles: ["✿", "❀", "✧"], festival: "La vida brota y llena el círculo de color." },
  verano: { title: "Verano · Litha y Lughnasadh", subtitle: "La plenitud del sol y la primera cosecha", particles: ["✦", "☼", "✧"], festival: "La luz alcanza su fuerza y madura la cosecha." },
  otono: { title: "Otoño · Mabon y Samhain", subtitle: "La cosecha, el umbral y la memoria", particles: ["❧", "✦", "❋"], festival: "La naturaleza se recoge y honra lo que termina." },
} as const;
function seasonForBirthday(month: number, day: number): Season {
  return seasonFor({ month, day });
}
function seasonForSabbat(name: string): Season {
  if (["Yule", "Imbolc"].includes(name)) return "invierno";
  if (["Ostara", "Beltane"].includes(name)) return "primavera";
  if (["Litha", "Lughnasadh"].includes(name)) return "verano";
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

function wandVariant(userId: string) {
  // Asignación pseudoaleatoria estable: cada integrante conserva su varita.
  let hash = 2166136261;
  for (let index = 0; index < userId.length; index += 1) {
    hash = Math.imul(hash ^ userId.charCodeAt(index), 16777619);
  }
  return (hash >>> 0) % 4;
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
function WheelOfTheYear({ birthdays, onSeasonSelect, onBirthdaySelect, selectedSabbat }: { birthdays: CommunityBirthdayView[]; onSeasonSelect: (season: Season, label: string) => void; onBirthdaySelect: (person: CommunityBirthdayView) => void; selectedSabbat: string }) {
  const monthStarts = MONTH_LENGTHS.map((_, index) => ordinalDay(index + 1, 1));
  // Los cumpleaños cercanos se distribuyen en abanico para que las varitas
  // no compartan la misma zona táctil. Cada una conserva una línea guía hacia
  // su fecha exacta en la rueda.
  const sortedBirthdays = birthdays
    .map((person) => ({
      person,
      day: ordinalDay(person.birthday_month, person.birthday_day),
    }))
    .sort((a, b) => a.day - b.day || a.person.full_name.localeCompare(b.person.full_name, "es"));
  const clusters: typeof sortedBirthdays[] = [];
  for (const entry of sortedBirthdays) {
    const current = clusters[clusters.length - 1];
    if (!current || entry.day - current[0].day > 5) {
      clusters.push([entry]);
    } else {
      current.push(entry);
    }
  }
  // También agrupa fechas próximas a ambos lados del cambio de año.
  if (clusters.length > 1) {
    const first = clusters[0];
    const last = clusters[clusters.length - 1];
    if (first[0].day + 365 - last[last.length - 1].day <= 5) {
      clusters[0] = [...last, ...first.map((entry) => ({ ...entry, day: entry.day + 365 }))];
      clusters.pop();
    }
  }
  const markers = clusters.flatMap((cluster) => {
    const centerDay = cluster.reduce((sum, entry) => sum + entry.day, 0) / cluster.length;
    const normalizedCenterDay = ((centerDay - 1) % 365) + 1;
    const center = pointAt(normalizedCenterDay, 158);
    const angle = (normalizedCenterDay / 365) * Math.PI * 2 - Math.PI / 2;
    const tangent = { x: -Math.sin(angle), y: Math.cos(angle) };
    return cluster.map(({ person, day }, index) => {
      const anchor = pointAt(((day - 1) % 365) + 1, 158);
      const offset = (index - (cluster.length - 1) / 2) * 52;
      return {
        ...person,
        x: center.x + tangent.x * offset,
        y: center.y + tangent.y * offset,
        anchorX: anchor.x,
        anchorY: anchor.y,
        index,
      };
    });
  });

  // Fechas de inicio aproximadas de los signos tropicales; cada signo ocupa
  // su propio arco, aunque atraviese el límite entre dos meses.
  const zodiacSigns = [
    { name: "Capricornio", symbol: "♑", month: 12, day: 22 },
    { name: "Acuario", symbol: "♒", month: 1, day: 20 },
    { name: "Piscis", symbol: "♓", month: 2, day: 19 },
    { name: "Aries", symbol: "♈", month: 3, day: 21 },
    { name: "Tauro", symbol: "♉", month: 4, day: 20 },
    { name: "Géminis", symbol: "♊", month: 5, day: 21 },
    { name: "Cáncer", symbol: "♋", month: 6, day: 21 },
    { name: "Leo", symbol: "♌", month: 7, day: 23 },
    { name: "Virgo", symbol: "♍", month: 8, day: 23 },
    { name: "Libra", symbol: "♎", month: 9, day: 23 },
    { name: "Escorpio", symbol: "♏", month: 10, day: 23 },
    { name: "Sagitario", symbol: "♐", month: 11, day: 22 },
  ];
  const zodiacBoundaries = zodiacSigns.map((sign) => ordinalDay(sign.month, sign.day));

  const moonPhases = [
    { name: "Luna nueva", shadow: "full" },
    { name: "Luna creciente", shadow: "crescent-waxing" },
    { name: "Cuarto creciente", shadow: "half-waxing" },
    { name: "Gibosa creciente", shadow: "gibbous-waxing" },
    { name: "Luna llena", shadow: "none" },
    { name: "Gibosa menguante", shadow: "gibbous-waning" },
    { name: "Cuarto menguante", shadow: "half-waning" },
    { name: "Luna menguante", shadow: "crescent-waning" },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-[1040px]">
      <svg viewBox="0 0 560 560" role="img" aria-label="Rueda del año con ocho festividades, doce signos zodiacales, ocho fases lunares y los cumpleaños compartidos por el Coven" className="h-auto w-full overflow-visible">
        <defs>
          <radialGradient id="wheel-core">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity=".18" />
            <stop offset="100%" stopColor="var(--background)" stopOpacity=".96" />
          </radialGradient>
          {moonPhases.map((phase, index) => (
            <clipPath id={"moon-clip-" + index} key={phase.name}>
              <circle cx="0" cy="0" r="13" />
            </clipPath>
          ))}
        </defs>

        {/* Anillos exteriores y banda de las festividades */}
        <circle cx="280" cy="280" r="260" fill="none" stroke="var(--primary)" strokeOpacity=".8" strokeWidth="2.2" />
        <circle cx="280" cy="280" r="244" fill="none" stroke="var(--primary)" strokeOpacity=".55" strokeWidth="1.5" />
        <circle cx="280" cy="280" r="222" fill="none" stroke="var(--border)" strokeWidth="1.5" />
        <circle cx="280" cy="280" r="188" fill="none" stroke="var(--border)" strokeWidth="1" />

        {/* Meses: divisiones y nombres alrededor del círculo */}
        {monthStarts.map((day, index) => {
          const inner = pointAt(day, 188);
          const outer = pointAt(day, 222);
          const middle = pointAt(day + MONTH_LENGTHS[index] / 2, 205);
          return (
            <g key={MONTHS[index]} role="button" tabIndex={0} aria-label={"Ver " + MONTHS[index] + " y su estación"} className="wheel-selectable" onClick={() => onSeasonSelect(seasonFor({ month: index + 1, day: 1 }), MONTHS[index])} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onSeasonSelect(seasonFor({ month: index + 1, day: 1 }), MONTHS[index]); }}>
              <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="var(--border)" strokeWidth="1" />
              <text x={middle.x} y={middle.y} fill="var(--foreground)" fontSize="11.5" textAnchor="middle" dominantBaseline="middle" letterSpacing="1">{MONTHS[index].slice(0, 3).toUpperCase()}</text>
            </g>
          );
        })}

        {/* Anillo zodiacal: cada sector cubre el arco real del signo, incluso entre dos meses */}
        {zodiacBoundaries.map((day, index) => {
          const inner = pointAt(day, 145);
          const outer = pointAt(day, 188);
          return <line key={"zodiac-divider-" + index} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="var(--border)" strokeWidth="1.2" />;
        })}
        {zodiacSigns.map((sign, index) => {
          const start = zodiacBoundaries[index];
          const nextStart = zodiacBoundaries[(index + 1) % zodiacBoundaries.length];
          const span = (nextStart - start + 365) % 365;
          const middleDay = ((start - 1 + span / 2) % 365) + 1;
          const p = pointAt(middleDay, 166);
          return (
            <g key={sign.name}>
              <title>{sign.name}</title>
              <text x={p.x} y={p.y} fill="var(--primary)" fontSize="9.5" fontWeight="700" letterSpacing=".15" textAnchor="middle" dominantBaseline="central">{sign.name.toUpperCase()}</text>
            </g>
          );
        })}

        {/* Fases lunares: discos iluminados y sombras, en lugar de glifos tipográficos */}
        {moonPhases.map((phase, index) => {
          const p = pointAt((index + 0.5) * 365 / 8, 231);
          return (
            <g key={phase.name} transform={"translate(" + p.x + " " + p.y + ")"}>
              <title>{phase.name}</title>
              <circle r="15.5" fill="var(--background)" stroke="var(--primary)" strokeOpacity=".72" strokeWidth="1.2" />
              <g clipPath={"url(#moon-clip-" + index + ")"}>
                <circle r="13" fill="var(--primary)" />
                {phase.shadow === "full" ? <circle r="13" fill="var(--background)" /> : null}
                {phase.shadow === "crescent-waxing" ? <circle cx="-7" r="13" fill="var(--background)" /> : null}
                {phase.shadow === "half-waxing" ? <path d="M0 -13 A13 13 0 0 0 0 13 L0 -13Z" fill="var(--background)" /> : null}
                {phase.shadow === "gibbous-waxing" ? <path d="M0 -13 A13 13 0 0 0 0 13 A8 13 0 0 1 0 -13Z" fill="var(--background)" /> : null}
                {phase.shadow === "gibbous-waning" ? <path d="M0 -13 A13 13 0 0 1 0 13 A8 13 0 0 0 0 -13Z" fill="var(--background)" /> : null}
                {phase.shadow === "half-waning" ? <path d="M0 -13 A13 13 0 0 1 0 13 L0 -13Z" fill="var(--background)" /> : null}
                {phase.shadow === "crescent-waning" ? <circle cx="7" r="13" fill="var(--background)" /> : null}
              </g>
            </g>
          );
        })}

        {/* Festividades: nombres orientados tangencialmente sobre el anillo exterior */}
        {SABBATS.map((sabbat) => {
          const p = pointAt(sabbat.day, 252);
          const rawAngle = (sabbat.day / 365) * 360;
          let rotation = rawAngle;
          if (rotation > 90 && rotation < 270) rotation += 180;
          return (
            <g key={sabbat.name} role="button" tabIndex={0} aria-label={"Ver " + sabbat.name + " · " + sabbat.date} aria-pressed={selectedSabbat === sabbat.name} className="wheel-selectable" onClick={() => onSeasonSelect(seasonForSabbat(sabbat.name), sabbat.name)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onSeasonSelect(seasonForSabbat(sabbat.name), sabbat.name); }}>
              <text x={p.x} y={p.y} transform={"rotate(" + rotation + " " + p.x + " " + p.y + ")"} fill="var(--primary)" fontSize="15" fontWeight="600" letterSpacing=".5" textAnchor="middle" dominantBaseline="middle">{sabbat.name}</text>
              <title>{sabbat.name} · {sabbat.date}</title>
            </g>
          );
        })}

        {/* Pentagrama central inspirado en ambas referencias: una sola circunferencia y estrella ampliada */}
        <circle cx="280" cy="280" r="145" fill="url(#wheel-core)" stroke="var(--primary)" strokeOpacity="1" strokeWidth="2.6" />
        <path d="M280 150 L356.4 385.3 L156.4 240 L403.6 240 L203.6 385.3 Z" transform="translate(280 280) scale(1.08) translate(-280 -280)" fill="none" stroke="var(--primary)" strokeWidth="6" strokeLinejoin="miter" strokeLinecap="square" opacity="1" />
        {/* El contorno de contraste mantiene legible el texto sin cambiar su tamaño ni ocultar la estrella */}
        <text x="280" y="263" textAnchor="middle" dominantBaseline="middle" fill="var(--foreground)" stroke="url(#wheel-core)" strokeWidth="3.2" strokeLinejoin="round" paintOrder="stroke" fontSize="10" fontWeight="500" letterSpacing="1.5">RUEDA DEL</text>
        <text x="280" y="286" textAnchor="middle" dominantBaseline="middle" fill="var(--primary)" stroke="url(#wheel-core)" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke" fontSize="18" fontWeight="700" letterSpacing="1.6">AÑO</text>
        <text x="280" y="309" textAnchor="middle" dominantBaseline="middle" fill="var(--muted-foreground)" stroke="url(#wheel-core)" strokeWidth="3" strokeLinejoin="round" paintOrder="stroke" fontSize="8" fontWeight="600" letterSpacing="1.1">COVEN BOGOTÁ</text>

        {/* Líneas guía discretas: conectan cada varita con su fecha exacta. */}
        {markers.map((person) => (
          Math.hypot(person.x - person.anchorX, person.y - person.anchorY) > 2
            ? <line key={"birthday-guide-" + person.user_id} x1={person.anchorX} y1={person.anchorY} x2={person.x} y2={person.y} stroke="var(--primary)" strokeOpacity=".48" strokeWidth="1.15" strokeDasharray="2 3" pointerEvents="none" />
            : null
        ))}
        {/* Cumpleaños: varitas separadas en abanico cuando las fechas están próximas. */}
        {markers.map((person) => {
          const wand = wandVariant(person.user_id);
          return (
            <g key={person.user_id} transform={`translate(${person.x} ${person.y})`} role="button" tabIndex={0} aria-label={"Ver ficha de " + person.full_name} className="wheel-selectable" onClick={() => onBirthdaySelect(person)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onBirthdaySelect(person); }}>
              <title>{person.full_name}: {birthdayDate(person.birthday_month, person.birthday_day)} · Abrir ficha</title>
              <circle r="24" fill="transparent" pointerEvents="all" />
              <g style={{ pointerEvents: "none" }}>
              {wand === 0 ? (
                <g>
                  <path d="M-8 9 Q-2 2 7 -9" fill="none" stroke="#39213f" strokeWidth="4" strokeLinecap="round" />
                  <path d="M-8 9 Q-2 2 7 -9" fill="none" stroke="#b99acb" strokeWidth="1.2" strokeLinecap="round" />
                  <path d="M7 -14 Q10 -10 14 -10 Q10 -7 10 -3 Q7 -7 3 -7 Q7 -10 7 -14Z" fill="#d8b5f2" stroke="#704b8a" strokeWidth=".8" />
                  <path d="M-11 -7 Q-7 -11 -3 -7 Q-7 -4 -11 -7Z" fill="none" stroke="#c7a4e5" strokeWidth="1.3" />
                </g>
              ) : null}
              {wand === 1 ? (
                <g>
                  <path d="M-8 9 L7 -9" stroke="#bd9148" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M7 -9 L10 -15 L13 -9 L19 -6 L13 -3 L10 3 L7 -3 L1 -6Z" fill="#fff0a8" stroke="#c89b45" strokeWidth="1" />
                  <circle cx="-8" cy="9" r="2" fill="#f4d98a" />
                  <path d="M-13 -5 L-11 -8 L-9 -5 L-6 -3 L-9 -1 L-11 2 L-13 -1 L-16 -3Z" fill="#fff4c4" />
                </g>
              ) : null}
              {wand === 2 ? (
                <g>
                  <path d="M-9 9 Q-5 4 -2 1 Q1 -3 8 -10" fill="none" stroke="#302333" strokeWidth="4" strokeLinecap="round" />
                  <path d="M-9 9 Q-5 4 -2 1 Q1 -3 8 -10" fill="none" stroke="#94709d" strokeWidth="1" strokeLinecap="round" />
                  <path d="M8 -15 L10 -10 L15 -8 L10 -6 L8 -1 L6 -6 L1 -8 L6 -10Z" fill="#c9a4e8" stroke="#62416e" strokeWidth=".8" />
                  <circle cx="-5" cy="5" r="1.5" fill="#e4c5a2" />
                </g>
              ) : null}
              {wand === 3 ? (
                <g>
                  <path d="M-8 9 L7 -9" stroke="#a77b9f" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M7 -9 L10 -16 L13 -9 L20 -6 L13 -3 L10 4 L7 -3 L0 -6Z" fill="#f8d9ed" stroke="#b77fae" strokeWidth="1" />
                  <path d="M-13 -6 L-11 -10 L-9 -6 L-5 -4 L-9 -2 L-11 2 L-13 -2 L-17 -4Z" fill="#d9efff" />
                  <circle cx="-8" cy="9" r="2" fill="#e8c4df" />
                </g>
              ) : null}
              </g>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[10px] uppercase tracking-wider text-muted-foreground">
        {SABBATS.map((sabbat) => <span key={sabbat.name}>{sabbat.name}</span>)}
      </div>
    </div>
  );
}
type SeasonalPortraitProps = {
  season: Season;
  name: string;
  avatarUrl?: string | null;
  compact?: boolean;
};

function SeasonalPortrait({ season, name, avatarUrl, compact = false }: SeasonalPortraitProps) {
  return (
    <div className={`birthday-portrait-frame birthday-portrait-frame--${season}${compact ? " birthday-portrait-frame--compact" : ""} mx-auto`} aria-label={`Retrato con corona botánica de ${SEASON_INFO[season].title}`}>
      <svg className="birthday-botanical-crown" viewBox="0 0 320 292" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="crown-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f8e8a8" /><stop offset=".48" stopColor="#bd9148" /><stop offset="1" stopColor="#f4d98a" />
          </linearGradient>
          <radialGradient id="flower-light"><stop offset="0" stopColor="#fff9df"/><stop offset=".58" stopColor="#f1d5dc"/><stop offset="1" stopColor="#bd789b"/></radialGradient>
          <radialGradient id="flower-sun"><stop offset="0" stopColor="#fff5b6"/><stop offset=".55" stopColor="#f5c65c"/><stop offset="1" stopColor="#c9822e"/></radialGradient>
          <radialGradient id="flower-frost"><stop offset="0" stopColor="#fff"/><stop offset=".65" stopColor="#dcebf5"/><stop offset="1" stopColor="#8caecb"/></radialGradient>
        </defs>
        <ellipse cx="160" cy="150" rx="112" ry="123" fill="none" stroke="url(#crown-gold)" strokeWidth="1.8" opacity=".9"/>
        <ellipse cx="160" cy="150" rx="119" ry="130" fill="none" stroke="url(#crown-gold)" strokeWidth=".7" strokeDasharray="2 5" opacity=".8"/>
        <g className="crown-branches" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M65 232 C25 178 43 86 112 34 C130 21 145 17 160 18"/>
          <path d="M255 232 C295 178 277 86 208 34 C190 21 175 17 160 18"/>
          <path d="M64 231 Q92 245 111 266 M256 231 Q228 245 209 266" />
        </g>
        <g className="crown-leaves">
          <path d="M56 187 Q25 174 30 146 Q57 151 56 187Z"/><path d="M70 111 Q39 98 48 73 Q74 80 70 111Z"/>
          <path d="M94 65 Q78 38 99 25 Q117 44 94 65Z"/><path d="M124 39 Q116 14 139 9 Q151 29 124 39Z"/>
          <path d="M264 187 Q295 174 290 146 Q263 151 264 187Z"/><path d="M250 111 Q281 98 272 73 Q246 80 250 111Z"/>
          <path d="M226 65 Q242 38 221 25 Q203 44 226 65Z"/><path d="M196 39 Q204 14 181 9 Q169 29 196 39Z"/>
          <path d="M76 226 Q48 230 48 207 Q72 202 76 226Z"/><path d="M244 226 Q272 230 272 207 Q248 202 244 226Z"/>
          <path d="M111 252 Q86 265 78 246 Q99 232 111 252Z"/><path d="M209 252 Q234 265 242 246 Q221 232 209 252Z"/>
        </g>
        <g className="crown-blooms">
          <g transform="translate(62 151) scale(.8)"><circle r="9"/><circle cx="0" cy="-11" r="8"/><circle cx="10" cy="-4" r="8"/><circle cx="6" cy="9" r="8"/><circle cx="-7" cy="9" r="8"/><circle cx="-11" cy="-3" r="8"/><circle r="4" className="flower-center"/></g>
          <g transform="translate(88 77) scale(.72)"><circle r="8"/><circle cy="-10" r="7"/><circle cx="9" cy="-3" r="7"/><circle cx="6" cy="8" r="7"/><circle cx="-6" cy="8" r="7"/><circle cx="-9" cy="-3" r="7"/><circle r="3.5" className="flower-center"/></g>
          <g transform="translate(126 38) scale(.68)"><circle r="8"/><circle cy="-10" r="7"/><circle cx="9" cy="-3" r="7"/><circle cx="6" cy="8" r="7"/><circle cx="-6" cy="8" r="7"/><circle cx="-9" cy="-3" r="7"/><circle r="3.5" className="flower-center"/></g>
          <g transform="translate(258 151) scale(.8)"><circle r="9"/><circle cy="-11" r="8"/><circle cx="10" cy="-4" r="8"/><circle cx="6" cy="9" r="8"/><circle cx="-7" cy="9" r="8"/><circle cx="-11" cy="-3" r="8"/><circle r="4" className="flower-center"/></g>
          <g transform="translate(232 77) scale(.72)"><circle r="8"/><circle cy="-10" r="7"/><circle cx="9" cy="-3" r="7"/><circle cx="6" cy="8" r="7"/><circle cx="-6" cy="8" r="7"/><circle cx="-9" cy="-3" r="7"/><circle r="3.5" className="flower-center"/></g>
          <g transform="translate(194 38) scale(.68)"><circle r="8"/><circle cy="-10" r="7"/><circle cx="9" cy="-3" r="7"/><circle cx="6" cy="8" r="7"/><circle cx="-6" cy="8" r="7"/><circle cx="-9" cy="-3" r="7"/><circle r="3.5" className="flower-center"/></g>
        </g>
        <g className="crown-seasonal-details">
          {season === "verano" ? <><g transform="translate(160 20)"><circle r="8"/>{Array.from({length:12},(_,i)=><ellipse key={i} cy="-16" rx="4.5" ry="9" transform={`rotate(${i*30})`}/>)}<circle r="6" className="flower-center"/></g><circle cx="94" cy="210" r="4"/><circle cx="226" cy="210" r="4"/></> : null}
          {season === "otono" ? <><path d="M150 20 Q119 4 125 0 Q151 -2 160 18 Q169 -2 195 0 Q201 4 170 20Z"/><circle cx="82" cy="198" r="5"/><circle cx="91" cy="205" r="4"/><circle cx="238" cy="198" r="5"/><circle cx="229" cy="205" r="4"/></> : null}
          {season === "invierno" ? <><path d="M160 5 V37 M145 13 L175 29 M175 13 L145 29 M148 5 L160 17 L172 5" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M84 186 l7 -9 7 9 -7 9Z M229 186 l7 -9 7 9 -7 9Z"/></> : null}
          {season === "primavera" ? <><g transform="translate(160 19) scale(.65)"><circle r="7"/>{Array.from({length:8},(_,i)=><ellipse key={i} cy="-13" rx="5" ry="9" transform={`rotate(${i*45})`}/>)}<circle r="4" className="flower-center"/></g><path d="M78 232 Q62 214 48 222 Q60 243 78 232Z M242 232 Q258 214 272 222 Q260 243 242 232Z"/></> : null}
        </g>
        <g fill="url(#crown-gold)" opacity=".95"><circle cx="160" cy="9" r="2.5"/><circle cx="42" cy="177" r="2"/><circle cx="278" cy="177" r="2"/><circle cx="110" cy="263" r="2"/><circle cx="210" cy="263" r="2"/></g>
      </svg>
      <div className="birthday-portrait-window">
        {avatarUrl ? <img src={avatarUrl} alt={`Fotografía de ${name}`} className="size-full object-cover" /> : <span className="font-display text-5xl text-primary">{name.trim().charAt(0).toLocaleUpperCase("es-CO")}</span>}
      </div>
    </div>
  );
}

function SeasonalBirthdayFrame({
  birthday,
  onClose,
}: {
  birthday: CommunityBirthdayView;
  onClose: () => void;
}) {
  const season = seasonForBirthday(birthday.birthday_month, birthday.birthday_day);
  const date = `${String(birthday.birthday_day).padStart(2, "0")}/${String(birthday.birthday_month).padStart(2, "0")}`;

  return (
    <figure
      className={`birthday-season-frame birthday-season-frame--${season}`}
      aria-label={`Marco de cumpleaños de ${SEASON_INFO[season].title}`}
    >
      <button
        type="button"
        aria-label="Cerrar ficha de cumpleaños"
        onClick={onClose}
        className="birthday-season-frame__close"
      >
        ✕
      </button>
      <img
        src={`/birthday-frames/${season}.png`}
        alt=""
        aria-hidden="true"
        className="birthday-season-frame__art"
      />
      <div className="birthday-season-frame__photo">
        {birthday.avatar_url ? (
          <img
            src={birthday.avatar_url}
            alt={`Fotografía de ${birthday.full_name}`}
            className="size-full object-cover"
          />
        ) : (
          <span aria-hidden="true" className="font-display text-6xl text-primary">
            {birthday.full_name.trim().charAt(0).toLocaleUpperCase("es-CO")}
          </span>
        )}
      </div>
      <svg className="birthday-season-frame__name-arc" viewBox="0 0 288 512" aria-hidden="true">
        <defs>
          <path id="birthday-name-arc" d="M 28 120 Q 144 30 260 120" />
        </defs>
        <text className="birthday-season-frame__name-text">
          <textPath
            href="#birthday-name-arc"
            startOffset="50%"
            textAnchor="middle"
            textLength={Math.min(260, Math.max(90, birthday.full_name.length * 15))}
            lengthAdjust="spacingAndGlyphs"
          >
            {birthday.full_name}
          </textPath>
        </text>
      </svg>
      <figcaption className="birthday-season-frame__caption">
        <span id="birthday-card-name" className="sr-only">
          {birthday.full_name}
        </span>
        <span className="birthday-season-frame__date">{date}</span>
      </figcaption>
    </figure>
  );
}

export function BirthdaysPanel() {
  const loadBirthdays = useServerFn(getCommunityBirthdays);
  const loadAccess = useServerFn(getCommunityAccess);
  const deleteBirthday = useServerFn(deleteCommunityBirthday);
  const [birthdays, setBirthdays] = useState<CommunityBirthdayView[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [notice, setNotice] = useState("");
  const [selectedSeason, setSelectedSeason] = useState<Season>(() => { const today = bogotaDate(Date.now()); return seasonFor(today); });
  const [selectedSabbat, setSelectedSabbat] = useState("Estación actual");
  const [selectedBirthday, setSelectedBirthday] = useState<CommunityBirthdayView | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([loadBirthdays(), loadAccess()]).then(([result, access]) => {
      if (!active) return;
      setBirthdays(result.birthdays);
      setIsAdmin(access.isAdmin);
    }).catch(() => {
      if (active) setNotice("No pudimos cargar los cumpleaños. Inténtalo de nuevo.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadBirthdays, loadAccess]);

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

  async function removeBirthday(person: CommunityBirthdayView) {
    if (!isAdmin || !window.confirm(`¿Quitar la visibilidad del cumpleaños de ${person.full_name}? La fecha se conservará, pero dejará de aparecer en la rueda y el calendario.`)) return;
    try {
      await deleteBirthday({ data: { userId: person.user_id } });
      setBirthdays((current) => current.filter((item) => item.user_id !== person.user_id));
      setSelectedBirthday((current) => current?.user_id === person.user_id ? null : current);
      setNotice(`Se quitó la visibilidad del cumpleaños de ${person.full_name}.`);
    } catch {
      setNotice("No pudimos eliminar el cumpleaños. Inténtalo de nuevo.");
    }
  }

  return (
    <section className="seasonal-birthday-page relative isolate space-y-8 overflow-hidden" data-season={selectedSeason}>
      <SeasonalAtmosphere season={selectedSeason} />
      <div className="relative z-10">
        <p className="ornament font-display text-xs uppercase tracking-[0.3em]">Nuestro pequeño aquelarre</p>
        <h2 className="mt-4 text-3xl text-foreground sm:text-4xl">La Rueda del Año · Cumpleaños del Coven</h2>
        <p className="mt-3 max-w-3xl text-muted-foreground">Inspirada en la rueda pagana del año: cada cumpleaños se sitúa en el tramo que le corresponde según su día y mes, junto a los ciclos y festividades estacionales. Los nombres aparecen junto a sus marcadores y también en la lista de próximos cumpleaños. Solo aparecen las fechas que los integrantes registran voluntariamente.</p>
      </div>
      <div className="relative z-10 flex flex-col gap-8">
        <section className="w-full border border-border bg-card/60 p-3 sm:p-6 lg:p-8">
          <div className="mb-4 flex items-center justify-center gap-2 text-sm uppercase tracking-[0.22em] text-primary sm:text-base"><Sparkles className="size-4" /> El ciclo de nuestras vueltas al sol</div>
          <div className="mb-4 text-center"><h3 className="font-display text-2xl text-foreground sm:text-3xl">{SEASON_INFO[selectedSeason].title}</h3><p className="text-base text-muted-foreground sm:text-lg">{selectedSabbat} · {SEASON_INFO[selectedSeason].subtitle}</p><p className="mt-1 text-xs text-muted-foreground">{SEASON_INFO[selectedSeason].festival}</p></div>
          {loading ? <p className="py-16 text-center text-muted-foreground">Consultando la rueda...</p> : <WheelOfTheYear birthdays={birthdays} onSeasonSelect={selectSeason} onBirthdaySelect={setSelectedBirthday} selectedSabbat={selectedSabbat} />}
          {notice ? <p role="status" className="mt-4 text-sm text-muted-foreground">{notice}</p> : null}
          <section aria-labelledby="birthday-names-title" className="mt-8 border-t border-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CalendarDays className="size-5 text-primary" aria-hidden="true" />
                <h3 id="birthday-names-title" className="font-display text-xl text-foreground sm:text-2xl">Nombres y cumpleaños del Coven</h3>
              </div>
              <span className="text-sm text-muted-foreground">{upcoming.length} {upcoming.length === 1 ? "cumpleaños visible" : "cumpleaños visibles"}</span>
            </div>
            {loading ? <p className="mt-5 text-muted-foreground">Consultando el calendario...</p> : (
              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {MONTHS.map((monthName, monthIndex) => {
                  const monthBirthdays = upcoming.filter((person) => person.birthday_month === monthIndex + 1)
                    .sort((a, b) => a.birthday_day - b.birthday_day || a.full_name.localeCompare(b.full_name, "es"));
                  return (
                    <details key={monthName} className="group border border-border bg-background/55 open:border-primary/60">
                      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-foreground marker:content-none [&::-webkit-details-marker]:hidden">
                        <span className="flex items-center gap-2 font-display text-lg capitalize">
                          <span aria-hidden="true" className="text-primary">✧</span>{monthName}
                          <span className="font-sans text-xs text-muted-foreground">({monthBirthdays.length})</span>
                        </span>
                        <span aria-hidden="true" className="text-primary transition-transform group-open:rotate-180">⌄</span>
                      </summary>
                      <div className="border-t border-border px-3 py-3">
                        {monthBirthdays.length ? (
                          <ol className="space-y-2">
                            {monthBirthdays.map((person) => (
                              <li key={person.user_id} className="flex items-stretch gap-2">
                                <button
                                  type="button"
                                  aria-label={`Ver ficha de ${person.full_name}`}
                                  onClick={() => setSelectedBirthday(person)}
                                  className="group/person flex min-h-20 min-w-0 flex-1 items-center gap-3 border border-border/70 bg-card/60 px-3 py-2 text-left transition-colors hover:border-primary/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                >
                                  <SeasonalPortrait season={seasonForBirthday(person.birthday_month, person.birthday_day)} name={person.full_name} avatarUrl={person.avatar_url} compact />
                                  <span className="min-w-0 flex-1">
                                    <span className="block break-words font-semibold text-foreground group-hover/person:text-primary">{person.full_name}</span>
                                    <span className="mt-1 block text-sm text-primary">{person.birthday_day} de {monthName}</span>
                                  </span>
                                </button>
                                {isAdmin ? <button type="button" onClick={() => void removeBirthday(person)} aria-label={`Quitar visibilidad del cumpleaños de ${person.full_name}`} title="Quitar visibilidad" className="self-center border border-border p-2 text-muted-foreground transition-colors hover:border-destructive hover:text-destructive focus-visible:outline focus-visible:outline-2 focus-visible:outline-destructive"><Trash2 className="size-4" /></button> : null}
                              </li>
                            ))}
                          </ol>
                        ) : <p className="py-3 text-center text-sm text-muted-foreground">Aún no hay cumpleaños visibles.</p>}
                      </div>
                    </details>
                  );
                })}
              </div>
            )}
          </section>
        </section>
      </div>
      {selectedBirthday ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" role="presentation" onClick={() => setSelectedBirthday(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="birthday-card-name"
            className={`seasonal-birthday-card seasonal-birthday-card--${seasonForBirthday(selectedBirthday.birthday_month, selectedBirthday.birthday_day)} relative w-full overflow-visible border-0 bg-transparent p-0 text-center shadow-none`}
            style={{ maxWidth: "min(100%, calc((100dvh - 2rem) * 0.5625))" }}
            onClick={(event) => event.stopPropagation()}
          >
            <SeasonalBirthdayFrame
              birthday={selectedBirthday}
              onClose={() => setSelectedBirthday(null)}
            />
          </section>
        </div>
      ) : null}
    </section>
  );
}
