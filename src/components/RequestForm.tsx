import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sendRequest } from "@/lib/requests.functions";
import { REASONS, requestSchema } from "@/lib/requests";

export function RequestForm() {
  const send = useServerFn(sendRequest);
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useMutation({ mutationFn: send });

  if (mutation.data?.ok) {
    return (
      <div role="status" className="border border-border bg-card p-8 text-center shadow-glow">
        <p className="font-display text-2xl text-primary">Tu mensaje fue recibido</p>
        <p className="mt-3 text-muted-foreground">
          Gracias por escribirnos. El coven leerá tu solicitud.
        </p>
      </div>
    );
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mutation.isPending) return;
    const fd = new FormData(e.currentTarget);
    const parsed = requestSchema.safeParse({
      reason: fd.get("reason"),
      name: fd.get("name"),
      email: fd.get("email"),
      message: fd.get("message"),
      trap: fd.get("sitio_web") ?? "",
    });
    if (!parsed.success) {
      setFormError(
        "Revisa los datos: nombre, un correo válido y un mensaje de al menos 10 caracteres.",
      );
      return;
    }
    setFormError(null);
    mutation.mutate({ data: parsed.data });
  }

  const failed = mutation.isError || mutation.data?.ok === false;
  const selectClass =
    "h-10 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5 border border-border bg-card p-6 sm:p-8">
      <div className="space-y-2">
        <Label htmlFor="reason">Motivo</Label>
        <select id="reason" name="reason" defaultValue="unirse" className={selectClass}>
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Nombre</Label>
          <Input id="name" name="name" autoComplete="name" maxLength={100} required className="h-10 text-base md:text-base" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Correo</Label>
          <Input id="email" name="email" type="email" autoComplete="email" maxLength={255} required className="h-10 text-base md:text-base" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="message">Mensaje</Label>
        <Textarea id="message" name="message" rows={5} maxLength={2000} required className="text-base md:text-base" />
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Sitio web
          <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {formError ? (
        <p role="alert" className="text-destructive">
          {formError}
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="text-destructive">
          No pudimos guardar tu mensaje. Inténtalo de nuevo en un momento.
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={mutation.isPending} className="w-full font-display tracking-widest uppercase">
        {mutation.isPending ? "Enviando…" : "Enviar solicitud"}
      </Button>
    </form>
  );
}
