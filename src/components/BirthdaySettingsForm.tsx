import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { Cake, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCommunityBirthdaySettings, saveCommunityBirthday } from "@/lib/community.functions";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function BirthdaySettingsForm() {
  const load = useServerFn(getCommunityBirthdaySettings);
  const save = useServerFn(saveCommunityBirthday);
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void load().then((settings) => {
      if (!active) return;
      setMonth(settings.month ? String(settings.month) : "");
      setDay(settings.day ? String(settings.day) : "");
      setIsPublic(settings.isPublic);
    }).catch(() => {
      if (active) setNotice("No pudimos cargar tus preferencias de cumpleaños.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const monthNumber = Number(month);
    const dayNumber = Number(day);
    if (!monthNumber || !dayNumber || saving) return;
    const maxDay = new Date(Date.UTC(2024, monthNumber, 0)).getUTCDate();
    if (dayNumber < 1 || dayNumber > maxDay) {
      setNotice("Selecciona una fecha válida.");
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      await save({ data: { month: monthNumber, day: dayNumber, isPublic } });
      setNotice(isPublic
        ? "Tu cumpleaños quedó guardado y será visible para la comunidad."
        : "Tu cumpleaños quedó guardado de forma privada.");
    } catch {
      setNotice("No pudimos guardar tus preferencias. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="border border-border bg-card/60 p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <Cake className="size-5 text-primary" aria-hidden="true" />
        <h3 className="font-display text-lg text-foreground">Mi cumpleaños</h3>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Añade tu día y mes si deseas compartirlo. Tú decides si aparece en la Rueda del Año; nunca solicitamos el año de nacimiento.
      </p>
      {loading ? <p className="mt-4 text-sm text-muted-foreground">Cargando tus preferencias...</p> : (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-2 text-sm text-foreground">
              Día
              <input type="number" min={1} max={31} required value={day} onChange={(event) => setDay(event.target.value)} placeholder="Día" className="h-10 w-full border border-input bg-background px-3 text-foreground" />
            </label>
            <label className="space-y-2 text-sm text-foreground">
              Mes
              <select required value={month} onChange={(event) => setMonth(event.target.value)} className="h-10 w-full border border-input bg-background px-3 text-foreground">
                <option value="">Selecciona</option>
                {MONTHS.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
              </select>
            </label>
          </div>
          <label className="flex items-start gap-3 text-sm text-foreground">
            <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} className="mt-1 size-4 accent-[var(--primary)]" />
            <span>
              <span className="block font-medium">Hacer público mi cumpleaños</span>
              <span className="mt-1 block text-muted-foreground">Si lo activas, tu nombre y día/mes aparecerán para los integrantes autorizados en la Rueda del Año. Si lo desactivas, dejará de mostrarse.</span>
            </span>
          </label>
          <Button type="submit" disabled={!month || !day || saving} className="font-display uppercase tracking-wider">
            <Save aria-hidden="true" /> {saving ? "Guardando..." : "Guardar preferencias"}
          </Button>
          {notice ? <p role="status" className="text-sm text-muted-foreground">{notice}</p> : null}
        </form>
      )}
    </section>
  );
}
