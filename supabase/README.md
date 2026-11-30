# Supabase · Configuración

## 1. Base de datos
Ejecutar [`schema.sql`](schema.sql) completo en **SQL Editor** (es idempotente). Luego agregar a mano los correos con acceso al panel (no se versionan):

```sql
insert into public.miembros_equipo (email) values ('correo@ejemplo.com');
```

| Tabla | Quién escribe | Quién lee |
|---|---|---|
| `leads` | n8n (secret key → `service_role`) | Miembros del equipo; solo pueden cambiar `estado` |
| `historial_estados` | Trigger `registrar_estado` (automático) | Miembros del equipo |
| `miembros_equipo` | Solo SQL Editor | Nadie vía API (lo consulta la función `es_miembro_equipo()`) |

Seguridad en dos capas: **GRANT** (qué tablas/columnas toca cada rol) + **RLS** (qué filas). El visitante anónimo no tiene ningún permiso.

## 2. Authentication

| Sección | Ajuste |
|---|---|
| URL Configuration | Site URL `http://localhost:4200` · Redirect URLs `http://localhost:4200/**` (+ dominio de producción) |
| Sign In / Providers → User Signups | Confirm email: **on** |
| Providers → Email | Mín. 8 caracteres · minúsculas, mayúsculas y dígitos |
| Attack Protection | Captcha **Cloudflare Turnstile** (secret key) en registro, login y recuperación |
| Emails → SMTP | `smtp.gmail.com:465` con contraseña de aplicación de Gmail |
| Emails → Templates | [`plantillas/confirmacion.html`](plantillas/confirmacion.html) y [`plantillas/recuperacion.html`](plantillas/recuperacion.html) |
| Providers → Google | Client ID + secret de Google Cloud (Google Auth Platform, app en modo *Testing*) |

### Google Cloud (OAuth)
- Tipo de cliente: **Aplicación web**
- Orígenes de JavaScript: `http://localhost:4200`
- URI de redirección: `https://<PROYECTO>.supabase.co/auth/v1/callback`
- Usuarios de prueba: los correos que pueden entrar mientras la app está en *Testing*

> Nota: Gmail SMTP es adecuado para una demo. En producción se usaría un proveedor transaccional (Resend, SendGrid).
