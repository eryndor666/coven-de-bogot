import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import { Cake, Save, ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getCommunityBirthdaySettings, saveCommunityBirthday, saveCommunityBirthdayAvatar } from "@/lib/community.functions";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
type Props = { userId?: string };

export function BirthdaySettingsForm({ userId }: Props) {
  const load = useServerFn(getCommunityBirthdaySettings);
  const save = useServerFn(saveCommunityBirthday);
  const saveAvatar = useServerFn(saveCommunityBirthdayAvatar);
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [visibility, setVisibility] = useState<"members" | "admins" | "hidden">("admins");
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void load({ data: userId ? { userId } : {} }).then((settings) => {
      if (!active) return;
      setMonth(settings.month ? String(settings.month) : "");
      setDay(settings.day ? String(settings.day) : "");
      setVisibility(settings.visibility);
      setAvatarPath(settings.avatarPath);
      setAvatarUrl(settings.avatarUrl);
    }).catch(() => {
      if (active) setNotice("No pudimos cargar las preferencias de cumpleaños.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load, userId]);

  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setNotice("Usa una imagen JPG, PNG o WEBP de máximo 5 MB.");
      event.target.value = "";
      return;
    }
    setUploading(true);
    setNotice("");
    const target = userId ?? (await supabase.auth.getUser()).data.user?.id;
    if (!target) {
      setNotice("No pudimos identificar la cuenta. Inicia sesión nuevamente.");
      setUploading(false);
      return;
    }
    const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    const path = target + "/" + Date.now() + "." + extension;
    try {
      const { error } = await supabase.storage.from("community-birthday-avatars").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      await saveAvatar({ data: { userId, avatarPath: path } });
      if (avatarPath) await supabase.storage.from("community-birthday-avatars").remove([avatarPath]);
      const { data } = await supabase.storage.from("community-birthday-avatars").createSignedUrl(path, 1800);
      setAvatarPath(path);
      setAvatarUrl(data?.signedUrl ?? null);
      setNotice("La fotografía quedó actualizada.");
    } catch {
      setNotice("No pudimos guardar la fotografía. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function removePhoto() {
    if (!avatarPath || uploading) return;
    setUploading(true);
    try {
      await saveAvatar({ data: { userId, avatarPath: null } });
      await supabase.storage.from("community-birthday-avatars").remove([avatarPath]);
      setAvatarPath(null);
      setAvatarUrl(null);
      setNotice("La fotografía fue retirada.");
    } catch {
      setNotice("No pudimos retirar la fotografía.");
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const monthNumber = Number(month);
    const dayNumber = Number(day);
    if (saving) return;
    if (visibility !== "hidden" && (!monthNumber || !dayNumber)) {
      setNotice("Selecciona el día y el mes de tu cumpleaños.");
      return;
    }
    if (monthNumber && dayNumber) {
      const maxDay = new Date(Date.UTC(2024, monthNumber, 0)).getUTCDate();
      if (dayNumber < 1 || dayNumber > maxDay) {
        setNotice("Selecciona una fecha válida.");
        return;
      }
    }
    setSaving(true);
    setNotice("");
    try {
      await save({ data: { userId, month: monthNumber || null, day: dayNumber || null, visibility } });
      setNotice(visibility === "members"
        ? "Cumpleaños guardado: visible para todos los integrantes aprobados."
        : visibility === "admins"
          ? "Cumpleaños guardado: visible únicamente para administración."
          : "Preferencia guardada: tu cumpleaños ya no aparece en el cuadro de cumpleaños.");
    } catch {
      setNotice("No pudimos guardar los cambios. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="border border-border bg-card/60 p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <Cake className="size-5 text-primary" aria-hidden="true" />
        <h3 className="font-display text-lg text-foreground">{userId ? "Editar cumpleaños del integrante" : "Mi cumpleaños"}</h3>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Registra únicamente el día y el mes. La fecha nunca incluye ni muestra el año de nacimiento.
      </p>
      {loading ? <p className="mt-4 text-sm text-muted-foreground">Cargando preferencias...</p> : (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex size-24 items-center justify-center overflow-hidden rounded-full border border-primary/50 bg-background">
              {avatarUrl ? <img src={avatarUrl} alt="Fotografía del perfil" className="size-full object-cover" /> : <ImagePlus className="size-8 text-primary" aria-hidden="true" />}
            </div>
            <div className="space-y-2">
              <label className="inline-flex cursor-pointer items-center gap-2 border border-border px-3 py-2 text-sm text-foreground hover:border-primary">
                <ImagePlus className="size-4" /> {uploading ? "Procesando..." : "Subir fotografía"}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={uploadPhoto} />
              </label>
              {avatarPath ? <button type="button" onClick={removePhoto} disabled={uploading} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-destructive"><Trash2 className="size-3" /> Retirar fotografía</button> : null}
              <p className="text-xs text-muted-foreground">JPG, PNG o WEBP · máximo 5 MB</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-2 text-sm text-foreground">
              Día
              <input type="number" min={1} max={31} required={visibility !== "hidden"} value={day} onChange={(event) => setDay(event.target.value)} placeholder="Día" className="h-10 w-full border border-input bg-background px-3 text-foreground" />
            </label>
            <label className="space-y-2 text-sm text-foreground">
              Mes
              <select required={visibility !== "hidden"} value={month} onChange={(event) => setMonth(event.target.value)} className="h-10 w-full border border-input bg-background px-3 text-foreground">
                <option value="">Selecciona</option>
                {MONTHS.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
              </select>
            </label>
          </div>
          <label className="block space-y-2 text-sm text-foreground">
            Privacidad del cumpleaños
            <select value={visibility} onChange={(event) => setVisibility(event.target.value as "members" | "admins" | "hidden")} className="h-10 w-full border border-input bg-background px-3 text-foreground">
              <option value="members">Visible para todos los integrantes aprobados</option>
              <option value="admins">Visible únicamente para administradores</option>
              <option value="hidden">No mostrar mi cumpleaños en el cuadro</option>
            </select>
          </label>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {visibility === "members" ? "Tu nombre, fotografía y día/mes podrán verse dentro de la comunidad." : visibility === "admins" ? "Tu cumpleaños y fotografía solo podrán ser consultados por administración y por ti." : "Tu fecha y fotografía se conservarán en tus preferencias, pero no aparecerán en la rueda ni en la lista de cumpleaños para nadie."}
          </p>
          <Button type="submit" disabled={(visibility !== "hidden" && (!month || !day)) || saving || uploading} className="font-display uppercase tracking-wider">
            <Save aria-hidden="true" /> {saving ? "Guardando..." : "Guardar preferencias"}
          </Button>
          {notice ? <p role="status" className="text-sm text-muted-foreground">{notice}</p> : null}
        </form>
      )}
    </section>
  );
}
