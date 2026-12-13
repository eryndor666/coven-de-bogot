import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Clock3,
  LockKeyhole,
  LogIn,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/comunidad")({
  head: () => ({
    meta: [
      { title: "Comunidad — Coven Bogotá" },
      {
        name: "description",
        content: "Un espacio privado para compartir y encontrarnos como comunidad en Bogotá.",
      },
    ],
  }),
  component: CommunityPage,
});

type View = "access" | "community" | "admin";
type AccessMode = "login" | "signup";

const PREVIEW_POSTS = [
  {
    author: "Círculo de estudio",
    date: "Hace 2 horas",
    title: "Lecturas para la próxima luna llena",
    text: "¿Qué libros o prácticas les han acompañado en esta etapa? Dejemos aquí recomendaciones para compartir en el próximo encuentro.",
    replies: 8,
  },
  {
    author: "Encuentros del coven",
    date: "Ayer",
    title: "Círculo de bienvenida",
    text: "Estamos preparando un espacio tranquilo para conocernos, conversar y compartir una infusión. Pronto publicaremos los detalles.",
    replies: 3,
  },
];

const PREVIEW_REQUESTS = [
  { name: "Solicitud de ejemplo", date: "Hoy · 10:42 a. m." },
  { name: "Solicitud de ejemplo", date: "Ayer · 4:18 p. m." },
  { name: "Solicitud de ejemplo", date: "Ayer · 1:05 p. m." },
];

const ADMIN_SEATS = [
  "Administración 01",
  "Administración 02",
  "Administración 03",
  "Administración 04",
];

function CommunityPage() {
  const [view, setView] = useState<View>("access");
  const [accessMode, setAccessMode] = useState<AccessMode>("login");

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
          <a
            href="/"
            className="flex items-center gap-2 font-display text-sm tracking-[0.2em] text-primary sm:text-base"
          >
            <Moon className="size-5" aria-hidden="true" />
            COVEN BOGOTÁ
          </a>
          <Button asChild variant="ghost" size="sm">
            <a href="/">
              <ArrowLeft aria-hidden="true" />
              Volver al inicio
            </a>
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:pt-12">
        <div
          role="status"
          className="mb-10 flex items-start gap-3 border border-primary/30 bg-primary/5 p-4 text-sm text-foreground/85"
        >
          <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <p>
            <strong className="text-primary">Vista de demostración.</strong> Esta interfaz aún no
            está conectada a autenticación ni a datos reales. No ingreses credenciales ni uses las
            vistas de comunidad y administración como áreas privadas.
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
          <section className="pt-2">
            <p className="ornament font-display text-xs uppercase tracking-[0.3em]">
              El círculo interior
            </p>
            <h1 className="mt-6 text-4xl text-foreground sm:text-6xl">
              Un espacio para encontrarnos
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Un lugar cuidado para compartir el camino, conversar sobre nuestras prácticas y
              preparar los próximos encuentros del coven.
            </p>

            <div className="mt-9 grid gap-4 sm:grid-cols-2">
              <Feature
                icon={LockKeyhole}
                title="Acceso cuidado"
                text="Cada solicitud se revisa antes de habilitar el acceso."
              />
              <Feature
                icon={Users}
                title="Círculo cercano"
                text="Conversaciones y novedades para quienes forman parte."
              />
              <Feature
                icon={ShieldCheck}
                title="Administración responsable"
                text="Cuatro espacios de administración para cuidar la comunidad."
              />
              <Feature
                icon={MessageCircle}
                title="Compartir y aprender"
                text="Publicaciones para intercambiar ideas y acompañarnos."
              />
            </div>
          </section>

          <section className="border border-border bg-card/80 p-5 shadow-glow sm:p-8">
            <div className="mb-6 flex flex-wrap gap-2" aria-label="Vistas de demostración">
              <ViewButton active={view === "access"} onClick={() => setView("access")}>
                <LockKeyhole aria-hidden="true" />
                Acceso
              </ViewButton>
              <ViewButton active={view === "community"} onClick={() => setView("community")}>
                <Users aria-hidden="true" />
                Comunidad
              </ViewButton>
              <ViewButton active={view === "admin"} onClick={() => setView("admin")}>
                <ShieldCheck aria-hidden="true" />
                Administración
              </ViewButton>
            </div>

            {view === "access" ? (
              <AccessPanel mode={accessMode} setMode={setAccessMode} />
            ) : view === "community" ? (
              <CommunityPreview />
            ) : (
              <AdminPreview />
            )}
          </section>
        </div>
      </div>

      <footer className="border-t border-border px-5 py-8 text-center">
        <p className="font-display text-xs uppercase tracking-[0.3em] text-primary">
          Coven Bogotá · Comunidad en construcción
        </p>
      </footer>
    </main>
  );
}

function Feature({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof LockKeyhole;
  title: string;
  text: string;
}) {
  return (
    <article className="border border-border bg-background/60 p-5">
      <Icon className="size-5 text-primary" aria-hidden="true" />
      <h2 className="mt-3 font-display text-sm text-foreground">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </article>
  );
}

function ViewButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "inline-flex h-9 items-center gap-2 border border-primary bg-primary/10 px-3 font-display text-xs uppercase tracking-wider text-primary"
          : "inline-flex h-9 items-center gap-2 border border-border px-3 font-display text-xs uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
      }
    >
      {children}
    </button>
  );
}

function AccessPanel({ mode, setMode }: { mode: AccessMode; setMode: (mode: AccessMode) => void }) {
  const isSignup = mode === "signup";

  return (
    <div>
      <div className="mb-6">
        <p className="font-display text-xs uppercase tracking-[0.3em] text-primary">
          {isSignup ? "Tocar la puerta" : "Qué bueno verte"}
        </p>
        <h2 className="mt-2 text-2xl text-foreground">
          {isSignup ? "Solicitar acceso" : "Entrar al círculo"}
        </h2>
      </div>

      <div className="mb-6 grid grid-cols-2 border-b border-border">
        <ModeButton active={!isSignup} onClick={() => setMode("login")}>
          Iniciar sesión
        </ModeButton>
        <ModeButton active={isSignup} onClick={() => setMode("signup")}>
          Crear cuenta
        </ModeButton>
      </div>

      <form className="space-y-4" aria-label={isSignup ? "Solicitar acceso" : "Iniciar sesión"}>
        {isSignup ? (
          <div className="space-y-2">
            <Label htmlFor="community-name">Nombre</Label>
            <Input id="community-name" placeholder="Tu nombre" disabled />
          </div>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="community-email">Correo electrónico</Label>
          <Input id="community-email" type="email" placeholder="nombre@correo.com" disabled />
        </div>
        <div className="space-y-2">
          <Label htmlFor="community-password">Contraseña</Label>
          <Input id="community-password" type="password" placeholder="••••••••" disabled />
        </div>
        {isSignup ? (
          <div className="space-y-2">
            <Label htmlFor="community-message">¿Qué te gustaría compartir con el coven?</Label>
            <textarea
              id="community-message"
              disabled
              rows={3}
              placeholder="Cuéntanos un poco sobre ti..."
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        ) : null}
        <Button type="button" disabled className="w-full font-display uppercase tracking-widest">
          {isSignup ? <UserPlus aria-hidden="true" /> : <LogIn aria-hidden="true" />}
          {isSignup ? "Enviar solicitud" : "Iniciar sesión"}
        </Button>
      </form>

      <div className="mt-5 flex items-start gap-3 border border-border bg-background/60 p-4 text-sm text-muted-foreground">
        <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          Las cuentas nuevas quedarán pendientes hasta que una persona administradora apruebe el
          acceso. La conexión aún está pendiente.
        </p>
      </div>
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "border-b-2 border-primary px-2 py-3 text-sm text-primary"
          : "border-b-2 border-transparent px-2 py-3 text-sm text-muted-foreground hover:text-foreground"
      }
    >
      {children}
    </button>
  );
}

function CommunityPreview() {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-xs uppercase tracking-[0.3em] text-primary">El círculo</p>
          <h2 className="mt-2 text-2xl text-foreground">Conversaciones</h2>
        </div>
        <span className="border border-border px-2 py-1 text-xs text-muted-foreground">
          Contenido de ejemplo
        </span>
      </div>

      <Button disabled className="mt-6 w-full font-display uppercase tracking-widest">
        <MessageCircle aria-hidden="true" />
        Escribir una publicación
      </Button>

      <div className="mt-5 space-y-4">
        {PREVIEW_POSTS.map((post) => (
          <article key={post.title} className="border border-border bg-background/60 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-display uppercase tracking-wider text-primary">
                {post.author}
              </span>
              <span>{post.date}</span>
            </div>
            <h3 className="mt-3 text-lg text-foreground">{post.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{post.text}</p>
            <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <MessageCircle className="size-4" aria-hidden="true" />
              {post.replies} respuestas de ejemplo
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

function AdminPreview() {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-xs uppercase tracking-[0.3em] text-primary">
            Cuidado del círculo
          </p>
          <h2 className="mt-2 text-2xl text-foreground">Administración</h2>
        </div>
        <span className="border border-border px-2 py-1 text-xs text-muted-foreground">
          Vista de ejemplo
        </span>
      </div>

      <section className="mt-6">
        <h3 className="font-display text-sm text-foreground">Espacios de administración</h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {ADMIN_SEATS.map((seat) => (
            <li
              key={seat}
              className="flex items-center gap-3 border border-border bg-background/60 p-3 text-sm"
            >
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              {seat}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-7">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-sm text-foreground">Solicitudes por revisar</h3>
          <span className="text-xs text-muted-foreground">
            {PREVIEW_REQUESTS.length} de ejemplo
          </span>
        </div>
        <ul className="mt-3 space-y-2">
          {PREVIEW_REQUESTS.map((request, index) => (
            <li
              key={`${request.date}-${index}`}
              className="flex flex-wrap items-center justify-between gap-3 border border-border bg-background/60 p-3"
            >
              <div>
                <p className="text-sm text-foreground">{request.name}</p>
                <p className="text-xs text-muted-foreground">{request.date}</p>
              </div>
              <div className="flex gap-2">
                <Button disabled size="sm" variant="outline">
                  Revisar
                </Button>
                <Button disabled size="sm">
                  <Check aria-hidden="true" />
                  Aprobar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-5 border border-border bg-background/60 p-4 text-sm text-muted-foreground">
        La aprobación, gestión de miembros y publicaciones requieren controles seguros en el
        servidor; estos controles todavía no están conectados.
      </p>
    </div>
  );
}
