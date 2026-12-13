import { createServerFn } from "@tanstack/react-start";
import { notifyOwner } from "@lovable.dev/email-js";
import { REASONS, requestSchema } from "./requests";

export const sendRequest = createServerFn({ method: "POST" })
  .inputValidator((d) => requestSchema.parse(d))
  .handler(async ({ data }) => {
    const { reason, name, email, message, trap } = data;
    const id = crypto.randomUUID();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("contact_requests")
      .insert({ id, reason, name, email, message });
    if (error) {
      console.error("contact_requests insert failed", error.message);
      return { ok: false };
    }
    if (trap) return { ok: true }; // a bot: stored, not emailed

    const label = REASONS.find((r) => r.value === reason)?.label ?? reason;
    await notifyOwner(
      {
        subject: "Nueva solicitud en Coven Bogotá",
        text: `Motivo: ${label}\nNombre: ${name}\nCorreo: ${email}\n\n${message}`,
        replyTo: email,
      },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `solicitud-${id}` },
    );
    return { ok: true };
  });
