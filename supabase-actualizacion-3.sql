-- ================================================================
--  Inglés en Familia: actualización 3 de la base de datos
--  - El panel general puede borrar familias (solo el administrador).
--  - Cada familia se identifica en el panel con un "id" que NO revela su código.
--
--  Pega todo este texto en SQL Editor > New query y pulsa "Run".
--  Se puede ejecutar más de una vez sin problema.
-- ================================================================

-- Panel general: igual que antes, pero cada familia trae un id (huella del código).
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

-- Borrar una familia y sus dispositivos (solo el administrador).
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
  delete from public.devices where family_code = v_code;
  delete from public.families where code = v_code;
end;
$$;

revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_delete_family(text) from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_delete_family(text) to authenticated;

-- Comprobación: debe decir "listo".
select 'listo' as resultado;
