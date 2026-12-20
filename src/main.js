import * as THREE from 'three';
import { carregarFolha } from './sprites.js';
import { criarMundo } from './world.js';
import { criarJogo } from './game.js';
import { criarUI } from './ui.js';
import { iniciarEntrada, lerEntrada } from './input.js';
import { ligarAudio } from './audio.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
const cena = new THREE.Scene();
cena.background = new THREE.Color(0x47abaf); // cor da água
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
const foco = new THREE.Vector3(12, 0, 9);
let afastamento = 1;

function redimensionar() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  afastamento = Math.min(1.55, Math.max(1, 1.25 / camera.aspect)); // telas em pé: câmera mais longe
}
addEventListener('resize', redimensionar);
redimensionar();

function enquadrar(dt, alvo) {
  foco.lerp(alvo, 1 - Math.exp(-6 * dt));
  camera.position.set(foco.x, foco.y + 9.5 * afastamento, foco.z + 11 * afastamento);
  camera.lookAt(foco.x, foco.y + 0.3, foco.z);
}

const ui = criarUI();
let jogo, rodando = false;
const alvo = new THREE.Vector3();

/** Avança a simulação e desenha. Separado do laço de animação para depuração. */
function quadro(dt, entrada = lerEntrada()) {
  if (rodando && !ui.pausado && jogo.passo(dt, entrada)) {
    rodando = false;
    ui.fim(jogo.estado);
    $('#btnReview').hidden = !window.VibeJam;
  }
  const p = jogo.pastor;
  enquadrar(dt, alvo.set(p.x, p.y * 0.5, p.z));
  renderer.render(cena, camera);
}

function comecar() {
  ligarAudio();
  for (const id of ['#start', '#over', '#upgrade']) $(id).hidden = true;
  $('#hud').hidden = false;
  $('#touch').hidden = !$('#touch').dataset.ativo;
  document.activeElement?.blur(); // senão o Espaço "clica" no botão de novo
  lerEntrada();
  ui.pausado = false;
  jogo.reiniciar();
  ui.avisar('Junte o rebanho!');
  rodando = true;
}

async function iniciar() {
  const [tiles] = await Promise.all([
    carregarFolha('tiles', 64),
    ...['pawn_idle', 'pawn_run', 'raider_idle', 'raider_run', 'sheep_idle', 'sheep_move', 'bush', 'dust', 'splash']
      .map((n) => carregarFolha(n)),
    carregarFolha('tree', 192),
    carregarFolha('rock', 64),
    carregarFolha('house', 128),
  ]);
  criarMundo(cena, tiles);
  jogo = criarJogo(cena, ui);
  jogo.reiniciar();
  iniciarEntrada(canvas);
  foco.set(jogo.pastor.x, 0, jogo.pastor.z);

  $('#btnStart').textContent = 'Jogar';
  $('#btnStart').disabled = false;
  $('#btnStart').onclick = comecar;
  $('#btnAgain').onclick = comecar;
  $('#btnReview').onclick = () => window.VibeJam?.openReview();

  let antes = performance.now();
  renderer.setAnimationLoop((agora) => {
    const dt = Math.min((agora - antes) / 1000, 0.05);
    antes = agora;
    quadro(dt);
  });
  if (import.meta.env.DEV) window.__jogo = { quadro, comecar, jogo, ui };
}
iniciar();
