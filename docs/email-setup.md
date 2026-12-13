# Configuración de correos de Coven Bogotá

Las notificaciones de aprobación y rechazo usan Resend desde el servidor. Antes de activar la función en producción:

1. Verifica un dominio de envío en Resend y configura los registros DNS que Resend indique.
2. Crea una API Key de Resend.
3. En Cloudflare Pages, abre el proyecto `covenbogota` y agrega estas variables como **secrets/environment variables** para Production (y Preview si corresponde):
   - `RESEND_API_KEY`: la API Key privada de Resend.
   - `RESEND_FROM_EMAIL`: remitente verificado, por ejemplo `Coven Bogotá <comunidad@tu-dominio-verificado>`.
4. En Supabase Dashboard → Authentication → Providers → Email, activa **Confirm email** para que la confirmación sea obligatoria.
5. Vuelve a desplegar el proyecto.

No pongas la API Key en el repositorio ni en variables `VITE_*`.

## Confirmación de correo de Supabase

La plantilla HTML de `supabase-confirmation-email.html` utiliza la misma paleta oscura, violeta y dorada de la página. En Supabase Dashboard abre Authentication → Email Templates → Confirm signup y pega el contenido de ese archivo en el editor HTML. Conserva `{{ .ConfirmationURL }}` sin cambios.

La aprobación de una solicitud está bloqueada en el servidor hasta que Supabase registre `email_confirmed_at`. Las notas administrativas se guardan en una tabla privada sin permisos para los roles `anon` y `authenticated`; sólo las funciones de servidor, mediante service role y comprobación de administrador, pueden consultarlas o escribirlas.
