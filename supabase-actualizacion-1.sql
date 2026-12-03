-- ================================================================
--  Inglés en Familia: actualización 1 de la base de datos (seguridad).
--  Pega todo este texto en Supabase > SQL Editor > New query y pulsa "Run".
--  Se puede ejecutar más de una vez sin problema.
-- ================================================================

-- 1) Guardar: no permite escribir en una familia cuyo código fue cambiado.
create or replace function public.save_family(p_code text, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_code is null or length(p_code) < 20 or length(p_code) > 64 then
    raise exception 'Código de familia inválido';
  end if;
  if pg_column_size(p_data) > 1000000 then
    raise exception 'Datos demasiado grandes';
  end if;
  if exists (select 1 from public.families where code = p_code and data ? 'moved') then
    raise exception 'Este código de familia ya no es válido';
  end if;
  insert into public.families (code, data, updated_at)
  values (p_code, p_data, now())
  on conflict (code) do update set data = excluded.data, updated_at = now();
end;
$$;

-- 2) Cambiar el código de la familia: copia los datos al código nuevo y
--    deja el viejo marcado como "movido" (sin decir cuál es el nuevo).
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
end;
$$;

revoke all on function public.rotate_family(text, text, jsonb) from public;
grant execute on function public.rotate_family(text, text, jsonb) to anon, authenticated;

-- 3) Limpieza: borra la familia de prueba que se creó al instalar.
delete from public.families where code like 'PRUEBA%';
