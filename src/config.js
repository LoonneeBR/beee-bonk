// Números de balanceamento do jogo: ajuste aqui sem mexer na lógica.
export const CFG = {
  velocidade: 4.2,        // tiles por segundo
  pulo: 6.4,              // impulso vertical (precisa subir o platô de altura 1)
  gravidade: 17,
  espacoFila: 0.55,       // distância entre ovelhas na fila
  alcanceArremesso: 7,
  velArremesso: 11,
  quiquesBase: 1,
  empurrao: 7,
  ovelhasNoMapa: 14,
  maxSaqueadores: 16,
  velSaqueador: 1.7,
  coracoes: 3,
  metaMelhoria: 4,        // ovelhas salvas para a primeira melhoria
};

// Mapa da ilha: "." água, "1" grama, "2" platô. Cada caractere é um tile.
export const MAPA = [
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

// Curral: retângulo em tiles (x, z, largura, profundidade).
export const CURRAL = { x: 10, z: 6, w: 3, d: 3 };
