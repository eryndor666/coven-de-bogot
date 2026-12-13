const SITE_URL = "https://covenbogota.pages.dev";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    };
    return entities[char] ?? char;
  });
}

export async function sendCommunityDecisionEmail(input: {
  email: string;
  fullName: string;
  status: "approved" | "rejected";
}) {
  const apiKey = process.env["RESEND_API_KEY"];
  const from = process.env["RESEND_FROM_EMAIL"];
  if (!apiKey || !from) return false;

  const approved = input.status === "approved";
  const name = escapeHtml(input.fullName);
  const heading = approved ? "Tu lugar en el círculo te espera" : "Una respuesta a tu solicitud";
  const message = approved
    ? "Tu solicitud ha sido aprobada. Ya puedes iniciar sesión y entrar a la comunidad de Coven Bogotá."
    : "Gracias por acercarte y compartir tu interés. En esta ocasión, tu solicitud no ha sido aprobada. Si necesitas aclarar algo, puedes responder a este correo.";
  const action = approved
    ? `<a href="${SITE_URL}/comunidad" style="display:inline-block;padding:14px 24px;background:#c6a96b;color:#171321;text-decoration:none;font-family:Georgia,serif;letter-spacing:2px;text-transform:uppercase;font-size:12px">Entrar al círculo</a>`
    : "";
  const html = `<div style="margin:0;padding:36px 12px;background:#100d18;color:#eee8d8;font-family:Georgia,'Times New Roman',serif">
    <div style="max-width:600px;margin:0 auto;border:1px solid #51435f;background:#191423">
      <div style="padding:34px 30px;text-align:center;border-bottom:1px solid #51435f">
        <div style="font-size:12px;letter-spacing:5px;color:#c6a96b">☾ COVEN BOGOTÁ ☽</div>
        <div style="margin-top:18px;color:#c6a96b;font-size:11px;letter-spacing:3px;text-transform:uppercase">Comunidad · Círculo · Encuentro</div>
      </div>
      <div style="padding:38px 34px;text-align:center">
        <div style="font-size:30px;color:#eee8d8;line-height:1.25">${heading}</div>
        <div style="width:54px;height:1px;background:#c6a96b;margin:24px auto"></div>
        <p style="font-size:17px;line-height:1.7;color:#d5ccdd">Hola, ${name}.</p>
        <p style="font-size:16px;line-height:1.8;color:#d5ccdd">${message}</p>
        <div style="margin:30px 0">${action}</div>
        <p style="font-size:13px;line-height:1.7;color:#a99db4">Este mensaje fue enviado por el equipo de administración de Coven Bogotá.</p>
      </div>
      <div style="padding:18px;text-align:center;border-top:1px solid #51435f;color:#a99db4;font-size:11px;letter-spacing:2px">BAJO LA MISMA LUNA</div>
    </div>
  </div>`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [input.email],
        subject: `Coven Bogotá · ${approved ? "Solicitud aprobada" : "Respuesta a tu solicitud"}`,
        html,
      }),
    });
    if (!response.ok) {
      console.error("Resend decision email failed", response.status, (await response.text()).slice(0, 300));
      return false;
    }
    return true;
  } catch (error) {
    console.error("Resend decision email failed", error);
    return false;
  }
}
