import test from 'node:test';
import assert from 'node:assert/strict';
import { alturaEm, pontoNaTrilha, forcaDoBonk, proximaMeta, dentro, ondaEm, curralNo, sortearMelhorias, totalOvelhas, ovelhasLiquidas, pontuar, comboMult, notaFileira, bonusVidas, resumoPontos, inserirNoRank, limparNome, carregarAtivacao } from '../src/logic.js';
import { MAPA, MELHORIAS } from '../src/config.js';

test('altura: água, grama e platô', () => {
  const m = ['.12'];
  assert.equal(alturaEm(m, 0.5, 0.5), null);
  assert.equal(alturaEm(m, 1.5, 0.5), 0);
  assert.equal(alturaEm(m, 2.5, 0.5), 1);
  assert.equal(alturaEm(m, -1, 9), null);
});

test('mapa é retangular, com borda de água e curral em terra plana', () => {
  assert.ok(MAPA.every((l) => l.length === MAPA[0].length));
  assert.ok(!/[12]/.test(MAPA[0] + MAPA.at(-1)));
  const c = curralNo(99); // maior curral possível
  for (let z = c.z; z <= c.z + c.d; z += 0.25)
    for (let x = c.x; x <= c.x + c.w; x += 0.25) assert.equal(alturaEm(MAPA, x, z), 0);
});

test('fila segue a trilha', () => {
  const t = [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }];
  assert.deepEqual(pontoNaTrilha(t, 0.5), { x: 0.5, z: 0 });
  assert.deepEqual(pontoNaTrilha(t, 1.5), { x: 1, z: 0.5 });
  assert.deepEqual(pontoNaTrilha(t, 9), { x: 1, z: 1 });
});

test('força, metas e curral', () => {
  assert.equal(forcaDoBonk(0), 1);
  assert.equal(forcaDoBonk(100), forcaDoBonk(20));
  assert.ok(proximaMeta(4, 1) > 4);
  assert.ok(dentro({ x: 1, z: 1, w: 2, d: 2 }, 2.9, 1));
  assert.ok(!dentro({ x: 1, z: 1, w: 2, d: 2 }, 3, 1));
});

test('dificuldade sobe com o tempo e respeita os limites', () => {
  const inicio = ondaEm(0, 22), fim = ondaEm(10000, 22);
  assert.equal(inicio.maxArqueiros, 0);
  assert.equal(ondaEm(20, 22).maxArqueiros, 1);
  assert.ok(fim.intervalo < inicio.intervalo && fim.intervalo >= 1.4);
  assert.equal(fim.teto, 22);
  assert.ok(fim.porOnda > inicio.porOnda);
  assert.ok(fim.chanceGrandao <= 0.4);
});

test('curral começa pequeno, cresce a cada nível e para no máximo', () => {
  for (let n = 0; n < 8; n++) assert.ok(curralNo(n + 1).w - curralNo(n).w > 0.3);
  assert.equal(curralNo(99).w, 5);
});

test('melhorias respeitam o limite', () => {
  assert.equal(sortearMelhorias({}).length, 3);
  const tudo = Object.fromEntries(MELHORIAS.map((m) => [m.id, m.max]));
  assert.deepEqual(sortearMelhorias(tudo), []);
  assert.deepEqual(sortearMelhorias({ ...tudo, mola: 0 }).map((m) => m.id), ['mola']);
});

test('ranking ordena, limita a 10 e informa a posição', () => {
  assert.equal(pontuar({ salvos: 2, pontosAbate: 15, tempo: 10.9, fileiraMax: 0, vidasCompradas: 3 }), 45);
  const cheio = Array.from({ length: 10 }, (_, i) => ({ pontos: 100 - i }));
  assert.equal(inserirNoRank(cheio, { pontos: 500 }).posicao, 0);
  assert.equal(inserirNoRank(cheio, { pontos: 1 }).posicao, -1);
  assert.equal(inserirNoRank(cheio, { pontos: 1 }).lista.length, 10);
});

// ---- campanha (fase 3 e 4) ----
import { custoExpansao, nivelExigido, tetoMelhoria, sortearConstrucoes, trazerPara } from '../src/logic.js';
import { abrirRegiao, resetarMapa, REGIOES } from '../src/mapa.js';
import { CAMPANHA } from '../src/config.js';

test('8 expansões, cada uma mais cara que a anterior, e depois acabam', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((n) => custoExpansao(n)), CAMPANHA.custoExpansao);
  assert.ok(CAMPANHA.custoExpansao.every((c, i, v) => i === 0 || c > v[i - 1]));
  assert.equal(custoExpansao(8), Infinity);
});

test('abrir uma região vira só água em grama e resetar volta ao início', () => {
  const antes = MAPA.map((l) => l.join(''));
  const r = REGIOES.oeste;
  assert.equal(alturaEm(MAPA, r.x0 + 1, r.z0 + 1), null);
  abrirRegiao('oeste');
  assert.equal(alturaEm(MAPA, r.x0 + 1, r.z0 + 1), 0);
  // o platô da ilha inicial não é sobrescrito
  assert.deepEqual(MAPA.map((l) => l.join('')).join().includes('2'), antes.join().includes('2'));
  resetarMapa();
  assert.deepEqual(MAPA.map((l) => l.join('')), antes);
});

test('as 8 regiões ficam coladas na ilha (sem vãos de água entre elas)', () => {
  for (const id of Object.keys(REGIOES)) abrirRegiao(id);
  const visto = new Set(), fila = [[20, 16]];
  while (fila.length) {
    const [x, z] = fila.pop();
    if (visto.has(x + ',' + z) || alturaEm(MAPA, x, z) === null) continue;
    visto.add(x + ',' + z);
    fila.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
  }
  let terra = 0;
  MAPA.forEach((l, z) => l.forEach((_, x) => { if (alturaEm(MAPA, x, z) !== null) terra++; }));
  assert.equal(visto.size, terra, 'toda a terra é um bloco só');
  resetarMapa();
});

test('sorteio: 1 mosteiro, 1 quartel, 1 comerciante e o resto torres, em lugares variados', () => {
  const regioes = Object.keys(REGIOES);
  assert.equal(regioes.length, 8);
  const vistos = new Set();
  for (let i = 0; i < 60; i++) {
    const l = sortearConstrucoes(regioes);
    const tipos = Object.values(l);
    assert.equal(tipos.filter((x) => x === 'mosteiro').length, 1);
    assert.equal(tipos.filter((x) => x === 'quartel').length, 1);
    assert.equal(tipos.filter((x) => x === 'comerciante').length, 1);
    assert.equal(tipos.filter((x) => x === 'arquearia').length, 1);
    assert.equal(tipos.filter((x) => x === 'torre').length, 4);
    const trocado = trazerPara(l, regioes[0], 'comerciante');
    assert.equal(trocado[regioes[0]], 'comerciante');
    assert.deepEqual(Object.values(trocado).sort(), tipos.slice().sort(), 'a troca não cria nem perde construção');
    vistos.add(Object.keys(l).find((r) => l[r] === 'mosteiro'));
  }
  assert.ok(vistos.size > 3, 'o mosteiro muda de lugar');
});

test('ouro acumulado: expansão fica mais cara a cada território e exige nível de coleta', () => {
  for (let n = 0; n < 8; n++) {
    assert.ok(custoExpansao(n, 1) > custoExpansao(n, 0));
    assert.ok(custoExpansao(n, 2) > custoExpansao(n, 1));
    assert.ok(nivelExigido(n, 1) > nivelExigido(n, 0));
  }
  assert.ok(nivelExigido(7, 0) > nivelExigido(0, 0), 'os últimos terrenos pedem mais nível');
  assert.equal(nivelExigido(8), 99);
});

test('cada território é um pouco mais difícil que o anterior', () => {
  const [a, b, c] = CAMPANHA.territorios;
  assert.ok(a.vel < b.vel && b.vel < c.vel);
  const o = (t) => ondaEm(100, 22, t);
  assert.ok(o(a).teto <= o(b).teto && o(b).teto < o(c).teto);
  assert.ok(o(a).chanceGrandao < o(c).chanceGrandao);
  assert.ok(a.chefeVida < c.chefeVida);
});

test('risco da Arquearia: mais inimigos, mais seguidos', () => {
  const normal = ondaEm(100, 8, {}), risco = ondaEm(100, 8, { risco: 3 });
  assert.ok(risco.teto > normal.teto);
  assert.ok(risco.porOnda > normal.porOnda);
  assert.ok(risco.intervalo < normal.intervalo);
  assert.ok(risco.maxArqueiros >= normal.maxArqueiros);
  assert.ok(risco.chanceGrandao > normal.chanceGrandao);
});

test('multiplicador soma risco e corridas; corrida abandonada anula', () => {
  const e = { salvos: 10, pontosAbate: 0, tempo: 100, fileiraMax: 0, vidasCompradas: 3, risco: 3, corridasFeitas: 2 };
  assert.equal(resumoPontos(e).mult, 1.35);
  assert.equal(resumoPontos({ ...e, corridaInvalida: true }).mult, 1.15);
});

test('nome do ranking: remove HTML/script, limita a 14 e nunca fica vazio', () => {
  assert.equal(limparNome('<img src=x onerror=alert(1)>'), 'img srcx onerr');
  assert.equal(limparNome('<script>alert(1)</script>'), 'scriptalert1sc');
  assert.equal(limparNome('  João  da   Silva  '), 'João da Silva');
  assert.equal(limparNome('a'.repeat(40)).length, 14);
  assert.equal(limparNome('<>"\';{}'), 'Pastor');
  assert.equal(limparNome(null), 'Pastor');
  assert.equal(limparNome('Loonnee_01'), 'Loonnee_01');
});

test('combo: multiplicador sobe com acertos seguidos', () => {
  assert.deepEqual([1, 2, 3, 5, 6, 10, 15, 40].map(comboMult), [1, 1, 2, 2, 3, 4, 5, 5]);
});

test('nota da fileira e bônus de vidas', () => {
  assert.deepEqual([0, 7, 8, 12, 17, 22, 30].map((n) => notaFileira(n).letra), ['-', '-', 'C', 'B', 'A', 'S', 'S']);
  assert.equal(notaFileira(22).bonus, 0.2);
  assert.deepEqual([0, 1, 2, 3, 9].map(bonusVidas), [0.3, 0.2, 0.1, 0, 0]);
});

test('pontuação final = base x (1 + nota + vidas)', () => {
  const r = resumoPontos({ salvos: 10, pontosAbate: 200, douradas: 1, tempo: 100.7, fileiraMax: 22, vidasCompradas: 0 });
  assert.equal(r.base, 100 + 200 + 100 + 100);
  assert.equal(r.mult, 1.5);
  assert.equal(r.total, 750);
  assert.equal(r.nota, 'S');
});

test('progresso do território: média das 3 metas, limitada entre 0 e 1', async () => {
  const { progressoTerritorio } = await import('../src/logic.js');
  const base = { lojaMax: 7, expansoesMax: 8, niveisMax: 20 };
  assert.equal(progressoTerritorio({ ...base, loja: 0, expansoes: 0, niveis: 0 }), 0);
  assert.equal(progressoTerritorio({ ...base, loja: 7, expansoes: 8, niveis: 20 }), 1);
  assert.equal(progressoTerritorio({ ...base, loja: 7, expansoes: 0, niveis: 0 }).toFixed(3), '0.333');
  assert.equal(progressoTerritorio({ ...base, loja: 99, expansoes: 99, niveis: 99 }), 1);
});

test('combo: cor vai do verde (2) ao vermelho (100) e a tremida cresce a partir de 4', async () => {
  const { comboVisual, vidaCritica } = await import('../src/logic.js');
  assert.equal(comboVisual(2).cor, '#35c435');
  assert.equal(comboVisual(50).cor, '#ffd61f');
  assert.equal(comboVisual(70).cor, '#ff8a1a');
  assert.equal(comboVisual(100).cor, '#e8241c');
  assert.equal(comboVisual(300).cor, '#e8241c');
  assert.notEqual(comboVisual(10).cor, '#e8241c');
  assert.equal(comboVisual(3).tremor, 0);
  assert.ok(comboVisual(4).tremor > 0.1 && comboVisual(4).tremor < 0.2);
  assert.ok(comboVisual(40).tremor > comboVisual(10).tremor);
  assert.equal(comboVisual(100).tremor, 1);
  assert.ok(vidaCritica(1, 5) && !vidaCritica(2, 5) && vidaCritica(2, 9) && !vidaCritica(0, 3));
});

test('melhorias são divididas entre os 3 territórios', () => {
  const soma = (i) => MELHORIAS.reduce((s, m) => s + tetoMelhoria(m, i), 0);
  assert.deepEqual([soma(0), soma(1), soma(2)], [12, 22, 34]);
  assert.ok(MELHORIAS.every((m) => tetoMelhoria(m, 0) >= 1 && tetoMelhoria(m, 2) === m.max));
  const cheioNoPrimeiro = Object.fromEntries(MELHORIAS.map((m) => [m.id, tetoMelhoria(m, 0)]));
  assert.deepEqual(sortearMelhorias(cheioNoPrimeiro, Math.random, 0), []);
  assert.equal(sortearMelhorias(cheioNoPrimeiro, Math.random, 1).length, 3); // o portal libera mais níveis
});

test('contador: total de ovelhas para encher o curral do território', () => {
  const inicio = { salvos: 0, meta: 4, nivel: 0, niveis: {}, territorio: 0 };
  assert.equal(totalOvelhas(inicio), 180);
  const comLoja = Object.fromEntries(MELHORIAS.map((m) => [m.id, 1]));
  assert.equal(totalOvelhas({ ...inicio, niveis: comLoja }), 40); // comprar no comerciante baixa o total
  const cheio = Object.fromEntries(MELHORIAS.map((m) => [m.id, tetoMelhoria(m, 0)]));
  assert.equal(totalOvelhas({ ...inicio, salvos: 45, niveis: cheio }), 45);
});

test('ovelha que morre pelo pastor sai da contagem e dos pontos', () => {
  assert.equal(ovelhasLiquidas({ salvos: 10, perdidas: 2 }), 8);
  assert.equal(ovelhasLiquidas({ salvos: 1, perdidas: 5 }), 0);
  assert.equal(ovelhasLiquidas({ salvos: 3, douradas: 2, perdidas: 3 }), 2);
  assert.equal(pontuar({ salvos: 10, vidasCompradas: 3 }) - pontuar({ salvos: 10, perdidas: 2, vidasCompradas: 3 }), 20);
});

test('ativação: carrega só parado, congela andando, zera ao sair e não repete sem sair', () => {
  const c = { chave: null, t: 0, trava: null };
  const alvo = { x: 5, z: 5, raio: 1 };
  const passo = (o) => carregarAtivacao(c, { alvo, pastor: { x: 5, z: 5 }, parado: true, dt: 0.5, tempo: 1, ...o });
  assert.equal(passo().progresso, 0.5);
  assert.equal(passo({ parado: false }).progresso, 0.5);
  passo({ alvo: null, pastor: { x: 9, z: 5 } });
  assert.equal(passo().progresso, 0.5);
  assert.equal(passo().ativou, true);
  assert.equal(passo().ativou, false);
  assert.equal(passo().progresso, 0);
  passo({ alvo: null, pastor: { x: 9, z: 5 } });
  assert.equal(passo().progresso, 0.5);
});

