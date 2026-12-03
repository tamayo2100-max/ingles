-- ================================================================
--  Inglés en Familia: base de datos para sincronizar el progreso.
--  Pega todo este texto en Supabase > SQL Editor > New query y pulsa "Run".
-- ================================================================

-- Una fila por familia. "code" es el código secreto de la familia.
create table if not exists public.families (
  code text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Seguridad: nadie puede leer ni listar la tabla directamente.
-- Solo se accede con las dos funciones de abajo, y siempre sabiendo el código.
alter table public.families enable row level security;
revoke all on public.families from anon, authenticated;

-- Leer los datos de una familia (devuelve null si el código no existe).
create or replace function public.get_family(p_code text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select data from public.families where code = p_code;
$$;

-- Guardar los datos de una familia (la crea si no existe).
create or replace function public.save_family(p_code text, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_code is null or length(p_code) < 20 then
    raise exception 'Código de familia inválido';
  end if;
  if pg_column_size(p_data) > 1000000 then
    raise exception 'Datos demasiado grandes';
  end if;
  insert into public.families (code, data, updated_at)
  values (p_code, p_data, now())
  on conflict (code) do update set data = excluded.data, updated_at = now();
end;
$$;

revoke all on function public.get_family(text) from public;
revoke all on function public.save_family(text, jsonb) from public;
grant execute on function public.get_family(text) to anon, authenticated;
grant execute on function public.save_family(text, jsonb) to anon, authenticated;
