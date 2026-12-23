// Quase todo o som é sintetizado com WebAudio; a única exceção é o balido da capa (public/audio/ovelha.mp3, fornecido pelo autor).
let ctx, mestre, canalMusica;
const niveis = { musica: 0.6, efeitos: 0.8 };

/** Volumes de 0 a 1; pode ser chamado antes de o áudio existir. */
export function volume(musica, efeitos) {
  Object.assign(niveis, { musica, efeitos });
  if (!ctx) return;
  canalMusica.gain.value = musica * 0.6;
  mestre.gain.value = efeitos * 0.45;
}

/** Precisa ser chamado dentro de um clique/toque (regra dos navegadores). */
export function ligarAudio() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  mestre = ctx.createGain();
  mestre.connect(ctx.destination);
  canalMusica = ctx.createGain();
  canalMusica.connect(ctx.destination);
  volume(niveis.musica, niveis.efeitos);
  tocarMusica();
}

function nota(freq, dur, { tipo = 'square', vol = 0.3, ate = freq, quando = 0, canal = mestre } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + quando, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(canal);
  o.start(t);
  o.stop(t + dur);
}

/** Balido: dente de serra com tremido, passando por um filtro "vocal". */
export function beee(tom = 1) {
  if (!ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), lfo = ctx.createOscillator();
  const prof = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.value = 330 * tom * (0.9 + Math.random() * 0.2);
  lfo.frequency.value = 22;
  prof.gain.value = 22;
  lfo.connect(prof).connect(o.frequency);
  f.type = 'bandpass';
  f.frequency.value = 950 * tom;
  f.Q.value = 2.5;
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.5, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  o.connect(f).connect(g).connect(mestre);
  o.start(t);
  lfo.start(t);
  o.stop(t + 0.5);
  lfo.stop(t + 0.5);
}

/** Balido gravado do primeiro clique na capa; respeita o volume de efeitos. */
export function balidoDaCapa() {
  const a = new Audio('./audio/ovelha.mp3');
  a.volume = Math.min(1, niveis.efeitos * 0.35); // a gravação é bem mais alta que os sons sintetizados
  a.play().catch(() => {}); // se o navegador bloquear, segue sem som
}

export const som = {
  bonk() { nota(190, 0.18, { tipo: 'sine', vol: 0.9, ate: 55 }); nota(900, 0.05, { vol: 0.25, ate: 300 }); },
  espada() { nota(700, 0.09, { tipo: 'sawtooth', vol: 0.15, ate: 150 }); },
  flecha() { nota(1500, 0.12, { tipo: 'triangle', vol: 0.2, ate: 500 }); },
  pulo() { nota(280, 0.14, { tipo: 'triangle', ate: 620 }); },
  lanca() { nota(520, 0.16, { tipo: 'triangle', ate: 180 }); beee(1.25); },
  salvo() { nota(660, 0.09); nota(990, 0.14, { quando: 0.09 }); },
  dano() { nota(160, 0.3, { tipo: 'sawtooth', vol: 0.5, ate: 60 }); },
  agua() { for (let i = 0; i < 6; i++) nota(900 - i * 110, 0.07, { tipo: 'sine', vol: 0.2, ate: 200, quando: i * 0.03 }); },
  moeda() { nota(1320, 0.06, { vol: 0.2 }); nota(1760, 0.1, { vol: 0.2, quando: 0.05 }); },
  compra() { [392, 523, 659].forEach((f, i) => nota(f, 0.1, { tipo: 'triangle', vol: 0.3, quando: i * 0.07 })); },
  escudo() { nota(2100, 0.08, { tipo: 'square', vol: 0.25, ate: 1500 }); nota(300, 0.12, { tipo: 'sawtooth', vol: 0.3, ate: 120 }); },
  explosao() { nota(120, 0.5, { tipo: 'sawtooth', vol: 0.8, ate: 30 }); nota(700, 0.15, { tipo: 'square', vol: 0.3, ate: 80 }); },
  dash() { nota(300, 0.14, { tipo: 'sawtooth', vol: 0.15, ate: 1200 }); },
  chefe() { [110, 98, 82].forEach((f, i) => nota(f, 0.4, { tipo: 'sawtooth', vol: 0.45, ate: f / 2, quando: i * 0.3 })); },
  vitoria() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => nota(f, 0.2, { tipo: 'triangle', vol: 0.35, quando: i * 0.13 })); },
  nivel() { [523, 659, 784, 1046].forEach((f, i) => nota(f, 0.16, { quando: i * 0.09 })); },
};

/** Melodia curta em loop, agendada um pouco à frente do relógio de áudio. */
function tocarMusica() {
  const passo = 0.18;
  const melodia = [392, 0, 494, 523, 587, 0, 523, 494, 440, 0, 392, 440, 494, 0, 294, 0];
  const baixo = [98, 147, 110, 147];
  let proximo = ctx.currentTime, i = 0;
  setInterval(() => {
    // se a aba ficou parada, retoma de agora em vez de despejar notas atrasadas
    if (proximo < ctx.currentTime) proximo = ctx.currentTime;
    while (proximo < ctx.currentTime + 0.3) {
      const n = i % melodia.length, quando = proximo - ctx.currentTime;
      if (melodia[n]) nota(melodia[n], passo * 0.9, { tipo: 'triangle', vol: 0.12, quando, canal: canalMusica });
      if (n % 4 === 0) nota(baixo[n / 4], passo * 3, { tipo: 'sine', vol: 0.25, quando, canal: canalMusica });
      proximo += passo;
      i++;
    }
  }, 100);
}
