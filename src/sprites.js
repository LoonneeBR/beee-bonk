// Billboards 2.5D: planos em pé, levemente inclinados para a câmera (que não gira).
import * as THREE from 'three';
import { desenharLetreiro } from './letreiro.js';

export const PX = 64;            // pixels da arte por unidade do mundo
export const INCLINACAO = 0.45;  // rad

const folhas = {};

/** Carrega a folha e mede onde estão os "pés" no 1º quadro (a arte tem margens grandes). */
export async function carregarFolha(nome, largura) {
  const img = new Image();
  img.src = `./sprites/${nome}.png`;
  await img.decode();
  const w = largura ?? img.height, h = img.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const alfa = g.getImageData(0, 0, w, h).data;
  let base = h - 1;
  procura: for (; base > 0; base--)
    for (let x = 0; x < w; x++) if (alfa[(base * w + x) * 4 + 3] > 200) break procura;
  const tex = new THREE.Texture(img);
  tex.magFilter = THREE.NearestFilter; // ampliando: pixel nítido
  tex.minFilter = THREE.LinearFilter;  // reduzindo (celular, sprite 192px em ~100px): suaviza em vez de serrilhar
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  folhas[nome] = { img, tex, mat, w, h, quadros: Math.floor(img.width / w), margem: h - 1 - base };
  return folhas[nome];
}

export const material = (nome) => folhas[nome].mat;

/** Material da folha multiplicado por uma cor (ovelha dourada); um por cor, compartilhado. */
function materialTingido(f, cor) {
  f.tintas ??= {};
  if (!f.tintas[cor]) {
    f.tintas[cor] = f.mat.clone();
    f.tintas[cor].color.set(cor);
  }
  return f.tintas[cor];
}

export class Billboard {
  constructor(nome, escala = 1, tinta = null) {
    this.tinta = tinta;
    this.mesh = new THREE.Group();
    this.plano = new THREE.Mesh(new THREE.PlaneGeometry(1, 1));
    this.plano.rotation.x = -INCLINACAO;
    this.mesh.add(this.plano);
    this.escala = escala;
    this.tempo = Math.random() * 3;
    this.lado = 1;
    this.usar(nome);
  }

  usar(nome) {
    if (this.nome === nome) return;
    this.nome = nome;
    const f = (this.folha = folhas[nome]);
    const w = (f.w / PX) * this.escala, h = (f.h / PX) * this.escala;
    this.plano.geometry.dispose();
    this.plano.geometry = new THREE.PlaneGeometry(w, h);
    this.plano.geometry.translate(0, h / 2 - (f.margem / PX) * this.escala, 0); // pés na origem
    this.plano.material = this.tinta ? materialTingido(f, this.tinta) : f.mat;
    this.quadro = -1;
    this.animar(0);
  }

  animar(dt, fps = 9) {
    this.tempo += dt;
    const f = this.folha, q = Math.floor(this.tempo * fps) % f.quadros;
    const chave = q * 2 + (this.lado > 0 ? 0 : 1);
    if (chave === this.quadro) return;
    this.quadro = chave;
    const passo = f.w / f.img.width;
    let u0 = q * passo, u1 = u0 + passo;
    if (this.lado < 0) [u0, u1] = [u1, u0]; // espelha
    const uv = this.plano.geometry.attributes.uv;
    uv.setXY(0, u0, 1);
    uv.setXY(1, u1, 1);
    uv.setXY(2, u0, 0);
    uv.setXY(3, u1, 0);
    uv.needsUpdate = true;
  }

  /** Mostra o quadro correspondente ao progresso (0 a 1) de um golpe. */
  fixar(progresso) {
    this.tempo = (Math.min(progresso, 0.999) * this.folha.quadros) / 9;
    this.animar(0, 9);
  }

  /** Libera a geometria própria (o material é compartilhado pela folha). */
  descartar() { this.plano.geometry.dispose(); }
}

/** Sombra redonda no chão: ajuda a ler a altura durante pulos. */
const matSombra = new THREE.MeshBasicMaterial({ color: 0x10262a, transparent: true, opacity: 0.28, depthWrite: false });
const geoSombra = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
export function sombra(raio) {
  const m = new THREE.Mesh(geoSombra, matSombra);
  m.scale.set(raio, 1, raio * 0.65);
  return m;
}

/** Texto flutuante (preços, avisos no mundo) desenhado num canvas, inclinado como os sprites. */
export class Rotulo {
  constructor(texto, cor = '#fff6df') {
    this.cor = cor;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 256;
    this.canvas.height = 64;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Group();
    this.plano = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false }));
    this.plano.rotation.x = -INCLINACAO;
    this.mesh.add(this.plano);
    this.definir(texto);
  }

  /** `icone`: imagem opcional (já carregada) desenhada à esquerda do texto, ex.: a ovelha do curral. */
  definir(texto, cor = this.cor, icone = null) {
    const pronto = !!icone?.complete && icone.naturalWidth > 0;
    if (texto === this.texto && cor === this.cor && pronto === this.comIcone) return;
    this.texto = texto;
    this.cor = cor;
    this.comIcone = pronto;
    const g = this.canvas.getContext('2d');
    g.clearRect(0, 0, 256, 64);
    let tam = 40; // encolhe a letra até o texto caber (ex.: "Monge: bênção" era cortado)
    g.font = `bold ${tam}px "Trebuchet MS", sans-serif`;
    while (tam > 14 && g.measureText(texto).width > 232) { tam -= 2; g.font = `bold ${tam}px "Trebuchet MS", sans-serif`; }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.strokeStyle = '#3b2a1f';
    let cx = 128;
    if (pronto) { // ícone + texto lado a lado, centralizados no conjunto
      const alto = 50, lado = alto * (icone.naturalWidth / icone.naturalHeight), larg = g.measureText(texto).width + lado + 6; // mantém a proporção do ícone
      g.drawImage(icone, 128 - larg / 2, 34 - alto / 2, lado, alto);
      cx = 128 - larg / 2 + lado + 6 + g.measureText(texto).width / 2;
    }
    g.strokeText(texto, cx, 34);
    g.fillStyle = cor;
    g.fillText(texto, cx, 34);
    this.tex.needsUpdate = true;
  }

  descartar() {
    this.plano.geometry.dispose();
    this.plano.material.dispose();
    this.tex.dispose();
  }
}

/** Pontos que sobem do inimigo, na letra pixelada do placar (mesma interface do Rotulo para flutuar). */
export class RotuloPontos {
  constructor(texto) {
    const tela = desenharLetreiro(document.createElement('canvas'), texto);
    this.tex = new THREE.CanvasTexture(tela);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.magFilter = this.tex.minFilter = THREE.NearestFilter; // sem borrar os pixels
    this.tex.generateMipmaps = false;
    const alto = 0.6;
    this.mesh = new THREE.Group();
    this.plano = new THREE.Mesh(new THREE.PlaneGeometry((alto * tela.width) / tela.height, alto), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false }));
    this.plano.rotation.x = -INCLINACAO;
    this.mesh.add(this.plano);
  }

  descartar() {
    this.plano.geometry.dispose();
    this.plano.material.dispose();
    this.tex.dispose();
  }
}
