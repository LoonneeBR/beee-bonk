// Ranking global (Supabase). O cliente NUNCA escreve direto nas tabelas: só chama 3 funções do servidor
// (iniciar partida, enviar resultado, ler top). O servidor valida tudo, sanitiza o nome e calcula os pontos.
// A chave abaixo é a "publishable" (pública por projeto; a proteção está nas regras do banco, não no segredo da chave).
const URL_BASE = 'https://fzqhadregdhadayuqnsr.supabase.co/rest/v1/rpc/';
const CHAVE = 'sb_publishable_tNB4XnZn0LcxOoEUEwZD2w_G9jbsj9A';

async function rpc(nome, corpo, ms = 6000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(URL_BASE + nome, {
      method: 'POST',
      headers: { apikey: CHAVE, Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo ?? {}),
      signal: ctl.signal,
    });
    if (!r.ok) throw new Error(`rpc ${nome}: ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

/** Abre a partida no servidor (devolve o id da sessão ou null se estiver offline). */
export const iniciarPartidaOnline = () => rpc('bonk_iniciar_partida').catch(() => null);

/** Envia o resultado; o servidor recalcula os pontos. Retorna { ok, pontos, nome } ou null se falhar. */
export const enviarPontuacao = (sessao, r) =>
  rpc('bonk_enviar_pontuacao', {
    p_sessao: sessao, p_nome: r.nome, p_salvos: r.salvos, p_bonks: r.bonks,
    p_tempo: Math.floor(r.tempo), p_territorio: r.territorio, p_dificuldade: r.dificuldade,
  }).catch(() => null);

/** Top global [{ nome, pontos, salvos, tempo }] ou null se estiver offline. */
export const rankingGlobal = (limite = 20) =>
  rpc('bonk_ranking_top', { p_limite: limite }).catch(() => null);
