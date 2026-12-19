-- 5.9.0: o widget grande do iPhone mostra «A seguir» (medicamentos, consultas e prazos).
-- A app calcula a lista e guarda-a no perfil da bebé (extra.wseg); aqui só a devolvemos ao widget.
do $$
declare d text;
begin
  select pg_get_functiondef('public.bb_widget(uuid,text,text)'::regprocedure) into d;
  if position('''seguir''' in d) > 0 then return; end if;
  if position('''desfazer'', case when un.user_id is null then null else un.msg end' in d) = 0 then
    raise exception 'bb_widget: não encontrei o sítio para juntar «seguir»';
  end if;
  d := replace(d, '''desfazer'', case when un.user_id is null then null else un.msg end',
                  '''desfazer'', case when un.user_id is null then null else un.msg end, ''seguir'', coalesce(pr.extra->''wseg'', ''[]''::jsonb)');
  execute d;
end $$;
revoke all on function public.bb_widget(uuid, text, text) from public;
grant execute on function public.bb_widget(uuid, text, text) to anon, authenticated;
