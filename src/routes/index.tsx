import { createFileRoute } from "@tanstack/react-router";
import { Eye, Flame, Leaf, Moon, Snowflake, Sparkles, Sun } from "lucide-react";
import { MoonDisc } from "@/components/MoonDisc";
import { WheelOfYear } from "@/components/WheelOfYear";
import { RequestForm } from "@/components/RequestForm";
import { Button } from "@/components/ui/button";
import {
  SEASON_LABELS,
  bogotaDate,
  formatDay,
  moonForDay,
  seasonFor,
  upcomingSabbats,
  type Season,
} from "@/lib/sky";

const DESCRIPTION =
  "Aquelarre de brujas y brujos en Bogotá: conoce al coven, sus rituales y servicios, y pide unirte.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Coven Bogotá — Aquelarre de brujas y brujos" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Coven Bogotá — Aquelarre de brujas y brujos" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  // The date is read once here so the server and the browser draw the same day.
  loader: () => ({ now: Date.now() }),
  component: Index,
  errorComponent: () => <p className="p-10 text-center">Esta página no cargó. Recárgala.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Página no encontrada.</p>,
});

const NAV = [
  { href: "#coven", label: "El coven" },
  { href: "#rituales", label: "Rituales" },
  { href: "#servicios", label: "Servicios" },
  { href: "#unirse", label: "Unirse" },
];

const VALUES = [
  {
    icon: Moon,
    title: "La luna como guía",
    text: "Seguimos los ciclos lunares y la rueda del año para marcar el ritmo de nuestra práctica.",
  },
  {
    icon: Leaf,
    title: "Raíz en la sabana",
    text: "Trabajamos con las plantas, los cerros y la memoria de la tierra que habitamos.",
  },
  {
    icon: Eye,
    title: "Círculo de confianza",
    text: "Lo que ocurre en el círculo se queda en el círculo. Respeto, cuidado y discreción.",
  },
];

const SEASON_ICONS: Record<Season, typeof Moon> = {
  invierno: Snowflake,
  primavera: Leaf,
  verano: Sun,
  otono: Flame,
};

function daysLabel(days: number) {
  if (days === 0) return "Hoy";
  if (days === 1) return "Mañana";
  return `En ${days} días`;
}

const SERVICES = [
  { title: "Lectura de tarot", text: "Una consulta para mirar con claridad lo que atraviesas y lo que viene." },
  { title: "Limpieza energética", text: "Sahumerios, baños y despojos para personas, casas y negocios." },
  { title: "Carta astral", text: "Lectura de tu cielo natal y de los tránsitos que te acompañan." },
  { title: "Talleres y círculos", text: "Espacios para aprender herbolaria, velas, sigilos y trabajo lunar." },
];

const STEPS = [
  "Escríbenos y cuéntanos qué te trae al coven.",
  "Conversamos contigo para conocernos sin afán.",
  "Te invitamos a un ritual abierto antes de dar el paso.",
];

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="ornament font-display text-sm uppercase tracking-[0.35em]">{kicker}</p>
      <h2 className="mt-5 text-3xl text-foreground sm:text-5xl">{title}</h2>
    </div>
  );
}

function Index() {
  const { now } = Route.useLoaderData();
  const today = bogotaDate(now);
  const season = seasonFor(today);
  const SeasonIcon = SEASON_ICONS[season];
  const moon = moonForDay(today);
  const sabbats = upcomingSabbats(today);
  const next = sabbats[0];

  return (
    <div data-season={season} className="min-h-screen bg-background text-foreground">
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
          <a href="#inicio" className="flex min-w-0 items-center gap-2 font-display text-lg tracking-[0.2em] text-primary">
            <Moon className="size-5 shrink-0" aria-hidden="true" />
            <span className="truncate uppercase">Coven Bogotá</span>
          </a>
          <nav aria-label="Principal" className="hidden gap-8 md:flex">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="font-display text-sm uppercase tracking-[0.2em] text-foreground/80 transition-colors hover:text-primary"
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="font-display uppercase tracking-wider">
              <a href="/eventos">Eventos</a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="font-display uppercase tracking-wider"
            >
              <a href="/comunidad">Comunidad</a>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section id="inicio" className="hero-background relative isolate flex min-h-[min(92svh,54rem)] items-center overflow-hidden px-5 py-28 sm:px-10 lg:px-[6.5vw]">
          <div aria-hidden="true" className="hero-stars absolute inset-0 z-0" />
          <div className="relative z-10 mx-auto w-full max-w-6xl">
            <p className="max-w-xl font-display text-xs uppercase leading-loose tracking-[0.48em] text-primary sm:text-base">
              Aquelarre · 2.640 metros más cerca de las estrellas
            </p>
            <h1 className="font-hero mt-6 leading-[0.82] text-[#f3eddf]">
              <span className="block text-[clamp(4.5rem,11vw,8.5rem)] font-medium uppercase tracking-[-0.035em]">Coven</span>
              <span className="mt-4 block text-[clamp(4.5rem,11vw,8.5rem)] font-medium uppercase tracking-[-0.035em] text-primary">Bogotá</span>
            </h1>
            <p className="mt-8 max-w-2xl text-2xl leading-relaxed text-foreground/70 italic sm:text-[2rem]">
              El velo es delgado: ponemos un plato de más y escuchamos a las ancestras.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Button asChild size="lg" className="h-12 font-display tracking-widest uppercase shadow-glow">
                <a href="#unirse">Quiero unirme</a>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 bg-background/40 font-display tracking-widest uppercase">
                <a href="#rituales">Próximos sabbats</a>
              </Button>
            </div>
          </div>
        </section>

        <section aria-labelledby="cielo-titulo" className="px-5 pb-8">
          <div className="relative z-10 mx-auto -mt-16 grid max-w-5xl gap-px overflow-hidden border border-border bg-border shadow-glow md:grid-cols-3">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 bg-card p-6">
              <MoonDisc phase={moon.phase} className="size-20 shrink-0" />
              <div className="min-w-0">
                <h2 id="cielo-titulo" className="font-display text-xs uppercase tracking-[0.3em] text-muted-foreground">
                  La luna de hoy · {formatDay(today)}
                </h2>
                <p data-testid="moon-name" className="mt-1 font-display text-xl text-primary">
                  {moon.name}
                </p>
                <p className="text-base text-muted-foreground">
                  {Math.round(moon.illumination * 100)}% iluminada
                </p>
              </div>
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 bg-card p-6">
              <SeasonIcon className="size-10 shrink-0 text-violet" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-display text-xs uppercase tracking-[0.3em] text-muted-foreground">
                  Estación de la rueda
                </p>
                <p data-testid="season-name" className="mt-1 font-display text-xl text-primary">
                  {SEASON_LABELS[season]}
                </p>
                <p className="text-base text-muted-foreground">La página viste sus colores</p>
              </div>
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 bg-card p-6">
              <Sparkles className="size-10 shrink-0 text-violet" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-display text-xs uppercase tracking-[0.3em] text-muted-foreground">
                  Próximo sabbat
                </p>
                {next ? (
                  <>
                    <p data-testid="next-sabbat" className="mt-1 font-display text-xl text-primary">
                      {next.name}
                    </p>
                    <p className="text-base text-muted-foreground">
                      {daysLabel(next.daysUntil)} · {formatDay(next)}
                    </p>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <section id="coven" className="starfield scroll-mt-10 px-5 py-24">
          <SectionTitle kicker="El coven" title="Quiénes somos" />
          <p className="mx-auto mt-8 max-w-2xl text-center text-muted-foreground">
            Somos un círculo de brujas y brujos de Bogotá. Nos reunimos para celebrar los ciclos de
            la luna y del año, aprender juntos y acompañarnos en el camino.
          </p>
          <div className="mx-auto mt-14 grid max-w-6xl gap-6 md:grid-cols-3">
            {VALUES.map((v) => (
              <article key={v.title} className="border border-border bg-card/80 p-8 text-center">
                <v.icon className="mx-auto size-8 text-primary" aria-hidden="true" />
                <h3 className="mt-5 text-xl text-foreground">{v.title}</h3>
                <p className="mt-3 text-muted-foreground">{v.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="rituales" className="scroll-mt-10 border-y border-border bg-secondary/40 px-5 py-24">
          <SectionTitle kicker="La rueda del año" title="Sabbats y encuentros" />
          <WheelOfYear season={season} today={today} moon={moon} />
          <ol className="mx-auto mt-14 max-w-3xl divide-y divide-border border-y border-border">
            {sabbats.map((r, i) => (
              <li
                key={r.name}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-5 gap-y-1 py-6 sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
              >
                <p className="col-span-2 font-display text-sm uppercase tracking-[0.2em] text-primary sm:col-span-1 sm:pt-1">
                  {formatDay(r)} {r.year}
                </p>
                <div className="min-w-0">
                  <h3 className="text-xl text-foreground">{r.name}</h3>
                  <p className="mt-1 text-muted-foreground">{r.text}</p>
                </div>
                <p
                  className={
                    i === 0
                      ? "shrink-0 border border-primary px-3 py-1 font-display text-xs uppercase tracking-[0.2em] text-primary"
                      : "shrink-0 pt-1 text-base text-muted-foreground"
                  }
                >
                  {daysLabel(r.daysUntil)}
                </p>
              </li>
            ))}
          </ol>
          <p className="mx-auto mt-8 flex max-w-3xl items-center justify-center gap-3 text-center text-foreground/85 italic">
            <Sparkles className="size-5 shrink-0 text-primary" aria-hidden="true" />
            Además, celebramos un esbat en cada luna llena.
          </p>
        </section>

        <section id="servicios" className="starfield scroll-mt-10 px-5 py-24">
          <SectionTitle kicker="Oficios" title="Servicios" />
          <div className="mx-auto mt-14 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s, i) => (
              <article key={s.title} className="flex flex-col border border-border bg-card/80 p-7">
                <p className="font-display text-sm tracking-[0.3em] text-accent-foreground/70">
                  {["I", "II", "III", "IV"][i]}
                </p>
                <h3 className="mt-3 text-xl text-primary">{s.title}</h3>
                <p className="mt-3 text-muted-foreground">{s.text}</p>
              </article>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Button asChild variant="outline" size="lg" className="h-12 font-display tracking-widest uppercase">
              <a href="#unirse">Pedir un servicio</a>
            </Button>
          </div>
        </section>

        <section id="unirse" className="scroll-mt-10 border-t border-border bg-secondary/40 px-5 py-24">
          <SectionTitle kicker="El umbral" title="Únete o escríbenos" />
          <div className="mx-auto mt-14 grid max-w-6xl gap-12 lg:grid-cols-2">
            <div>
              <p className="text-foreground/85">
                Ya sea que quieras caminar con nosotros, asistir a un ritual o pedir un servicio,
                este es el lugar para tocar la puerta.
              </p>
              <ol className="mt-8 space-y-6">
                {STEPS.map((step, i) => (
                  <li key={step} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-primary font-display text-primary">
                      {i + 1}
                    </span>
                    <p className="pt-1 text-muted-foreground">{step}</p>
                  </li>
                ))}
              </ol>
            </div>
            <RequestForm />
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-5 py-10 text-center">
        <p className="flex items-center justify-center gap-2 font-display tracking-[0.3em] text-primary uppercase">
          <Moon className="size-4" aria-hidden="true" /> Coven Bogotá
        </p>
        <p className="mt-2 text-base text-muted-foreground">Bogotá, Colombia</p>
      </footer>
    </div>
  );
}
