-- =====================================================================
-- LeadFlow IA · Esquema de base de datos (Supabase / PostgreSQL)
-- Ejecutar completo en: Supabase → SQL Editor → New query → Run
-- Es idempotente: se puede volver a ejecutar sin romper nada.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------

create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  creado_en     timestamptz not null default now(),
  nombre        text not null check (char_length(nombre) between 2 and 120),
  email         text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefono      text check (telefono ~ '^\+519\d{8}$'),        -- n8n lo normaliza a +519XXXXXXXX
  presupuesto   text check (presupuesto in ('<30k','30k-60k','60k-100k','>100k')),
  mensaje       text check (char_length(mensaje) <= 1000),
  origen        text not null default 'landing'
                check (origen in ('landing','meta_ads','whatsapp')),
  temperatura   text check (temperatura in ('caliente','tibio','frio')),
  puntaje       int  check (puntaje between 0 and 100),
  motivo_ia     text,
  respuesta_ia  text,
  estado        text not null default 'nuevo'
                check (estado in ('nuevo','contactado','visita','cerrado','perdido'))
);

create table if not exists public.historial_estados (
  id            bigserial primary key,
  lead_id       uuid not null references public.leads(id) on delete cascade,
  estado        text not null
                check (estado in ('nuevo','contactado','visita','cerrado','perdido')),
  cambiado_por  uuid references auth.users(id) on delete set null,  -- null = sistema (n8n)
  cambiado_en   timestamptz not null default now()
);

-- Quién puede ver el panel. Registrarse NO basta: el correo debe estar aquí.
-- Los correos se agregan a mano desde el SQL Editor (no se versionan en Git).
create table if not exists public.miembros_equipo (
  email         text primary key check (email = lower(email)),
  agregado_en   timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- 2. Índices (filtros y gráficos del panel)
-- ---------------------------------------------------------------------

create index if not exists leads_creado_en_idx   on public.leads (creado_en desc);
create index if not exists leads_temperatura_idx on public.leads (temperatura);
create index if not exists leads_estado_idx      on public.leads (estado);
create index if not exists historial_lead_idx    on public.historial_estados (lead_id, cambiado_en);


-- ---------------------------------------------------------------------
-- 3. ¿El usuario actual es del equipo?
--    security definer: puede leer miembros_equipo aunque el usuario no.
-- ---------------------------------------------------------------------

create or replace function public.es_miembro_equipo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.miembros_equipo m
    where m.email = lower(auth.jwt() ->> 'email')
  );
$$;

revoke all on function public.es_miembro_equipo() from public, anon;
grant execute on function public.es_miembro_equipo() to authenticated;


-- ---------------------------------------------------------------------
-- 4. Historial automático de estados (trigger)
--    El navegador solo cambia leads.estado; la BD registra quién y cuándo.
-- ---------------------------------------------------------------------

create or replace function public.registrar_estado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.estado is distinct from old.estado then
    insert into public.historial_estados (lead_id, estado, cambiado_por)
    values (new.id, new.estado, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists leads_registrar_estado on public.leads;
create trigger leads_registrar_estado
  after insert or update of estado on public.leads
  for each row execute function public.registrar_estado();


-- ---------------------------------------------------------------------
-- 5. Row Level Security
--    - anon (landing pública): NO lee ni escribe nada. Los leads los inserta
--      n8n con la secret key (rol service_role, que ignora RLS).
--    - authenticated + miembro del equipo: lee leads e historial y cambia
--      SOLO la columna estado.
-- ---------------------------------------------------------------------

alter table public.leads             enable row level security;
alter table public.historial_estados enable row level security;
alter table public.miembros_equipo   enable row level security;  -- sin políticas = nadie desde la API

-- Permisos de tabla (capa 1): mínimos necesarios
-- service_role = secret key de n8n. Los proyectos nuevos de Supabase ya no
-- otorgan permisos automáticos sobre tablas nuevas, así que se dan explícitos.
grant select, insert, update, delete on public.leads, public.historial_estados, public.miembros_equipo to service_role;
grant usage on sequence public.historial_estados_id_seq to service_role;

revoke all on public.leads, public.historial_estados, public.miembros_equipo from anon, authenticated;
grant select on public.leads, public.historial_estados to authenticated;
grant update (estado) on public.leads to authenticated;          -- solo esa columna

-- Políticas de fila (capa 2)
drop policy if exists "equipo lee leads" on public.leads;
create policy "equipo lee leads"
  on public.leads for select
  to authenticated
  using ((select public.es_miembro_equipo()));

drop policy if exists "equipo actualiza estado" on public.leads;
create policy "equipo actualiza estado"
  on public.leads for update
  to authenticated
  using ((select public.es_miembro_equipo()))
  with check ((select public.es_miembro_equipo()));

drop policy if exists "equipo lee historial" on public.historial_estados;
create policy "equipo lee historial"
  on public.historial_estados for select
  to authenticated
  using ((select public.es_miembro_equipo()));
