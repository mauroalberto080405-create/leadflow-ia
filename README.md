# LeadFlow IA

> 🇪🇸 Captador de clientes inmobiliarios con IA y automatización · 🇬🇧 AI-powered real-estate lead capture & automation

**Stack:** Angular · Supabase (Auth + PostgreSQL + RLS) · n8n · Google Gemini · Gmail · Telegram · Google Sheets · Cloudflare Turnstile

> 🚧 En construcción / Work in progress.

## Flujo / Flow

```
Landing "Altos del Valle" (ficticia) ── formulario + Turnstile
      ▼
n8n · Webhook POST /lead
  1. Verifica Turnstile (servidor)      5. Correo HTML al cliente (Gmail)
  2. Valida datos                       6. Alerta Telegram si es "caliente"
  3. Gemini clasifica el lead (JSON)    7. Fila en Google Sheets
  4. Inserta en Supabase
      ▼
Panel interno Angular (login, leads, estados, dashboard)
```

## Estructura / Structure

| Carpeta | Contenido |
|---|---|
| `frontend/` | App Angular 22 (standalone, signals, zoneless): landing + panel |
| `n8n/` | `docker-compose.yml` + workflow exportado |
| `supabase/` | `schema.sql` (tablas + RLS), plantillas de correo y [guía de configuración](supabase/README.md) |
| `scripts/` | `generar_leads.py` (leads ficticios de prueba) |
| `docs/` | Arquitectura y capturas |

## Configuración / Setup

```bash
cp .env.example .env   # rellena tus claves / fill in your keys
```

Los secretos (Supabase secret key, Turnstile secret, Gemini, Gmail, Telegram) **nunca** se suben al repo.

## Autor / Author

**Mauro Contreras** · [GitHub](https://github.com/mauroalberto080405-create) · [Portafolio](https://mauroalberto080405-create.github.io)

Desarrollado con asistencia de IA (Claude Code), revisando y probando cada parte.
Built with AI assistance (Claude Code), reviewing and testing every part.

## Aviso / Disclaimer

Proyecto de portafolio. El proyecto inmobiliario "Altos del Valle" y todos los datos son **ficticios**.
Portfolio project. "Altos del Valle" and all data are **fictional**.
