// Mapa do mundo: a ilha inicial no centro, cercada de água. Cada região comprada vira terra.
// Legenda: "." água, "1" grama, "2" platô. Cada caractere é um tile.

const ILHA = [
  '........................',
  '....111111.....11111....',
  '..11111111111111111111..',
  '.1112222111111111111111.',
  '.1112222111111111111111.',
  '.1112222111111111222111.',
  '.1111111111111111222111.',
  '..111111111111111222111.',
  '..1111111111111111111111',
  '.11111111111111111111111',
  '.1111111111111111111111.',
  '.112222111111111111111..',
  '..1222211111111111111...',
  '...111111111111111111...',
  '.....1111111..111111....',
  '........................',
];

/** A ilha fica a ORIGEM tiles do canto: sobram 8 tiles de água em volta para as expansões. */
export const ORIGEM = 8;
const LARGURA = ILHA[0].length + 2 * ORIGEM;
const ALTURA = ILHA.length + 2 * ORIGEM;

/** Retângulos (em tiles, extremos inclusos) que viram terra ao comprar a expansão. */
export const REGIOES = {
  oeste: { x0: 1, x1: 9, z0: 10, z1: 21 },
  leste: { x0: 30, x1: 38, z0: 10, z1: 21 },
  norte: { x0: 12, x1: 27, z0: 1, z1: 9 },
  sul: { x0: 12, x1: 27, z0: 22, z1: 30 },
  // cantos: encostam na ilha (sobrepõem 1-2 tiles de terra) para nunca ficarem ilhados
  noroeste: { x0: 1, x1: 11, z0: 1, z1: 10 },
  nordeste: { x0: 28, x1: 38, z0: 1, z1: 10 },
  sudoeste: { x0: 1, x1: 11, z0: 21, z1: 30 },
  sudeste: { x0: 28, x1: 38, z0: 21, z1: 30 },
};

function base() {
  const linhas = Array.from({ length: ALTURA }, () => Array(LARGURA).fill('.'));
  ILHA.forEach((l, z) => [...l].forEach((c, x) => { linhas[z + ORIGEM][x + ORIGEM] = c; }));
  return linhas;
}

/** Linhas como arrays de caracteres: mutável, mas `mapa[z][x]` funciona igual a uma string. */
export const MAPA = base();
export const LARGURA_MAPA = LARGURA;
export const ALTURA_MAPA = ALTURA;

/** Só a água vira grama: platôs e terra existente não mudam. */
export function abrirRegiao(id) {
  const r = REGIOES[id];
  for (let z = r.z0; z <= r.z1; z++)
    for (let x = r.x0; x <= r.x1; x++) if (MAPA[z][x] === '.') MAPA[z][x] = '1';
}

/** Volta ao mapa inicial (nova partida ou novo território). */
export function resetarMapa() {
  const b = base();
  b.forEach((linha, z) => { MAPA[z] = linha; });
}
