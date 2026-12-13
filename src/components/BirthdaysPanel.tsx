import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Cake, CalendarDays, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCommunityBirthdays, saveCommunityBirthday } from "@/lib/community.functions";
type BirthdayVisibility = "private" | "community";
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
  const [birthdayVisibility, setBirthdayVisibility] = useState<BirthdayVisibility>("private");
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
        setBirthdayVisibility(result.ownBirthday.visibility);
      }
    }).catch(() => {
      if (active) setNotice("No pudimos cargar los cumpleaños. Inténtalo de nuevo.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadBirthdays]);

  const upcoming = useMemo(() => {
    const today = new Date();
    const month = today.getMonth() + 1;
    const day = today.getDate();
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
      await saveBirthday({ data: { month, day, visibility: birthdayVisibility } });
      const result = await loadBirthdays();
      setBirthdays(result.birthdays);
      setNotice("Tu cumpleaños quedó guardado.");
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
        <h2 className="mt-4 text-3xl text-foreground sm:text-4xl">Calendario de cumpleaños</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">Celebremos las vueltas al sol de quienes forman parte del círculo. Solo verás las fechas que cada integrante haya decidido compartir; el calendario está reservado para miembros aprobados.</p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <form onSubmit={submit} className="h-fit space-y-4 border border-border bg-card/70 p-6">
          <div className="flex items-center gap-3">
            <Cake className="size-5 text-primary" aria-hidden="true" />
            <h3 className="font-display text-lg text-foreground">Comparte tu cumpleaños</h3>
          </div>
          <p className="text-sm text-muted-foreground">{fullName}, añade tu día y mes para que el coven pueda celebrarte. No solicitamos el año de nacimiento.</p>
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
          <fieldset className="space-y-3 border-t border-border pt-4">
            <legend className="font-display text-sm text-foreground">¿Quién puede ver tu cumpleaños?</legend>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-muted-foreground">
              <input type="radio" name="birthday-visibility" value="private" checked={birthdayVisibility === "private"} onChange={() => setBirthdayVisibility("private")} className="mt-1 accent-[var(--primary)]" />
              <span><strong className="text-foreground">Solo yo</strong><br />Tu fecha queda privada y solo tú puedes consultarla.</span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-muted-foreground">
              <input type="radio" name="birthday-visibility" value="community" checked={birthdayVisibility === "community"} onChange={() => setBirthdayVisibility("community")} className="mt-1 accent-[var(--primary)]" />
              <span><strong className="text-foreground">Integrantes de la comunidad</strong><br />Tu día y mes aparecerán en el calendario para miembros aprobados.</span>
            </label>
          </fieldset>
          <Button type="submit" disabled={!birthdayMonth || !birthdayDay || saving} className="w-full font-display uppercase tracking-wider">
            <Save aria-hidden="true" /> {saving ? "Guardando..." : "Guardar cumpleaños"}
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
          ) : <p className="mt-5 border border-dashed border-border p-6 text-center text-muted-foreground">Todavía no hay cumpleaños registrados. ¡Puedes ser la primera persona!</p>}
        </section>
      </div>
    </section>
  );
}
