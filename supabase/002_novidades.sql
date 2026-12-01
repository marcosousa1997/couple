-- Couple: atualização 2 (Siri, resumo da manhã, listas modelo).
-- Corre isto uma vez no Supabase: SQL Editor -> New query -> colar -> Run.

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

-- o envio automático passa a incluir o resumo da manhã
select cron.unschedule('couple-notify') where exists (select 1 from cron.job where jobname = 'couple-notify');
select cron.schedule('couple-notify', '* * * * *', $$
  select net.http_post(
    url := 'https://zvslipelruclvtfjwjqa.supabase.co/functions/v1/couple?run=1',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb)
  where exists (select 1 from public.items where next_alert_at <= now() + interval '20 seconds')
     or exists (select 1 from public.notify_queue)
     or exists (select 1 from public.members
                where coalesce((prefs->>'sum')::boolean, true)
                  and (summary_sent is null or summary_sent < (now() at time zone 'Europe/Lisbon')::date)
                  and (now() at time zone 'Europe/Lisbon')::time >= coalesce(nullif(prefs->>'sumAt','')::time, '08:00'))
$$);
