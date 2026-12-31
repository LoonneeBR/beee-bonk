import * as THREE from 'three';
import { carregarFolha } from './sprites.js';
import { criarMundo } from './world.js';
import { criarJogo } from './game.js';
import { criarUI } from './ui.js';
import { iniciarEntrada, lerEntrada } from './input.js';
import { ligarAudio, volume, balidoDaCapa } from './audio.js';
import { carregar, salvar } from './storage.js';
import { pontuar, inserirNoRank, limparNome, ovelhasLiquidas } from './logic.js';
import { iniciarPartidaOnline, enviarPontuacao, rankingGlobal, logadoNoVibeJam } from './online.js';
import { criarSobre } from './about.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); // MSAA suaviza as bordas dos planos inclinados
const cena = new THREE.Scene();
cena.background = new THREE.Color(0x47abaf); // cor da água
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
const foco = new THREE.Vector3(20, 0, 17);
let afastamento = 1;

function redimensionar() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  afastamento = Math.min(1.55, Math.max(1, 1.25 / camera.aspect)); // telas em pé: câmera mais longe
}
addEventListener('resize', redimensionar);
redimensionar();

function enquadrar(dt, alvo) {
  foco.lerp(alvo, 1 - Math.exp(-6 * dt));
  const t = rodando ? jogo.tremor : 0; // impacto do chefe (parado no fim de jogo ou na pausa)
  const tx = t * (Math.random() - 0.5), ty = t * (Math.random() - 0.5);
  camera.position.set(foco.x + tx, foco.y + ty + 9.5 * afastamento, foco.z + 11 * afastamento);
  camera.lookAt(foco.x + tx, foco.y + ty + 0.3, foco.z);
}

const ui = criarUI();
const dados = carregar();
let jogo, rodando = false, voltarPara = 'menu', relogio = 0;
let sessaoOnline = null; // id da partida no servidor (ranking global)
let pendente = null, destaque; // resultado aguardando o nome para entrar no ranking
const sobre = criarSobre($('#sobreCanvas'));
const finalCena = criarSobre($('#finalCanvas'), { final: true });
const alvo = new THREE.Vector3();

/** Avança a simulação e desenha. Separado do laço de animação para depuração. */
/** Inimigo sob o clique, medido na tela (os sprites ficam em pé, então um raio no chão erraria). */
function mirar(entrada) {
  if (!entrada.clique) return;
  const r = renderer.domElement.getBoundingClientRect();
  const tela = (x, y, z) => {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  };
  let menor = 1;
  for (const s of jogo.chefe ? [...jogo.saqueadores, jogo.chefe] : jogo.saqueadores) {
    const chefe = s === jogo.chefe, altura = chefe ? 1 : 0.7;
    const c = tela(s.x, s.y + altura, s.z);
    const raio = Math.max(28, Math.abs(tela(s.x + (chefe ? 1.3 : 0.8), s.y + altura, s.z).x - c.x));
    const d = Math.hypot(entrada.clique.x - c.x, entrada.clique.y - c.y) / raio;
    if (d < menor) { menor = d; entrada.alvo = s; }
  }
  if (entrada.alvo) entrada.lancar = true; // no celular, tocar no inimigo também arremessa
}

function quadro(dt, entrada = lerEntrada()) {
  relogio += dt;
  if (rodando) {
    if (!ui.pausado) {
      mirar(entrada);
      if (jogo.passo(dt, entrada)) terminar();
    }
  } else if (ui.tela !== 'over') jogo.passeio(dt); // ovelhas pastando atrás do menu
  const p = jogo.pastor;
  if (rodando || ui.tela === 'over') alvo.set(p.x, p.y * 0.5, p.z);
  else alvo.set(19.5 + Math.sin(relogio * 0.15) * 4, 0, 17 + Math.cos(relogio * 0.11) * 2);
  enquadrar(dt, alvo);
  renderer.render(cena, camera);
}

/** Pontuação e nome do ranking (derrota ou depois da cena final). */
function mostrarPontuacao() {
  const e = jogo.estado;
  e.vitoria = false;
  terminar(true);
}

function emPartida(sim) {
  rodando = sim;
  $('#hud').hidden = !sim;
  ui.avisosDePartida(sim);
  $('#btnPause').hidden = !sim;
  $('#touch').hidden = !sim || !$('#touch').dataset.ativo;
}

function comecar() {
  ligarAudio();
  ui.mostrar(null);
  lerEntrada();
  ui.pausado = false;
  jogo.reiniciar();
  sessaoOnline = null;
  if (!(import.meta.env.DEV && location.search.includes('boss'))) iniciarPartidaOnline().then((id) => { sessaoOnline = typeof id === 'string' ? id : null; });
  emPartida(true);
  ui.avisar('Junte o rebanho!');
}

/** Fim de jogo: vitória mostra a cena final antes da pontuação. */
function terminar(venceu = false) {
  const e = jogo.estado;
  if (e.vitoria && ui.tela !== 'over') {
    emPartida(false);
    ui.mostrar('final');
    return;
  }
  const pontos = pontuar(e);
  const registro = { pontos, salvos: ovelhasLiquidas(e), bonks: e.bonks, abates: e.abates, pontosAbate: Math.floor(e.pontosAbate), douradas: e.douradas, fileira: e.fileiraMax, vidas: e.vidasCompradas, tempo: e.tempo - e.tempoParado, territorio: Math.min(e.territorio, 2), dificuldade: 'normal', risco: e.risco, corridas: e.corridaInvalida ? 0 : e.corridasFeitas };
  const { posicao } = inserirNoRank(dados.rank, { ...registro, nome: '' });
  pendente = posicao >= 0 || sessaoOnline ? registro : null; // pede o nome se entra no top 10 local ou se há ranking global
  $('#nomeBox').hidden = !pendente;
  $('#nomeRank').value = dados.nome || window.VibeJam?.getPlayer?.()?.name || '';
  emPartida(false);
  e.progressoTerr = jogo.progresso(); // posição do pastor entre as torres
  ui.fim(e, pontos, posicao, venceu);
  $('#btnReview').hidden = !window.VibeJam;
}

/** Grava o resultado pendente com o nome digitado (vazio vira "Pastor"). */
async function salvarPontos() {
  if (!pendente) return;
  const nome = limparNome($('#nomeRank').value); // mesma regra do servidor (que sanitiza de novo)
  const enviado = pendente, sessao = sessaoOnline;
  const r = inserirNoRank(dados.rank, { ...pendente, nome });
  Object.assign(dados, { nome, rank: r.lista });
  salvar(dados);
  pendente = null;
  destaque = r.posicao;
  $('#nomeBox').hidden = true;
  $('#nomeOk').hidden = false;
  $('#nomeOk').textContent = '✔ Salvo neste navegador';
  if (sessao) {
    sessaoOnline = null; // a sessão vale para um único envio
    const res = await enviarPontuacao(sessao, { ...enviado, nome });
    $('#nomeOk').textContent = res?.ok
      ? (res.novoRecorde ? '✔ Novo recorde no ranking global!' : '✔ Salvo (seu recorde global é maior)')
      : '✔ Salvo neste navegador (não foi possível enviar ao ranking global)';
  } else {
    $('#nomeOk').textContent = '✔ Salvo neste navegador. Entre com a conta VibeJam para entrar no ranking global.';
  }
}

/** Abre o ranking: tenta o global; sem conexão mostra os recordes deste navegador. */
async function abrirRank(destaqueLocal) {
  ui.preencherRank([], undefined, 'Carregando...');
  abrir('rank');
  const lista = await rankingGlobal(20);
  if (lista) {
    ui.preencherRank(lista);
    $('#rankNota').textContent = 'Ranking global — um resultado por conta VibeJam' + (logadoNoVibeJam() ? '.' : ' (entre com VibeJam para participar).');
  } else {
    ui.preencherRank(dados.rank, destaqueLocal);
    $('#rankNota').textContent = 'Sem conexão: recordes guardados neste navegador.';
  }
}

function pausar() {
  if (!rodando || ui.pausado) return;
  ui.pausado = true;
  ui.mostrar('pause');
}
function continuar() {
  ui.pausado = false;
  ui.mostrar(null);
  lerEntrada(); // descarta teclas apertadas durante a pausa
}
function irAoMenu() {
  emPartida(false);
  ui.pausado = false;
  jogo.reiniciar();
  ui.mostrar('menu');
}
function abrir(tela) {
  voltarPara = ui.tela;
  ui.mostrar(tela);
}

/** Botão usável durante a partida: o segundo dedo (o primeiro está no joystick) não gera "click". */
function aoTocar(botao, acao) {
  let tocado = 0; // se o navegador mandar o "click" depois do toque, não aciona duas vezes
  botao.onclick = () => { if (performance.now() - tocado > 500) acao(); };
  botao.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch' && !e.isPrimary) { tocado = performance.now(); acao(); } });
}

function ligarMenus() {
  const entrar = () => {
    if (ui.tela !== 'capa' || !$('#capaToque').dataset.pronto) return;
    ligarAudio(); // o clique da capa libera o áudio (regra dos navegadores)
    balidoDaCapa();
    if (matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) telaCheia();
    ui.mostrar('menu');
    // atalho de teste, só no localhost: http://localhost:5199/?boss=1 (2 = vermelho, 3 = preto)
    const boss = import.meta.env.DEV && new URLSearchParams(location.search).get('boss');
    if (boss !== false && boss !== null) {
      comecar();
      sessaoOnline = null; // partida de teste nunca vai para o ranking global
      jogo.testarChefe(Math.min(2, Math.max(0, (Number(boss) || 1) - 1)));
    }
  };
  $('#capa').onclick = entrar;
  addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'Space') entrar(); });
  $('#btnStart').onclick = () => ui.mostrar('tutorial'); // 3 cartões, depois OK começa
  $('#btnOk').onclick = comecar;
  $('#btnAgain').onclick = () => { salvarPontos(); comecar(); };
  $('#btnMenu').onclick = () => { salvarPontos(); irAoMenu(); };
  $('#btnSalvarNome').onclick = salvarPontos;
  $('#nomeRank').onkeydown = (e) => { if (e.key === 'Enter') salvarPontos(); };
  $('#btnOverRank').onclick = () => { salvarPontos().then(() => abrirRank(destaque)); };
  $('#btnFinalOk').onclick = mostrarPontuacao;
  $('#btnLojaSair').onclick = () => ui.fecharLoja();
  $('#btnConfirmaSim').onclick = () => ui.responderConfirma(true);
  $('#btnConfirmaNao').onclick = () => ui.responderConfirma(false);
  $('#btnAbout').onclick = () => abrir('about');
  ui.aoMudar = (tela) => {
    if (tela === 'about') sobre.iniciar();
    else sobre.parar();
    if (tela === 'final') finalCena.iniciar();
    else finalCena.parar();
  };
  $('#btnQuit').onclick = irAoMenu;
  $('#btnResume').onclick = continuar;
  aoTocar($('#btnPause'), pausar);

  /* TELA CHEIA: botão ⛶ e entrada automática no 1º toque em aparelhos de toque (precisa de gesto do usuário).
     Não existe no iPhone/Safari: lá o botão fica escondido. */
  const telaCheia = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })
    ?.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  /* ATALHOS DO NAVEGADOR: Ctrl+W/T/N só podem ser capturados em tela cheia (Keyboard Lock, Chrome/Edge);
     com a trava, um toque em Esc pausa o jogo e segurar Esc sai da tela cheia. */
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) navigator.keyboard?.lock?.().catch(() => {});
    else navigator.keyboard?.unlock?.();
  });
  // fora da tela cheia: fechar/recarregar no meio da partida (ex.: Ctrl+W) pausa e pede confirmação
  addEventListener('beforeunload', (e) => {
    if (!rodando) return;
    pausar();
    e.preventDefault();
    e.returnValue = '';
  });
  if (document.fullscreenEnabled) {
    $('#btnTelaCheia').hidden = false;
    aoTocar($('#btnTelaCheia'), telaCheia);
    document.addEventListener('fullscreenchange', () => { $('#btnTelaCheia').textContent = document.fullscreenElement ? '✕' : '⛶'; });
  }
  $('#btnRank').onclick = () => abrirRank();
  $('#btnOptions').onclick = () => abrir('options');
  $('#btnPauseOptions').onclick = () => abrir('options');
  for (const b of document.querySelectorAll('.voltar')) b.onclick = () => ui.mostrar(voltarPara);
  $('#btnReview').onclick = () => window.VibeJam?.openReview();

  const aplicarVolume = () => volume(dados.musica / 100, dados.efeitos / 100);
  for (const [id, chave] of [['#optMusica', 'musica'], ['#optEfeitos', 'efeitos']]) {
    const campo = $(id);
    campo.value = dados[chave];
    campo.oninput = () => {
      dados[chave] = Number(campo.value);
      aplicarVolume();

      salvar(dados);
    };
  }
  aplicarVolume();

  /* OPÇÕES EM SEGMENTOS: tamanho da interface (salvo no navegador) */
  const ESCALA_UI = { pequeno: 0.65, medio: 0.85, grande: 1.05 };
  const aplicarPreferencias = () => {
    document.documentElement.style.setProperty('--ui', ESCALA_UI[dados.interface] ?? 0.85);
  };
  for (const [id, chave] of [['#segInterface', 'interface']]) {
    const botoes = [...document.querySelectorAll(`${id} button`)];
    const marcar = () => botoes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === dados[chave])));
    botoes.forEach((b) => { b.onclick = () => { dados[chave] = b.dataset.v; marcar(); aplicarPreferencias(); salvar(dados); }; });
    marcar();
  }
  aplicarPreferencias();

  addEventListener('keydown', (e) => {
    if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP') || e.target.type === 'text') return;
    if (ui.tela === 'confirma') ui.responderConfirma(false); // Esc recusa
    else if (ui.tela === 'loja') ui.fecharLoja();
    else if (ui.tela === 'pause') continuar();
    else if (['options', 'rank', 'about', 'tutorial'].includes(ui.tela)) ui.mostrar(ui.tela === 'tutorial' ? 'menu' : voltarPara);
    else if (!['upgrade', 'over', 'menu', 'final', 'territorio', 'novidades'].includes(ui.tela)) pausar();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });
}

async function iniciar() {
  const [tiles] = await Promise.all([
    carregarFolha('tiles', 64),
    ...['pawn_idle', 'pawn_run', 'pawn_hit', 'sheep_idle', 'sheep_move', 'bush', 'dust', 'splash', 'explosao',
      'monk_idle', 'aliado_idle', 'aliado_shoot',
      ...['y', 'r', 'k'].flatMap((c) => ['lanceiro_idle', 'lanceiro_run', 'lanceiro_attack'].map((n) => `${n}_${c}`)),
      ...['y', 'r', 'k'].flatMap((c) => ['raider_idle', 'raider_run', 'raider_attack', 'raider_attack2', 'archer_idle', 'archer_run', 'archer_shoot'].map((n) => `${n}_${c}`))]
      .map((n) => carregarFolha(n)),
    carregarFolha('coin', 64),
    carregarFolha('gold'), // Icon_03 (moeda)
    carregarFolha('g_idle'), // ouro da missão
    carregarFolha('goldmine_active', 192),
    carregarFolha('goldmine_destroyed', 192),
    carregarFolha('tower', 128),
    carregarFolha('barracks', 192),
    carregarFolha('archery', 192),
    carregarFolha('caveira', 128),
    carregarFolha('portal', 192),
    carregarFolha('monastery', 192),
    carregarFolha('arrow', 64),
    carregarFolha('tree', 192),
    carregarFolha('rock', 64),
      ...['y', 'r', 'k'].map((c) => carregarFolha(`salto_${c}`, 236)),
      carregarFolha('house', 128),
      carregarFolha('casinha', 100), carregarFolha('max_preso', 84), carregarFolha('max_parado', 84),
      carregarFolha('max_corre', 107), carregarFolha('max_montaria', 108), carregarFolha('osso', 39), carregarFolha('coracao', 27),
  ]);
  const mundo = criarMundo(cena, tiles);
  jogo = criarJogo(cena, ui, mundo);
  jogo.reiniciar();
  iniciarEntrada(canvas);
  ligarMenus();
  $('#capaToque').textContent = 'Toque ou clique para começar';
  $('#capaToque').dataset.pronto = '1';

  let antes = performance.now();
  renderer.setAnimationLoop((agora) => {
    const dt = Math.min((agora - antes) / 1000, 0.05);
    antes = agora;
    quadro(dt);
  });
  if (import.meta.env.DEV) window.__jogo = { quadro, comecar, jogo, ui };
}
iniciar();
