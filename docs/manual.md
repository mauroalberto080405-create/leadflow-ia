# Manual de uso · LeadFlow IA

Guía práctica para **arrancar, usar, administrar, probar y presentar** LeadFlow IA.
Si solo tienes 1 minuto, lee la [guía rápida](#1-guía-rápida).

**Índice**
1. [Guía rápida](#1-guía-rápida)
2. [Mapa del sistema](#2-mapa-del-sistema)
3. [Arrancar todo (local)](#3-arrancar-todo-local)
4. [La landing: lo que ve el cliente](#4-la-landing-lo-que-ve-el-cliente)
5. [Qué pasa cuando llega un lead](#5-qué-pasa-cuando-llega-un-lead)
6. [El panel del equipo](#6-el-panel-del-equipo)
7. [Administración](#7-administración)
8. [n8n: ver y controlar la automatización](#8-n8n-ver-y-controlar-la-automatización)
9. [Pruebas](#9-pruebas)
10. [Demo pública en vivo (túnel)](#10-demo-pública-en-vivo-túnel)
11. [Publicación y CI](#11-publicación-y-ci)
12. [Solución de problemas](#12-solución-de-problemas)
13. [Seguridad y claves](#13-seguridad-y-claves)
14. [Cómo presentarlo en una entrevista](#14-cómo-presentarlo-en-una-entrevista)

---

## 1. Guía rápida

```powershell
# 1) Abre Docker Desktop y espera a que diga "Engine running"
# 2) Desde la carpeta del proyecto:
docker compose -f n8n/docker-compose.yml --env-file .env up -d
npm --prefix frontend start
```

| Qué | Dónde |
|---|---|
| Landing (local) | http://localhost:4200 |
| Panel (local) | http://localhost:4200/panel |
| n8n | http://localhost:5678 |
| Sitio público | https://mauroalberto080405-create.github.io/leadflow-ia/ |
| Supabase | https://supabase.com/dashboard → tu proyecto |

Para apagar: `Ctrl+C` en la terminal del frontend y `docker compose -f n8n/docker-compose.yml down`.

---

## 2. Mapa del sistema

| Pieza | Qué hace | Dónde vive |
|---|---|---|
| **Landing** (Angular) | Formulario público con captcha | `localhost:4200` y GitHub Pages |
| **n8n** | Recibe el lead, verifica captcha, IA, guarda, avisa | Docker en tu PC (`localhost:5678`) |
| **Gemini** | Clasifica el lead y redacta la respuesta | Google AI Studio (nube) |
| **Supabase** | Base de datos (leads, historial, equipo) y login | Nube |
| **Gmail** | Envía el correo al cliente y los correos de Auth | Tu cuenta, por SMTP |
| **Telegram** | Alerta al vendedor si el lead es caliente | Tu bot |
| **Google Sheets** | Copia de cada lead para el equipo comercial | Hoja "LeadFlow · Leads", pestaña `Leads` |
| **Panel** (Angular) | Dashboard, lista, detalle y estados | `/panel` (requiere login) |

> **Importante:** la landing y el panel funcionan en la nube, pero **n8n corre en tu PC**. Si Docker está apagado, el formulario no puede procesar leads (el panel sí funciona).

---

## 3. Arrancar todo (local)

1. **Docker Desktop:** ábrelo y espera a que esté listo.
2. **n8n:**
   ```powershell
   docker compose -f n8n/docker-compose.yml --env-file .env up -d
   ```
   Abre http://localhost:5678 → el workflow **"LeadFlow · Captación de leads"** debe estar **activo** (interruptor verde).
3. **Frontend:**
   ```powershell
   npm --prefix frontend start
   ```
   Usa `--poll 2000` internamente porque OneDrive no avisa de los cambios. Abre http://localhost:4200.
4. **Comprobación rápida:** envía un lead desde la landing (sección 4) y mira que llegue el correo.

> Después de reiniciar n8n, espera ~20 s antes de usarlo: la página responde antes de que la API esté lista.

---

## 4. La landing: lo que ve el cliente

Secciones: **hero**, **beneficios**, **galería de 6 lotes**, **preguntas frecuentes** y **formulario de contacto**. Botón ☀/☾ arriba a la derecha para el modo oscuro; en móvil, menú ☰.

**Formulario**

| Campo | Regla |
|---|---|
| Nombre | 2–120 caracteres |
| Correo | formato válido |
| Celular | peruano de 9 dígitos que empiece con 9 (acepta `987 654 321`, `+51 987-654-321`…) |
| Presupuesto | uno de los 4 rangos |
| Mensaje | opcional, máx. 1000 caracteres |
| Captcha | "Verifique que es un ser humano" (Cloudflare Turnstile) |

Al enviar va a **/gracias**. Si algo falla, el formulario muestra el motivo y pide marcar el captcha de nuevo (cada token sirve una sola vez).

**Simular el origen del lead (Meta Ads / WhatsApp)** — añade a la URL de la landing:

| URL | Origen guardado |
|---|---|
| `…/?utm_source=facebook` (o `instagram`, `meta`, `ig`, `fb`) | **Meta Ads** |
| `…/?utm_source=whatsapp` (o `wa`) | **WhatsApp** |
| sin parámetro | **Landing** |

**Escribir un lead "caliente" a propósito:** presupuesto `60k–100k` o `>100k` + pedir visita, llamada o financiamiento. Ejemplo: *"Quiero visitar el Lote Mirador este sábado y conocer opciones de financiamiento."*

---

## 5. Qué pasa cuando llega un lead

En unos segundos, en este orden:

1. **Captcha** verificado en el servidor → si es falso, se rechaza (400).
2. **Validación** de datos → si algo está mal, se rechaza (400) indicando el campo.
3. **Gemini** clasifica: `caliente` (70–100), `tibio` (40–69) o `frío` (0–39), con un motivo y una respuesta redactada.
4. **Supabase** guarda el lead → el formulario recibe "ok" y muestra /gracias.
5. **Correo HTML** al cliente con la respuesta de la IA (desde tu Gmail, remitente "Altos del Valle").
6. **Google Sheets**: se añade una fila.
7. Si es **caliente** → **Telegram**: 🔥 *Lead CALIENTE* con nombre, teléfono, presupuesto, origen, motivo y enlace al panel.

**Si Gemini falla** (por ejemplo, se acabó la cuota del día): el lead **igual se guarda**, sin temperatura y con el motivo *"La IA no estuvo disponible; revisar y clasificar manualmente"*; el cliente recibe una respuesta genérica amable.

**Si falla otra cosa** (Gmail, Sheets…): te llega un correo **"⚠️ LeadFlow: falló…"** con el nodo, el error y un enlace a la ejecución en n8n.

---

## 6. El panel del equipo

### 6.1 Entrar

- **Login** (`/login`): correo + contraseña + captcha, o **Continuar con Google**.
- **Registro** (`/registro`): nombre, correo, contraseña (8+ caracteres, mayúscula, minúscula y número) y captcha → llega un correo **"Confirma tu cuenta"** → al confirmarlo entra al panel.
- **¿Olvidaste tu contraseña?** (`/recuperar`): llega **"Restablece tu contraseña"** → **ábrelo en el mismo navegador** donde lo pediste → crea la nueva.
- **"Acceso pendiente":** la cuenta existe pero su correo **no está aprobado** en el equipo. Ver [7.1](#71-aprobar-o-quitar-miembros-del-equipo).
- **Salir:** botón arriba a la derecha.

> Registrarse **no** da acceso a los datos: solo ven leads los correos aprobados. Esto lo decide la base de datos, no Angular.

### 6.2 Dashboard (`/panel`)

| Tarjeta | Significado |
|---|---|
| **Leads hoy** | Recibidos hoy (hora de Lima) · debajo, el total |
| **🔥 Calientes** | Cantidad y % del total |
| **Por contactar** | Leads en estado **Nuevo** (pendientes de atender) |
| **Tasa de conversión** | Cerrados ÷ total |

Gráficos: **leads por día** (últimos 14 días), **por temperatura** y **por origen**. Cambian de color con el modo oscuro.

### 6.3 Lista de leads (`/panel/leads`)

- **Buscar** por nombre o correo (espera 0,3 s después de escribir).
- **Filtros:** temperatura, origen, estado, rango de fechas (desde/hasta). **Limpiar** los quita todos.
- **Paginación** de 10 en 10.
- En móvil, cada lead se ve como tarjeta.
- Clic en el nombre o en **Ver →** para abrir el detalle.

### 6.4 Detalle del lead (`/panel/leads/:id`)

- **Datos de contacto:** correo (abre tu cliente de correo), teléfono con botón **WhatsApp ↗**, presupuesto y mensaje.
- **Clasificación de la IA:** temperatura, barra de puntaje y motivo.
- **Respuesta enviada por correo:** el texto exacto que recibió el cliente.
- **Cambiar estado:** elige y pulsa **Guardar**.
- **Historial:** cada cambio con quién (*Sistema (n8n)*, *Tú* u *Otro miembro del equipo*) y cuándo. Lo registra la base de datos automáticamente; no se puede editar a mano.

**Flujo de estados recomendado**

```
Nuevo → Contactado → Visita → Cerrado
                 ↘            ↘
                   Perdido      Perdido
```

---

## 7. Administración

Todo esto se hace en **Supabase → SQL Editor** (o en el panel indicado).

### 7.1 Aprobar o quitar miembros del equipo

```sql
-- Aprobar (en minúsculas)
insert into public.miembros_equipo (email) values ('correo@ejemplo.com');

-- Quitar acceso
delete from public.miembros_equipo where email = 'correo@ejemplo.com';

-- Ver quiénes están aprobados
select * from public.miembros_equipo;
```

El cambio es inmediato: la persona solo tiene que recargar la página.

### 7.2 Usuarios de la app

**Supabase → Authentication → Users**: ver cuentas, si confirmaron su correo y con qué proveedor entraron (email / Google). Desde ahí puedes borrar cuentas.

> El login con Google está en modo **Prueba**: solo pueden usarlo los correos añadidos en **Google Cloud → Google Auth Platform → Público → Usuarios de prueba**.

### 7.3 Datos

```sql
-- Últimos leads
select creado_en, nombre, temperatura, puntaje, estado from public.leads order by creado_en desc limit 20;

-- Leads pendientes de clasificar (la IA falló)
select id, nombre, creado_en from public.leads where temperatura is null;

-- Borrar leads de prueba (el historial se borra solo)
delete from public.leads where email like '%+lead%@gmail.com';
```

> El panel **no** permite editar ni borrar leads a propósito: el equipo solo cambia el estado. Las correcciones se hacen aquí.

### 7.4 Cambiar el modelo de IA

En el `.env` (o al arrancar) define `GEMINI_MODEL`; vacío = `models/gemini-3.5-flash-lite`.

```powershell
# Ejemplo: probar otro modelo sin tocar el workflow
$env:GEMINI_MODEL = "models/gemini-3.5-flash"; docker compose -f n8n/docker-compose.yml --env-file .env up -d
```

Ten en cuenta las cuotas del plan gratuito (gemini-3.5-flash: ~20 peticiones/día).

### 7.5 Correos (Gmail)

- Plantillas de confirmación y recuperación: **Supabase → Authentication → Emails → Templates** (copias en `supabase/plantillas/`).
- Límite de Supabase con SMTP propio: 30 correos/hora (ajustable en *Rate Limits*).

---

## 8. n8n: ver y controlar la automatización

Entra a http://localhost:5678.

- **Workflows:**
  - **LeadFlow · Captación de leads** → el flujo principal. Debe estar **activo**.
  - **LeadFlow · Avisos de error** → se dispara solo cuando falla el principal (también debe estar **activo**).
- **Executions:** historial de cada lead procesado. Verde = bien; rojo = falló. Clic para ver qué recibió y produjo cada nodo (útil para depurar o reprocesar a mano un lead).
- **Pausar la automatización:** desactiva el interruptor del workflow principal (el formulario dejará de funcionar).
- **Volver a importar el workflow** (si lo cambias en el repo o lo rompes en la interfaz):
  ```powershell
  python scripts/n8n_configurar.py workflow
  ```
- **Recrear credenciales** (n8n nuevo o volumen borrado): crea tu usuario y una API key en *Settings → n8n API*, ponla en `N8N_API_KEY` del `.env` y ejecuta:
  ```powershell
  python scripts/n8n_configurar.py credenciales
  python scripts/n8n_configurar.py workflow
  ```
  Google Sheets se vuelve a autorizar desde la interfaz (credencial *Google Sheets OAuth2*).

> La API key de n8n caduca a los 30 días: crea otra cuando la necesites.

---

## 9. Pruebas

### 9.1 Tests del frontend (46)

```powershell
cd frontend
npx ng test --watch=false
```

### 9.2 Pruebas del flujo completo (7 casos)

El captcha real no se puede resolver con un script, así que se usa la **clave secreta de prueba oficial de Cloudflare** y luego se vuelve a la real:

```powershell
# 1) n8n en modo prueba
$env:TURNSTILE_SECRET_KEY = "1x0000000000000000000000000000000AA"
docker compose -f n8n/docker-compose.yml --env-file .env up -d

# 2) Casos: caliente, frío, tibio, prompt injection, email inválido, teléfono inválido, sin captcha
python scripts/generar_leads.py casos        # debe decir 7/7

# (opcional) 20 leads variados para el panel
python scripts/generar_leads.py lote

# 3) MUY IMPORTANTE: volver a la clave real
Remove-Item Env:TURNSTILE_SECRET_KEY
docker compose -f n8n/docker-compose.yml --env-file .env up -d
```

Los correos de prueba llegan a alias de tu Gmail (`tu_correo+lead1@gmail.com`…). Para limpiar, usa el `delete` de [7.3](#73-datos).

### Antes de una demo: poner al día las fechas

El gráfico "Leads por día" muestra 14 días. Si los leads de prueba son antiguos, sale vacío:

```powershell
python scripts/actualizar_demo.py
```

Mueve solo los leads ficticios para que el más reciente sea de hoy. No necesita Docker.

### 9.3 Prueba manual de 2 minutos

1. Lead caliente desde la landing → correo + Telegram + fila en Sheets.
2. En el panel: aparece arriba en la lista → ábrelo → cámbialo a *Contactado* → aparece "Tú" en el historial.

---

## 10. Demo pública en vivo (túnel)

Para que el formulario del **sitio público** procese leads, n8n necesita una URL pública temporal:

```powershell
# Una sola vez
winget install Cloudflare.cloudflared

# Cada vez que hagas la demo (deja esta terminal abierta)
cloudflared tunnel --url http://localhost:5678
# → copia la URL https://xxxx.trycloudflare.com que aparece

# En otra terminal: publicar el sitio apuntando a ese túnel (tarda ~2 min)
gh workflow run deploy.yml -f webhook_url=https://xxxx.trycloudflare.com/webhook/lead
```

Al terminar la demo, cierra el túnel (`Ctrl+C`). Para volver a la simulación vuelve a publicar sin URL:

```powershell
gh workflow run deploy.yml
```

> La URL de `trycloudflare.com` cambia cada vez que abres el túnel: repite el `gh workflow run` en cada demo.

---

## 11. Publicación y CI

- **Cada `git push` a `main`:**
  - **CI**: instala, corre los 46 tests, hace el build y valida scripts y workflows.
  - **Deploy**: publica el frontend en GitHub Pages (~2 min).
- **Ver el estado:** pestaña **Actions** del repo, o `gh run list --limit 5`.
- **Dominio nuevo** (si algún día publicas en otro sitio): agrégalo en
  1. Cloudflare → Turnstile → widget `leadflow` → *Hostnames* (y pulsar **Update** al final),
  2. Supabase → Authentication → URL Configuration → *Redirect URLs*,
  3. Google Cloud → cliente *LeadFlow Supabase* → *Orígenes de JavaScript* (y **Guardar**).

---

## 12. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| El captcha dice **"No es posible conectarse al sitio web"** | El dominio no está en el widget de Turnstile | Agregar el hostname y pulsar **Update** al final de la página |
| Formulario: *"No pudimos enviar tu mensaje…"* | n8n apagado o workflow inactivo | Abrir Docker, `docker compose … up -d`, revisar que el workflow esté activo |
| El formulario público muestra **"Así se atendería tu mensaje"** en vez de enviar | El sitio se publicó sin túnel: es la simulación | Ver [sección 10](#10-demo-pública-en-vivo-túnel) |
| Leads guardados **sin temperatura** | Gemini sin cuota o caído (error 429) | Esperar al día siguiente o cambiar `GEMINI_MODEL`; clasificar a mano |
| No llegan correos; en n8n: **"self-signed certificate"** | El antivirus (Norton) intercepta el correo cifrado | Verificar que existe `n8n/certs/extra-ca.pem` (certificado raíz de Norton) y reiniciar n8n |
| Telegram: **"can't parse entities"** | Formato del mensaje | El workflow usa HTML escapado; reimportarlo con `n8n_configurar.py workflow` |
| Login: **"Aún no confirmas tu correo"** | Falta confirmar | Buscar el correo "Confirma tu cuenta" (y en spam) |
| Login: **"No pudimos verificar el captcha"** | El token caducó o ya se usó | Volver a marcar el captcha |
| **"Acceso pendiente"** | Correo no aprobado | `insert into public.miembros_equipo…` ([7.1](#71-aprobar-o-quitar-miembros-del-equipo)) |
| Google: **"Acceso bloqueado"** | App en modo Prueba | Agregar el correo como usuario de prueba en Google Cloud |
| El enlace de recuperar dice **"no es válido o ya expiró"** | Abierto en otro navegador o pasó 1 h | Pedirlo de nuevo y abrirlo en el mismo navegador |
| Angular no recarga al guardar cambios | OneDrive no avisa | `npm start` ya usa `--poll 2000`; si persiste, reiniciarlo |
| n8n responde **404** en la API tras reiniciar | Aún está arrancando | Esperar ~20 s |
| Docker: **"cannot find the file specified"** | Docker Desktop cerrado | Abrir Docker Desktop |

---

## 13. Seguridad y claves

| Clave | Dónde vive | ¿Es pública? |
|---|---|---|
| URL de Supabase, *publishable key*, *site key* de Turnstile | `frontend/src/environments/` | **Sí, por diseño** |
| *Secret key* de Supabase | `.env` + credencial de n8n | **No** (salta RLS) |
| Secreto de Turnstile, API key de Gemini, contraseña de aplicación de Gmail, token de Telegram, API key de n8n | `.env` + n8n | **No** |
| Client secret de Google OAuth | Solo en Supabase | **No** |

Reglas:
- **Nunca** subas `.env` ni pegues claves secretas en chats, capturas o issues.
- Si una clave se expone: **revócala y crea otra** en su servicio, actualiza el `.env` y ejecuta `python scripts/n8n_configurar.py credenciales` (borra antes `n8n/.credenciales.local.json` y la credencial vieja en n8n).
- Antes de cada commit, `git status` no debe mostrar `.env` ni `n8n/certs/`.

---

## 14. Cómo presentarlo en una entrevista

**Demo en 5 minutos**
1. **Problema (30 s):** "Una inmobiliaria recibe contactos de su web, Meta Ads y WhatsApp; responderlos a mano es lento y se pierden los calientes."
2. **Landing (30 s):** formulario con captcha, en móvil y escritorio.
3. **Lead caliente en vivo (1 min):** envíalo → muestra el correo en Gmail y la alerta en Telegram.
4. **Panel (1,5 min):** dashboard → lista filtrada por *Caliente* → detalle con puntaje, motivo y respuesta de la IA → cambia el estado y muestra el historial.
5. **n8n (1 min):** recorre el workflow y una ejecución; muestra la fila en Sheets.
6. **Cierre (30 s):** seguridad (RLS, captcha en servidor, *prompt injection*), qué harías en producción.

**Preguntas que pueden hacerte**

| Pregunta | Idea clave de la respuesta |
|---|---|
| ¿Por qué n8n y no código? | Reintentos, historial y conectores listos; el equipo comercial puede ajustar el flujo sin programar. |
| ¿Qué pasa si se cae la IA? | El lead se guarda igual como "pendiente", el cliente recibe respuesta genérica y llega un aviso. |
| ¿Cómo evitas que la IA invente precios o la manipulen? | Prompt con reglas, mensaje del cliente delimitado como dato, salida validada por esquema JSON y `CHECK` en la BD. |
| ¿Por qué la *anon/publishable key* puede ir en el frontend? | Es pública por diseño; lo que protege los datos son los `GRANT` y las políticas RLS. |
| ¿Si alguien se salta el guard de Angular? | No ve nada: RLS solo devuelve filas a correos aprobados. |
| ¿Cómo lo llevarías a producción? | n8n en un servidor 24/7, correo transaccional (Resend), Gemini de pago con modelo de respaldo, y WhatsApp Business / Meta Lead Ads como nuevos *triggers*. |
| ¿Qué no está hecho de verdad? | WhatsApp y Meta Ads se simulan con UTM; n8n corre en local con túnel para las demos. |
