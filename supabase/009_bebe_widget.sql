-- 009: widgets do iPhone (Scriptable) e atalhos para o bebé.
-- Usa o link secreto da Siri de cada pessoa (members.siri_token): quem regista fica como autor.
-- Chamada: POST /rest/v1/rpc/bb_widget  {"p_token": "...", "p_acao": "xixi"}
-- Ações: estado, comecar (p_lado E/D opcional), esquerda, direita, lado, pausa, parar, mama (começa ou termina),
--        xixi, coco, ambos, desfazer.

create table if not exists public.bb_undo (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ch      jsonb not null,
  msg     text not null default '',
  at      timestamptz not null default now()
);
alter table public.bb_undo enable row level security;
revoke all on public.bb_undo from anon, authenticated;

-- id no mesmo formato da app
create or replace function public.bb_rid() returns text
language plpgsql set search_path = '' as $$
declare n bigint := floor(extract(epoch from clock_timestamp()) * 1000)::bigint; c text := '0123456789abcdefghijklmnopqrstuvwxyz'; s text := ''; i int;
begin
  while n > 0 loop s := substr(c, (n % 36)::int + 1, 1) || s; n := n / 36; end loop;
  for i in 1..6 loop s := s || substr(c, floor(random() * 36)::int + 1, 1); end loop;
  return s;
end $$;

create or replace function public.bb_iso(t timestamptz) returns text
language sql immutable set search_path = '' as $$ select to_char(t at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') $$;

create or replace function public.bb_ms(t timestamptz) returns bigint
language sql immutable set search_path = '' as $$ select floor(extract(epoch from t) * 1000)::bigint $$;

-- como bbDur na app: "25 min" ou "1h05"
create or replace function public.bb_dur(secs numeric) returns text
language sql immutable set search_path = '' as $$
  select case when m < 60 then m || ' min' else (m / 60) || 'h' || lpad((m % 60)::text, 2, '0') end
  from (select greatest(0, round(secs / 60))::int as m) q $$;

-- segundos de mama em cada lado, sem as pausas (como bbSegDur na app)
create or replace function public.bb_secs(ex jsonb, fim timestamptz) returns jsonb
language plpgsql stable set search_path = '' as $$
declare s jsonb := coalesce(ex->'seg', '[]'::jsonb); p jsonb := coalesce(ex->'pz', '[]'::jsonb);
  n int := jsonb_array_length(coalesce(ex->'seg', '[]'::jsonb)); i int; j int; a timestamptz; b timestamptz; pa timestamptz; pb timestamptz;
  d numeric; e numeric := 0; dd numeric := 0;
begin
  for i in 0 .. n - 1 loop
    a := (s->i->>'a')::timestamptz;
    b := case when i + 1 < n then (s->(i + 1)->>'a')::timestamptz else fim end;
    d := greatest(0, extract(epoch from b - a));
    for j in 0 .. jsonb_array_length(p) - 1 loop
      pa := (p->j->>'a')::timestamptz; pb := coalesce((p->j->>'b')::timestamptz, fim);
      d := d - greatest(0, extract(epoch from least(b, pb) - greatest(a, pa)));
    end loop;
    if s->i->>'s' = 'E' then e := e + greatest(d, 0); else dd := dd + greatest(d, 0); end if;
  end loop;
  return jsonb_build_object('E', round(e), 'D', round(dd));
end $$;

-- próxima mamada (como bbFeedPlan na app): intervalo fixo do perfil ou mediana das últimas 24 h
create or replace function public.bb_feed_next(h uuid) returns timestamptz
language plpgsql stable set search_path = '' as $$
declare pr public.items%rowtype; lf public.items%rowtype; fi int; iv numeric;
begin
  select * into pr from public.items where household_id = h and kind = 'babyp' order by created_at limit 1;
  select * into lf from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'feed' and at is not null order by at desc limit 1;
  if lf.id is null then return null; end if;
  fi := coalesce(nullif(pr.extra->>'fi', '')::int, 0);
  if fi > 0 then return lf.at + make_interval(mins => fi); end if;
  select percentile_cont(0.5) within group (order by g) into iv from (
    select extract(epoch from at - lag(at) over (order by at)) as g from public.items
    where household_id = h and kind = 'baby' and extra->>'t' = 'feed' and at > now() - interval '1 day') q
  where g between 1200 and 28800 having count(*) >= 3;
  if iv is null then return null; end if;
  return lf.at + make_interval(secs => iv);
end $$;

-- lembrete "Hora da mamada" (como bbFeedNotifySync na app)
create or replace function public.bb_feed_rem(h uuid, uid uuid) returns void
language plpgsql set search_path = '' as $$
declare pr public.items%rowtype; r public.items%rowtype; nx timestamptz; ttl text;
begin
  select * into pr from public.items where household_id = h and kind = 'babyp' order by created_at limit 1;
  if pr.id is null then return; end if;
  select * into r from public.items where household_id = h and kind = 'reminder' and extra ? 'bbfeed' order by created_at limit 1;
  nx := public.bb_feed_next(h);
  if coalesce(pr.extra->>'fnot', '') not in ('true', '1') or nx is null then
    if r.id is not null and r.done_at is null then delete from public.items where id = r.id; end if;
    return;
  end if;
  if nx < now() then return; end if;
  ttl := '🍼 Hora da mamada ' || case when pr.extra->>'sex' = 'f' then 'da' else 'do' end || ' ' || pr.title;
  if r.id is not null then
    if abs(extract(epoch from r.at - nx)) < 60 and r.done_at is null and r.title = ttl then return; end if;
    update public.items set at = nx, done_at = null, done_by = null, title = ttl, nag = 0, snooze_until = null, next_alert_at = nx where id = r.id;
  else
    insert into public.items (id, household_id, created_by, kind, title, at, alerts, extra, next_alert_at)
    values (public.bb_rid(), h, uid, 'reminder', ttl, nx, '{}', '{"bbfeed":1}'::jsonb, nx);
  end if;
end $$;

create or replace function public.bb_widget(p_token uuid, p_acao text default 'estado', p_lado text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me public.members%rowtype; pr public.items%rowtype; rf public.items%rowtype; x public.items%rowtype;
  lf public.items%rowtype; ld public.items%rowtype; sl public.items%rowtype; un public.bb_undo%rowtype;
  h uuid; uid uuid; t timestamptz := now(); tz text := 'Europe/Lisbon'; d0 timestamptz;
  ac text := lower(trim(coalesce(p_acao, ''))); sd text := upper(left(trim(coalesce(p_lado, '')), 1));
  cur text; nxs text; msg text := null; ch jsonb := '[]'::jsonb; nid text; ex jsonb; pz jsonb; k int; fim timestamptz;
  du jsonb; el jsonb; nx timestamptz; mama jsonb := null; ult jsonb := null; tot numeric; sid numeric;
begin
  if p_token is null then return jsonb_build_object('erro', 'Falta o link secreto.'); end if;
  select * into me from public.members where siri_token = p_token;
  if me.user_id is null then return jsonb_build_object('erro', 'Link secreto inválido. Copia o script outra vez na app: Bebé → Mais → Widgets do iPhone.'); end if;
  h := me.household_id; uid := me.user_id;
  select * into pr from public.items where household_id = h and kind = 'babyp' order by created_at limit 1;
  if pr.id is null then return jsonb_build_object('erro', 'Ainda não há bebé na app.'); end if;

  ac := case ac when '' then 'estado' when 'cocó' then 'coco' when 'os dois' then 'ambos' when 'dois' then 'ambos'
    when 'esq' then 'esquerda' when 'dir' then 'direita' when 'e' then 'esquerda' when 'd' then 'direita'
    when 'terminar' then 'parar' when 'fim' then 'parar' when 'trocar' then 'lado' when 'mudar' then 'lado'
    when 'começar' then 'comecar' when 'continuar' then 'pausa' else ac end;
  if ac = 'esquerda' then ac := 'comecar'; sd := 'E'; elsif ac = 'direita' then ac := 'comecar'; sd := 'D'; end if;
  if sd not in ('E', 'D') then sd := null; end if;

  select * into rf from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'feed' and extra->>'how' = 'mama' and end_at is null order by at desc limit 1;
  cur := rf.extra->'seg'->-1->>'s';
  select case extra->'seg'->-1->>'s' when 'E' then 'D' when 'D' then 'E' end into nxs
    from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'feed' and extra->>'how' = 'mama' order by at desc limit 1;

  if ac = 'mama' then ac := case when rf.id is null then 'comecar' else 'parar' end; end if;
  if ac = 'lado' and rf.id is null then ac := 'comecar'; end if;
  if ac = 'comecar' and rf.id is not null then
    if sd is not null and sd is distinct from cur then ac := 'lado';
    else msg := 'Já está a mamar na ' || case cur when 'E' then 'esquerda' else 'direita' end || '.'; ac := 'estado'; end if;
  end if;

  if ac = 'comecar' then
    sd := coalesce(sd, nxs, 'E');
    select * into x from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'sleep' and end_at is null order by at desc limit 1;
    if x.id is not null then
      ch := ch || jsonb_build_array(jsonb_build_object('id', x.id, 'row', jsonb_build_object('at', x.at, 'end_at', x.end_at, 'extra', x.extra)));
      update public.items set end_at = greatest(x.at + interval '30 seconds', t) where id = x.id;
    end if;
    nid := public.bb_rid();
    insert into public.items (id, household_id, created_by, kind, title, at, alerts, extra)
    values (nid, h, uid, 'baby', 'Mama', t, '{}', jsonb_build_object('t', 'feed', 'how', 'mama', 'seg', jsonb_build_array(jsonb_build_object('s', sd, 'a', public.bb_iso(t)))));
    ch := ch || jsonb_build_array(jsonb_build_object('id', nid, 'row', null));
    msg := 'Mamada a começar na ' || case sd when 'E' then 'esquerda' else 'direita' end || case when x.id is not null then ' · sono terminado' else '' end;
    perform public.bb_feed_rem(h, uid);

  elsif ac = 'lado' then
    sd := coalesce(sd, case cur when 'E' then 'D' else 'E' end);
    if sd = cur then msg := 'Já está na ' || case cur when 'E' then 'esquerda' else 'direita' end || '.';
    else
      ex := rf.extra; pz := coalesce(ex->'pz', '[]'::jsonb); k := jsonb_array_length(pz);
      if k > 0 and (pz->(k - 1)->>'b') is null then ex := jsonb_set(ex, '{pz}', jsonb_set(pz, array[(k - 1)::text, 'b'], to_jsonb(public.bb_iso(t)))); end if;
      ex := jsonb_set(ex, '{seg}', coalesce(ex->'seg', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('s', sd, 'a', public.bb_iso(t))));
      ch := ch || jsonb_build_array(jsonb_build_object('id', rf.id, 'row', jsonb_build_object('at', rf.at, 'end_at', rf.end_at, 'extra', rf.extra)));
      update public.items set extra = ex where id = rf.id;
      msg := 'Trocou para a ' || case sd when 'E' then 'esquerda' else 'direita' end;
    end if;

  elsif ac = 'pausa' then
    if rf.id is null then msg := 'Não há mamada a decorrer.';
    else
      ex := rf.extra; pz := coalesce(ex->'pz', '[]'::jsonb); k := jsonb_array_length(pz);
      if k > 0 and (pz->(k - 1)->>'b') is null then
        ex := jsonb_set(ex, '{pz}', jsonb_set(pz, array[(k - 1)::text, 'b'], to_jsonb(public.bb_iso(t)))); msg := 'A mamada continua';
      else ex := jsonb_set(ex, '{pz}', pz || jsonb_build_array(jsonb_build_object('a', public.bb_iso(t), 'b', null))); msg := 'Mamada em pausa'; end if;
      ch := ch || jsonb_build_array(jsonb_build_object('id', rf.id, 'row', jsonb_build_object('at', rf.at, 'end_at', rf.end_at, 'extra', rf.extra)));
      update public.items set extra = ex where id = rf.id;
    end if;

  elsif ac = 'parar' then
    if rf.id is null then msg := 'Não há mamada a decorrer.';
    else
      ex := rf.extra; pz := coalesce(ex->'pz', '[]'::jsonb); k := jsonb_array_length(pz);
      if k > 0 and (pz->(k - 1)->>'b') is null then ex := jsonb_set(ex, '{pz}', jsonb_set(pz, array[(k - 1)::text, 'b'], to_jsonb(public.bb_iso(t)))); end if;
      fim := greatest(rf.at + interval '30 seconds', t);
      ch := ch || jsonb_build_array(jsonb_build_object('id', rf.id, 'row', jsonb_build_object('at', rf.at, 'end_at', rf.end_at, 'extra', rf.extra)));
      update public.items set extra = ex, end_at = fim where id = rf.id;
      du := public.bb_secs(ex, fim);
      msg := 'Mamada de ' || public.bb_dur((du->>'E')::numeric + (du->>'D')::numeric)
        || case when (du->>'E')::numeric >= 30 and (du->>'D')::numeric >= 30 then ' (esq. ' || public.bb_dur((du->>'E')::numeric) || ', dir. ' || public.bb_dur((du->>'D')::numeric) || ')' else '' end;
    end if;

  elsif ac in ('xixi', 'coco', 'ambos') then
    nid := public.bb_rid();
    insert into public.items (id, household_id, created_by, kind, title, at, alerts, extra)
    values (nid, h, uid, 'baby', 'Fralda', t, '{}', jsonb_build_object('t', 'diaper', 'd', ac));
    ch := ch || jsonb_build_array(jsonb_build_object('id', nid, 'row', null));
    msg := case ac when 'xixi' then 'Xixi' when 'coco' then 'Cocó' else 'Xixi e cocó' end || ' às ' || to_char(t at time zone tz, 'HH24:MI');

  elsif ac = 'desfazer' then
    select * into un from public.bb_undo where user_id = uid;
    if un.user_id is null or un.at < t - interval '30 minutes' then msg := 'Não há nada para desfazer.';
    else
      for el in select * from jsonb_array_elements(un.ch) loop
        if jsonb_typeof(el->'row') = 'object' then
          update public.items set at = (el->'row'->>'at')::timestamptz, end_at = (el->'row'->>'end_at')::timestamptz, extra = el->'row'->'extra'
          where id = el->>'id' and household_id = h;
        else delete from public.items where id = el->>'id' and household_id = h; end if;
      end loop;
      delete from public.bb_undo where user_id = uid;
      perform public.bb_feed_rem(h, uid);
      msg := 'Desfeito: ' || lower(left(un.msg, 1)) || substr(un.msg, 2);
    end if;

  elsif ac <> 'estado' then msg := 'Não conheço a ação «' || ac || '».';
  end if;

  if jsonb_array_length(ch) > 0 then
    insert into public.bb_undo (user_id, ch, msg, at) values (uid, ch, coalesce(msg, ''), t)
    on conflict (user_id) do update set ch = excluded.ch, msg = excluded.msg, at = excluded.at;
  end if;

  -- estado atual
  select * into rf from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'feed' and extra->>'how' = 'mama' and end_at is null order by at desc limit 1;
  if rf.id is not null then
    cur := rf.extra->'seg'->-1->>'s'; du := public.bb_secs(rf.extra, t);
    tot := (du->>'E')::numeric + (du->>'D')::numeric; sid := coalesce((du->>cur)::numeric, 0);
    pz := coalesce(rf.extra->'pz', '[]'::jsonb); k := jsonb_array_length(pz);
    mama := jsonb_build_object('inicio', public.bb_ms(rf.at), 'lado', cur, 'e', du->'E', 'd', du->'D', 'total', tot,
      'pausa', k > 0 and (pz->(k - 1)->>'b') is null, 'base', public.bb_ms(t) - (tot * 1000)::bigint, 'base_lado', public.bb_ms(t) - (sid * 1000)::bigint,
      'copo', rf.extra->'cup');
  end if;
  select * into lf from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'feed' and at is not null and end_at is not null order by at desc limit 1;
  if lf.id is not null then
    ult := jsonb_build_object('inicio', public.bb_ms(lf.at), 'fim', public.bb_ms(lf.end_at), 'tipo', coalesce(lf.extra->>'how', 'mama'), 'ml', lf.extra->'ml',
      'lados', (select string_agg(e->>'s', '→' order by o) from jsonb_array_elements(coalesce(lf.extra->'seg', '[]'::jsonb)) with ordinality q(e, o)));
  end if;
  select case extra->'seg'->-1->>'s' when 'E' then 'D' when 'D' then 'E' end into nxs
    from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'feed' and extra->>'how' = 'mama' order by at desc limit 1;
  select * into ld from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'diaper' order by at desc limit 1;
  select * into sl from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'sleep' and end_at is null order by at desc limit 1;
  select * into un from public.bb_undo where user_id = uid and at > t - interval '30 minutes';
  nx := public.bb_feed_next(h);
  d0 := date_trunc('day', t at time zone tz) at time zone tz;

  return jsonb_build_object(
    'ok', true, 'msg', msg, 'nome', pr.title, 'fem', pr.extra->>'sex' = 'f', 'quem', me.name, 'agora', public.bb_ms(t),
    'mama', mama, 'ultima', ult, 'proxima', public.bb_ms(nx), 'proximo_lado', nxs,
    'fralda', case when ld.id is null then null else jsonb_build_object('at', public.bb_ms(ld.at), 'd', ld.extra->>'d') end,
    'xixi', (select public.bb_ms(max(at)) from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'diaper' and extra->>'d' in ('xixi', 'ambos')),
    'coco', (select public.bb_ms(max(at)) from public.items where household_id = h and kind = 'baby' and extra->>'t' = 'diaper' and extra->>'d' in ('coco', 'ambos')),
    'sono', case when sl.id is null then null else jsonb_build_object('inicio', public.bb_ms(sl.at)) end,
    'hoje', (select jsonb_build_object(
        'mamadas', count(*) filter (where extra->>'t' = 'feed'),
        'fraldas', count(*) filter (where extra->>'t' = 'diaper'),
        'xixi', count(*) filter (where extra->>'t' = 'diaper' and extra->>'d' in ('xixi', 'ambos')),
        'coco', count(*) filter (where extra->>'t' = 'diaper' and extra->>'d' in ('coco', 'ambos')))
      from public.items where household_id = h and kind = 'baby' and at >= d0),
    'desfazer', case when un.user_id is null then null else un.msg end
  );
end $$;

revoke all on function public.bb_widget(uuid, text, text) from public;
grant execute on function public.bb_widget(uuid, text, text) to anon, authenticated;
revoke all on function public.bb_rid() from public, anon, authenticated;
revoke all on function public.bb_feed_rem(uuid, uuid) from public, anon, authenticated;
revoke all on function public.bb_feed_next(uuid) from public, anon, authenticated;
revoke all on function public.bb_secs(jsonb, timestamptz) from public, anon, authenticated;
