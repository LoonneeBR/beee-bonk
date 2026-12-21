// Ranking global (Supabase). O cliente NUNCA escreve nas tabelas. Fluxo:
//  - Escrever: Edge Function `bonk-ranking`, que confere o token VibeJam do jogador no servidor,
//    calcula os pontos e guarda UMA entrada por conta (a maior pontuação prevalece).
//  - Ler: função pública `bonk_ranking_top` (só devolve nome, pontos, ovelhas e tempo).
// A chave "publishable" é pública por desenho; a proteção está nas regras do banco e na função.
const BASE = 'https://fzqhadregdhadayuqnsr.supabase.co';
const CHAVE = 'sb_publishable_tNB4XnZn0LcxOoEUEwZD2w_G9jbsj9A';
const JOGO_VJ = 'vj_5b9fc4cb3bc3'; // mesmo id do <script> do SDK em index.html

/** Token da sessão VibeJam (o SDK o guarda no localStorage; sem login = null). */
function tokenVibeJam() {
  try {
    if (!window.VibeJam?.isLoggedIn?.()) return null;
    return localStorage.getItem('vibejam:' + JOGO_VJ);
  } catch {
    return null;
  }
}

async function chamar(url, corpo, cabecalhos = {}, ms = 6000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { apikey: CHAVE, 'Content-Type': 'application/json', ...cabecalhos },
      body: JSON.stringify(corpo ?? {}),
      signal: ctl.signal,
    });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

const funcao = (corpo) => {
  const token = tokenVibeJam();
  if (!token) return Promise.resolve(null);
  return chamar(`${BASE}/functions/v1/bonk-ranking`, corpo, { 'x-vj-token': token }).catch(() => null);
};

/** Há login VibeJam (condição para entrar no ranking global)? */
export const logadoNoVibeJam = () => !!tokenVibeJam();

/** Abre a partida no servidor. Devolve o id da sessão ou null (sem login/offline). */
export const iniciarPartidaOnline = async () => (await funcao({ acao: 'iniciar' }))?.sessao ?? null;

/** Envia o resultado; o servidor recalcula os pontos. Retorna { ok, pontos, novoRecorde } ou null. */
export const enviarPontuacao = (sessao, r) =>
  funcao({
    acao: 'enviar', sessao, salvos: r.salvos, bonks: r.bonks, tempo: Math.floor(r.tempo),
    territorio: r.territorio, dificuldade: r.dificuldade,
    abates: r.abates, pontosAbate: r.pontosAbate, douradas: r.douradas, fileira: r.fileira, vidas: r.vidas, risco: r.risco, corridas: r.corridas,
  });

/** Top global [{ nome, pontos, salvos, tempo }] ou null se estiver offline. */
export const rankingGlobal = (limite = 20) =>
  chamar(`${BASE}/rest/v1/rpc/bonk_ranking_top`, { p_limite: limite }, { Authorization: `Bearer ${CHAVE}` }).catch(() => null);
