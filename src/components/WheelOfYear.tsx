import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { SEASON_LABELS, type DayDate, type Moon as MoonPhase, type Season } from "@/lib/sky";

const EVENTS = [
  { name:"Yule", date:"21 dic", fullDate:"21 de diciembre", kind:"Solsticio de invierno", season:"Invierno", text:"La noche más larga marca el regreso de la luz. Tiempo de recogimiento, descanso y renovación.", x:50, y:7 },
  { name:"Imbolc", date:"1 feb", fullDate:"1 de febrero", kind:"Sabbat de fuego", season:"Invierno", text:"La primera chispa despierta bajo la tierra. Purificación, inspiración y primeras intenciones.", x:82, y:18 },
  { name:"Ostara", date:"20 mar", fullDate:"20 de marzo", kind:"Equinoccio de primavera", season:"Primavera", text:"Día y noche encuentran su equilibrio. Celebramos el renacimiento, la fertilidad y los comienzos.", x:93, y:50 },
  { name:"Beltane", date:"1 may", fullDate:"1 de mayo", kind:"Sabbat de fuego", season:"Primavera", text:"La vida florece con fuerza. Fuego, deseo, creatividad y unión con la naturaleza.", x:82, y:82 },
  { name:"Litha", date:"21 jun", fullDate:"21 de junio", kind:"Solsticio de verano", season:"Verano", text:"El sol alcanza su plenitud. Celebramos la abundancia, la vitalidad y la luz.", x:50, y:93 },
  { name:"Lughnasadh", date:"1 ago", fullDate:"1 de agosto", kind:"Primera cosecha", season:"Verano", text:"Agradecemos los primeros frutos y reconocemos el trabajo que sostiene nuestros proyectos.", x:18, y:82 },
  { name:"Mabon", date:"22 sep", fullDate:"22 de septiembre", kind:"Equinoccio de otoño", season:"Otoño", text:"La segunda cosecha invita al balance, la gratitud y a compartir lo reunido.", x:7, y:50 },
  { name:"Samhain", date:"31 oct", fullDate:"31 de octubre", kind:"Sabbat ancestral", season:"Otoño", text:"Honramos a quienes caminaron antes que nosotros y miramos hacia el interior durante la oscuridad.", x:18, y:18 },
] as const;

export function WheelOfYear({season,today,moon}:{season:Season;today:DayDate;moon:MoonPhase}) {
  const [selected,setSelected]=useState(0);
  const event=EVENTS[selected];
  return (
    <div data-season={season} className="mx-auto mt-12 grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.8fr)] lg:items-center">
      <div className="relative mx-auto aspect-square w-full max-w-[34rem]" aria-label="Rueda circular de los ocho sabbats">
        <div className="absolute inset-[2%] rounded-full border border-primary/25 shadow-[0_0_55px_-28px_var(--primary)]"/>
        <div className="absolute inset-[9%] rounded-full border border-dashed border-primary/40"/>
        <div className="absolute inset-[18%] rounded-full border border-primary/25"/>
        <div className="absolute inset-[27%] rounded-full border border-dashed border-primary/30"/>
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden="true">
          <circle cx="50" cy="50" r="31" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth=".25"/>
          {EVENTS.map(e=><line key={e.name} x1="50" y1="50" x2={e.x} y2={e.y} stroke="currentColor" strokeOpacity=".25" strokeWidth=".25"/>)}
          <circle cx="50" cy="50" r="2" fill="currentColor" fillOpacity=".55"/>
        </svg>
        <div className="absolute inset-[31%] flex flex-col items-center justify-center rounded-full border border-primary/40 bg-card/90 px-2 text-center shadow-glow">
          <Moon className="size-5 text-primary" aria-hidden="true"/>
          <p className="mt-2 font-display text-[0.58rem] uppercase tracking-[0.2em] text-muted-foreground">Rueda del año</p>
          <p className="mt-1 font-display text-sm text-primary">{SEASON_LABELS[season]}</p>
          <p className="mt-2 text-[0.65rem] text-muted-foreground">{today.day}/{today.month}/{today.year}</p>
          <p className="mt-2 text-[0.58rem] text-muted-foreground">● ◐ ◑ ○ · Fases lunares</p>
        </div>
        {EVENTS.map((e,i)=><button key={e.name} type="button" aria-pressed={selected===i} aria-label={e.name+", "+e.kind} onClick={()=>setSelected(i)} style={{left:e.x+"%",top:e.y+"%"}} className={"absolute z-10 flex w-[4.6rem] -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-sm border px-1.5 py-2 text-center transition-all sm:w-24 sm:px-2 "+(selected===i?"border-primary bg-primary text-primary-foreground shadow-glow":"border-border bg-card/95 text-foreground hover:border-primary hover:text-primary")}>
          <span className="font-display text-[0.62rem] uppercase tracking-[0.08em] sm:text-xs">{e.name}</span><span className="mt-0.5 text-[0.55rem] opacity-75 sm:text-[0.65rem]">{e.date}</span>
        </button>)}
      </div>
      <aside className="space-y-5 border border-border bg-card/70 p-6 sm:p-8">
        <p className="ornament font-display text-xs uppercase tracking-[0.25em]">El ciclo que nos guía</p>
        <h3 className="mt-4 font-display text-2xl text-primary">{event.name}</h3>
        <p className="text-sm uppercase tracking-wider text-muted-foreground">{event.kind} · {event.fullDate}</p>
        <p className="text-lg leading-relaxed text-foreground/85">{event.text}</p>
        <div className="border-t border-border pt-4">
          <p className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">Cielo de hoy</p>
          <div className="mt-2 flex items-center gap-3"><Sun className="size-5 text-primary" aria-hidden="true"/><span className="text-sm text-foreground">{SEASON_LABELS[season]} · {moon.name}</span></div>
          <p className="mt-2 text-xs text-muted-foreground">La rueda reúne los ocho sabbats y los cuatro hitos solares: dos equinoccios y dos solsticios.</p>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Seleccionar sabbat">
          {EVENTS.map((e,i)=><button key={e.name} type="button" onClick={()=>setSelected(i)} aria-pressed={selected===i} className={"border px-3 py-1.5 text-xs transition-colors "+(selected===i?"border-primary text-primary":"border-border text-muted-foreground hover:border-primary")}>{e.name}</button>)}
        </div>
      </aside>
    </div>
  );
}
