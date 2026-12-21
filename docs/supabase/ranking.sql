-- Ranking global do Bééé-Bonk (v2: por conta VibeJam). Projeto Supabase DEDICADO, não misturar com outros.
-- Cópia da migration "bonk_ranking_por_conta". Segurança: RLS ligado sem políticas; escrita só pela
-- service_role (Edge Function bonk-ranking, que valida o token VibeJam); leitura do top é pública.
-- LGPD: guarda handle público do VibeJam, nome do perfil (sanitizado) e pontuação. Sem IP.
create table public.bonk_sessoes (
  id uuid primary key default gen_random_uuid(),
  handle text not null,
  inicio timestamptz not null default now(),
  usada boolean not null default false
);
create index bonk_sessoes_handle_idx on public.bonk_sessoes (handle, inicio);

create table public.bonk_ranking (
  handle text primary key check (char_length(handle) between 1 and 64),
  nome text not null check (char_length(nome) between 1 and 14),
  pontos integer not null check (pontos between 0 and 1000000),
  salvos integer not null check (salvos >= 0),
  bonks integer not null check (bonks >= 0),
  tempo integer not null check (tempo between 0 and 7200),
  territorio smallint not null check (territorio between 0 and 2),
  dificuldade text not null check (dificuldade in ('normal', 'dificil')),
  atualizado_em timestamptz not null default now(),
  banido boolean not null default false -- para banir uma conta: update public.bonk_ranking set banido = true where handle = 'vibejam:fulano';
);
create index bonk_ranking_pontos_idx on public.bonk_ranking (pontos desc, tempo asc) where not banido;
alter table public.bonk_sessoes enable row level security;
alter table public.bonk_ranking enable row level security;
revoke all on public.bonk_sessoes, public.bonk_ranking from anon, authenticated, public;

-- bonk_iniciar_partida(p_handle): limita 20 partidas/10 min por conta e abre a sessão no servidor.
-- bonk_enviar_pontuacao(p_handle, p_sessao, p_nome, ...): valida sessão (única, da mesma conta), tempo <= tempo real + 5 s,
--   limites de ovelhas/bonks por segundo, sanitiza o nome, calcula pontos = salvos*10 + bonks*5 + tempo e só
--   substitui a linha da conta se a pontuação for MAIOR.
-- bonk_ranking_top(p_limite): top público (até 50), ignora banidos.
-- O corpo completo das 3 funções está na migration aplicada (list_migrations) e em docs/development-log.md.

-- v3 (migration "bonk_pontuacao_v3"): colunas abates, pontos_abate, douradas, fileira, vidas_compradas e nova assinatura de
-- bonk_enviar_pontuacao(..., p_abates, p_pontos_abate, p_douradas, p_fileira, p_vidas). O servidor valida a plausibilidade
-- (abates <= 4 x bonks; pontos_abate <= 25 x bonks + 150 x abates + 3000; douradas <= min(salvos, 24)) e recalcula:
--   base = salvos*10 + pontos_abate + douradas*100 + tempo
--   mult = 1 + nota(fileira: S>=22 +0,20 | A>=17 +0,15 | B>=12 +0,10 | C>=8 +0,05) + max(0, 0,30 - 0,10 x vidas_compradas)
--   pontos = floor(base x mult)        -- mesmas regras de src/config.js (PONTOS)

-- v4 (migration "bonk_pontuacao_v4_risco_corrida"): colunas risco e corridas; assinatura com p_risco e p_corridas.
--   mult = 1 + nota + vidas + 0,05 x risco + 0,10 x corridas   (risco <= 3 por território; corridas <= 1 por território)
