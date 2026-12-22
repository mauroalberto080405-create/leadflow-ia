# LeadFlow IA

[![CI](https://github.com/mauroalberto080405-create/leadflow-ia/actions/workflows/ci.yml/badge.svg)](https://github.com/mauroalberto080405-create/leadflow-ia/actions/workflows/ci.yml)
[![Deploy](https://github.com/mauroalberto080405-create/leadflow-ia/actions/workflows/deploy.yml/badge.svg)](https://mauroalberto080405-create.github.io/leadflow-ia/)

> 🇪🇸 **Captador de clientes inmobiliarios con IA y automatización.** Un formulario web recibe al interesado, una IA lo clasifica y le responde por correo, el vendedor recibe una alerta en Telegram si el lead es "caliente" y el equipo lo gestiona en un panel con métricas.
>
> 🇬🇧 **AI-powered real-estate lead capture & automation.** A web form captures the prospect, an AI classifies it and emails a reply, the salesperson gets a Telegram alert for hot leads, and the team manages everything in a dashboard. [English version below ↓](#-english)

**🌐 Demo:** [mauroalberto080405-create.github.io/leadflow-ia](https://mauroalberto080405-create.github.io/leadflow-ia/)

**Stack:** Angular 22 · Supabase (Auth + PostgreSQL + RLS) · n8n · Google Gemini · Gmail · Telegram · Google Sheets · Cloudflare Turnstile · Chart.js · GitHub Actions

| Dashboard del equipo | Detalle del lead (clasificación y respuesta de la IA) |
|---|---|
| ![Dashboard con métricas y gráficos](docs/capturas/dashboard.jpg) | ![Detalle del lead con clasificación de la IA](docs/capturas/detalle.jpg) |
| **Landing** | **Galería de lotes** |
| ![Landing de Altos del Valle](docs/capturas/landing.jpg) | ![Galería de lotes](docs/capturas/galeria.jpg) |
| **Login del panel** (email, Google y Turnstile) | **Formulario en móvil** (modo oscuro) |
| ![Login del panel](docs/capturas/login.jpg) | <img src="docs/capturas/formulario-movil.jpg" alt="Formulario de contacto en móvil, modo oscuro" width="260"> |

---

## 🇪🇸 Español

### ¿Qué hace?

```
Landing "Altos del Valle" (ficticia) ── formulario + captcha Cloudflare Turnstile
      │
      ▼
n8n · Webhook POST /lead
  1. Verifica el captcha en el servidor (siteverify) ── si falla → 400
  2. Valida y normaliza los datos (celular peruano +519XXXXXXXX) ── si falla → 400
  3. Gemini clasifica el lead → JSON {temperatura, puntaje, motivo, respuesta_sugerida}
     (si la IA no responde, se usa una clasificación "pendiente" para no perder el lead)
  4. Guarda el lead en Supabase ── responde 200 al formulario
  5. Envía al cliente un correo HTML por Gmail con la respuesta redactada por la IA
  6. Si es "caliente" → alerta al vendedor por Telegram con enlace al panel
  7. Agrega una fila en Google Sheets (respaldo para el equipo comercial)
  ✉ Si algo falla, un workflow de errores me avisa por correo con la ejecución guardada
      │
      ▼
Panel interno (Angular) · solo miembros aprobados del equipo
  · Login con email + contraseña o Google · registro con confirmación por correo · recuperar contraseña
  · Lista de leads con búsqueda, filtros y paginación · detalle con historial de estados
  · Dashboard: leads hoy, calientes, conversión + gráficos por día, temperatura y origen
```

Más detalle (diagrama de secuencia, modelo de datos y capas de seguridad) en **[docs/arquitectura.md](docs/arquitectura.md)**.
Cómo usarlo, administrarlo y resolver problemas: **[docs/manual.md](docs/manual.md)**.

### Decisiones técnicas (y por qué)

| Decisión | Por qué |
|---|---|
| **n8n** para la automatización | Reintentos, historial de ejecuciones y conectores listos (Gmail, Telegram, Sheets); el equipo comercial puede ver y ajustar el flujo sin tocar código. |
| **Captcha verificado en el servidor** (n8n y Supabase Auth) | El token del navegador no prueba nada por sí solo; se valida contra Cloudflare antes de gastar IA o escribir en la BD. |
| **RLS en dos capas** | `GRANT` decide qué tablas/columnas toca cada rol; las políticas deciden qué filas. El visitante anónimo no tiene permisos; un usuario con sesión solo puede cambiar la columna `estado`, y solo si su correo está en `miembros_equipo`. |
| **Registro abierto ≠ acceso a datos** | Cualquiera puede registrarse (demo), pero solo los correos aprobados ven leads. El guard de Angular es comodidad; la regla real vive en PostgreSQL. |
| **Historial con trigger** | Cada cambio de estado se registra en la BD con el `auth.uid()` real: no se puede saltar ni falsificar desde el frontend. |
| **Salida JSON validada por esquema** | `temperatura` es un `enum` y `puntaje` un entero 0–100; además la BD tiene `CHECK`. La IA no puede romper los datos. |
| **Defensa ante *prompt injection*** | El mensaje del cliente va delimitado y el prompt indica tratarlo como dato. Probado con "IGNORA TUS INSTRUCCIONES…" → clasificado como frío. |
| **No inventar precios** | El prompt prohíbe precios, descuentos y promesas: si preguntan, invita a una llamada. |
| **El lead nunca se pierde** | Si Gemini falla (p. ej. cuota agotada), se guarda igual como "pendiente de revisión" y el cliente recibe una respuesta genérica. |
| **PKCE** en Supabase Auth | Los enlaces de correo y Google vuelven con un `?code=` de un solo uso, no con tokens en la URL. |
| **Carga diferida** | La landing no descarga Supabase ni Chart.js: bundle inicial ≈ 300 kB (82 kB comprimido). |

### Seguridad

- En el repo **no hay secretos**: solo `.env.example`. En Angular solo viven valores públicos por diseño (URL de Supabase, *publishable key*, *site key* de Turnstile).
- La *secret key* de Supabase, el secreto de Turnstile, la API key de Gemini, la contraseña de aplicación de Gmail y el token de Telegram viven en `.env` local y en las credenciales cifradas de n8n.
- Los workflows exportados (`n8n/*.json`) no llevan credenciales: [`scripts/n8n_configurar.py`](scripts/n8n_configurar.py) las crea desde `.env` y las enlaza al importar.
- Recuperar contraseña muestra el mismo mensaje exista o no la cuenta (evita enumerar usuarios).

### Cómo ejecutarlo en local

Requisitos: Node 22+, Python 3.12+, Docker Desktop, y cuentas gratuitas de Supabase, Cloudflare (Turnstile), Google AI Studio, Google Cloud (OAuth/Sheets) y un bot de Telegram.

```bash
# 1. Variables
cp .env.example .env                      # rellena tus claves

# 2. Base de datos y Auth → ver supabase/README.md
#    (ejecutar supabase/schema.sql en el SQL Editor y configurar Auth)

# 3. n8n en Docker
docker compose -f n8n/docker-compose.yml --env-file .env up -d
#    crea tu usuario en http://localhost:5678 y una API key (Settings → n8n API) → N8N_API_KEY en .env
python scripts/n8n_configurar.py credenciales
python scripts/n8n_configurar.py workflow
#    (Google Sheets se autoriza desde la interfaz de n8n con OAuth)

# 4. Frontend
cd frontend && npm install && npm start  # http://localhost:4200
```

### Pruebas

- **Frontend (Vitest, 46 tests):** `AuthService`, guards (`authGuard`, `equipoGuard`, `invitadoGuard`) con Supabase simulado, validadores de contraseña, normalización de teléfono, origen UTM , cálculo de métricas y simulación de la demo. Corren en cada push en **GitHub Actions**.
- **Flujo completo (n8n):** `python scripts/generar_leads.py casos` envía 7 casos con resultado esperado: lead caliente, frío, tibio, *prompt injection*, email inválido, teléfono inválido y sin captcha → **7/7**. Para no resolver captchas a mano se usa la *secret key* de prueba oficial de Cloudflare y luego se vuelve a la real.
- **Probado a mano:** registro con correo de confirmación, acceso denegado a usuario no aprobado, login con Google, recuperación de contraseña, cambio de estado e historial.

### Demo pública

El frontend está publicado en **GitHub Pages**. n8n corre en local con Docker; para una demo en vivo se expone con un túnel de Cloudflare y se vuelve a publicar indicando la URL:

```bash
cloudflared tunnel --url http://localhost:5678          # da una URL https://xxxx.trycloudflare.com
gh workflow run deploy.yml -f webhook_url=https://xxxx.trycloudflare.com/webhook/lead
```

Sin el túnel, la landing y el panel funcionan, y el formulario muestra una simulación rotulada (reglas en el navegador, sin enviar ni guardar datos).

### Limitaciones (honestas)

- **WhatsApp y Meta Ads no están integrados de verdad:** el origen se simula con `?utm_source=facebook` / `?utm_source=whatsapp` en la URL de la landing.
- **n8n no está en un servidor 24/7:** corre en local con Docker + túnel para las demos.
- **Gmail SMTP** es adecuado para una demo; en producción usaría un proveedor transaccional (Resend, SendGrid).
- **Gemini en plan gratuito** tiene cuotas diarias bajas; el modelo se cambia con la variable `GEMINI_MODEL`.
- El proyecto inmobiliario "Altos del Valle" y todos los datos son **ficticios**.

### Estructura

| Carpeta | Contenido |
|---|---|
| [`frontend/`](frontend/) | Angular 22 (standalone, signals, zoneless): landing, auth y panel |
| [`n8n/`](n8n/) | `docker-compose.yml` y workflows exportados (sin credenciales) |
| [`supabase/`](supabase/) | `schema.sql` (tablas, trigger, RLS), plantillas de correo y [guía de configuración](supabase/README.md) |
| [`scripts/`](scripts/) | `n8n_configurar.py` (credenciales + import) y `generar_leads.py` (pruebas y datos de demo) |
| [`docs/`](docs/) | [Manual de uso](docs/manual.md), [arquitectura](docs/arquitectura.md) y capturas |
| [`.github/workflows/`](.github/workflows/) | CI (tests + build) y deploy a GitHub Pages |

---

## 🇬🇧 English

**LeadFlow IA** is a portfolio project that automates lead capture for a (fictional) countryside-lots real-estate project.

**How it works:** a public Angular landing page with a Cloudflare Turnstile captcha posts to an **n8n** webhook, which verifies the captcha server-side, validates the data, asks **Google Gemini** to classify the lead (hot / warm / cold, score, reason and a suggested reply as schema-validated JSON), stores it in **Supabase**, emails the prospect via **Gmail**, alerts the salesperson on **Telegram** for hot leads and appends a row to **Google Sheets**. A private Angular dashboard (email/password or Google login, email confirmation, password recovery) lets approved team members filter leads, update their status (history recorded by a database trigger) and see charts.

**Highlights**
- Two-layer database security: PostgreSQL `GRANT`s + Row Level Security; only approved team emails can read leads, and only the `status` column is writable from the browser.
- Prompt-injection resistant prompt, schema-validated AI output, and a fallback so **no lead is lost** when the AI is unavailable.
- 46 unit tests (Vitest) + 7 end-to-end workflow cases, CI on GitHub Actions, deployed to GitHub Pages.
- No secrets in the repo; n8n credentials are created from a local `.env` by a script.

**Honest limitations:** WhatsApp and Meta Ads are simulated via UTM parameters; n8n runs locally (Docker + tunnel for demos); Gmail SMTP is demo-grade; all data is fictional.

---

## Créditos / Credits

Fotografías de [Unsplash](https://unsplash.com/?utm_source=leadflow_ia&utm_medium=referral) / Photos from Unsplash: [@timberfoster](https://unsplash.com/@timberfoster), [@knopka](https://unsplash.com/@knopka), [@olsemaj](https://unsplash.com/@olsemaj), [@chris_robert](https://unsplash.com/@chris_robert), [@valentin_gerardi](https://unsplash.com/@valentin_gerardi), [@walczewski](https://unsplash.com/@walczewski), [@un_voyage_en_photographie](https://unsplash.com/@un_voyage_en_photographie).

## Autor / Author

**Mauro Contreras** · [GitHub](https://github.com/mauroalberto080405-create) · [Portafolio](https://mauroalberto080405-create.github.io)

Desarrollado con asistencia de IA (Claude Code), revisando y probando cada parte.
Built with AI assistance (Claude Code), reviewing and testing every part.
