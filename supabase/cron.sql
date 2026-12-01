-- Couple: verifica a cada minuto se há notificações para enviar.
-- Corre depois de publicares a função "couple".
create extension if not exists pg_cron;
create extension if not exists pg_net;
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
