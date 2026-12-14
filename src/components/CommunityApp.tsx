import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  CalendarDays,
  Clock3,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { BirthdaysPanel } from "@/components/BirthdaysPanel";
import { BirthdaySettingsForm } from "@/components/BirthdaySettingsForm";
import { AdminEventsPanel, CommunityEventsPanel } from "@/components/EventsPanels";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  commentSchema,
  loginSchema,
  postSchema,
  signupSchema,
  type AdminMemberView,
  type CommunityAccess,
  type CommunityPostView,
  type MembershipStatus,
} from "@/lib/community";
import {
  createCommunityComment,
  createCommunityPost,
  deleteCommunityComment,
  deleteCommunityPost,
  getCommunityAccess,
  getCommunityAdminDashboard,
  getCommunityFeed,
  setCommunityMemberStatus,
  saveCommunityAdminNote,
} from "@/lib/community.functions";

type AdminPost = {
  id: string;
  title: string;
  body: string;
  author_id: string;
  author_name: string;
  created_at: string;
};

type AdminDashboard = { members: AdminMemberView[]; posts: AdminPost[] };
type View = "community" | "birthdays" | "events" | "admin";
type AccessMode = "login" | "signup";

function errorText(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado. Inténtalo de nuevo.";
}

function getTimeGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Bogota",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );

  if (hour >= 5 && hour < 12) return "Buenos días";
  if (hour >= 12 && hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(new Date(value));
}

function statusLabel(status: MembershipStatus) {
  return status === "approved" ? "Aprobada" : status === "rejected" ? "No aprobada" : "Pendiente";
}

export function CommunityApp() {
  const loadAccess = useServerFn(getCommunityAccess);
  const loadFeed = useServerFn(getCommunityFeed);
  const loadAdminDashboard = useServerFn(getCommunityAdminDashboard);
  const createPost = useServerFn(createCommunityPost);
  const createComment = useServerFn(createCommunityComment);
  const deletePost = useServerFn(deleteCommunityPost);
  const deleteComment = useServerFn(deleteCommunityComment);
  const changeMemberStatus = useServerFn(setCommunityMemberStatus);
  const saveAdminNote = useServerFn(saveCommunityAdminNote);

  const [access, setAccess] = useState<CommunityAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<AccessMode>("login");
  const [view, setView] = useState<View>("community");
  const [notice, setNotice] = useState("");
  const [feed, setFeed] = useState<CommunityPostView[]>([]);
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [timeGreeting, setTimeGreeting] = useState(getTimeGreeting);

  useEffect(() => {
    const updateGreeting = () => setTimeGreeting(getTimeGreeting());
    const interval = window.setInterval(updateGreeting, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;

    async function syncSession(session: Session | null) {
      if (!session) {
        if (active) {
          setAccess(null);
          setFeed([]);
          setDashboard(null);
          setLoading(false);
        }
        return;
      }

      if (active) setLoading(true);
      try {
        const result = await loadAccess();
        if (active) {
          setAccess(result);
          setNotice("");
        }
      } catch (error) {
        if (active) {
          setAccess(null);
          setNotice(errorText(error));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        return syncSession(data.session);
      })
      .catch((error: unknown) => {
        if (active) {
          setNotice(errorText(error));
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncSession(session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadAccess]);

  useEffect(() => {
    if (!access || (!access.isAdmin && access.status !== "approved")) return;
    let active = true;

    void loadFeed()
      .then((result) => {
        if (active) setFeed(result.posts);
      })
      .catch((error: unknown) => {
        if (active) setNotice(errorText(error));
      });

    return () => {
      active = false;
    };
  }, [access, loadFeed, refreshKey]);

  useEffect(() => {
    if (!access?.isAdmin || view !== "admin") return;
    let active = true;

    void loadAdminDashboard()
      .then((result) => {
        if (active) setDashboard(result);
      })
      .catch((error: unknown) => {
        if (active) setNotice(errorText(error));
      });

    return () => {
      active = false;
    };
  }, [access, loadAdminDashboard, refreshKey, view]);

  async function submitAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setNotice("");
    const formData = new FormData(event.currentTarget);

    if (mode === "signup") {
      const parsed = signupSchema.safeParse({
        fullName: formData.get("fullName"),
        email: formData.get("email"),
        password: formData.get("password"),
        applicationMessage: formData.get("applicationMessage"),
      });
      if (!parsed.success) {
        setNotice("Revisa tus datos: completa el nombre, correo, contraseña y mensaje.");
        return;
      }

      setBusy(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            data: {
              full_name: parsed.data.fullName,
              application_message: parsed.data.applicationMessage,
            },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setNotice("Revisa tu correo para confirmar la cuenta. Luego esperaremos la aprobación.");
        } else {
          setNotice("Solicitud enviada. Tu cuenta quedará pendiente hasta ser aprobada.");
        }
      } catch (error) {
        setNotice(errorText(error));
      } finally {
        setBusy(false);
      }
      return;
    }

    const parsed = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });
    if (!parsed.success) {
      setNotice("Escribe un correo válido y una contraseña de al menos 8 caracteres.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) throw error;
      setNotice("");
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setNotice("");
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function submitPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const parsed = postSchema.safeParse({
      title: formData.get("title"),
      body: formData.get("body"),
    });
    if (!parsed.success) {
      setNotice("La publicación necesita un título y un mensaje de al menos 10 caracteres.");
      return;
    }

    setBusy(true);
    setNotice("");
    try {
      await createPost({ data: parsed.data });
      form.reset();
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const parsed = commentSchema.safeParse({ postId, body: formData.get("body") });
    if (!parsed.success) {
      setNotice("Escribe un comentario antes de enviarlo.");
      return;
    }

    setBusy(true);
    setNotice("");
    try {
      await createComment({ data: parsed.data });
      form.reset();
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function removePost(postId: string) {
    if (busy || !window.confirm("¿Quieres eliminar esta publicación y sus comentarios?")) return;
    setBusy(true);
    setNotice("");
    try {
      await deletePost({ data: { postId } });
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function removeComment(commentId: string) {
    if (busy || !window.confirm("¿Quieres eliminar este comentario?")) return;
    setBusy(true);
    setNotice("");
    try {
      await deleteComment({ data: { commentId } });
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function moderateMember(userId: string, status: "approved" | "rejected") {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      const result = await changeMemberStatus({ data: { userId, status } });
      setNotice(result.notificationSent
        ? "Decisión guardada y correo enviado a la persona solicitante."
        : "Decisión guardada, pero no se pudo enviar el correo. Revisa la configuración de Resend.");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      setBusy(false);
    }
  }


  async function addAdminNote(userId: string, note: string) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await saveAdminNote({ data: { userId, note } });
      setNotice("Observación privada guardada.");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  const hasCommunityAccess = access?.isAdmin || access?.status === "approved";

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
          <div className="flex items-center gap-2">
            {access ? (
              <>
                <span className="hidden text-sm text-muted-foreground sm:inline">
                  {access.fullName}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => void signOut()}
                >
                  <LogOut aria-hidden="true" />
                  Salir
                </Button>
              </>
            ) : (
              <Button asChild variant="ghost" size="sm">
                <a href="/">
                  <Moon aria-hidden="true" />
                  Inicio
                </a>
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
        {notice ? (
          <p
            role="alert"
            className="mb-6 border border-destructive/40 bg-destructive/10 p-4 text-sm"
          >
            {notice}
          </p>
        ) : null}

        {loading ? (
          <section className="border border-border bg-card p-8 text-center">
            <p className="text-muted-foreground">Cargando tu espacio...</p>
          </section>
        ) : !access ? (
          <AccessPanel mode={mode} setMode={setMode} busy={busy} onSubmit={submitAccess} />
        ) : !hasCommunityAccess ? (
          <AccessStatus status={access.status} />
        ) : (
          <section>
            <div className="mb-8">
              <p className="ornament font-display text-xs uppercase tracking-[0.3em]">
                {access.isAdmin ? "Administración del círculo" : "El círculo interior"}
              </p>
              <h1 className="mt-4 text-3xl text-foreground sm:text-5xl">
                {view === "admin"
                  ? "Cuidar la comunidad"
                  : view === "events"
                    ? "Encuentros del coven"
                    : `¡${timeGreeting}, ${access.fullName}!`}
              </h1>
              <p className="mt-3 text-muted-foreground">
                {view === "admin"
                  ? "Revisa solicitudes, eventos y publicaciones del coven."
                  : view === "events"
                    ? "Consulta los encuentros públicos y los reservados a integrantes aprobados."
                    : "Un espacio privado para compartir y aprender en comunidad."}
              </p>
            </div>

                          <div className="mb-7 flex flex-wrap gap-2 border-b border-border pb-4">
                <TabButton active={view === "community"} onClick={() => setView("community")}>
                  <MessageCircle aria-hidden="true" />
                  Comunidad
                </TabButton>
                <TabButton active={view === "birthdays"} onClick={() => setView("birthdays")}>
                  <Moon aria-hidden="true" />
                  Cumpleaños
                </TabButton>
                <TabButton active={view === "events"} onClick={() => setView("events")}>
                  <CalendarDays aria-hidden="true" />
                  Eventos
                </TabButton>
                {access.isAdmin ? (
                  <TabButton active={view === "admin"} onClick={() => setView("admin")}>
                    <ShieldCheck aria-hidden="true" />
                    Administración
                  </TabButton>
                ) : null}
              </div>

            {view === "birthdays" ? (
              <BirthdaysPanel />
            ) : view === "events" ? (
              access.isAdmin ? (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl text-foreground">Gestión de eventos</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Como administrador puedes crear encuentros, elegir su visibilidad y gestionar las solicitudes de participación.
                    </p>
                  </div>
                  <AdminEventsPanel />
                </div>
              ) : (
                <CommunityEventsPanel />
              )
            ) : view === "admin" && access.isAdmin ? (
              <AdminArea
                dashboard={dashboard}
                busy={busy}
                onStatusChange={(userId, status) => void moderateMember(userId, status)}
                onAddNote={(userId, note) => void addAdminNote(userId, note)}
                onDeletePost={(postId) => void removePost(postId)}
              />
            ) : (
              <CommunityArea
                feed={feed}
                access={access}
                busy={busy}
                onPostSubmit={submitPost}
                onCommentSubmit={submitComment}
                onDeletePost={(postId) => void removePost(postId)}
                onDeleteComment={(commentId) => void removeComment(commentId)}
              />
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function AccessPanel({
  mode,
  setMode,
  busy,
  onSubmit,
}: {
  mode: AccessMode;
  setMode: (mode: AccessMode) => void;
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const signup = mode === "signup";

  return (
    <div className="mx-auto grid max-w-4xl gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
      <section>
        <p className="ornament font-display text-xs uppercase tracking-[0.3em]">
          El círculo interior
        </p>
        <h1 className="mt-6 text-4xl text-foreground sm:text-6xl">Un espacio para encontrarnos</h1>
        <p className="mt-5 text-lg text-muted-foreground">
          Comparte el camino, conversa sobre nuestras prácticas y prepara los próximos encuentros
          del coven.
        </p>
        <div className="mt-7 flex items-start gap-3 border border-border bg-card/60 p-4 text-sm text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <p>
            Cada cuenta, con invitación o sin ella, requiere aprobación de la administración antes
            de acceder a las publicaciones.
          </p>
        </div>
      </section>

      <section className="border border-border bg-card/80 p-6 shadow-glow sm:p-8">
        <p className="font-display text-xs uppercase tracking-[0.3em] text-primary">
          {signup ? "Tocar la puerta" : "Qué bueno verte"}
        </p>
        <h2 className="mt-2 text-2xl text-foreground">
          {signup ? "Solicitar acceso" : "Entrar al círculo"}
        </h2>
        <div className="mb-6 mt-5 grid grid-cols-2 border-b border-border">
          <ModeButton active={!signup} onClick={() => setMode("login")}>
            Iniciar sesión
          </ModeButton>
          <ModeButton active={signup} onClick={() => setMode("signup")}>
            Crear cuenta
          </ModeButton>
        </div>

        <form className="space-y-4" onSubmit={onSubmit}>
          {signup ? (
            <Field label="Nombre" htmlFor="signup-name">
              <Input
                id="signup-name"
                name="fullName"
                autoComplete="name"
                maxLength={100}
                required
              />
            </Field>
          ) : null}
          <Field label="Correo electrónico" htmlFor="auth-email">
            <Input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={255}
              required
            />
          </Field>
          <Field label="Contraseña" htmlFor="auth-password">
            <Input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={8}
              maxLength={128}
              required
            />
          </Field>
          {signup ? (
            <Field label="¿Qué te gustaría compartir con el coven?" htmlFor="application-message">
              <Textarea
                id="application-message"
                name="applicationMessage"
                rows={4}
                maxLength={1000}
                minLength={10}
                required
              />
            </Field>
          ) : null}
          <Button
            type="submit"
            disabled={busy}
            className="w-full font-display uppercase tracking-widest"
          >
            {signup ? <UserPlus aria-hidden="true" /> : <LogIn aria-hidden="true" />}
            {busy ? "Un momento..." : signup ? "Enviar solicitud" : "Iniciar sesión"}
          </Button>
        </form>
      </section>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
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
  children: React.ReactNode;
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

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button type="button" variant={active ? "default" : "outline"} size="sm" onClick={onClick}>
      {children}
    </Button>
  );
}

function AccessStatus({ status }: { status: MembershipStatus }) {
  const rejected = status === "rejected";
  return (
    <section className="mx-auto max-w-2xl border border-border bg-card p-8 text-center shadow-glow">
      {rejected ? (
        <X className="mx-auto size-9 text-muted-foreground" aria-hidden="true" />
      ) : (
        <Clock3 className="mx-auto size-9 text-primary" aria-hidden="true" />
      )}
      <h1 className="mt-5 text-3xl text-foreground">
        {rejected ? "Solicitud no aprobada" : "Solicitud en revisión"}
      </h1>
      <p className="mt-4 text-muted-foreground">
        {rejected
          ? "Por ahora no tienes acceso a la comunidad. Puedes contactar al coven si tienes preguntas."
          : "Tu cuenta está creada, pero el contenido del círculo solo estará disponible después de la aprobación de una persona administradora."}
      </p>
      {!rejected ? (
        <p className="mt-4 text-sm text-primary">Estado: {statusLabel(status)}</p>
      ) : null}
    </section>
  );
}

function CommunityArea({
  feed,
  access,
  busy,
  onPostSubmit,
  onCommentSubmit,
  onDeletePost,
  onDeleteComment,
}: {
  feed: CommunityPostView[];
  access: CommunityAccess;
  busy: boolean;
  onPostSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCommentSubmit: (event: FormEvent<HTMLFormElement>, postId: string) => void;
  onDeletePost: (postId: string) => void;
  onDeleteComment: (commentId: string) => void;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <div className="col-span-full"><BirthdaySettingsForm /></div>
      <section className="h-fit border border-border bg-card/70 p-6">
        <div className="flex items-center gap-3">
          <Users className="size-5 text-primary" aria-hidden="true" />
          <h2 className="font-display text-lg text-foreground">Compartir en el círculo</h2>
        </div>
        <form className="mt-5 space-y-4" onSubmit={onPostSubmit}>
          <Field label="Título" htmlFor="post-title">
            <Input id="post-title" name="title" maxLength={120} minLength={3} required />
          </Field>
          <Field label="Tu publicación" htmlFor="post-body">
            <Textarea
              id="post-body"
              name="body"
              rows={6}
              maxLength={5000}
              minLength={10}
              required
            />
          </Field>
          <Button
            type="submit"
            disabled={busy}
            className="w-full font-display uppercase tracking-wider"
          >
            <Send aria-hidden="true" />
            Publicar
          </Button>
        </form>
      </section>

      <section>
        <h2 className="font-display text-xl text-foreground">Conversaciones</h2>
        {feed.length ? (
          <div className="mt-4 space-y-4">
            {feed.map((post) => (
              <article key={post.id} className="border border-border bg-card/70 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-primary">
                      {post.author_name}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(post.created_at)}
                    </p>
                  </div>
                  {access.isAdmin || post.author_id === access.userId ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Eliminar publicación"
                      disabled={busy}
                      onClick={() => onDeletePost(post.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
                <h3 className="mt-4 text-xl text-foreground">{post.title}</h3>
                <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{post.body}</p>

                <div className="mt-5 space-y-3 border-t border-border pt-4">
                  {post.comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <p className="min-w-0 text-muted-foreground">
                        <span className="font-medium text-foreground">{comment.author_name}: </span>
                        {comment.body}
                      </p>
                      {access.isAdmin || comment.author_id === access.userId ? (
                        <button
                          type="button"
                          aria-label="Eliminar comentario"
                          disabled={busy}
                          onClick={() => onDeleteComment(comment.id)}
                          className="shrink-0 text-muted-foreground hover:text-destructive disabled:opacity-50"
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>

                <form
                  className="mt-4 flex gap-2"
                  onSubmit={(event) => onCommentSubmit(event, post.id)}
                >
                  <Input
                    name="body"
                    aria-label={`Comentar en ${post.title}`}
                    placeholder="Escribe un comentario..."
                    maxLength={2000}
                    required
                  />
                  <Button type="submit" size="icon" aria-label="Enviar comentario" disabled={busy}>
                    <MessageCircle aria-hidden="true" />
                  </Button>
                </form>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-4 border border-dashed border-border p-8 text-center text-muted-foreground">
            Todavía no hay publicaciones. Puedes abrir la conversación.
          </div>
        )}
      </section>
    </div>
  );
}

function AdminArea({
  dashboard,
  busy,
  onStatusChange,
  onAddNote,
  onDeletePost,
}: {
  dashboard: AdminDashboard | null;
  busy: boolean;
  onStatusChange: (userId: string, status: "approved" | "rejected") => void;
  onAddNote: (userId: string, note: string) => void;
  onDeletePost: (postId: string) => void;
}) {
  if (!dashboard) {
    return (
      <p className="border border-border bg-card p-6 text-muted-foreground">
        Cargando administración...
      </p>
    );
  }

  const pendingMembers = dashboard.members.filter((member) => member.status === "pending");

  return (
    <div className="space-y-10">
      <BirthdaySettingsForm />
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-foreground">Solicitudes y miembros</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {pendingMembers.length} solicitud{pendingMembers.length === 1 ? "" : "es"} pendiente
              {pendingMembers.length === 1 ? "" : "s"}
            </p>
          </div>
          <p className="flex items-center gap-2 text-xs text-primary">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Acceso reservado a administración
          </p>
        </div>
        {dashboard.members.length ? (
          <div className="mt-4 space-y-3">
            {dashboard.members.map((member) => (
              <article
                key={member.user_id}
                className="flex flex-wrap items-center justify-between gap-4 border border-border bg-card/70 p-4"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{member.full_name}</p>
                  <p className="break-all text-sm text-muted-foreground">{member.email}</p>
                  <details className="mt-3 w-full max-w-2xl">
                    <summary className="cursor-pointer text-sm text-primary hover:underline">Editar cumpleaños y fotografía</summary>
                    <div className="mt-3"><BirthdaySettingsForm userId={member.user_id} /></div>
                  </details>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {statusLabel(member.status)} · {formatDate(member.created_at)}
                  </p>
                  <p className={`mt-1 text-xs ${member.emailConfirmed ? "text-primary" : "text-destructive"}`}>
                    {member.emailConfirmed ? "Correo confirmado" : "Correo sin confirmar"}
                  </p>
                  {member.application_message ? (
                    <p className="mt-2 max-w-2xl whitespace-pre-wrap text-sm text-muted-foreground">
                      {member.application_message}
                    </p>
                  ) : null}
                  {member.notes.length ? (
                    <div className="mt-3 border-l-2 border-primary/40 pl-3">
                      <p className="text-xs uppercase tracking-wider text-primary">Notas privadas del equipo</p>
                      {member.notes.map((note) => (
                        <p key={note.id} className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                          <span className="text-foreground">{note.author_email}</span> · {formatDate(note.created_at)}<br />{note.note}
                        </p>
                      ))}
                    </div>
                  ) : null}
                  {!member.isAdmin ? (
                    <form className="mt-3 flex w-full max-w-2xl flex-col gap-2" onSubmit={(event) => {
                      event.preventDefault();
                      const form = event.currentTarget;
                      const value = new FormData(form).get("adminNote");
                      if (typeof value === "string" && value.trim()) {
                        onAddNote(member.user_id, value.trim());
                        form.reset();
                      }
                    }}>
                      <Textarea name="adminNote" rows={2} maxLength={2000} placeholder="Observación privada para el equipo administrador..." aria-label="Observación privada" />
                      <div><Button type="submit" size="sm" variant="outline" disabled={busy}>Guardar nota privada</Button></div>
                    </form>
                  ) : null}
                </div>
                {member.isAdmin ? (
                  <span className="border border-primary/40 px-3 py-1 text-xs text-primary">
                    Administrador
                  </span>
                ) : (
                  <div className="flex gap-2">
                    {member.status !== "approved" ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy || !member.emailConfirmed}
                        onClick={() => onStatusChange(member.user_id, "approved")}
                      >
                        <Check aria-hidden="true" />
                        Aprobar
                      </Button>
                    ) : null}
                    {member.status !== "rejected" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => onStatusChange(member.user_id, "rejected")}
                      >
                        <X aria-hidden="true" />
                        Rechazar
                      </Button>
                    ) : null}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 border border-dashed border-border p-6 text-muted-foreground">
            Aún no hay solicitudes.
          </p>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl text-foreground">Moderación de publicaciones</h2>
        <div className="mt-4 space-y-3">
          {dashboard.posts.map((post) => (
            <article
              key={post.id}
              className="flex flex-wrap items-start justify-between gap-4 border border-border bg-card/70 p-4"
            >
              <div className="min-w-0">
                <h3 className="font-display text-base text-foreground">{post.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {post.author_name} · {formatDate(post.created_at)}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                  {post.body}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => onDeletePost(post.id)}
              >
                <Trash2 aria-hidden="true" />
                Eliminar
              </Button>
            </article>
          ))}
          {!dashboard.posts.length ? (
            <p className="border border-dashed border-border p-6 text-muted-foreground">
              Aún no hay publicaciones para moderar.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
