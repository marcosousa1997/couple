-- Couple 4.5: convites por link, criar casa a partir da app e despensa.
-- Corre tudo de uma vez no SQL Editor do projeto do Couple.

create table if not exists public.invites (
  code         text primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  created_by   uuid not null references auth.users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '7 days',
  used_by      uuid references auth.users(id) on delete set null,
  used_at      timestamptz
);
alter table public.invites enable row level security;
-- ninguém lê a tabela diretamente: tudo passa pelas funções abaixo
revoke all on public.invites from anon, authenticated;
grant all on public.invites to service_role;

-- Criar um convite para a minha casa (devolve o código)
create or replace function public.create_invite() returns text
language plpgsql security definer set search_path = '' as $$
declare h uuid := public.my_household(); c text;
begin
  if h is null then raise exception 'sem casa'; end if;
  -- reaproveita um convite ainda válido
  select code into c from public.invites where household_id = h and used_by is null and expires_at > now() + interval '1 day' order by created_at desc limit 1;
  if c is not null then return c; end if;
  c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.invites (code, household_id, created_by) values (c, h, auth.uid());
  return c;
end $$;

-- Ver de quem é um convite (antes de criar conta; não revela mais nada)
create or replace function public.invite_info(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('from', m.name, 'house', hh.name, 'ok', i.used_by is null and i.expires_at > now())
  from public.invites i join public.households hh on hh.id = i.household_id
  left join public.members m on m.user_id = i.created_by
  where i.code = upper(trim(p_code))
$$;

-- Aceitar um convite: junta a minha conta à casa de quem convidou
create or replace function public.accept_invite(p_code text, p_name text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare i public.invites; n int;
begin
  if auth.uid() is null then raise exception 'sem sessão'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then raise exception 'já tens casa'; end if;
  select * into i from public.invites where code = upper(trim(p_code)) for update;
  if i.code is null then raise exception 'convite não existe'; end if;
  if i.used_by is not null or i.expires_at < now() then raise exception 'convite já usado ou expirado'; end if;
  select count(*) into n from public.members where household_id = i.household_id;
  if n >= 6 then raise exception 'casa cheia'; end if;
  insert into public.members (user_id, household_id, name, color)
    values (auth.uid(), i.household_id, coalesce(nullif(trim(p_name), ''), split_part((select email from auth.users where id = auth.uid()), '@', 1)), '#b8492c');
  update public.invites set used_by = auth.uid(), used_at = now() where code = i.code;
  return i.household_id;
end $$;

-- Criar uma casa nova (para quem começa sem convite)
create or replace function public.create_household(p_name text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'sem sessão'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then raise exception 'já tens casa'; end if;
  insert into public.households (name) values ('Casa') returning id into h;
  insert into public.members (user_id, household_id, name)
    values (auth.uid(), h, coalesce(nullif(trim(p_name), ''), split_part((select email from auth.users where id = auth.uid()), '@', 1)));
  return h;
end $$;

revoke all on function public.create_invite() from public, anon;
revoke all on function public.accept_invite(text, text) from public, anon;
revoke all on function public.create_household(text) from public, anon;
revoke all on function public.invite_info(text) from public;
grant execute on function public.create_invite() to authenticated;
grant execute on function public.accept_invite(text, text) to authenticated;
grant execute on function public.create_household(text) to authenticated;
grant execute on function public.invite_info(text) to anon, authenticated;

-- Despensa: novo tipo de item 'pantry' (o que há em casa)
alter table public.items drop constraint if exists items_kind_check;
alter table public.items add constraint items_kind_check check (kind in ('event','task','reminder','shop','list','pantry'));
