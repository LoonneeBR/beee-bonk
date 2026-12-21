-- Ranking global do Bééé-Bonk. Projeto Supabase DEDICADO (não misturar com outros projetos).
-- Cópia da migration "bonk_ranking_global" já aplicada. Para recriar: rode este arquivo num projeto novo.
-- Segurança: RLS ligado sem políticas (acesso direto negado); tudo passa por funções SECURITY DEFINER que
-- validam, sanitizam o nome e CALCULAM os pontos no servidor. Limites: 30 partidas/10 min por origem (hash de IP).
-- Privacidade (LGPD): guarda apenas apelido sanitizado, pontuação e hash do IP (só para limitar abuso; apagado em 24 h).

create table public.bonk_sessoes (
  id uuid primary key default gen_random_uuid(),
  inicio timestamptz not null default now(),
  origem text not null,
  usada boolean not null default false
);
create index bonk_sessoes_origem_idx on public.bonk_sessoes (origem, inicio);

create table public.bonk_ranking (
  id bigint generated always as identity primary key,
  nome text not null check (char_length(nome) between 1 and 14),
  pontos integer not null check (pontos between 0 and 1000000),
  salvos integer not null check (salvos >= 0),
  bonks integer not null check (bonks >= 0),
  tempo integer not null check (tempo between 0 and 7200),
  territorio smallint not null check (territorio between 0 and 2),
  dificuldade text not null check (dificuldade in ('normal', 'dificil')),
  criado_em timestamptz not null default now()
);
create index bonk_ranking_pontos_idx on public.bonk_ranking (pontos desc, tempo asc);

alter table public.bonk_sessoes enable row level security;
alter table public.bonk_ranking enable row level security;
revoke all on public.bonk_sessoes, public.bonk_ranking from anon, authenticated, public;

create function public.bonk_origem() returns text
language sql stable security definer set search_path = ''
as $$
  select encode(sha256(convert_to(
    coalesce(nullif(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1), ''), '?')
    || ':bonk-pepper-9f3a1c', 'utf8')), 'hex');
$$;

create function public.bonk_iniciar_partida() returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_origem text := public.bonk_origem(); v_id uuid;
begin
  delete from public.bonk_sessoes where inicio < now() - interval '1 day';
  if (select count(*) from public.bonk_sessoes where origem = v_origem and inicio > now() - interval '10 minutes') >= 30 then
    raise exception 'limite de partidas atingido' using errcode = 'P0001';
  end if;
  insert into public.bonk_sessoes (origem) values (v_origem) returning id into v_id;
  return v_id;
end;
$$;

create function public.bonk_enviar_pontuacao(
  p_sessao uuid, p_nome text, p_salvos integer, p_bonks integer, p_tempo integer, p_territorio integer, p_dificuldade text
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_sessao public.bonk_sessoes%rowtype; v_nome text; v_decorrido numeric; v_pontos integer;
begin
  select * into v_sessao from public.bonk_sessoes where id = p_sessao for update;
  if not found or v_sessao.usada then raise exception 'partida inválida' using errcode = 'P0001'; end if;
  v_decorrido := extract(epoch from (now() - v_sessao.inicio));
  if p_salvos is null or p_bonks is null or p_tempo is null or p_territorio is null then raise exception 'dados inválidos' using errcode = 'P0001'; end if;
  if p_dificuldade is null or p_dificuldade not in ('normal', 'dificil') then raise exception 'dados inválidos' using errcode = 'P0001'; end if;
  if p_territorio not between 0 and 2 then raise exception 'dados inválidos' using errcode = 'P0001'; end if;
  if p_tempo not between 5 and 7200 then raise exception 'tempo inválido' using errcode = 'P0001'; end if;
  if p_tempo > v_decorrido + 5 then raise exception 'tempo inválido' using errcode = 'P0001'; end if;
  if p_salvos not between 0 and 15 + p_tempo * 1.5 then raise exception 'resultado inválido' using errcode = 'P0001'; end if;
  if p_bonks not between 0 and 15 + p_tempo * 4.5 then raise exception 'resultado inválido' using errcode = 'P0001'; end if;
  v_nome := regexp_replace(coalesce(p_nome, ''), '[^A-Za-z0-9À-ÿ _.-]', '', 'g');
  v_nome := left(btrim(regexp_replace(v_nome, '\s+', ' ', 'g')), 14);
  if v_nome = '' then v_nome := 'Pastor'; end if;
  v_pontos := p_salvos * 10 + p_bonks * 5 + p_tempo;
  update public.bonk_sessoes set usada = true where id = p_sessao;
  insert into public.bonk_ranking (nome, pontos, salvos, bonks, tempo, territorio, dificuldade)
  values (v_nome, v_pontos, p_salvos, p_bonks, p_tempo, p_territorio, p_dificuldade);
  return jsonb_build_object('ok', true, 'pontos', v_pontos, 'nome', v_nome);
end;
$$;

create function public.bonk_ranking_top(p_limite integer default 20)
returns table (posicao bigint, nome text, pontos integer, salvos integer, tempo integer)
language sql stable security definer set search_path = ''
as $$
  select row_number() over (order by t.pontos desc, t.tempo asc), t.nome, t.pontos, t.salvos, t.tempo
  from (select distinct on (lower(r.nome)) r.nome, r.pontos, r.salvos, r.tempo
        from public.bonk_ranking r order by lower(r.nome), r.pontos desc, r.tempo asc) t
  order by t.pontos desc, t.tempo asc
  limit least(greatest(coalesce(p_limite, 20), 1), 50);
$$;

revoke all on function public.bonk_origem() from public, anon, authenticated;
revoke all on function public.bonk_iniciar_partida() from public;
revoke all on function public.bonk_enviar_pontuacao(uuid, text, integer, integer, integer, integer, text) from public;
revoke all on function public.bonk_ranking_top(integer) from public;
grant execute on function public.bonk_iniciar_partida() to anon, authenticated;
grant execute on function public.bonk_enviar_pontuacao(uuid, text, integer, integer, integer, integer, text) to anon, authenticated;
grant execute on function public.bonk_ranking_top(integer) to anon, authenticated;
