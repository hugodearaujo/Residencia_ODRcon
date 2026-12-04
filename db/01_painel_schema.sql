-- Tabelas do painel. Ficam no esquema "painel", separadas das tabelas da ODRCon (esquema public),
-- para ficar claro o que é nosso e o que é deles.
-- Aplicar na réplica local:
--   docker exec -i supabase_db_odrcom-local psql -U postgres -d postgres -v ON_ERROR_STOP=1 < db/01_painel_schema.sql

create schema if not exists painel;

-- Chamados de suporte: o síndico abre, a equipe da ODRCon responde.
create table if not exists painel.chamados (
  id               uuid primary key default gen_random_uuid(),
  condominio_id    uuid not null references public.condominios(id) on delete cascade,
  aberto_por       uuid not null,                       -- auth.users.id do síndico
  assunto          text not null check (length(assunto) between 3 and 140),
  categoria        text not null check (categoria in ('duvida', 'problema', 'regras', 'cadastro', 'outro')),
  status           text not null default 'aberto' check (status in ('aberto', 'em_atendimento', 'resolvido')),
  created_at       timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),  -- última mensagem ou mudança de status
  resolvido_em     timestamptz,
  lido_sindico_em  timestamptz,                         -- última vez que o síndico abriu o chamado
  lido_odrcon_em   timestamptz                          -- última vez que a ODRCon abriu o chamado
);
create index if not exists chamados_condominio_idx on painel.chamados (condominio_id, atualizado_em desc);
create index if not exists chamados_status_idx on painel.chamados (status, atualizado_em desc);

create table if not exists painel.chamado_mensagens (
  id           uuid primary key default gen_random_uuid(),
  chamado_id   uuid not null references painel.chamados(id) on delete cascade,
  autor_id     uuid not null,
  autor_papel  text not null check (autor_papel in ('sindico', 'odrcon')),
  mensagem     text not null check (length(mensagem) between 1 and 4000),
  created_at   timestamptz not null default now()
);
create index if not exists chamado_mensagens_idx on painel.chamado_mensagens (chamado_id, created_at);

-- Última visita de cada usuário a cada área do painel, para marcar o que é novo desde então.
create table if not exists painel.visitas (
  user_id      uuid not null,
  area         text not null check (area in ('sindico', 'odrcon')),
  anterior_em  timestamptz,
  ultima_em    timestamptz not null default now(),
  primary key (user_id, area)
);

-- "Esqueci a senha": um link por pedido, de uso único. Guarda só o hash (SHA-256) do token: quem lê
-- o banco não consegue abrir o link. Usar um link invalida os outros da mesma pessoa.
create table if not exists painel.redefinicoes_senha (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null,                         -- auth.users.id
  area        text not null check (area in ('sindico', 'odrcon')),
  token_hash  text not null unique,
  criado_em   timestamptz not null default now(),
  expira_em   timestamptz not null,
  usado_em    timestamptz,
  ip          text
);
create index if not exists redefinicoes_senha_user_idx on painel.redefinicoes_senha (user_id, criado_em desc);
