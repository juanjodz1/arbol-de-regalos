-- Árbol de regalos sin límite de palabras · versión 2
-- Pega TODO este archivo en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar varias veces: no borra árboles ni regalos.

create extension if not exists pg_net;

-- ---------- tablas ----------
create table if not exists public.trees(
  id text primary key,
  name text not null,
  owner_hash text not null,
  open_at timestamptz not null,
  ip_hash text,
  created_at timestamptz not null default now()
);
alter table public.trees add column if not exists style jsonb not null default '{}'::jsonb;
alter table public.trees add column if not exists ntfy_topic text;
alter table public.trees add column if not exists site_url text;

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
alter table public.gifts add column if not exists has_photo boolean not null default false;
alter table public.gifts add column if not exists has_audio boolean not null default false;
create index if not exists gifts_tree_idx on public.gifts(tree_id, created_at);

create table if not exists public.gift_media(
  gift_id uuid primary key references public.gifts(id) on delete cascade,
  photo text, photo_mime text,
  audio text, audio_mime text
);

create table if not exists public.challenges(
  id text primary key,
  ip_hash text,
  used boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists challenges_ip_idx on public.challenges(ip_hash, created_at);

-- Nadie toca las tablas directamente: todo pasa por las funciones de abajo.
alter table public.trees enable row level security;
alter table public.gifts enable row level security;
alter table public.gift_media enable row level security;
alter table public.challenges enable row level security;
revoke all on public.trees, public.gifts, public.gift_media, public.challenges from anon, authenticated;

-- ---------- ayudantes (privados) ----------
create or replace function public._h(t text) returns text
language sql immutable as $$ select encode(sha256(convert_to(t,'UTF8')),'hex') $$;

-- IP real del visitante: Cloudflare pone cf-connecting-ip y no se puede falsificar.
create or replace function public._ip() returns text
language sql stable as $$
  select public._h(coalesce(
    nullif(btrim(current_setting('request.headers',true)::json->>'cf-connecting-ip'),''),
    nullif(btrim(split_part(current_setting('request.headers',true)::json->>'x-forwarded-for',',',1)),''),
    '?'))
$$;

create or replace function public._rnd(n int) returns text
language sql volatile as $$ select substr(replace(gen_random_uuid()::text,'-',''),1,n) $$;

create or replace function public._owner(p_tree text, p_code text) returns boolean
language sql stable security definer set search_path=public as $$
  select exists(select 1 from trees where id = p_tree and owner_hash = _h(upper(btrim(coalesce(p_code,'')))))
$$;

-- Filtro básico de mensajes hirientes (insultos fuertes y amenazas)
create or replace function public._hiriente(t text) returns boolean
language sql immutable as $$
  select lower(coalesce(t,'')) ~* '(\mhij[oa]s? de (puta|perra)\M|\mmaric[oó]n(es)?\M|\mzorras?\M|\msubnormal(es)?\M|\mretrasad[oa]s?\M|\mm[aá]tate\M|\msuic[ií]date\M|\mmu[eé]rete\M|\mojal[aá] te mueras\M|\mte voy a matar\M|\mkill yourself\M|\mkys\M|\mfaggots?\M|\mretards?\M|\mnigg(a|er)s?\M|\mmaldit[oa] perr[oa]\M|\mbasura humana\M|\mputa madre que te pari[oó]\M|\mgorda asquerosa\M|\mmal nacid[oa]\M)'
$$;

-- Estilo del árbol: solo se guardan valores conocidos
create or replace function public._style(s jsonb) returns jsonb
language plpgsql immutable as $$
declare r jsonb := '{}'::jsonb; k text; allowed jsonb := '{
  "tree":["verde","nevado","azul","blanco","rosa","dorado"],
  "orn":["clasico","plata","pastel","multicolor","dorado"],
  "lights":["calidas","blancas","multicolor","ninguna"],
  "top":["estrella","corazon","copo","lazo"],
  "garland":["dorada","plateada","roja","ninguna"],
  "ground":["nieve","madera","alfombra"],
  "sky":["noche","medianoche","atardecer","dia"],
  "snow":["si","no"]}'::jsonb;
begin
  for k in select jsonb_object_keys(allowed) loop
    if (allowed->k) ? (s->>k) then r := r || jsonb_build_object(k, s->>k); end if;
  end loop;
  return r;
end $$;

-- ---------- crear y ver árboles ----------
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

create or replace function public.get_tree(p_id text)
returns json language sql stable security definer set search_path=public as $$
  select json_build_object('v',2,'id',t.id,'name',t.name,'open_at',t.open_at,'now',now(),'style',t.style,
    'gifts',coalesce((select json_agg(json_build_object('id',g.id,'shape',g.shape,'mat',g.mat,'color',g.color,
      'ribbon',g.ribbon,'name',g.name,'t',g.created_at) order by g.created_at) from gifts g where g.tree_id=t.id),'[]'::json))
  from trees t where t.id = p_id
$$;

-- ---------- "no soy un robot": prueba de trabajo ----------
create or replace function public.get_challenge()
returns json language plpgsql security definer set search_path=public as $$
declare v text := _rnd(32); v_ip text := _ip();
begin
  delete from challenges where created_at < now() - interval '1 hour';
  if (select count(*) from challenges where ip_hash = v_ip and created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'muchos'; end if;
  insert into challenges(id, ip_hash) values(v, v_ip);
  return json_build_object('c', v, 'zeros', 4);
end $$;

-- ---------- dejar un regalo ----------
drop function if exists public.leave_gift(text,text,text,text,text,text,text);
create or replace function public.leave_gift(
  p_tree text, p_shape text, p_mat text, p_color text, p_ribbon text, p_name text, p_message text,
  p_ch text, p_nonce text,
  p_photo text default null, p_photo_mime text default null,
  p_audio text default null, p_audio_mime text default null)
returns json language plpgsql security definer set search_path=public as $$
declare v_del text := replace(gen_random_uuid()::text,'-',''); v_id uuid; v_ip text := _ip(); v_topic text; v_url text;
begin
  select ntfy_topic, site_url into v_topic, v_url from trees where id = p_tree;
  if not found then raise exception 'arbol_no_existe'; end if;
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
  if p_photo is not null and (coalesce(p_photo_mime,'') not in ('image/jpeg','image/webp','image/png') or length(p_photo) > 3000000) then
    raise exception 'foto'; end if;
  if p_audio is not null and (coalesce(p_audio_mime,'') !~ '^audio/[a-z0-9.+-]+(;[ a-z0-9=.,"-]*)?$' or length(p_audio) > 6000000) then
    raise exception 'audio'; end if;
  if _hiriente(p_message || ' ' || p_name) then raise exception 'hiriente'; end if;
  -- prueba de trabajo: sha256(reto || nonce) empieza por 0000, y cada reto vale una sola vez
  update challenges set used = true
   where id = p_ch and not used and created_at > now() - interval '15 minutes'
     and left(encode(sha256(convert_to(coalesce(p_ch,'') || coalesce(p_nonce,''),'UTF8')),'hex'),4) = '0000';
  if not found then raise exception 'robot'; end if;
  if (select count(*) from gifts where tree_id=p_tree and ip_hash=v_ip and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'limite_hora'; end if;
  if (select count(*) from gifts where tree_id=p_tree and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'muchos'; end if;
  if (select count(*) from gifts where tree_id=p_tree) >= 1000 then raise exception 'lleno'; end if;
  insert into gifts(tree_id,shape,mat,color,ribbon,name,message,del_hash,ip_hash,has_photo,has_audio)
  values(p_tree,p_shape,p_mat,p_color,p_ribbon,p_name,p_message,_h(v_del),v_ip,p_photo is not null,p_audio is not null)
  returning id into v_id;
  if p_photo is not null or p_audio is not null then
    insert into gift_media(gift_id,photo,photo_mime,audio,audio_mime) values(v_id,p_photo,p_photo_mime,p_audio,p_audio_mime);
  end if;
  -- aviso al teléfono del dueño (ntfy), sin el contenido del mensaje
  if v_topic is not null then
    begin
      perform net.http_post(
        url := 'https://ntfy.sh',
        body := jsonb_build_object('topic', v_topic, 'title', 'Nuevo regalo en tu árbol',
                  'message', left(p_name,60) || ' te dejó un regalo. Se abre el 25 de diciembre.',
                  'tags', jsonb_build_array('gift'), 'click', coalesce(v_url,'')),
        headers := '{"Content-Type":"application/json"}'::jsonb);
    exception when others then null;
    end;
  end if;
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

-- ---------- funciones del dueño ----------
create or replace function public.check_owner(p_tree text, p_code text)
returns boolean language sql stable security definer set search_path=public as $$
  select _owner(p_tree, p_code)
$$;

create or replace function public.rename_tree(p_tree text, p_code text, p_name text)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  p_name := btrim(coalesce(p_name,''));
  if length(p_name) < 1 or length(p_name) > 40 then raise exception 'nombre'; end if;
  if not _owner(p_tree,p_code) then raise exception 'codigo'; end if;
  update trees set name = p_name where id = p_tree;
  return true;
end $$;

create or replace function public.set_style(p_tree text, p_code text, p_style jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare s jsonb := _style(coalesce(p_style,'{}'::jsonb));
begin
  if not _owner(p_tree,p_code) then raise exception 'codigo'; end if;
  update trees set style = s where id = p_tree;
  return s;
end $$;

create or replace function public.tree_settings(p_tree text, p_code text)
returns json language plpgsql stable security definer set search_path=public as $$
declare r json;
begin
  if not _owner(p_tree,p_code) then raise exception 'codigo'; end if;
  select json_build_object('topic', ntfy_topic) into r from trees where id = p_tree;
  return r;
end $$;

create or replace function public.set_notify(p_tree text, p_code text, p_topic text, p_url text default null)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  if not _owner(p_tree,p_code) then raise exception 'codigo'; end if;
  if p_topic is not null and p_topic !~ '^[A-Za-z0-9_-]{12,64}$' then raise exception 'tema'; end if;
  if p_url is not null and p_url !~ '^https://\S{1,250}$' then p_url := null; end if;
  update trees set ntfy_topic = p_topic, site_url = coalesce(p_url, site_url) where id = p_tree;
  return true;
end $$;

-- El dueño puede quitar cualquier regalo de su árbol
create or replace function public.owner_delete_gift(p_tree text, p_code text, p_id uuid)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  if not _owner(p_tree,p_code) then raise exception 'codigo'; end if;
  delete from gifts where id = p_id and tree_id = p_tree;
  return found;
end $$;

-- Abrir los regalos: solo con el código del dueño y a partir del 25 (lo comprueba el servidor)
create or replace function public.open_gifts(p_tree text, p_code text)
returns json language plpgsql stable security definer set search_path=public as $$
declare v_open timestamptz;
begin
  select open_at into v_open from trees where id = p_tree and owner_hash = _h(upper(btrim(coalesce(p_code,''))));
  if v_open is null then raise exception 'codigo'; end if;
  if now() < v_open then raise exception 'aun_no'; end if;
  return coalesce((select json_object_agg(id, json_build_object('m',message,'p',has_photo,'a',has_audio))
                   from gifts where tree_id = p_tree), '{}'::json);
end $$;

create or replace function public.open_media(p_tree text, p_code text, p_id uuid)
returns json language plpgsql stable security definer set search_path=public as $$
declare v_open timestamptz; r json;
begin
  select open_at into v_open from trees where id = p_tree and owner_hash = _h(upper(btrim(coalesce(p_code,''))));
  if v_open is null then raise exception 'codigo'; end if;
  if now() < v_open then raise exception 'aun_no'; end if;
  select json_build_object('photo',m.photo,'photo_mime',m.photo_mime,'audio',m.audio,'audio_mime',m.audio_mime) into r
    from gift_media m join gifts g on g.id = m.gift_id where m.gift_id = p_id and g.tree_id = p_tree;
  return coalesce(r,'{}'::json);
end $$;

-- Diagnóstico: dice qué cabecera de IP llega (sin mostrar la IP)
create or replace function public.ip_check()
returns json language sql stable as $$
  select json_build_object(
    'cf', (current_setting('request.headers',true)::json->>'cf-connecting-ip') is not null,
    'xff_parts', coalesce(array_length(string_to_array(current_setting('request.headers',true)::json->>'x-forwarded-for',','),1),0))
$$;

-- ---------- permisos ----------
revoke execute on function public._h(text), public._ip(), public._rnd(int), public._owner(text,text),
  public._hiriente(text), public._style(jsonb) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array[
    'create_tree(text,text)','get_tree(text)','get_challenge()',
    'leave_gift(text,text,text,text,text,text,text,text,text,text,text,text,text)',
    'delete_gift(uuid,text)','check_owner(text,text)','rename_tree(text,text,text)',
    'set_style(text,text,jsonb)','tree_settings(text,text)','set_notify(text,text,text,text)',
    'owner_delete_gift(text,text,uuid)','open_gifts(text,text)','open_media(text,text,uuid)','ip_check()']
  loop
    execute format('revoke execute on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
