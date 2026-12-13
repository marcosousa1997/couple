-- Couple 5.0: separador Bebé. Corre tudo de uma vez no SQL Editor do projeto do Couple.
-- Usa a mesma tabela items (sincronização, tempo real e regras de segurança já existentes):
--   'baby'  = um registo (mamada, fralda, sono, temperatura, medicamento)
--   'babyp' = o perfil do bebé (nome, data de nascimento, medicamentos e stock de fraldas/leite)
alter table public.items drop constraint if exists items_kind_check;
alter table public.items add constraint items_kind_check
  check (kind in ('event','task','reminder','shop','list','pantry','baby','babyp'));

-- Os registos do bebé são consultados por tipo e por hora
create index if not exists items_baby_at on public.items (household_id, at desc) where kind = 'baby';
