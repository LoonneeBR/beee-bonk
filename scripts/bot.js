// Robô de teste (só no modo dev). No console: (await import('/scripts/bot.js')).rodar(180)
// Simula `segundos` de partida: recruta ovelhas, arremessa em inimigos e entrega no curral.
import { CURRAL } from '../src/config.js';

export function rodar(segundos = 180) {
  const J = window.__jogo;
  J.comecar();
  const g = J.jogo, dt = 0.05;
  const r = { tempo: 0, melhorias: 0, maiorFila: 0, maxSaqueadores: 0, fim: false, erros: [] };
  let esperaLance = 0;
  for (let t = 0; t < segundos; t += dt) {
    if (J.ui.pausado) {
      document.querySelector('#cards button').click();
      r.melhorias++;
    }
    const p = g.pastor, c = g.contagem;
    const soltas = g.ovelhas.filter((o) => o.modo === 'solta');
    const perto = soltas.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    const alvo = c.fila >= 4 || !perto ? { x: CURRAL.cx, z: CURRAL.cz } : perto;
    const dx = alvo.x - p.x, dz = alvo.z - p.z, m = Math.hypot(dx, dz) || 1;
    esperaLance -= dt;
    const inimigoPerto = g.saqueadores.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 4);
    const lancar = inimigoPerto && c.fila > 0 && esperaLance <= 0;
    if (lancar) esperaLance = 0.4;
    J.quadro(dt, { x: dx / m, z: dz / m, pular: Math.random() < 0.02 || g.flechas.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 1.6), lancar });
    r.tempo = t;
    r.maiorFila = Math.max(r.maiorFila, c.fila);
    r.maxSaqueadores = Math.max(r.maxSaqueadores, c.saqueadores);
    if (![p.x, p.y, p.z].every(Number.isFinite)) r.erros.push('posição inválida do pastor');
    if (g.estado.vidas <= 0) { r.fim = true; break; }
  }
  const e = g.estado;
  return { ...r, tempo: Math.round(r.tempo), salvos: e.salvos, bonks: e.bonks, vidas: e.vidas, ovelhas: g.contagem.ovelhas };
}
