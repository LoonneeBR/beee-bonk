// Monta a ilha em 3D a partir do mapa, usando os tiles 64x64 da folha do Tiny Swords.
import * as THREE from 'three';
import { MAPA, ORIGEM, REGIOES } from './config.js';
import { abrirRegiao, resetarMapa } from './mapa.js';
import { alturaEm } from './logic.js';
import { Billboard, sombra } from './sprites.js';

const COLS = 9, LINS = 6;

/** Escolhe a peça do "autotile" conforme os vizinhos do mesmo nível. */
function peca(temAntes, temDepois) {
  if (temAntes && temDepois) return 1;
  if (temDepois) return 0;
  if (temAntes) return 2;
  return 3;
}

export function criarMundo(cena, folhaTiles) {
  let pos = [], uvs = [];
  // quatro cantos na ordem: cima-esq, cima-dir, baixo-esq, baixo-dir
  const quad = (p, col, lin) => {
    const e = 0.004; // recuo para não vazar pixels do tile vizinho
    const u0 = (col + e) / COLS, u1 = (col + 1 - e) / COLS;
    const v0 = 1 - (lin + e) / LINS, v1 = 1 - (lin + 1 - e) / LINS;
    const cantos = [[p[0], u0, v0], [p[2], u0, v1], [p[1], u1, v0], [p[1], u1, v0], [p[2], u0, v1], [p[3], u1, v1]];
    for (const [v, u, w] of cantos) {
      pos.push(...v);
      uvs.push(u, w);
    }
  };

  const material = new THREE.MeshBasicMaterial({ map: folhaTiles.tex, alphaTest: 0.5, side: THREE.DoubleSide });
  let malha = null;

  /** (Re)monta a malha do terreno a partir do MAPA atual. */
  function reconstruir() {
    pos = [];
    uvs = [];
    for (let z = 0; z < MAPA.length; z++) {
      for (let x = 0; x < MAPA[z].length; x++) {
        const h = alturaEm(MAPA, x, z);
        if (h === null) continue;
        const igual = (dx, dz) => (alturaEm(MAPA, x + dx, z + dz) ?? -9) >= h;
        const col = peca(igual(-1, 0), igual(1, 0)) + (h ? 5 : 0);
        const lin = peca(igual(0, -1), igual(0, 1));
        quad([[x, h, z], [x + 1, h, z], [x, h, z + 1], [x + 1, h, z + 1]], col, lin);
        // o platô precisa de grama embaixo para as bordas transparentes
        if (h) quad([[x, 0, z], [x + 1, 0, z], [x, 0, z + 1], [x + 1, 0, z + 1]], 1, 1);

        // paredão visível (frente): desce até o vizinho do sul
        const sul = alturaEm(MAPA, x, z + 1) ?? -1;
        const c = peca(igual(-1, 0), igual(1, 0)) + 5;
        for (let y = h; y > sul; y--)
          quad([[x, y, z + 1], [x + 1, y, z + 1], [x, y - 1, z + 1], [x + 1, y - 1, z + 1]], c, y - 1 < 0 ? 5 : 4);
        // laterais: mesma textura de pedra
        for (const [dx, xb] of [[-1, x], [1, x + 1]]) {
          const viz = alturaEm(MAPA, x + dx, z) ?? -1;
          for (let y = h; y > viz; y--)
            quad([[xb, y, z], [xb, y, z + 1], [xb, y - 1, z], [xb, y - 1, z + 1]], 6, 4);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (malha) {
      cena.remove(malha);
      malha.geometry.dispose();
    }
    malha = new THREE.Mesh(geo, material);
    cena.add(malha);
  }
  reconstruir();

  // curral: chão de terra e cerca de estacas (frente aberta), refeito quando cresce
  const curral = new THREE.Group();
  cena.add(curral);
  const terra = new THREE.MeshBasicMaterial({ color: 0xc9a066 });
  const madeira = new THREE.MeshBasicMaterial({ color: 0x7a4b28 });
  const estaca = new THREE.BoxGeometry(0.12, 0.45, 0.12);
  function ajustarCurral(r) {
    for (const m of curral.children) if (m.geometry !== estaca) m.geometry.dispose();
    curral.clear();
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d).rotateX(-Math.PI / 2), terra);
    chao.position.set(r.x + r.w / 2, 0.01, r.z + r.d / 2);
    curral.add(chao);
    const nx = Math.round(r.w / 0.5), nz = Math.round(r.d / 0.5);
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        if (!(i === 0 || j === 0 || i === nx)) continue;
        const m = new THREE.Mesh(estaca, madeira);
        m.position.set(r.x + (i / nx) * r.w, 0.22, r.z + (j / nz) * r.d);
        curral.add(m);
      }
  }

  // decoração (não bloqueia o movimento). Cada grupo pode ser removido: ilha base ou uma região.
  const decor = { base: [] };
  const por = (grupo, nome, x, z, escala) => {
    // O sprite é inclinado para trás: árvore colada embaixo de um paredão tinha o tronco "engolido" pelo
    // penhasco. Empurra para o sul até ter folga livre ao norte (mais folga para árvores, que são altas).
    const folga = nome === 'tree' ? 2.2 : 0.9;
    for (let i = 0; i < 12; i++) {
      const h = alturaEm(MAPA, x, z) ?? 0;
      const parede = [0.5, 1, folga].some((d) => (alturaEm(MAPA, x, z - d) ?? 0) > h + 0.3);
      if (!parede) break;
      z += 0.25;
    }
    const y = alturaEm(MAPA, x, z) ?? 0;
    const b = new Billboard(nome, escala);
    b.mesh.position.set(x, y, z);
    const s = sombra(0.35 * escala);
    s.position.set(x, y + 0.02, z);
    cena.add(b.mesh, s);
    (decor[grupo] ??= []).push({ b, s });
    return { x, z }; // posição final (pode ter sido empurrada para longe de um paredão)
  };
  function limparDecor(grupo) {
    for (const { b, s } of decor[grupo] ?? []) {
      cena.remove(b.mesh, s);
      b.descartar();
    }
    decor[grupo] = [];
  }
  const O = ORIGEM;
  function decorarBase() {
    [[2.6, 3], [3.5, 8.7], [20.5, 3.4], [21.8, 9.8], [16.4, 2.6], [5.5, 13.2], [8.7, 2.3]]
      .forEach(([x, z]) => por('base', 'tree', x + O, z + O, 0.85));
    [[6.3, 10.4], [15.2, 4.3], [20.2, 7.6], [9.4, 13.4]].forEach(([x, z]) => por('base', 'bush', x + O, z + O, 0.8));
    [[13.6, 3.2], [3.2, 11.5], [22.4, 8.9]].forEach(([x, z]) => por('base', 'rock', x + O, z + O, 1));
    casa = por('base', 'house', 8.9 + O, 6.2 + O, 0.9);
  }
  let casa;
  decorarBase();

  // árvores e arbustos que nascem junto com cada região comprada
  const ENFEITES = {
    oeste: [['tree', 2.5, 12], ['tree', 3, 19.5], ['bush', 7.5, 12], ['rock', 7, 20]],
    leste: [['tree', 37, 12], ['tree', 36.5, 20], ['bush', 32.5, 12], ['rock', 33, 20.5]],
    norte: [['tree', 14, 3], ['tree', 25, 3.5], ['bush', 16, 7.5], ['rock', 24, 8]],
    sul: [['tree', 14, 28], ['tree', 25.5, 29], ['bush', 16.5, 23.5], ['rock', 24, 24]],
    noroeste: [['tree', 2.5, 2.5], ['tree', 9.5, 3], ['bush', 3, 8], ['rock', 10, 8]],
    nordeste: [['tree', 37, 2.5], ['tree', 29.5, 3], ['bush', 37, 8], ['rock', 29.5, 8]],
    sudoeste: [['tree', 2.5, 28], ['tree', 9.5, 29], ['bush', 3, 23.5], ['rock', 10, 24]],
    sudeste: [['tree', 37, 28], ['tree', 29.5, 29], ['bush', 37, 23.5], ['rock', 29.5, 24]],
  };

  /** Compra de uma expansão: a região vira terra e ganha enfeites. */
  function abrir(id) {
    abrirRegiao(id);
    reconstruir();
    for (const [nome, x, z] of ENFEITES[id]) por(id, nome, x, z, nome === 'tree' ? 0.85 : 0.8);
  }
  /** Novo território ou nova partida: só a ilha inicial. */
  function fechar() {
    for (const id of Object.keys(REGIOES)) limparDecor(id);
    resetarMapa();
    reconstruir();
  }

  /** Enfeites de pé (árvores, pedras, casa): o impacto do chefe os faz pular. */
  const enfeites = () => Object.values(decor).flat().map(({ b }) => b.mesh);

  return { ajustarCurral, abrir, fechar, casa, enfeites };
}
