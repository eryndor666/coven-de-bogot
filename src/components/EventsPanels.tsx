import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, Check, Clock3, MapPin, Send, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createCommunityEvent, getCommunityEventAdmin, getCommunityEvents, getPublicEvents,
  submitEventRegistration, updateCommunityEventStatus, updateEventRegistrationStatus, saveEventAttendance,
} from "@/lib/events.functions";

type EventRecord = {
  id: string; title: string; description: string; starts_at: string; ends_at: string | null;
  location: string; visibility: "public" | "private"; status: "draft" | "published" | "cancelled";
  capacity: number | null; registration_deadline: string | null;
  my_response?: { attendance: "yes" | "no" | "maybe"; bring_item: string } | null;
};
type AttendanceRecord = { event_id: string; user_id: string; full_name: string; attendance: "yes" | "no" | "maybe"; bring_item: string; updated_at: string };
type RegistrationRecord = {
  id: string; event_id: string; full_name: string; email: string; phone: string; note: string;
  status: "pending" | "approved" | "rejected"; created_at: string;
};

function eventDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "full", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(value));
}
function eventState(status: string) {
  return status === "published" ? "Publicado" : status === "cancelled" ? "Cancelado" : "Borrador";
}

function EventCard({ event, publicForm = false, memberMode = false }: { event: EventRecord; publicForm?: boolean; memberMode?: boolean }) {
  const sendRegistration = useServerFn(submitEventRegistration);
  const saveAttendance = useServerFn(saveEventAttendance);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [attendance, setAttendance] = useState<"yes" | "no" | "maybe">(event.my_response?.attendance ?? "maybe");
  const [bringItem, setBringItem] = useState(event.my_response?.bring_item ?? "");
  const [saved, setSaved] = useState(Boolean(event.my_response));
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return;
    const fd = new FormData(e.currentTarget); setBusy(true); setMessage("");
    try {
      await sendRegistration({ data: { eventId: event.id, fullName: String(fd.get("fullName") ?? ""), email: String(fd.get("email") ?? ""), phone: String(fd.get("phone") ?? ""), note: String(fd.get("note") ?? ""), website: String(fd.get("website") ?? "") } });
      setSent(true);
    } catch (error) { setMessage(error instanceof Error ? error.message : "No pudimos enviar la solicitud."); }
    finally { setBusy(false); }
  }
  async function saveResponse(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; setBusy(true); setMessage("");
    try {
      await saveAttendance({ data: { eventId: event.id, attendance, bringItem } });
      setSaved(true); setMessage("Tu respuesta quedó guardada. Puedes modificarla mientras el evento admita confirmaciones.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "No pudimos guardar tu respuesta."); }
    finally { setBusy(false); }
  }
  const canRespond = memberMode && event.status === "published" && new Date(event.starts_at).getTime() > Date.now() && (!event.registration_deadline || new Date(event.registration_deadline).getTime() >= Date.now());
  return <article className="border border-border bg-card/80 p-6 shadow-glow">
    <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wider text-primary"><CalendarDays className="size-4" aria-hidden="true" />{eventDate(event.starts_at)}<span className="border-l border-border pl-2">{event.visibility === "public" ? "Abierto al público" : "Círculo privado"}</span></div>
    <h2 className="mt-3 font-display text-2xl text-foreground">{event.title}</h2><p className="mt-3 whitespace-pre-wrap text-muted-foreground">{event.description}</p>
    {event.location ? <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="size-4" />{event.location}</p> : null}
    {event.ends_at ? <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><Clock3 className="size-4" />Hasta {eventDate(event.ends_at)}</p> : null}
    {event.capacity ? <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><Users className="size-4" />Cupo máximo: {event.capacity}</p> : null}
    {canRespond ? <div className="mt-6 border-t border-border pt-5"><h3 className="font-display text-lg">¿Vas a asistir?</h3>
      <form className="mt-3 grid gap-3" onSubmit={saveResponse}>
        <div className="flex flex-wrap gap-2">{([["yes","Sí, asistiré"],["no","No podré asistir"],["maybe","Todavía no lo sé"]] as const).map(([value,label]) => <button key={value} type="button" onClick={() => setAttendance(value)} className={`border px-4 py-2 text-sm transition-colors ${attendance === value ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary"}`}>{label}</button>)}</div>
        {attendance === "yes" ? <div className="space-y-1"><Label htmlFor={`bring-item-${event.id}`}>¿Quieres llevar algo? (opcional)</Label><Input id={`bring-item-${event.id}`} value={bringItem} onChange={(e) => setBringItem(e.target.value)} maxLength={300} placeholder="Ej. comida, bebidas, juegos..." /></div> : null}
        {message ? <p role="status" className="text-sm text-primary">{message}</p> : null}
        <div className="flex flex-wrap items-center gap-3"><Button type="submit" disabled={busy}>{busy ? "Guardando..." : saved ? "Actualizar mi respuesta" : "Confirmar respuesta"}</Button>{saved ? <span className="text-xs text-muted-foreground">Ya respondiste a este evento.</span> : null}</div>
      </form></div> : memberMode ? <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">El plazo para confirmar asistencia terminó o el evento ya pasó.</p> : null}
    {publicForm && event.visibility === "public" && event.status === "published" ? <div className="mt-6 border-t border-border pt-5">{sent ? <p role="status" className="text-sm text-primary">Tu solicitud quedó registrada. La administración revisará tu participación y se pondrá en contacto contigo.</p> : <><h3 className="font-display text-lg">Solicitar participación</h3><p className="mt-1 text-sm text-muted-foreground">No necesitas crear una cuenta en la página.</p><form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={submit}>
      <div className="space-y-1"><Label htmlFor={`event-name-${event.id}`}>Nombre</Label><Input id={`event-name-${event.id}`} name="fullName" minLength={2} maxLength={100} required /></div>
      <div className="space-y-1"><Label htmlFor={`event-email-${event.id}`}>Correo electrónico</Label><Input id={`event-email-${event.id}`} name="email" type="email" maxLength={255} required /></div>
      <div className="space-y-1"><Label htmlFor={`event-phone-${event.id}`}>Teléfono (opcional)</Label><Input id={`event-phone-${event.id}`} name="phone" maxLength={40} /></div>
      <div className="space-y-1"><Label htmlFor={`event-note-${event.id}`}>Mensaje (opcional)</Label><Input id={`event-note-${event.id}`} name="note" maxLength={1000} /></div>
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden"><label>Sitio web<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label></div>
      {message ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{message}</p> : null}<Button type="submit" disabled={busy} className="sm:col-span-2"><Send className="size-4" />{busy ? "Enviando..." : "Enviar solicitud"}</Button>
    </form></>}</div> : null}
  </article>;
}

export function PublicEventsPage() {
  const load = useServerFn(getPublicEvents);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void load().then((result) => { if (active) setEvents(result.events as EventRecord[]); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "No pudimos cargar los eventos."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border"><div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5"><a href="/" className="font-display tracking-[0.2em] text-primary">COVEN BOGOTÁ</a><Button asChild variant="outline" size="sm"><a href="/comunidad">Comunidad</a></Button></div></header>
      <div className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
        <p className="ornament font-display text-xs uppercase tracking-[0.3em]">Encuentros y celebraciones</p>
        <h1 className="mt-4 font-display text-4xl sm:text-5xl">Próximos eventos</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">Conoce nuestros encuentros abiertos. Puedes solicitar un lugar sin crear una cuenta; la administración confirmará tu participación.</p>
        {error ? <p role="alert" className="mt-8 border border-destructive/40 p-4 text-destructive">{error}</p> : null}
        {loading ? <p className="mt-8 text-muted-foreground">Cargando eventos...</p> : events.length ? <div className="mt-8 grid gap-5">{events.map((event) => <EventCard key={event.id} event={event} publicForm />)}</div> : <p className="mt-8 border border-dashed border-border p-8 text-center text-muted-foreground">Todavía no hay eventos públicos publicados. Vuelve pronto.</p>}
      </div>
    </main>
  );
}

export function CommunityEventsPanel() {
  const load = useServerFn(getCommunityEvents);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    void load().then((result) => { if (active) setEvents(result.events as EventRecord[]); })
      .catch(() => { if (active) setEvents([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);
  return <section><h2 className="font-display text-xl">Encuentros del coven</h2><p className="mt-1 text-sm text-muted-foreground">Aquí aparecen los encuentros públicos y privados. Confirma si asistirás y cuéntanos si llevarás algo para compartir.</p>
    {loading ? <p className="mt-4 text-muted-foreground">Cargando...</p> : events.length ? <div className="mt-4 grid gap-4">{events.map((event) => <EventCard key={event.id} event={event} memberMode />)}</div> : <p className="mt-4 border border-dashed border-border p-6 text-muted-foreground">No hay encuentros próximos publicados.</p>}
  </section>;
}

export function AdminEventsPanel() {
  const load = useServerFn(getCommunityEventAdmin);
  const create = useServerFn(createCommunityEvent);
  const setEventStatus = useServerFn(updateCommunityEventStatus);
  const setRegistrationStatus = useServerFn(updateEventRegistrationStatus);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [attendanceResponses, setAttendanceResponses] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    void load().then((result) => { if (active) { setEvents(result.events as EventRecord[]); setRegistrations(result.registrations as RegistrationRecord[]); setAttendanceResponses(result.attendance as AttendanceRecord[]); } })
      .catch((error: unknown) => { if (active) setNotice(error instanceof Error ? error.message : "No se pudo cargar la administración de eventos."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load, refresh]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const starts = String(fd.get("startsAt") ?? "");
    const ends = String(fd.get("endsAt") ?? "");
    const deadline = String(fd.get("registrationDeadline") ?? "");
    const capacityValue = String(fd.get("capacity") ?? "");
    setBusy(true); setNotice("");
    try {
      await create({ data: {
        title: String(fd.get("title") ?? ""), description: String(fd.get("description") ?? ""),
        startsAt: new Date(starts).toISOString(), endsAt: ends ? new Date(ends).toISOString() : "",
        location: String(fd.get("location") ?? ""),
        visibility: String(fd.get("visibility") ?? "public") as "public" | "private",
        status: String(fd.get("status") ?? "published") as "draft" | "published" | "cancelled",
        capacity: capacityValue ? Number(capacityValue) : null,
        registrationDeadline: deadline ? new Date(deadline).toISOString() : "",
      } });
      form.reset(); setNotice("Evento creado correctamente."); setRefresh((n) => n + 1);
    } catch (error) { setNotice(error instanceof Error ? error.message : "No se pudo crear el evento."); }
    finally { setBusy(false); }
  }
  async function moderateRegistration(registrationId: string, status: "approved" | "rejected") {
    if (busy) return; setBusy(true); setNotice("");
    try { await setRegistrationStatus({ data: { registrationId, status } }); setRefresh((n) => n + 1); }
    catch (error) { setNotice(error instanceof Error ? error.message : "No se pudo actualizar la solicitud."); }
    finally { setBusy(false); }
  }
  async function changeEventStatus(eventId: string, status: "published" | "cancelled" | "draft") {
    if (busy) return; setBusy(true); setNotice("");
    try { await setEventStatus({ data: { eventId, status } }); setRefresh((n) => n + 1); }
    catch (error) { setNotice(error instanceof Error ? error.message : "No se pudo actualizar el evento."); }
    finally { setBusy(false); }
  }
  const eventName = (id: string) => events.find((event) => event.id === id)?.title ?? "Evento";
  return <div className="space-y-10">
    <section className="border border-border bg-card/70 p-6">
      <h2 className="font-display text-xl">Crear un evento</h2>
      <p className="mt-1 text-sm text-muted-foreground">Elige si será visible para todo el público o solo para miembros aprobados.</p>
      <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <div className="space-y-1 sm:col-span-2"><Label htmlFor="event-title">Nombre del evento</Label><Input id="event-title" name="title" minLength={3} maxLength={140} required /></div>
        <div className="space-y-1 sm:col-span-2"><Label htmlFor="event-description">Descripción</Label><Textarea id="event-description" name="description" rows={4} minLength={10} maxLength={5000} required /></div>
        <div className="space-y-1"><Label htmlFor="event-start">Fecha y hora de inicio</Label><Input id="event-start" name="startsAt" type="datetime-local" required /></div>
        <div className="space-y-1"><Label htmlFor="event-end">Fecha y hora de finalización (opcional)</Label><Input id="event-end" name="endsAt" type="datetime-local" /></div>
        <div className="space-y-1"><Label htmlFor="event-location">Lugar</Label><Input id="event-location" name="location" maxLength={240} placeholder="Dirección o punto de encuentro" /></div>
        <div className="space-y-1"><Label htmlFor="event-capacity">Cupo máximo (opcional)</Label><Input id="event-capacity" name="capacity" type="number" min={1} max={10000} /></div>
        <div className="space-y-1"><Label htmlFor="event-deadline">Cierre de solicitudes (opcional)</Label><Input id="event-deadline" name="registrationDeadline" type="datetime-local" /></div>
        <div className="space-y-1"><Label htmlFor="event-visibility">Visibilidad</Label><select id="event-visibility" name="visibility" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="public">Público: cualquier visitante</option><option value="private">Privado: miembros aprobados</option></select></div>
        <div className="space-y-1"><Label htmlFor="event-status">Publicación</Label><select id="event-status" name="status" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="published">Publicar</option><option value="draft">Guardar como borrador</option></select></div>
        <Button type="submit" disabled={busy} className="sm:col-span-2"><CalendarDays className="size-4" />{busy ? "Guardando..." : "Crear evento"}</Button>
      </form>
    </section>
    {notice ? <p role="status" className="border border-border p-3 text-sm text-muted-foreground">{notice}</p> : null}
    <section><h2 className="font-display text-xl">Eventos publicados y borradores</h2>
      {loading ? <p className="mt-3 text-muted-foreground">Cargando...</p> : events.length ? <div className="mt-4 space-y-3">{events.map((event) => <article key={event.id} className="flex flex-wrap items-center justify-between gap-4 border border-border bg-card/70 p-4"><div><h3 className="font-medium">{event.title}</h3><p className="mt-1 text-sm text-muted-foreground">{eventDate(event.starts_at)} · {event.visibility === "public" ? "Público" : "Privado"} · {eventState(event.status)}</p></div><div className="flex gap-2">{event.status !== "published" ? <Button size="sm" disabled={busy} onClick={() => void changeEventStatus(event.id, "published")}>Publicar</Button> : <Button size="sm" variant="outline" disabled={busy} onClick={() => void changeEventStatus(event.id, "cancelled")}>Cancelar</Button>}</div></article>)}</div> : <p className="mt-3 text-muted-foreground">Aún no hay eventos.</p>}
    </section>
    <section><h2 className="font-display text-xl">Confirmaciones de integrantes</h2>
      {attendanceResponses.length ? <div className="mt-4 space-y-3">{attendanceResponses.map((response) => <article key={response.event_id + response.user_id} className="border border-border bg-card/70 p-4"><h3 className="font-medium">{response.full_name} · {eventName(response.event_id)}</h3><p className="mt-1 text-sm text-muted-foreground">{response.attendance === "yes" ? "Asistirá" : response.attendance === "no" ? "No asistirá" : "Aún no lo sabe"}</p>{response.bring_item ? <p className="mt-1 text-sm">Llevará: {response.bring_item}</p> : null}</article>)}</div> : <p className="mt-3 text-sm text-muted-foreground">Todavía no hay confirmaciones de integrantes.</p>}
    </section>
    <section><h2 className="font-display text-xl">Solicitudes de participación</h2>
      {loading ? null : registrations.length ? <div className="mt-4 space-y-3">{registrations.map((r) => <article key={r.id} className="border border-border bg-card/70 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-medium">{r.full_name}</h3><p className="text-sm text-muted-foreground">{r.email}{r.phone ? " · " + r.phone : ""}</p><p className="mt-1 text-xs text-primary">{eventName(r.event_id)} · {r.status === "pending" ? "Pendiente" : r.status === "approved" ? "Aprobada" : "Rechazada"}</p>{r.note ? <p className="mt-2 text-sm text-muted-foreground">{r.note}</p> : null}</div><div className="flex gap-2">{r.status !== "approved" ? <Button size="sm" disabled={busy} onClick={() => void moderateRegistration(r.id, "approved")}><Check className="size-4" />Aprobar</Button> : null}{r.status !== "rejected" ? <Button size="sm" variant="outline" disabled={busy} onClick={() => void moderateRegistration(r.id, "rejected")}><X className="size-4" />Rechazar</Button> : null}</div></div></article>)}</div> : <p className="mt-3 text-muted-foreground">Todavía no hay solicitudes de participación.</p>}
    </section>
  </div>;
}
