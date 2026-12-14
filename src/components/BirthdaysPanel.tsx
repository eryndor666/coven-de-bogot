import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Cake, CalendarDays, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCommunityBirthdays, saveCommunityBirthday } from "@/lib/community.functions";
import type { CommunityBirthdayView } from "@/lib/community";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function birthdayDate(month: number, day: number) {
  return `${day} de ${MONTHS[month - 1]}`;
}

export function BirthdaysPanel({ fullName }: { fullName: string }) {
  const loadBirthdays = useServerFn(getCommunityBirthdays);
  const saveBirthday = useServerFn(saveCommunityBirthday);
  const [birthdays, setBirthdays] = useState<CommunityBirthdayView[]>([]);
  const [birthdayMonth, setBirthdayMonth] = useState("");
  const [birthdayDay, setBirthdayDay] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void loadBirthdays().then((result) => {
      if (!active) return;
      setBirthdays(result.birthdays);
      if (result.ownBirthday) {
        setBirthdayMonth(String(result.ownBirthday.month));
        setBirthdayDay(String(result.ownBirthday.day));
      }
    }).catch(() => {
      if (active) setNotice("No pudimos cargar los cumpleaños. Inténtalo de nuevo.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadBirthdays]);

  const upcoming = useMemo(() => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const month = Number(parts.find((part) => part.type === "month")?.value);
    const day = Number(parts.find((part) => part.type === "day")?.value);
    return [...birthdays].sort((a, b) => {
      const aKey = (a.birthday_month * 100 + a.birthday_day) < (month * 100 + day) ? (a.birthday_month + 12) * 100 + a.birthday_day : a.birthday_month * 100 + a.birthday_day;
      const bKey = (b.birthday_month * 100 + b.birthday_day) < (month * 100 + day) ? (b.birthday_month + 12) * 100 + b.birthday_day : b.birthday_month * 100 + b.birthday_day;
      return aKey - bKey;
    });
  }, [birthdays]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const month = Number(birthdayMonth);
    const day = Number(birthdayDay);
    if (!month || !day || saving) return;
    setSaving(true);
    setNotice("");
    try {
      await saveBirthday({ data: { month, day } });
      const result = await loadBirthdays();
      setBirthdays(result.birthdays);
      setNotice("Tu cumpleaños quedó guardado y ya aparece en el calendario de la comunidad.");
    } catch {
      setNotice("No pudimos guardar la fecha. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="ornament font-display text-xs uppercase tracking-[0.3em]">Nuestro pequeño aquelarre</p>
        <h2 className="mt-4 text-3xl text-foreground sm:text-4xl">El Calendario del Aquelarre</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">Un espacio para celebrar las vueltas al sol de quienes forman parte del círculo. El calendario se construye únicamente con los cumpleaños que cada integrante registra voluntariamente. Solo los miembros aprobados pueden consultarlo.</p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <form onSubmit={submit} className="h-fit space-y-4 border border-border bg-card/70 p-6">
          <div className="flex items-center gap-3">
            <Cake className="size-5 text-primary" aria-hidden="true" />
            <h3 className="font-display text-lg text-foreground">Añade tu cumpleaños</h3>
          </div>
          <p className="text-sm text-muted-foreground">{fullName}, registra tu día y mes para que el coven pueda celebrarte. No solicitamos ni mostramos el año de nacimiento.</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label htmlFor="community-birthday-day" className="block text-sm text-foreground">Día</label>
              <Input id="community-birthday-day" type="number" min={1} max={31} placeholder="Día" value={birthdayDay} onChange={(event) => setBirthdayDay(event.target.value)} required />
            </div>
            <div className="space-y-2">
              <label htmlFor="community-birthday-month" className="block text-sm text-foreground">Mes</label>
              <select id="community-birthday-month" className="h-10 w-full border border-input bg-background px-3 text-sm text-foreground" value={birthdayMonth} onChange={(event) => setBirthdayMonth(event.target.value)} required>
                <option value="">Selecciona</option>
                {MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
              </select>
            </div>
          </div>
          <Button type="submit" disabled={!birthdayMonth || !birthdayDay || saving} className="w-full font-display uppercase tracking-wider">
            <Save aria-hidden="true" /> {saving ? "Guardando..." : "Guardar mi cumpleaños"}
          </Button>
          {notice ? <p role="status" className="text-sm text-muted-foreground">{notice}</p> : null}
        </form>
        <section className="border border-border bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <CalendarDays className="size-5 text-primary" aria-hidden="true" />
            <h3 className="font-display text-lg text-foreground">Próximas vueltas al sol</h3>
          </div>
          {loading ? <p className="mt-5 text-muted-foreground">Consultando el calendario...</p> : upcoming.length ? (
            <ol className="mt-5 divide-y divide-border">
              {upcoming.map((person) => (
                <li key={person.user_id} className="flex items-center justify-between gap-4 py-4">
                  <span className="text-foreground">{person.full_name}</span>
                  <span className="shrink-0 font-display text-sm text-primary">{birthdayDate(person.birthday_month, person.birthday_day)}</span>
                </li>
              ))}
            </ol>
          ) : <p className="mt-5 border border-dashed border-border p-6 text-center text-muted-foreground">Todavía no hay cumpleaños compartidos. ¡Puedes ser la primera persona!</p>}
        </section>
      </div>
    </section>
  );
}
