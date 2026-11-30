# Arquitectura · LeadFlow IA

## Componentes

```mermaid
flowchart LR
  V[Visitante] -->|formulario + Turnstile| L[Landing Angular<br/>GitHub Pages]
  L -->|POST /webhook/lead| N[n8n<br/>Docker]
  N -->|siteverify| CF[Cloudflare Turnstile]
  N -->|clasificar| G[Google Gemini]
  N -->|insert con secret key| S[(Supabase<br/>PostgreSQL)]
  N -->|correo HTML| GM[Gmail SMTP]
  N -->|lead caliente| T[Telegram]
  N -->|fila de respaldo| GS[Google Sheets]
  E[Equipo comercial] -->|login email / Google| P[Panel Angular]
  P -->|publishable key + JWT<br/>RLS| S
  P -->|Auth: captcha, PKCE| SA[Supabase Auth]
```

## Flujo de un lead

```mermaid
sequenceDiagram
  participant B as Navegador
  participant N as n8n
  participant C as Cloudflare
  participant G as Gemini
  participant DB as Supabase
  B->>N: POST /lead {datos, turnstileToken}
  N->>C: siteverify(secret, token)
  alt captcha inválido
    N-->>B: 400 {error: captcha}
  end
  N->>N: validar y normalizar (Code)
  alt datos inválidos
    N-->>B: 400 {error: datos, campos}
  end
  N->>G: prompt + esquema JSON
  alt IA no disponible
    N->>N: clasificación "pendiente" + respuesta genérica
  end
  N->>DB: insert leads (trigger → historial "nuevo")
  N-->>B: 200 {ok: true}
  par en paralelo
    N->>N: correo HTML al cliente (Gmail)
  and
    N->>N: fila en Google Sheets
  end
  opt temperatura = caliente
    N->>N: alerta Telegram con enlace al panel
  end
```

Se responde al formulario **después de guardar** y **antes** del correo/Telegram/Sheets: el cliente no espera a servicios externos y el lead ya está a salvo si alguno falla. Si un nodo falla, el workflow de errores envía un aviso con el enlace a la ejecución (que guarda los datos para reprocesar).

## Modelo de datos

```mermaid
erDiagram
  leads ||--o{ historial_estados : "trigger registra cada cambio"
  leads {
    uuid id PK
    timestamptz creado_en
    text nombre
    text email "CHECK formato"
    text telefono "CHECK +519XXXXXXXX"
    text presupuesto "CHECK lista cerrada"
    text mensaje "CHECK <= 1000"
    text origen "landing | meta_ads | whatsapp"
    text temperatura "caliente | tibio | frio"
    int puntaje "0-100"
    text motivo_ia
    text respuesta_ia
    text estado "nuevo → contactado → visita → cerrado | perdido"
  }
  historial_estados {
    bigint id PK
    uuid lead_id FK
    text estado
    uuid cambiado_por "auth.uid() o null = n8n"
    timestamptz cambiado_en
  }
  miembros_equipo {
    text email PK "aprobados para ver el panel"
  }
```

## Capas de seguridad

| Capa | Qué protege |
|---|---|
| Turnstile verificado en servidor (n8n y Supabase Auth) | Bots en el formulario, registro, login y recuperación |
| Honeypot en la landing | Bots básicos, sin coste |
| Validación en n8n + `CHECK` en PostgreSQL | Datos malformados aunque se salten Angular |
| `GRANT` mínimos | `anon` no toca ninguna tabla; `authenticated` solo `SELECT` y `UPDATE (estado)` |
| RLS + `es_miembro_equipo()` | Solo correos aprobados ven filas |
| Trigger `security definer` | Historial no falsificable |
| Esquema JSON + prompt con delimitadores | Salida de la IA acotada; *prompt injection* |
| Secretos fuera del repo | `.env` local + credenciales cifradas de n8n |
| PKCE + lista de Redirect URLs | Tokens fuera de la URL; sin *open redirect* |
