// Monta a ilha em 3D a partir do mapa, usando os tiles 64x64 da folha do Tiny Swords.
import * as THREE from 'three';
import { MAPA, CURRAL } from './config.js';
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
  const pos = [], uvs = [];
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
  cena.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: folhaTiles.tex, alphaTest: 0.5, side: THREE.DoubleSide })));

  // curral: chão de terra e cerca de estacas (frente aberta)
  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(CURRAL.w, CURRAL.d).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xc9a066 }),
  );
  chao.position.set(CURRAL.x + CURRAL.w / 2, 0.01, CURRAL.z + CURRAL.d / 2);
  cena.add(chao);
  const madeira = new THREE.MeshBasicMaterial({ color: 0x7a4b28 });
  const estaca = new THREE.BoxGeometry(0.12, 0.45, 0.12);
  for (let i = 0; i <= CURRAL.w * 2; i++)
    for (let j = 0; j <= CURRAL.d * 2; j++) {
      if (!(i === 0 || j === 0 || i === CURRAL.w * 2)) continue;
      const m = new THREE.Mesh(estaca, madeira);
      m.position.set(CURRAL.x + i / 2, 0.22, CURRAL.z + j / 2);
      cena.add(m);
    }

  // decoração (não bloqueia o movimento)
  const enfeites = [];
  const por = (nome, x, z, escala) => {
    const y = alturaEm(MAPA, x, z) ?? 0;
    const b = new Billboard(nome, escala);
    b.mesh.position.set(x, y, z);
    const s = sombra(0.35 * escala);
    s.position.set(x, y + 0.02, z);
    cena.add(b.mesh, s);
    enfeites.push(b);
  };
  [[2.6, 3], [3.5, 8.7], [20.5, 3.4], [21.8, 9.8], [16.4, 2.6], [5.5, 13.2], [18.3, 12.8], [8.7, 2.3]]
    .forEach(([x, z]) => por('tree', x, z, 0.85));
  [[6.3, 10.4], [15.2, 4.3], [20.2, 7.6], [9.4, 13.4]].forEach(([x, z]) => por('bush', x, z, 0.8));
  [[13.6, 3.2], [3.2, 11.5], [22.4, 8.9]].forEach(([x, z]) => por('rock', x, z, 1));
  por('house', 8.9, 6.2, 0.9);
  return enfeites;
}
