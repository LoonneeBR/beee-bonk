// Letreiro em pixel art: a mesma letra serve ao combo, aos pontos sobre os inimigos e ao placar.
// Desenhado em código (sem fonte externa). Mude o formato das letras em LETRAS e o contorno em TINTA.

const TINTA = '#3b2a1f';

// cada letra: 7 linhas de 5 pixels
const LETRAS = {
  0: '01110 10001 10011 10101 11001 10001 01110',
  1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110',
  4: '00010 00110 01010 10010 11111 00010 00010',
  5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110',
  7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  x: '00000 00000 10001 01010 00100 01010 10001',
  '+': '00000 00100 00100 11111 00100 00100 00000',
  '.': '00000 00000 00000 00000 00000 00110 00110',
  B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 11001 10101 10011 10001 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000',
  S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100',
};

export const ALTURA_LETREIRO = 10; // 7 da letra + contorno (2) + sombra (1)

/** Mistura a cor #rrggbb com branco (k > 0) ou preto (k < 0). */
const tom = (hex, k) => '#' + [1, 3, 5]
  .map((i) => parseInt(hex.slice(i, i + 2), 16))
  .map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0'))
  .join('');

/**
 * Desenha o texto no canvas (1 pixel da letra = 1 pixel do canvas; quem amplia é o CSS/textura, sem suavizar).
 * Traço em negrito, contorno escuro, sombra, brilho em cima e sombreado embaixo.
 */
export function desenharLetreiro(canvas, texto, cor = '#ffd23f') {
  const pixels = [];
  let x = 1;
  for (const letra of String(texto)) {
    const linhas = LETRAS[letra]?.split(' ');
    if (!linhas) { x += 3; continue; } // espaço ou símbolo sem desenho
    const largura = letra === '.' ? 3 : 5, inicio = letra === '.' ? 2 : 0;
    linhas.forEach((l, y) => {
      for (let i = 0; i < largura; i++) {
        if (l[inicio + i] === '1') pixels.push([x + i, y + 1], [x + i + 1, y + 1]); // negrito: repete ao lado
      }
    });
    x += largura + 3; // negrito + contorno das duas letras
  }
  canvas.width = Math.max(1, x);
  canvas.height = ALTURA_LETREIRO;
  const g = canvas.getContext('2d');
  g.fillStyle = TINTA;
  for (const [px, py] of pixels) g.fillRect(px - 1, py - 1, 3, 4); // contorno de 1 px + sombra embaixo
  const faixas = [tom(cor, 0.6), tom(cor, 0.3), cor, cor, cor, tom(cor, -0.18), tom(cor, -0.32)];
  for (const [px, py] of pixels) {
    g.fillStyle = faixas[py - 1];
    g.fillRect(px, py, 1, 1);
  }
  return canvas;
}

/** Número inteiro com ponto de milhar (12345 → 12.345). */
export const milhar = (n) => Math.floor(n).toLocaleString('pt-BR');
