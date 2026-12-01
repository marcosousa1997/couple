-- Couple: tabelas e regras de segurança.
-- Corre isto uma vez no Supabase: SQL Editor -> New query -> colar -> Run.

-- Casa: um registo para o casal
create table if not exists public.households (
  id         uuid primary key default gen_random_uuid(),
  name       text not null default 'Casa',
  created_at timestamptz not null default now()
);

-- Membros: cada utilizador pertence a uma casa
create table if not exists public.members (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  name         text not null default '',
  color        text not null default '#3b6fb6',
  cal_token    uuid not null default gen_random_uuid() unique,   -- link secreto do calendário do iPhone
  created_at   timestamptz not null default now()
);

-- Casa do utilizador com sessão iniciada (usada nas regras de segurança)
create or replace function public.my_household() returns uuid
language sql stable security definer set search_path = '' as $$
  select household_id from public.members where user_id = auth.uid()
$$;

-- Tudo o que a app guarda: eventos, tarefas, lembretes e compras
create table if not exists public.items (
  id            text primary key,
  household_id  uuid not null default public.my_household() references public.households(id) on delete cascade,
  created_by    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind          text not null check (kind in ('event','task','reminder','shop')),
  title         text not null check (length(title) between 1 and 200),
  notes         text not null default '',
  private       boolean not null default false,      -- true = só quem criou vê
  assignee      uuid references auth.users(id) on delete set null,  -- null = os dois
  at            timestamptz,                          -- início / prazo / hora do lembrete
  all_day       boolean not null default false,
  end_at        timestamptz,
  location      text not null default '',
  rep           jsonb,                                -- repetição: {"f":"d|w|m|y","n":1,"wd":[1,3]}
  alerts        integer[] not null default '{}',      -- minutos antes
  done_at       timestamptz,
  done_by       uuid references auth.users(id) on delete set null,
  snooze_until  timestamptz,
  next_alert_at timestamptz,                          -- próxima notificação (calculada pela app e pelo servidor)
  nag           integer not null default 0,
  qty           text not null default '',
  section       text not null default '',
  extra         jsonb,                                -- reservado (ex.: produto do Continente)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists items_household on public.items (household_id);
create index if not exists items_next_alert on public.items (next_alert_at) where next_alert_at is not null;

-- Subscrições de notificações (uma por dispositivo)
create table if not exists public.push_subs (
  endpoint   text primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sub        jsonb not null,
  device     text not null default '',
  created_at timestamptz not null default now()
);

-- Chaves internas do servidor (só a função lhes acede)
create table if not exists public.app_secrets (
  k text primary key,
  v text not null
);

-- updated_at automático
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists items_touch on public.items;
create trigger items_touch before update on public.items for each row execute function public.touch_updated_at();

-- Segurança
alter table public.households  enable row level security;
alter table public.members     enable row level security;
alter table public.items       enable row level security;
alter table public.push_subs   enable row level security;
alter table public.app_secrets enable row level security;

drop policy if exists "hh_select" on public.households;
create policy "hh_select" on public.households for select to authenticated using (id = (select public.my_household()));

drop policy if exists "mem_select" on public.members;
drop policy if exists "mem_update" on public.members;
create policy "mem_select" on public.members for select to authenticated using (household_id = (select public.my_household()));
-- cada um pode mudar o nome, a cor e a foto dos dois membros da casa
create policy "mem_update" on public.members for update to authenticated using (household_id = (select public.my_household())) with check (household_id = (select public.my_household()));

-- Itens: os dois veem tudo o que é da casa, exceto o que o outro marcou como privado
drop policy if exists "it_select" on public.items;
drop policy if exists "it_insert" on public.items;
drop policy if exists "it_update" on public.items;
drop policy if exists "it_delete" on public.items;
create policy "it_select" on public.items for select to authenticated
  using (household_id = (select public.my_household()) and (not private or created_by = (select auth.uid())));
create policy "it_insert" on public.items for insert to authenticated
  with check (household_id = (select public.my_household()) and created_by = (select auth.uid()));
create policy "it_update" on public.items for update to authenticated
  using (household_id = (select public.my_household()) and (not private or created_by = (select auth.uid())))
  with check (household_id = (select public.my_household()) and (not private or created_by = (select auth.uid())));
create policy "it_delete" on public.items for delete to authenticated
  using (household_id = (select public.my_household()) and (not private or created_by = (select auth.uid())));

-- Quem cria um item não muda depois
create or replace function public.keep_creator() returns trigger
language plpgsql set search_path = '' as $$
begin new.created_by = old.created_by; new.household_id = old.household_id; return new; end $$;
drop trigger if exists items_keep_creator on public.items;
create trigger items_keep_creator before update on public.items for each row execute function public.keep_creator();

drop policy if exists "push_select" on public.push_subs;
drop policy if exists "push_insert" on public.push_subs;
drop policy if exists "push_update" on public.push_subs;
drop policy if exists "push_delete" on public.push_subs;
create policy "push_select" on public.push_subs for select to authenticated using (user_id = (select auth.uid()));
create policy "push_insert" on public.push_subs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push_update" on public.push_subs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "push_delete" on public.push_subs for delete to authenticated using (user_id = (select auth.uid()));
-- app_secrets: sem regras = ninguém lhe acede pela API

-- Acesso pela API só para utilizadores com sessão iniciada
revoke all on public.households, public.members, public.items, public.push_subs, public.app_secrets from anon;
revoke all on public.app_secrets from authenticated;
grant select on public.households to authenticated;
alter table public.members add column if not exists photo text check (photo is null or length(photo) < 80000);   -- foto pequena (JPEG em base64)
grant select, update (name, color, photo) on public.members to authenticated;
grant select, insert, update, delete on public.items to authenticated;
grant select, insert, update, delete on public.push_subs to authenticated;
revoke all on function public.my_household() from anon;
-- a função do servidor (service_role) precisa de acesso a tudo
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Sincronização em tempo real entre os dois telemóveis
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'items') then
    alter publication supabase_realtime add table public.items;
  end if;
end $$;

-- Liga os dois utilizadores à mesma casa. Usa depois de criares as duas contas:
--   select public.setup_couple('o-teu@email', 'Marco', 'email-da-ines@email', 'Inês');
create or replace function public.setup_couple(email1 text, name1 text, email2 text, name2 text) returns text
language plpgsql security definer set search_path = '' as $$
declare u1 uuid; u2 uuid; hid uuid;
begin
  select id into u1 from auth.users where lower(email) = lower(email1);
  select id into u2 from auth.users where lower(email) = lower(email2);
  if u1 is null then raise exception 'Não encontrei o utilizador %', email1; end if;
  if u2 is null then raise exception 'Não encontrei o utilizador %', email2; end if;
  select household_id into hid from public.members where user_id in (u1, u2) limit 1;
  if hid is null then insert into public.households (name) values ('Casa') returning id into hid; end if;
  insert into public.members (user_id, household_id, name, color) values (u1, hid, name1, '#3b6fb6')
    on conflict (user_id) do update set household_id = excluded.household_id, name = excluded.name;
  insert into public.members (user_id, household_id, name, color) values (u2, hid, name2, '#c0567a')
    on conflict (user_id) do update set household_id = excluded.household_id, name = excluded.name;
  return 'Pronto: ' || name1 || ' e ' || name2 || ' estão na mesma casa.';
end $$;
revoke all on function public.setup_couple(text, text, text, text) from public, anon, authenticated;

-- Avisos imediatos ("Marco deu-te uma tarefa"): a app marca extra.ping e o servidor envia no minuto seguinte
create table if not exists public.notify_queue (
  id         bigserial primary key,
  item_id    text not null,
  to_user    uuid not null references auth.users(id) on delete cascade,
  from_user  uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.notify_queue enable row level security;
revoke all on public.notify_queue from anon, authenticated;

create or replace function public.queue_ping() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor uuid := coalesce(auth.uid(), new.created_by);
begin
  if new.private or new.extra is null or new.extra->>'ping' is null then return new; end if;
  if tg_op = 'UPDATE' and (old.extra->>'ping') is not distinct from (new.extra->>'ping') then return new; end if;
  insert into public.notify_queue (item_id, to_user, from_user)
    select new.id, m.user_id, actor from public.members m
    where m.household_id = new.household_id and m.user_id <> actor
      and (new.assignee is null or new.assignee = m.user_id);
  return new;
end $$;
drop trigger if exists items_ping on public.items;
create trigger items_ping after insert or update on public.items for each row execute function public.queue_ping();

grant all on public.notify_queue to service_role;
grant all on all sequences in schema public to service_role;

-- Atualização 2
alter table public.members add column if not exists prefs jsonb not null default '{}'::jsonb;   -- {"sum":true,"sumAt":"08:00"}
alter table public.members add column if not exists summary_sent date;
alter table public.members add column if not exists siri_token uuid not null default gen_random_uuid();
create unique index if not exists members_siri_token on public.members (siri_token);
grant select, update (name, color, photo, prefs) on public.members to authenticated;

-- novo tipo de item: listas modelo das compras
alter table public.items drop constraint if exists items_kind_check;
alter table public.items add constraint items_kind_check check (kind in ('event','task','reminder','shop','list'));

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

