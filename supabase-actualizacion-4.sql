-- ================================================================
--  Inglés en Familia: actualización 4 de la base de datos
--  - Cada persona tiene usuario + PIN para entrar desde cualquier dispositivo.
--  - El PIN se guarda cifrado (bcrypt). 5 intentos fallidos = bloqueo de 15 minutos.
--  - El administrador puede ver los usuarios, poner un PIN nuevo y borrar usuarios.
--
--  Pega todo este texto en SQL Editor > New query y pulsa "Run".
--  Se puede ejecutar más de una vez sin problema.
-- ================================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.accounts (
  username text primary key,
  family_code text not null,
  profile_id text not null,
  pin_hash text not null,
  failed int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  unique (family_code, profile_id)
);
alter table public.accounts enable row level security;
revoke all on public.accounts from anon, authenticated;

-- Qué perfiles de una familia ya tienen usuario (hay que saber el código de la familia).
create or replace function public.family_accounts(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object('profile_id', profile_id, 'username', username)), '[]'::jsonb)
  from public.accounts
  where family_code = p_code
    and exists (select 1 from public.families f where f.code = p_code and not (f.data ? 'moved'));
$$;

-- Crear el usuario de un perfil (desde un dispositivo de la familia).
create or replace function public.create_account(p_code text, p_profile_id text, p_username text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user text := lower(trim(p_username));
begin
  if not exists (select 1 from public.families where code = p_code and not (data ? 'moved')) then
    return jsonb_build_object('error', 'family');
  end if;
  if p_profile_id is null or p_profile_id !~ '^[A-Za-z0-9]{1,40}$' then
    return jsonb_build_object('error', 'profile');
  end if;
  if v_user !~ '^[a-z0-9._-]{3,20}$' then
    return jsonb_build_object('error', 'username');
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    return jsonb_build_object('error', 'pin');
  end if;
  if exists (select 1 from public.accounts where family_code = p_code and profile_id = p_profile_id) then
    return jsonb_build_object('error', 'has_account');
  end if;
  if exists (select 1 from public.accounts where username = v_user) then
    return jsonb_build_object('error', 'taken');
  end if;
  insert into public.accounts (username, family_code, profile_id, pin_hash)
  values (v_user, p_code, p_profile_id, crypt(p_pin, gen_salt('bf')));
  return jsonb_build_object('ok', true, 'username', v_user);
end;
$$;

-- Entrar con usuario + PIN: devuelve la familia y el perfil.
-- Devuelve un error en vez de lanzarlo, para que el contador de intentos sí se guarde.
create or replace function public.login(p_username text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  a public.accounts%rowtype;
begin
  select * into a from public.accounts where username = lower(trim(p_username));
  if not found then
    return jsonb_build_object('error', 'wrong');
  end if;
  if a.locked_until is not null and a.locked_until > now() then
    return jsonb_build_object('error', 'locked', 'minutes', ceil(extract(epoch from (a.locked_until - now())) / 60));
  end if;
  if p_pin is null or a.pin_hash <> crypt(p_pin, a.pin_hash) then
    update public.accounts
      set failed = case when failed + 1 >= 5 then 0 else failed + 1 end,
          locked_until = case when failed + 1 >= 5 then now() + interval '15 minutes' else null end
      where username = a.username;
    return jsonb_build_object('error', 'wrong');
  end if;
  update public.accounts set failed = 0, locked_until = null where username = a.username;
  if not exists (select 1 from public.families where code = a.family_code and not (data ? 'moved')) then
    return jsonb_build_object('error', 'family');
  end if;
  return jsonb_build_object('code', a.family_code, 'profile_id', a.profile_id, 'username', a.username);
end;
$$;

-- ---------- Administrador ----------
create or replace function public.admin_set_pin(p_username text, p_pin text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then raise exception 'No autorizado'; end if;
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then raise exception 'PIN inválido'; end if;
  update public.accounts set pin_hash = crypt(p_pin, gen_salt('bf')), failed = 0, locked_until = null
  where username = lower(trim(p_username));
  if not found then raise exception 'Usuario no encontrado'; end if;
end;
$$;

create or replace function public.admin_delete_account(p_profile_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'No autorizado'; end if;
  delete from public.accounts where profile_id = p_profile_id;
end;
$$;

-- Panel general: ahora también trae el usuario de cada perfil.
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
        'id', md5(f.code),
        'hint', left(f.code, 4),
        'updated_at', f.updated_at,
        'profiles', coalesce(f.data -> 'profiles', '[]'::jsonb),
        'accounts', coalesce((
          select jsonb_agg(jsonb_build_object('profile_id', a.profile_id, 'username', a.username,
                                              'locked', a.locked_until is not null and a.locked_until > now()))
          from public.accounts a where a.family_code = f.code
        ), '[]'::jsonb),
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

-- Al cambiar el código de la familia, los usuarios siguen funcionando.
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
  update public.accounts set family_code = p_new where family_code = p_old;
end;
$$;

-- Al borrar una familia se borran también sus usuarios.
create or replace function public.admin_delete_family(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
begin
  if not public.is_admin() then
    raise exception 'No autorizado';
  end if;
  select code into v_code from public.families where md5(code) = p_id;
  if v_code is null then
    raise exception 'Familia no encontrada';
  end if;
  delete from public.accounts where family_code = v_code;
  delete from public.devices where family_code = v_code;
  delete from public.families where code = v_code;
end;
$$;

-- ---------- Permisos ----------
revoke all on function public.family_accounts(text) from public;
revoke all on function public.create_account(text, text, text, text) from public;
revoke all on function public.login(text, text) from public;
revoke all on function public.admin_set_pin(text, text) from public, anon;
revoke all on function public.admin_delete_account(text) from public, anon;
revoke all on function public.admin_overview() from public, anon;
revoke all on function public.rotate_family(text, text, jsonb) from public;
revoke all on function public.admin_delete_family(text) from public, anon;

grant execute on function public.family_accounts(text) to anon, authenticated;
grant execute on function public.create_account(text, text, text, text) to anon, authenticated;
grant execute on function public.login(text, text) to anon, authenticated;
grant execute on function public.admin_set_pin(text, text) to authenticated;
grant execute on function public.admin_delete_account(text) to authenticated;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.rotate_family(text, text, jsonb) to anon, authenticated;
grant execute on function public.admin_delete_family(text) to authenticated;

-- Comprobación: debe decir "listo".
select 'listo' as resultado;
