// Tela "Sobre": uma moldura cheia de ovelhas e etiquetas de crédito que o mouse empurra.
// Física simples em 2D (sem gravidade): círculos (ovelhas) e retângulos (etiquetas) que colidem.

const CREDITOS = [
  'Criado por Loonnee',
  'Arte: Tiny Swords, por Pixel Frog',
  'Feito para a Vibe Jam 2026',
  'Bééé!',
];
const RAIO_OVELHA = 19;   // raio de colisão em px
const RAIO_MOUSE = 70;    // área de influência do cursor
const FONTE = 'bold 15px "Trebuchet MS", system-ui, sans-serif';

/** `final`: o pastor cai do céu sobre as ovelhas (cena de fim de jogo). */
export function criarSobre(canvas, { final = false } = {}) {
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.src = './ui/i_sheep.png';
  // Easter egg: uma ovelha-bloco laranja (o Claude) escondida no meio do rebanho
  const carregar = (src) => Object.assign(new Image(), { src });
  const clawd = { idle: carregar('./ui/clawd_idle.png'), move: carregar('./ui/clawd_move.png') };
  // ovelhas: parada (6 quadros) e em movimento (4 quadros), quadros de 128x128
  const ovelha = { idle: carregar('./sprites/sheep_idle.png'), move: carregar('./sprites/sheep_move.png') };
  const QUADROS = { idle: 6, move: 4 };
  const MOVENDO = 25; // px/s acima disso usa o sprite de movimento
  const pastorImg = new Image();
  pastorImg.src = './sprites/pawn_idle.png';
  let corpos = [], raf = 0, w = 0, h = 0, antes = 0;
  const mouse = { x: -999, y: -999, vx: 0, vy: 0, ativo: false, t: 0 };

  function medir() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function montar() {
    medir();
    corpos = [];
    ctx.font = FONTE;
    CREDITOS.forEach((texto, i) => {
      const bw = ctx.measureText(texto).width + 24, bh = 30;
      corpos.push({
        tipo: 'r', texto, w: bw, h: bh, m: 4,
        x: w / 2 + (Math.random() - 0.5) * 30, y: h * (0.2 + 0.15 * i) , vx: 0, vy: 0,
      });
    });
    const n = Math.max(16, Math.min(60, Math.round((w * h) / 5200)));
    for (let i = 0; i < n; i++) {
      corpos.push({
        tipo: 'c', r: RAIO_OVELHA, m: 1, lado: Math.random() < 0.5 ? 1 : -1, fase: Math.random() * 6,
        x: RAIO_OVELHA + Math.random() * (w - 2 * RAIO_OVELHA), y: RAIO_OVELHA + Math.random() * (h - 2 * RAIO_OVELHA),
        vx: 0, vy: 0,
      });
    }
    corpos.push({ tipo: 'c', r: RAIO_OVELHA, m: 1, clawd: true, fase: 0, lado: 1, x: w * (0.2 + Math.random() * 0.6), y: h * (0.3 + Math.random() * 0.5), vx: 0, vy: 0 });
    if (final) {
      corpos.push({ tipo: 'c', r: 26, m: 40, pastor: true, lado: 1, x: w / 2, y: -80, vx: 0, vy: 0 });
    }
    for (let k = 0; k < 40; k++) colidir(true); // espalha para ninguém nascer sobreposto
  }

  const meia = (c) => (c.tipo === 'c' ? [c.r, c.r] : [c.w / 2, c.h / 2]);

  /** Empurra o par para fora e troca velocidade. `soPosicao` só separa (usado ao montar). */
  function resolver(a, b, nx, ny, prof, soPosicao) {
    const ia = 1 / a.m, ib = 1 / b.m, soma = ia + ib;
    a.x -= nx * prof * (ia / soma);
    a.y -= ny * prof * (ia / soma);
    b.x += nx * prof * (ib / soma);
    b.y += ny * prof * (ib / soma);
    if (soPosicao) return;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vn >= 0) return; // já estão se afastando
    const j = (-(1 + 0.6) * vn) / soma;
    a.vx -= j * nx * ia;
    a.vy -= j * ny * ia;
    b.vx += j * nx * ib;
    b.vy += j * ny * ib;
  }

  function colidir(soPosicao = false) {
    for (let i = 0; i < corpos.length; i++) {
      for (let j = i + 1; j < corpos.length; j++) {
        const a = corpos[i], b = corpos[j];
        if (a.tipo === 'c' && b.tipo === 'c') {
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, prof = a.r + b.r - d;
          if (prof > 0) resolver(a, b, dx / d, dy / d, prof, soPosicao);
        } else if (a.tipo === 'r' && b.tipo === 'r') {
          const ox = a.w / 2 + b.w / 2 - Math.abs(b.x - a.x), oy = a.h / 2 + b.h / 2 - Math.abs(b.y - a.y);
          if (ox > 0 && oy > 0) {
            if (ox < oy) resolver(a, b, Math.sign(b.x - a.x) || 1, 0, ox, soPosicao);
            else resolver(a, b, 0, Math.sign(b.y - a.y) || 1, oy, soPosicao);
          }
        } else {
          const [c, r, cEhA] = a.tipo === 'c' ? [a, b, true] : [b, a, false];
          const px = Math.max(r.x - r.w / 2, Math.min(c.x, r.x + r.w / 2));
          const py = Math.max(r.y - r.h / 2, Math.min(c.y, r.y + r.h / 2));
          let dx = c.x - px, dy = c.y - py, d = Math.hypot(dx, dy);
          if (d >= c.r) continue;
          if (d < 0.001) { dx = c.x - r.x; dy = c.y - r.y; d = Math.hypot(dx, dy) || 1; } // centro dentro do retângulo
          const nx = dx / d, ny = dy / d, prof = c.r - d;
          // normal aponta do retângulo para o círculo
          if (cEhA) resolver(a, b, -nx, -ny, prof, soPosicao);
          else resolver(a, b, nx, ny, prof, soPosicao);
        }
      }
    }
  }

  function passo(dt) {
    for (const c of corpos) {
      if (mouse.ativo) {
        const dx = c.x - mouse.x, dy = c.y - mouse.y, d = Math.hypot(dx, dy) || 1, alcance = RAIO_MOUSE + meia(c)[0];
        if (d < alcance) {
          const f = (1 - d / alcance) * 2200 * dt / c.m; // quanto mais perto, mais forte
          c.vx += (dx / d) * f + mouse.vx * 0.04 * (1 - d / alcance);
          c.vy += (dy / d) * f + mouse.vy * 0.04 * (1 - d / alcance);
        }
      }
      if (c.pastor && c.y < h * 0.45 && !c.pousou) c.vy += 1500 * dt; // queda livre até bater nas ovelhas
      else if (c.pastor) c.pousou = true;
      const atrito = Math.exp(-1.6 * dt);
      c.vx *= atrito;
      c.vy *= atrito;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.tipo === 'c' && Math.abs(c.vx) > 8) c.lado = Math.sign(c.vx);
      const [hw, hh] = meia(c); // paredes da moldura
      if (c.x < hw) { c.x = hw; c.vx = Math.abs(c.vx) * 0.6; }
      if (c.x > w - hw) { c.x = w - hw; c.vx = -Math.abs(c.vx) * 0.6; }
      if (c.y < hh) { c.y = hh; c.vy = Math.abs(c.vy) * 0.6; }
      if (c.y > h - hh) { c.y = h - hh; c.vy = -Math.abs(c.vy) * 0.6; }
    }
    colidir();
    mouse.vx *= 0.8;
    mouse.vy *= 0.8;
  }

  const ordem = (c) => (c.tipo === 'r' ? 2 : c.pastor ? 1 : 0); // ovelhas, pastor, etiquetas

  function desenhar() {
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    // ovelhas de trás (y menor) para frente
    // etiquetas por último, para o texto nunca ficar escondido atrás de uma ovelha
    for (const c of [...corpos].sort((a, b) => ordem(a) - ordem(b) || a.y - b.y)) {
      if (c.pastor) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.lado, 1);
        if (pastorImg.naturalWidth) ctx.drawImage(pastorImg, 0, 0, 192, 192, -58, -64, 116, 116);
        ctx.restore();
      } else if (c.clawd) {
        // 6 quadros de 59x64; troca de quadro conforme anda
        const sheet = Math.hypot(c.vx, c.vy) > MOVENDO ? clawd.move : clawd.idle;
        const q = Math.floor(performance.now() / 120 + c.fase) % 6;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.lado, 1);
        if (sheet.naturalWidth) ctx.drawImage(sheet, q * 59, 0, 59, 64, -24, -26, 48, 52); // centro do corpo (30,32) em (0,0)
        ctx.restore();
      } else if (c.tipo === 'c') {
        const mov = Math.hypot(c.vx, c.vy) > MOVENDO ? 'move' : 'idle';
        const sheet = ovelha[mov], n = QUADROS[mov];
        const q = Math.floor(performance.now() / 140 + c.fase) % n;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.lado, 1);
        if (sheet.naturalWidth) ctx.drawImage(sheet, q * 128, 0, 128, 128, -48, -47, 96, 96); // centro do corpo (63,62) em (0,0): colide onde se vê
        ctx.restore();
      } else {
        ctx.fillStyle = '#fff6df';
        ctx.strokeStyle = '#3b2a1f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3b2a1f';
        ctx.font = FONTE;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.texto, c.x, c.y + 1);
      }
    }
  }

  function laco(agora) {
    const dt = Math.min((agora - antes) / 1000, 0.033);
    antes = agora;
    passo(dt);
    desenhar();
    raf = requestAnimationFrame(laco);
  }

  function posicao(e) {
    const r = canvas.getBoundingClientRect();
    // o painel usa CSS zoom (tamanho da interface): converte o ponteiro da tela para as coordenadas do canvas (w x h)
    const x = (e.clientX - r.left) * (w / r.width), y = (e.clientY - r.top) * (h / r.height), t = performance.now();
    const dt = Math.max((t - mouse.t) / 1000, 0.008);
    if (mouse.ativo) {
      mouse.vx = (x - mouse.x) / dt;
      mouse.vy = (y - mouse.y) / dt;
    }
    Object.assign(mouse, { x, y, t, ativo: true });
  }
  canvas.addEventListener('pointermove', posicao);
  canvas.addEventListener('pointerdown', posicao);
  canvas.addEventListener('pointerleave', () => { mouse.ativo = false; });
  canvas.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') mouse.ativo = false; });

  return {
    iniciar() {
      cancelAnimationFrame(raf);
      mouse.ativo = false;
      const pronto = () => { montar(); antes = performance.now(); raf = requestAnimationFrame(laco); };
      if (img.complete && img.naturalWidth) pronto();
      else img.onload = pronto;
    },
    parar() { cancelAnimationFrame(raf); },
  };
}
