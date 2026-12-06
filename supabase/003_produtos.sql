-- Produtos de supermercado: catálogo, histórico de preços e localização nas lojas.
-- Corre no Supabase: SQL Editor -> New query -> colar -> Run.
create table if not exists public.products (
  id           bigserial primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  loja         text not null,                 -- 'continente', 'pingo-doce', ...
  ext_id       text not null,                 -- código do produto na loja
  nome         text not null,
  marca        text,
  emb          text,
  imagem       text,
  url          text,
  preco        numeric(8,2),                  -- última leitura
  pvpr         numeric(8,2),
  promo        integer,                       -- % de desconto na última leitura
  unidade      jsonb,                         -- {"preco":0.85,"por":"lt"}
  valido_ate   text,
  online       boolean not null default false,
  lido_em      timestamptz not null default now(),
  unique (household_id, loja, ext_id)
);
create table if not exists public.price_history (
  id         bigserial primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  preco      numeric(8,2) not null,
  pvpr       numeric(8,2),
  promo      integer,
  lido_em    timestamptz not null default now()
);
create index if not exists price_history_p on public.price_history (product_id, lido_em desc);

-- Onde fica cada produto em cada loja: "Corredor 5 – Leite"
create table if not exists public.store_locations (
  id           bigserial primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  loja         text not null,
  product_key  text not null,                 -- 'continente:8504295' ou o nome normalizado do item
  local        text not null check (length(local) between 1 and 80),
  updated_at   timestamptz not null default now(),
  unique (household_id, loja, product_key)
);

-- Item da lista à espera de ser ligado a um produto (o botão "Procurar" marca-o)
alter table public.members add column if not exists pending_item text;
alter table public.members add column if not exists pending_at timestamptz;

alter table public.products        enable row level security;
alter table public.price_history   enable row level security;
alter table public.store_locations enable row level security;
create policy products_sel on public.products for select to authenticated using (household_id = public.my_household());
create policy history_sel  on public.price_history for select to authenticated using (product_id in (select id from public.products where household_id = public.my_household()));
create policy loc_all      on public.store_locations for all to authenticated using (household_id = public.my_household()) with check (household_id = public.my_household());
grant all on public.products, public.price_history, public.store_locations to service_role;
grant all on all sequences in schema public to service_role;

-- A lupa do artigo grava aqui o artigo pendente; sem este grant o PATCH é recusado (403)
grant update (pending_item, pending_at) on public.members to authenticated;

-- Permissões de leitura/escrita para quem tem sessão (as políticas acima só filtram por casa)
grant select on public.products, public.price_history to authenticated;
grant select, insert, update, delete on public.store_locations to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Apagar produtos do catálogo a partir da app
grant delete on public.products to authenticated;
drop policy if exists products_del on public.products;
create policy products_del on public.products for delete to authenticated using (household_id = public.my_household());

-- Categoria editável no catálogo
alter table public.products add column if not exists secao text;
grant update (secao) on public.products to authenticated;
drop policy if exists products_upd_secao on public.products;
create policy products_upd_secao on public.products for update to authenticated using (household_id = public.my_household()) with check (household_id = public.my_household());

-- Subcategoria do Continente (lida do endereço da página)
alter table public.products add column if not exists subcat text;
