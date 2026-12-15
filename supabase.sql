-- Árbol de regalos sin límite de palabras
-- Pega TODO este archivo en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar más de una vez sin problema.

create table if not exists public.trees(
  id text primary key,
  name text not null,
  owner_hash text not null,
  open_at timestamptz not null,
  ip_hash text,
  created_at timestamptz not null default now()
);

create table if not exists public.gifts(
  id uuid primary key default gen_random_uuid(),
  tree_id text not null references public.trees(id) on delete cascade,
  shape text not null, mat text not null, color text not null, ribbon text not null,
  name text not null,
  message text not null,
  del_hash text not null,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists gifts_tree_idx on public.gifts(tree_id, created_at);

-- Nadie toca las tablas directamente: todo pasa por las funciones de abajo.
alter table public.trees enable row level security;
alter table public.gifts enable row level security;
revoke all on public.trees, public.gifts from anon, authenticated;

create or replace function public._h(t text) returns text
language sql immutable as $$ select encode(sha256(convert_to(t,'UTF8')),'hex') $$;

create or replace function public._ip() returns text
language sql stable as $$
  select public._h(coalesce(btrim(split_part(current_setting('request.headers',true)::json->>'x-forwarded-for',',',1)),'?'))
$$;

create or replace function public._rnd(n int) returns text
language sql volatile as $$ select substr(replace(gen_random_uuid()::text,'-',''),1,n) $$;

-- Crear un árbol: devuelve id y código de acceso del dueño
create or replace function public.create_tree(p_name text, p_tz text default 'UTC')
returns json language plpgsql security definer set search_path=public as $$
declare v_id text; v_code text; v_tz text := 'UTC'; v_open timestamptz; y int; v_ip text := _ip();
begin
  p_name := btrim(coalesce(p_name,''));
  if length(p_name) < 1 or length(p_name) > 40 then raise exception 'nombre'; end if;
  if (select count(*) from trees where ip_hash = v_ip and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'limite_arboles'; end if;
  if exists(select 1 from pg_timezone_names where name = p_tz) then v_tz := p_tz; end if;
  y := extract(year from (now() at time zone v_tz))::int;
  v_open := make_timestamptz(y,12,25,0,0,0,v_tz);
  if v_open <= now() then v_open := make_timestamptz(y+1,12,25,0,0,0,v_tz); end if;
  loop
    v_id := _rnd(7);
    exit when not exists(select 1 from trees where id = v_id);
  end loop;
  v_code := upper(_rnd(4)||'-'||_rnd(4)||'-'||_rnd(4));
  insert into trees(id,name,owner_hash,open_at,ip_hash) values(v_id,p_name,_h(v_code),v_open,v_ip);
  return json_build_object('id',v_id,'code',v_code,'open_at',v_open);
end $$;

-- Ver un árbol: nombre, fecha y los regalos SIN los mensajes
create or replace function public.get_tree(p_id text)
returns json language sql stable security definer set search_path=public as $$
  select json_build_object('id',t.id,'name',t.name,'open_at',t.open_at,'now',now(),
    'gifts',coalesce((select json_agg(json_build_object('id',g.id,'shape',g.shape,'mat',g.mat,'color',g.color,
      'ribbon',g.ribbon,'name',g.name,'t',g.created_at) order by g.created_at) from gifts g where g.tree_id=t.id),'[]'::json))
  from trees t where t.id = p_id
$$;

-- Dejar un regalo (mensaje sin límite de palabras)
create or replace function public.leave_gift(p_tree text, p_shape text, p_mat text, p_color text, p_ribbon text, p_name text, p_message text)
returns json language plpgsql security definer set search_path=public as $$
declare v_del text := replace(gen_random_uuid()::text,'-',''); v_id uuid; v_ip text := _ip();
begin
  if not exists(select 1 from trees where id = p_tree) then raise exception 'arbol_no_existe'; end if;
  if p_shape not in ('cubo','alta','plana','sombrerera')
     or p_mat not in ('terciopelo','ceramica','laton','holografico','estampado','vidrio')
     or p_color not in ('pino','lacre','marfil','tinta','ciruela','mostaza','salvia','carbon','morado','rosado','cian','lavanda')
     or p_ribbon not in ('laton','plata','marfil','rosado','lacre','pino','carbon') then
    raise exception 'caja_invalida'; end if;
  p_name := btrim(coalesce(p_name,''));
  if length(p_name) < 1 or length(p_name) > 60 then raise exception 'firma'; end if;
  if length(btrim(coalesce(p_message,''))) < 1 then raise exception 'mensaje'; end if;
  -- tope anti-abuso de 1.000.000 de caracteres (unas 170.000 palabras)
  if length(p_message) > 1000000 then raise exception 'mensaje_enorme'; end if;
  if (select count(*) from gifts where tree_id=p_tree and ip_hash=v_ip and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'limite_hora'; end if;
  if (select count(*) from gifts where tree_id=p_tree and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'muchos'; end if;
  if (select count(*) from gifts where tree_id=p_tree) >= 1000 then raise exception 'lleno'; end if;
  insert into gifts(tree_id,shape,mat,color,ribbon,name,message,del_hash,ip_hash)
  values(p_tree,p_shape,p_mat,p_color,p_ribbon,p_name,p_message,_h(v_del),v_ip) returning id into v_id;
  return json_build_object('id',v_id,'del',v_del);
end $$;

-- Borrar tu regalo: 24 h y antes de que se abra
create or replace function public.delete_gift(p_id uuid, p_del text)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  delete from gifts g using trees t
   where g.id = p_id and t.id = g.tree_id and g.del_hash = _h(coalesce(p_del,''))
     and g.created_at > now() - interval '24 hours' and now() < t.open_at;
  return found;
end $$;

create or replace function public.check_owner(p_tree text, p_code text)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from trees where id = p_tree and owner_hash = _h(upper(btrim(coalesce(p_code,'')))))
$$;

create or replace function public.rename_tree(p_tree text, p_code text, p_name text)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  p_name := btrim(coalesce(p_name,''));
  if length(p_name) < 1 or length(p_name) > 40 then raise exception 'nombre'; end if;
  update trees set name = p_name where id = p_tree and owner_hash = _h(upper(btrim(coalesce(p_code,''))));
  if not found then raise exception 'codigo'; end if;
  return true;
end $$;

-- Abrir los regalos: solo con el código del dueño y a partir del 25 (lo comprueba el servidor)
create or replace function public.open_gifts(p_tree text, p_code text)
returns json language plpgsql stable security definer set search_path=public as $$
declare v_open timestamptz;
begin
  select open_at into v_open from trees where id = p_tree and owner_hash = _h(upper(btrim(coalesce(p_code,''))));
  if v_open is null then raise exception 'codigo'; end if;
  if now() < v_open then raise exception 'aun_no'; end if;
  return coalesce((select json_object_agg(id, message) from gifts where tree_id = p_tree), '{}'::json);
end $$;

revoke execute on function public._h(text), public._ip(), public._rnd(int) from public, anon, authenticated;
revoke execute on function public.create_tree(text,text), public.get_tree(text),
  public.leave_gift(text,text,text,text,text,text,text), public.delete_gift(uuid,text),
  public.check_owner(text,text), public.rename_tree(text,text,text), public.open_gifts(text,text) from public;
grant execute on function public.create_tree(text,text), public.get_tree(text),
  public.leave_gift(text,text,text,text,text,text,text), public.delete_gift(uuid,text),
  public.check_owner(text,text), public.rename_tree(text,text,text), public.open_gifts(text,text) to anon, authenticated;
