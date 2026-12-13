import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getCommunityAdminClient, isCommunityAdmin, requireCommunityMember } from "./community.server";

const eventSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(5000),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.union([z.iso.datetime({ offset: true }), z.literal("")]).optional(),
  location: z.string().trim().max(240).default(""),
  visibility: z.enum(["public", "private"]),
  status: z.enum(["draft", "published", "cancelled"]),
  capacity: z.union([z.number().int().min(1).max(10000), z.null()]).optional(),
  registrationDeadline: z.union([z.iso.datetime({ offset: true }), z.literal("")]).optional(),
});
const eventIdSchema = z.object({ eventId: z.uuid() });
const attendanceSchema = z.object({
  eventId: z.uuid(),
  attendance: z.enum(["yes", "no", "maybe"]),
  bringItem: z.string().trim().max(300).default(""),
});

const registrationSchema = z.object({
  eventId: z.uuid(),
  fullName: z.string().trim().min(2).max(100),
  email: z.email().max(255),
  phone: z.string().trim().max(40).default(""),
  note: z.string().trim().max(1000).default(""),
  website: z.string().max(0).optional(),
});
const registrationStatusSchema = z.object({
  registrationId: z.uuid(),
  status: z.enum(["approved", "rejected"]),
});

function fail(operation: string, error: { message: string }): never {
  console.error(operation, error.message);
  throw new Error("No pudimos completar la operación. Inténtalo de nuevo.");
}

export const getPublicEvents = createServerFn({ method: "GET" }).handler(async () => {
  const db = getCommunityAdminClient();
  const { data, error } = await db.from("community_events").select("id, title, description, starts_at, ends_at, location, visibility, status, capacity, registration_deadline")
    .eq("visibility", "public").eq("status", "published")
    .gte("starts_at", new Date().toISOString()).order("starts_at", { ascending: true }).limit(100);
  if (error) fail("public events lookup", error);
  return { events: data ?? [] };
});

export const getCommunityEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireCommunityMember(context.userId, context.claims["email"]);
    const { data, error } = await getCommunityAdminClient().from("community_events").select("id, title, description, starts_at, ends_at, location, visibility, status, capacity, registration_deadline")
      .in("status", ["published"]).gte("starts_at", new Date().toISOString())
      .order("starts_at", { ascending: true }).limit(100);
    if (error) fail("community events lookup", error);
    const eventIds = (data ?? []).map((event) => event.id);
    const { data: responses, error: responseError } = eventIds.length
      ? await getCommunityAdminClient().from("event_attendance_responses").select("event_id, attendance, bring_item").eq("user_id", context.userId).in("event_id", eventIds)
      : { data: [], error: null };
    if (responseError) fail("member event attendance lookup", responseError);
    const ownResponses = new Map((responses ?? []).map((response) => [response.event_id, response]));
    return { events: (data ?? []).map((event) => ({ ...event, my_response: ownResponses.get(event.id) ?? null })) };
  });

export const saveEventAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).validator(attendanceSchema)
  .handler(async ({ data, context }) => {
    await requireCommunityMember(context.userId, context.claims["email"]);
    const db = getCommunityAdminClient();
    const { data: event, error: eventError } = await db.from("community_events")
      .select("id, starts_at, registration_deadline, status").eq("id", data.eventId).maybeSingle();
    if (eventError) fail("attendance event lookup", eventError);
    if (!event || event.status !== "published" || new Date(event.starts_at).getTime() <= Date.now() ||
      (event.registration_deadline && new Date(event.registration_deadline).getTime() < Date.now())) {
      throw new Error("Este evento ya no admite confirmaciones.");
    }
    const { error } = await db.from("event_attendance_responses").upsert({
      event_id: data.eventId, user_id: context.userId, attendance: data.attendance,
      bring_item: data.attendance === "yes" ? data.bringItem : "", updated_at: new Date().toISOString(),
    }, { onConflict: "event_id,user_id" });
    if (error) fail("save event attendance", error);
    return { ok: true };
  });

export const createCommunityEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).validator(eventSchema)
  .handler(async ({ data, context }) => {
    if (!(await isCommunityAdmin(context.userId))) throw new Error("No tienes permisos de administración.");
    const { error } = await getCommunityAdminClient().from("community_events").insert({
      created_by: context.userId, title: data.title, description: data.description,
      starts_at: data.startsAt, ends_at: data.endsAt || null, location: data.location,
      visibility: data.visibility, status: data.status, capacity: data.capacity ?? null,
      registration_deadline: data.registrationDeadline || null,
    });
    if (error) fail("event creation", error);
    return { ok: true };
  });

export const getCommunityEventAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!(await isCommunityAdmin(context.userId))) throw new Error("No tienes permisos de administración.");
    const db = getCommunityAdminClient();
    const [{ data: events, error: eventsError }, { data: registrations, error: registrationsError }, { data: attendance, error: attendanceError }] = await Promise.all([
      db.from("community_events").select("*").order("starts_at", { ascending: true }).limit(200),
      db.from("event_registrations").select("*").order("created_at", { ascending: false }).limit(500),
      db.from("event_attendance_responses").select("event_id,user_id,attendance,bring_item,updated_at").order("updated_at", { ascending: false }).limit(1000),
    ]);
    if (eventsError) fail("admin event list", eventsError);
    if (registrationsError) fail("admin registration list", registrationsError);
    if (attendanceError) fail("admin attendance list", attendanceError);
    const userIds = [...new Set((attendance ?? []).map((response) => response.user_id))];
    const { data: profiles, error: profilesError } = userIds.length
      ? await db.from("community_profiles").select("user_id,full_name").in("user_id", userIds)
      : { data: [], error: null };
    if (profilesError) fail("admin attendance profiles", profilesError);
    const names = new Map((profiles ?? []).map((profile) => [profile.user_id, profile.full_name]));
    return { events: events ?? [], registrations: registrations ?? [],
      attendance: (attendance ?? []).map((response) => ({ ...response, full_name: names.get(response.user_id) ?? "Integrante" })) };
  });

export const updateEventRegistrationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).validator(registrationStatusSchema)
  .handler(async ({ data, context }) => {
    if (!(await isCommunityAdmin(context.userId))) throw new Error("No tienes permisos de administración.");
    const db = getCommunityAdminClient();
    const { data: registration, error: lookupError } = await db.from("event_registrations")
      .select("event_id, status").eq("id", data.registrationId).maybeSingle();
    if (lookupError) fail("registration lookup", lookupError);
    if (!registration) throw new Error("La solicitud ya no existe.");
    if (data.status === "approved" && registration.status !== "approved") {
      const { data: event, error: eventError } = await db.from("community_events")
        .select("capacity").eq("id", registration.event_id).maybeSingle();
      if (eventError) fail("registration capacity lookup", eventError);
      if (event?.capacity) {
        const { count, error: countError } = await db.from("event_registrations")
          .select("id", { count: "exact", head: true })
          .eq("event_id", registration.event_id).eq("status", "approved");
        if (countError) fail("registration capacity check", countError);
        if ((count ?? 0) >= event.capacity) throw new Error("El evento ya alcanzó su cupo aprobado.");
      }
    }
    const { error } = await db.from("event_registrations")
      .update({ status: data.status }).eq("id", data.registrationId);
    if (error) fail("registration moderation", error);
    return { ok: true };
  });

export const submitEventRegistration = createServerFn({ method: "POST" })
  .validator(registrationSchema)
  .handler(async ({ data }) => {
    if (data.website) return { ok: true };
    const db = getCommunityAdminClient();
    const { data: event, error: eventError } = await db.from("community_events")
      .select("id, visibility, status, starts_at, registration_deadline, capacity")
      .eq("id", data.eventId).maybeSingle();
    if (eventError) fail("registration event lookup", eventError);
    if (!event || event.visibility !== "public" || event.status !== "published") {
      throw new Error("Este evento no está disponible para inscripciones públicas.");
    }
    const now = Date.now();
    if (new Date(event.starts_at).getTime() <= now ||
        (event.registration_deadline && new Date(event.registration_deadline).getTime() < now)) {
      throw new Error("El plazo para solicitar participación ya terminó.");
    }
    if (event.capacity) {
      const { count, error: countError } = await db.from("event_registrations")
        .select("id", { count: "exact", head: true }).eq("event_id", data.eventId).eq("status", "approved");
      if (countError) fail("event capacity check", countError);
      if ((count ?? 0) >= event.capacity) throw new Error("Este evento ya completó su capacidad.");
    }
    const { error } = await db.from("event_registrations").insert({
      event_id: data.eventId, full_name: data.fullName, email: data.email.toLowerCase(),
      phone: data.phone, note: data.note,
    });
    if (error?.code === "23505") throw new Error("Ya existe una solicitud con ese correo para este evento.");
    if (error) fail("event registration", error);
    return { ok: true };
  });

const eventStatusSchema = z.object({ eventId: z.uuid(), status: z.enum(["draft", "published", "cancelled"]) });
export const updateCommunityEventStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).validator(eventStatusSchema)
  .handler(async ({ data, context }) => {
    if (!(await isCommunityAdmin(context.userId))) throw new Error("No tienes permisos de administración.");
    const { error } = await getCommunityAdminClient().from("community_events")
      .update({ status: data.status, updated_at: new Date().toISOString() }).eq("id", data.eventId);
    if (error) fail("event status update", error);
    return { ok: true };
  });
