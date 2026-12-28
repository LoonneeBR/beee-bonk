// Regras puras (sem DOM nem Three.js), para poderem ser testadas com node --test.
import { CURRAL, MELHORIAS, CAMPANHA, PONTOS, COMBO_VISUAL } from './config.js';

/** Altura do terreno em (x,z); null significa água. */
export function alturaEm(mapa, x, z) {
  const c = mapa[Math.floor(z)]?.[Math.floor(x)];
  return c === '1' ? 0 : c === '2' ? 1 : null;
}

/** Ponto a `dist` unidades atrás na trilha do líder (trilha[0] é o mais recente). */
export function pontoNaTrilha(trilha, dist) {
  for (let i = 1; i < trilha.length; i++) {
    const a = trilha[i - 1], b = trilha[i];
    const trecho = Math.hypot(b.x - a.x, b.z - a.z);
    if (dist <= trecho) {
      const t = trecho ? dist / trecho : 0;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
    }
    dist -= trecho;
  }
  return trilha[trilha.length - 1];
}

/** Rebanho maior = pancada mais forte (teto para não quebrar o jogo). */
export const forcaDoBonk = (rebanho) => 1 + Math.min(rebanho, 20) * 0.08;

/** Metas de curral crescem a cada melhoria. */
export const proximaMeta = (metaAtual, nivel) => metaAtual + 4 + nivel * 2;

export const dentro = (r, x, z) => x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d;

/** Curva de dificuldade em função do tempo de partida (segundos). */
export function ondaEm(t, maximo, extra = {}) {
  const { teto = 0, grandao = 0, arqueiros = 0, risco = 0 } = extra; // bônus do território; risco = níveis ativados na Arquearia
  const r = CAMPANHA.risco, ritmo = 1 - r.intervalo * risco, mais = risco * r.teto;
  return {
    intervalo: Math.max(1.4 * ritmo, (4.5 - t / 40) * ritmo),
    teto: Math.min(maximo + teto + mais, 3 + Math.floor(t / 14) + teto + mais),
    porOnda: (t < 75 ? 1 : t < 180 ? 2 : 3) + Math.floor(risco / 3),
    maxArqueiros: t < 15 ? 0 : Math.min(6 + arqueiros + Math.floor(risco * r.arqueiros), 1 + Math.floor((t - 15) / 40) + arqueiros + Math.floor(risco * r.arqueiros)),
    chanceGrandao: (t < 60 ? 0 : Math.min(0.4, 0.15 + (t - 60) / 600)) + grandao + risco * r.grandao,
  };
}

/** Preço da próxima expansão (n = quantas já foram compradas); Infinity quando acabaram. */
export function custoExpansao(n, territorio = 0) {
  const base = CAMPANHA.custoExpansao[n];
  return base === undefined ? Infinity : Math.round(base * (1 + CAMPANHA.encarecePorTerritorio * territorio));
}

/** Nível de coleta (melhorias ganhas) exigido para comprar a expansão n; não basta ter ouro. */
export const nivelExigido = (n, territorio = 0) => (CAMPANHA.nivelExpansao[n] ?? 99) + territorio * 2;

/**
 * Sorteia que construção nasce em cada região: 1 mosteiro (bênção do monge), 1 quartel (ovelha-bomba), 1 comerciante, 1 arquearia (risco) e o resto torres de arqueiro.
 * `acaso` (0..1) é injetável para teste.
 */
export function sortearConstrucoes(regioes, acaso = Math.random) {
  const base = ['mosteiro', 'quartel', 'comerciante', 'arquearia'];
  const tipos = regioes.map((_, i) => base[i] ?? 'torre');
  for (let i = tipos.length - 1; i > 0; i--) { // Fisher-Yates
    const j = Math.floor(acaso() * (i + 1));
    [tipos[i], tipos[j]] = [tipos[j], tipos[i]];
  }
  return Object.fromEntries(regioes.map((r, i) => [r, tipos[i]]));
}

/** Troca de lugar no sorteio para que `tipo` nasça em `regiao`. */
export function trazerPara(layout, regiao, tipo) {
  const outra = Object.keys(layout).find((r) => layout[r] === tipo);
  return outra ? { ...layout, [outra]: layout[regiao], [regiao]: tipo } : layout;
}

/** Retângulo do curral no nível de melhoria informado. */
export function curralNo(nivel) {
  const lado = Math.min(CURRAL.max, CURRAL.lado + CURRAL.passo * nivel);
  return { x: Math.max(CURRAL.esquerda, CURRAL.cx - lado / 2), z: CURRAL.cz - lado / 2, w: lado, d: lado };
}

/** Nível máximo de uma melhoria até o território atual (0 = primeiro): fatia do total da campanha. */
export const tetoMelhoria = (m, territorio = 0) =>
  Math.round((m.max * Math.min(territorio + 1, CAMPANHA.territorios.length)) / CAMPANHA.territorios.length);

/** Até 3 melhorias que ainda não chegaram ao limite. */

export function sortearMelhorias(niveis, sorte = Math.random, territorio = 0) {
  const livres = MELHORIAS.filter((m) => (niveis[m.id] ?? 0) < tetoMelhoria(m, territorio));
  for (let i = livres.length - 1; i > 0; i--) {
    const j = Math.floor(sorte() * (i + 1));
    [livres[i], livres[j]] = [livres[j], livres[i]];
  }
  return livres.slice(0, 3);
}

/** Nome do ranking: só letras (com acento), números, espaço, ponto, hífen e sublinhado; máx. 14. Remove HTML/scripts. */
export function limparNome(s) {
  const n = String(s ?? '').replace(/[^A-Za-z0-9\u00C0-\u00FF _.-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
  return n || 'Pastor';
}

/** Multiplicador do combo para N acertos seguidos (1 a 5). */
export const comboMult = (n) => (PONTOS.combo.find(([de]) => n >= de) ?? [0, 1])[1];

/** Cor (hex) e força da tremida (0..1) do indicador de combo com `n` acertos seguidos. */
export function comboVisual(n) {
  const { cores, tremeDe, tremeMin, maximo } = COMBO_VISUAL;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const i = cores.findIndex(([de]) => n < de);
  let cor;
  if (i === 0) cor = cores[0][1];
  else if (i < 0) cor = cores.at(-1)[1];
  else {
    const [de, a] = cores[i - 1], [ate, b] = cores[i], k = (n - de) / (ate - de), x = rgb(a), y = rgb(b);
    cor = '#' + x.map((v, j) => Math.round(v + (y[j] - v) * k).toString(16).padStart(2, '0')).join('');
  }
  const tremor = n < tremeDe ? 0 : tremeMin + (1 - tremeMin) * Math.min(1, (n - tremeDe) / (maximo - tremeDe));
  return { cor, tremor };
}

/** Vida crítica: 1 ponto de vida ou menos de 25% do máximo. */
export const vidaCritica = (vidas, max) => vidas > 0 && (vidas <= 1 || vidas / max < 0.25);

/** Nota (S/A/B/C) e bônus pela maior fileira de ovelhas; sem nota = '-'. */
export function notaFileira(fileira) {
  const [letra, , bonus] = PONTOS.notas.find(([, min]) => fileira >= min) ?? ['-', 0, 0];
  return { letra, bonus };
}

/** Bônus por não comprar vida no comerciante (0,30 sem compras; cai 0,10 por compra; nunca negativo). */
export const bonusVidas = (compras) => Math.max(0, Math.round((PONTOS.vidas.bonus - PONTOS.vidas.porCompra * compras) * 100) / 100);

/** Detalhe da pontuação: base, multiplicador final e total (inteiro). */
/**
 * Quanto do território atual já foi cumprido (0 a 1): média de 3 metas —
 * melhorias compradas no comerciante, expansões do mapa e melhorias coletadas entregando ovelhas.
 * O pastor da tela final anda esse trecho entre a torre do território e a seguinte.
 */
export function progressoTerritorio({ loja, lojaMax, expansoes, expansoesMax, niveis, niveisMax }) {
  const parte = (a, b) => (b > 0 ? Math.min(1, Math.max(0, a / b)) : 0);
  return (parte(loja, lojaMax) + parte(expansoes, expansoesMax) + parte(niveis, niveisMax)) / 3;
}

/** Ovelhas salvas descontando as que morreram pelo pastor (nunca abaixo das douradas, que o ranking conta à parte). */
export const ovelhasLiquidas = (e) => Math.max(e.douradas ?? 0, (e.salvos ?? 0) - (e.perdidas ?? 0));

/** Total de entregas (na campanha) para encher o curral do território atual; cai quando se compra no comerciante. */
export function totalOvelhas({ salvos = 0, meta, nivel = 0, niveis = {}, territorio = 0 }) {
  const falta = MELHORIAS.reduce((s, m) => s + Math.max(0, tetoMelhoria(m, territorio) - (niveis[m.id] ?? 0)), 0);
  if (!falta) return salvos;
  let alvo = meta;
  for (let i = 1; i < falta; i++) alvo = proximaMeta(alvo, nivel + i);
  return alvo;
}

export function resumoPontos(e) {
  const nota = notaFileira(e.fileiraMax ?? 0), bonusVida = bonusVidas(e.vidasCompradas ?? 0);
  const base = ovelhasLiquidas(e) * PONTOS.entrega + Math.floor(e.pontosAbate ?? 0) + (e.douradas ?? 0) * PONTOS.dourada + Math.floor((e.tempo ?? 0) - (e.tempoParado ?? 0));
  const bonusRisco = Math.min(e.risco ?? 0, 9) * PONTOS.risco;
  const corridas = e.corridaInvalida ? 0 : Math.min(e.corridasFeitas ?? 0, 3); // corrida abandonada pelo portal anula o bônus
  const mult = Math.round((1 + nota.bonus + bonusVida + bonusRisco + corridas * PONTOS.corrida) * 100) / 100;
  return { base, mult, nota: nota.letra, bonusNota: nota.bonus, bonusVida, bonusRisco, corridas, total: Math.floor(base * mult) };
}
export const pontuar = (e) => resumoPontos(e).total;

/** Insere o resultado no top 10; posicao é -1 quando não entrou. */
export function inserirNoRank(rank, novo, limite = 10) {
  const lista = [...rank, novo].sort((a, b) => b.pontos - a.pontos).slice(0, limite);
  return { lista, posicao: lista.indexOf(novo) };
}

/**
 * Um passo da ativação por permanência. `c` é o estado { chave, t, trava } e é alterado aqui.
 * `alvo` é o círculo { x, z, raio } em que o pastor está (ou null). Só carrega parado; andar dentro do
 * círculo congela; sair zera. Depois de ativar, o mesmo círculo só rearma quando o pastor sair dele.
 */
export function carregarAtivacao(c, { alvo, pastor, parado, dt, tempo }) {
  if (c.trava && Math.hypot(pastor.x - c.trava.x, pastor.z - c.trava.z) > c.trava.raio) c.trava = null;
  const chave = alvo ? `${alvo.x},${alvo.z}` : null;
  if (chave !== c.chave) { c.chave = chave; c.t = 0; }
  if (!alvo || (c.trava && chave === `${c.trava.x},${c.trava.z}`)) return { progresso: 0, ativou: false };
  if (parado) c.t += dt;
  const progresso = Math.min(1, c.t / tempo);
  if (progresso < 1) return { progresso, ativou: false };
  c.t = 0;
  c.trava = { x: alvo.x, z: alvo.z, raio: alvo.raio };
  return { progresso: 1, ativou: true };
}
