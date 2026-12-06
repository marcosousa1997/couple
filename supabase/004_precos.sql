-- Couple 4.2: vigilância de preços, histórico das compras e aviso diário.
-- Corre tudo de uma vez no SQL Editor do projeto do Couple, depois de publicares a função "couple".

-- 1) Histórico das compras (uma linha cada vez que limpam o carrinho)
create table if not exists public.trips (
  id           text primary key,
  household_id uuid not null default public.my_household() references public.households(id) on delete cascade,
  at           timestamptz not null default now(),
  by_user      uuid default auth.uid(),
  total        numeric(10,2),
  saved        numeric(10,2),
  n            integer,
  items        jsonb
);
create index if not exists trips_hh on public.trips (household_id, at desc);
alter table public.trips enable row level security;
drop policy if exists trips_sel on public.trips;
drop policy if exists trips_ins on public.trips;
drop policy if exists trips_del on public.trips;
create policy trips_sel on public.trips for select to authenticated using (household_id = public.my_household());
create policy trips_ins on public.trips for insert to authenticated with check (household_id = public.my_household());
create policy trips_del on public.trips for delete to authenticated using (household_id = public.my_household());
grant select, insert, delete on public.trips to authenticated;
grant all on public.trips to service_role;

-- 2) Estado do aviso diário (só o servidor mexe)
create table if not exists public.list_watch (
  household_id   uuid primary key references public.households(id) on delete cascade,
  day            text,
  notified_total numeric(10,2),
  promos         jsonb default '[]'::jsonb
);
alter table public.list_watch enable row level security;
grant all on public.list_watch to service_role;
grant all on public.products, public.price_history, public.items, public.members, public.push_subs to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 3) Agendamento: entre as 5h e as 9h50 (UTC), de 10 em 10 minutos, lê os preços em atraso; o aviso sai depois das 8h30
select cron.unschedule('couple-precos') where exists (select 1 from cron.job where jobname = 'couple-precos');
select cron.schedule('couple-precos', '*/10 5-9 * * *', $$
  select net.http_post(
    url := 'https://zvslipelruclvtfjwjqa.supabase.co/functions/v1/couple?precos=1',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 150000)
$$);
