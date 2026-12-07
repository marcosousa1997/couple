-- Couple 4.3: correções da revisão. Corre tudo de uma vez no SQL Editor do projeto do Couple.

-- 1) O servidor atualiza só o preço do artigo (extra.cnt), sem regravar o resto
create or replace function public.set_item_cnt(p_id text, p_cnt jsonb) returns void
language sql security definer set search_path = '' as $$
  update public.items set extra = jsonb_set(coalesce(extra, '{}'::jsonb), '{cnt}', p_cnt) where id = p_id;
$$;
revoke all on function public.set_item_cnt(text, jsonb) from public, anon, authenticated;
grant execute on function public.set_item_cnt(text, jsonb) to service_role;

-- 2) Gerar links novos (Siri / atalho / calendário) a partir da app
create or replace function public.rotate_token(kind text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid := gen_random_uuid();
begin
  if kind = 'siri' then update public.members set siri_token = t where user_id = auth.uid();
  elsif kind = 'cal' then update public.members set cal_token = t where user_id = auth.uid();
  else raise exception 'tipo desconhecido'; end if;
  return t;
end $$;
revoke all on function public.rotate_token(text) from public, anon;
grant execute on function public.rotate_token(text) to authenticated;

-- 3) Agendador com segredo: escolhe um valor e põe o MESMO em Edge Functions → Secrets → CRON_SECRET
--    (troca 'MUDA-ISTO' abaixo pelo teu valor antes de correr)
select cron.unschedule('couple-notify') where exists (select 1 from cron.job where jobname = 'couple-notify');
select cron.unschedule('couple-precos') where exists (select 1 from cron.job where jobname = 'couple-precos');
select cron.schedule('couple-notify', '* * * * *', $$
  select net.http_post(
    url := 'https://zvslipelruclvtfjwjqa.supabase.co/functions/v1/couple?run=1',
    headers := '{"Content-Type":"application/json","x-cron":"MUDA-ISTO"}'::jsonb,
    body := '{}'::jsonb)
  where exists (select 1 from public.items where next_alert_at <= now() + interval '20 seconds')
     or exists (select 1 from public.notify_queue)
     or exists (select 1 from public.members
                where coalesce((prefs->>'sum')::boolean, true)
                  and (summary_sent is null or summary_sent < (now() at time zone 'Europe/Lisbon')::date)
                  and (now() at time zone 'Europe/Lisbon')::time >= coalesce(nullif(prefs->>'sumAt','')::time, '08:00'))
$$);
select cron.schedule('couple-precos', '*/10 5-9 * * *', $$
  select net.http_post(url := 'https://zvslipelruclvtfjwjqa.supabase.co/functions/v1/couple?precos=1',
    headers := '{"Content-Type":"application/json","x-cron":"MUDA-ISTO"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 150000)
$$);
