// Regras puras (sem DOM nem Three.js), para poderem ser testadas com node --test.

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
