-- ================================================================
--  Inglés en Familia: actualización 2 de la base de datos
--  (incluye también la actualización 1, que ya no hace falta ejecutar).
--
--  - Panel de administrador con login real (solo cuentas en la tabla "admins").
--  - Registro de dispositivos conectados ("quién está conectado ahora").
--  - App solo con invitación: solo el administrador puede crear familias.
--  - Cambio del código de familia.
--
--  ANTES de ejecutarlo: crea tu usuario en Authentication > Users > Add user.
--  Pega todo este texto en SQL Editor > New query y pulsa "Run".
--  Se puede ejecutar más de una vez sin problema.
-- ================================================================

-- ---------- Administradores ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Dispositivos (presencia) ----------
create table if not exists public.devices (
  id text primary key,
  family_code text not null,
  profile_id text,
  profile_name text,
  platform text,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table public.devices enable row level security;
revoke all on public.devices from anon, authenticated;
create index if not exists devices_family_idx on public.devices (family_code);

-- Cada dispositivo con la app abierta avisa "sigo aquí" cada minuto.
create or replace function public.ping(p_code text, p_device text, p_profile_id text, p_profile_name text, p_platform text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_device is null or length(p_device) < 10 or length(p_device) > 64 then
    raise exception 'Dispositivo inválido';
  end if;
  if not exists (select 1 from public.families where code = p_code and not (data ? 'moved')) then
    return;
  end if;
  insert into public.devices (id, family_code, profile_id, profile_name, platform, last_seen)
  values (p_device, p_code, left(p_profile_id, 40), left(p_profile_name, 20), left(p_platform, 40), now())
  on conflict (id) do update
    set family_code = excluded.family_code,
        profile_id = excluded.profile_id,
        profile_name = excluded.profile_name,
        platform = excluded.platform,
        last_seen = now();
end;
$$;

-- ---------- Familias ----------
-- Guardar: solo actualiza familias que ya existen (crear familias es solo del administrador).
create or replace function public.save_family(p_code text, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if pg_column_size(p_data) > 1000000 then
    raise exception 'Datos demasiado grandes';
  end if;
  update public.families set data = p_data, updated_at = now()
  where code = p_code and not (data ? 'moved');
  if not found then
    raise exception 'Familia no encontrada';
  end if;
end;
$$;

-- Crear una familia nueva: solo el administrador con sesión iniciada.
create or replace function public.create_family(p_code text, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo el administrador puede crear familias';
  end if;
  if p_code is null or length(p_code) < 20 or length(p_code) > 64 then
    raise exception 'Código de familia inválido';
  end if;
  if pg_column_size(p_data) > 1000000 then
    raise exception 'Datos demasiado grandes';
  end if;
  insert into public.families (code, data, updated_at) values (p_code, p_data, now());
end;
$$;

-- Cambiar el código de la familia: copia los datos al código nuevo y deja el viejo
-- marcado como "movido" (sin revelar el nuevo).
create or replace function public.rotate_family(p_old text, p_new text, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_new is null or length(p_new) < 20 or length(p_new) > 64 then
    raise exception 'Código nuevo inválido';
  end if;
  if pg_column_size(p_data) > 1000000 then
    raise exception 'Datos demasiado grandes';
  end if;
  if not exists (select 1 from public.families where code = p_old and not (data ? 'moved')) then
    raise exception 'Código actual inválido';
  end if;
  insert into public.families (code, data, updated_at) values (p_new, p_data, now());
  update public.families set data = '{"moved": true}'::jsonb, updated_at = now() where code = p_old;
  delete from public.devices where family_code = p_old;
end;
$$;

-- ---------- Panel general del administrador ----------
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;
  return jsonb_build_object(
    'now', now(),
    'families', coalesce((
      select jsonb_agg(jsonb_build_object(
        'hint', left(f.code, 4),
        'updated_at', f.updated_at,
        'profiles', coalesce(f.data -> 'profiles', '[]'::jsonb),
        'devices', coalesce((
          select jsonb_agg(jsonb_build_object(
            'platform', d.platform,
            'profile_name', d.profile_name,
            'first_seen', d.first_seen,
            'last_seen', d.last_seen
          ) order by d.last_seen desc)
          from public.devices d where d.family_code = f.code
        ), '[]'::jsonb)
      ) order by f.updated_at desc)
      from public.families f
      where not (f.data ? 'moved')
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------- Permisos ----------
revoke all on function public.ping(text, text, text, text, text) from public;
revoke all on function public.save_family(text, jsonb) from public;
revoke all on function public.create_family(text, jsonb) from public, anon;
revoke all on function public.rotate_family(text, text, jsonb) from public;
revoke all on function public.admin_overview() from public, anon;
revoke all on function public.is_admin() from public, anon;

grant execute on function public.ping(text, text, text, text, text) to anon, authenticated;
grant execute on function public.save_family(text, jsonb) to anon, authenticated;
grant execute on function public.rotate_family(text, text, jsonb) to anon, authenticated;
grant execute on function public.create_family(text, jsonb) to authenticated;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------- Limpieza ----------
delete from public.families where code like 'PRUEBA%';

-- ---------- Tu usuario como administrador ----------
-- Convierte en administrador a los usuarios que existan ahora (solo el tuyo,
-- porque el registro público está desactivado).
insert into public.admins (user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- Comprobación: debe mostrar tu correo.
select u.email as administrador from public.admins a join auth.users u on u.id = a.user_id;
