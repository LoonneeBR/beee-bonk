// Estado e regras em tempo real: pastor, rebanho, saqueadores, melhorias.
import { CFG, MAPA, CURRAL } from './config.js';
import { alturaEm, pontoNaTrilha, forcaDoBonk, proximaMeta, dentro } from './logic.js';
import { Billboard, sombra } from './sprites.js';
import { som, beee } from './audio.js';

const DEGRAU = 0.15;
const acaso = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function criarJogo(cena, ui) {
  let ovelhas = [], fila = [], saqueadores = [], efeitos = [];
  let pastor, trilha, mods, estado;

  function ator(nome, x, z, escala = 1, raio = 0.3) {
    const a = { x, z, y: alturaEm(MAPA, x, z) ?? 0, vx: 0, vz: 0, vy: 0, sprite: new Billboard(nome, escala), sombra: sombra(raio) };
    cena.add(a.sprite.mesh, a.sombra);
    return a;
  }
  function remover(a) {
    cena.remove(a.sprite.mesh, a.sombra);
    a.sprite.descartar();
  }

  function pontoEmTerra(longeDe, minimo) {
    for (let i = 0; i < 200; i++) {
      const x = acaso(1, MAPA[0].length - 1), z = acaso(1, MAPA.length - 1);
      if (alturaEm(MAPA, x, z) === 0 && !dentro(CURRAL, x, z) && (!longeDe || dist({ x, z }, longeDe) >= minimo)) return { x, z };
    }
    return { x: 12, z: 10 };
  }

  /** Anda respeitando paredões; `podeCair` deixa empurrões jogarem o alvo na água. */
  function mover(a, dx, dz, podeCair = false) {
    for (const [mx, mz] of [[dx, 0], [0, dz]]) {
      const h = alturaEm(MAPA, a.x + mx, a.z + mz);
      if (h === null ? podeCair : h <= a.y + DEGRAU) {
        a.x += mx;
        a.z += mz;
      }
    }
  }
  /** Aplica a queda e retorna true se o ator está no chão. */
  function gravidade(a, dt) {
    const chao = alturaEm(MAPA, a.x, a.z) ?? -1;
    a.vy -= CFG.gravidade * dt;
    a.y += a.vy * dt;
    if (a.y <= chao) {
      a.y = chao;
      a.vy = 0;
    }
    return a.y === chao;
  }
  function desenhar(a, dt, fps) {
    a.sprite.mesh.position.set(a.x, a.y, a.z);
    a.sombra.position.set(a.x, (alturaEm(MAPA, a.x, a.z) ?? -0.98) + 0.02, a.z);
    a.sprite.animar(dt, fps);
  }
  function efeito(folha, x, y, z, escala = 1) {
    const b = new Billboard(folha, escala);
    b.tempo = 0;
    b.animar(0);
    b.mesh.position.set(x, y, z);
    cena.add(b.mesh);
    efeitos.push({ b, resta: b.folha.quadros / 14 });
  }

  function novaOvelha(longeDe = pastor) {
    const p = pontoEmTerra(longeDe, 5);
    const o = ator('sheep_idle', p.x, p.z, 0.9, 0.28);
    o.modo = 'solta';
    o.pausa = acaso(0, 2);
    ovelhas.push(o);
  }

  function novoSaqueador() {
    const p = pontoEmTerra(pastor, 8);
    const s = ator('raider_idle', p.x, p.z, 0.95, 0.35);
    s.tonto = 0.8; // tempo para o jogador perceber a chegada
    s.vida = estado.tempo > 150 && Math.random() < 0.3 ? 2 : 1;
    if (s.vida === 2) s.sprite.mesh.scale.setScalar(1.3); // o grandão aguenta dois bonks
    saqueadores.push(s);
    efeito('splash', s.x, s.y, s.z, 0.6);
  }

  function reiniciar() {
    [...ovelhas, ...saqueadores].forEach(remover);
    efeitos.forEach((e) => { cena.remove(e.b.mesh); e.b.descartar(); });
    if (pastor) remover(pastor);
    ovelhas = [];
    fila = [];
    saqueadores = [];
    efeitos = [];
    mods = { velocidade: 1, quiques: CFG.quiquesBase, forca: 1, pulo: 1, curral: 1 };
    estado = { tempo: 0, salvos: 0, bonks: 0, vidas: CFG.coracoes, nivel: 0, meta: CFG.metaMelhoria, onda: 6, invencivel: 0, curralEspera: 0 };
    pastor = ator('pawn_idle', 11.5, 10.5, 1, 0.35);
    trilha = [{ x: pastor.x, z: pastor.z }];
    for (let i = 0; i < CFG.ovelhasNoMapa; i++) novaOvelha();
    // três ovelhas já perto, para o primeiro bonk acontecer nos primeiros segundos
    ovelhas.slice(0, 3).forEach((o, i) => { o.x = [9.6, 13.4, 14.4][i]; o.z = 10.5; o.y = 0; });
    ui.atualizar(estado, 0);
  }

  function soltar(o, vx = 0, vz = 0) {
    o.modo = 'solta';
    o.vx = vx;
    o.vz = vz;
    o.vy = vx || vz ? 3 : 0;
    o.pausa = 1.2; // só pode ser recrutada de novo depois de se recompor
    o.ultimo = null;
    o.sprite.plano.rotation.z = 0;
  }

  function lancar(dir) {
    const o = fila.pop();
    if (!o) return ui.avisar('Sem ovelhas! Recrute mais.');
    // mira automática no saqueador mais próximo; sem alvo, vai para onde o pastor olha
    let alvo, menor = CFG.alcanceArremesso;
    for (const s of saqueadores) if (dist(s, pastor) < menor) { menor = dist(s, pastor); alvo = s; }
    const d = alvo ? { x: (alvo.x - pastor.x) / (menor || 1), z: (alvo.z - pastor.z) / (menor || 1) } : dir;
    Object.assign(o, {
      modo: 'voando', x: pastor.x, z: pastor.z, y: pastor.y + 0.6,
      vx: d.x * CFG.velArremesso, vz: d.z * CFG.velArremesso, vy: 2.2, quiques: mods.quiques,
    });
    o.sprite.lado = Math.sign(d.x) || 1;
    som.lanca();
  }

  function bonk(s, o) {
    const f = forcaDoBonk(fila.length) * mods.forca;
    const m = Math.hypot(o.vx, o.vz) || 1;
    s.vx = (o.vx / m) * CFG.empurrao * f;
    s.vz = (o.vz / m) * CFG.empurrao * f;
    s.vy = 4;
    s.tonto = 1.4;
    s.vida -= 1;
    estado.bonks++;
    som.bonk();
    efeito('dust', s.x, s.y, s.z, 1.6 * f);
  }

  function dano(s) {
    if (estado.invencivel > 0) return;
    estado.vidas--;
    estado.invencivel = 2;
    som.dano();
    ui.avisar('Ai! O rebanho se assustou!');
    // metade da fila se espalha
    for (const o of fila.splice(Math.floor(fila.length / 2))) soltar(o, acaso(-4, 4), acaso(-4, 4));
    const m = dist(s, pastor) || 1;
    pastor.vx = ((pastor.x - s.x) / m) * 6;
    pastor.vz = ((pastor.z - s.z) / m) * 6;
  }

  function atualizarPastor(dt, inp) {
    const noChao = gravidade(pastor, dt);
    const v = CFG.velocidade * mods.velocidade;
    mover(pastor, (inp.x * v + pastor.vx) * dt, (inp.z * v + pastor.vz) * dt);
    pastor.vx *= Math.exp(-6 * dt);
    pastor.vz *= Math.exp(-6 * dt);
    if (inp.pular && noChao) {
      pastor.vy = CFG.pulo * mods.pulo;
      som.pulo();
    }
    const m = Math.hypot(inp.x, inp.z);
    if (inp.x) pastor.sprite.lado = Math.sign(inp.x);
    if (m) pastor.dir = { x: inp.x / m, z: inp.z / m };
    pastor.sprite.usar(m ? 'pawn_run' : 'pawn_idle');
    if (dist(pastor, trilha[0]) > 0.08) {
      trilha.unshift({ x: pastor.x, z: pastor.z });
      if (trilha.length > 1200) trilha.pop();
    }
    if (inp.lancar) lancar(pastor.dir ?? { x: 1, z: 0 });
    pastor.sprite.mesh.visible = estado.invencivel <= 0 || Math.floor(estado.invencivel * 12) % 2 === 0;
  }

  function ovelhaNaFila(o, dt) {
    const p = pontoNaTrilha(trilha, (fila.indexOf(o) + 1) * CFG.espacoFila);
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz);
    if (d > 0.05) {
      const passo = Math.min(d, CFG.velocidade * mods.velocidade * 1.6 * dt);
      o.x += (dx / d) * passo; // a fila segue a trilha do pastor, inclusive no platô
      o.z += (dz / d) * passo;
      if (Math.abs(dx) > 0.02) o.sprite.lado = Math.sign(dx);
    }
    const chao = alturaEm(MAPA, o.x, o.z) ?? 0;
    if (o.y < chao - DEGRAU) o.vy = CFG.pulo * 0.9; // pulinho para subir o platô
    gravidade(o, dt);
    return d > 0.05;
  }

  function ovelhaVoando(o, dt) {
    o.x += o.vx * dt;
    o.z += o.vz * dt;
    o.vy -= CFG.gravidade * 0.35 * dt;
    o.y += o.vy * dt;
    o.sprite.plano.rotation.z += 14 * dt * o.sprite.lado;
    const alvo = saqueadores.find((s) => s !== o.ultimo && dist(s, o) < 0.75 && Math.abs(s.y - o.y) < 1.4);
    if (alvo) {
      bonk(alvo, o);
      o.ultimo = alvo;
      const prox = saqueadores.find((s) => s !== alvo && s.vida > 0 && dist(s, o) < 5);
      if (prox && o.quiques > 0) {
        o.quiques--;
        const d = dist(prox, o) || 1;
        o.vx = ((prox.x - o.x) / d) * CFG.velArremesso;
        o.vz = ((prox.z - o.z) / d) * CFG.velArremesso;
        o.vy = 2;
        beee(1.4);
      } else soltar(o, -o.vx * 0.2, -o.vz * 0.2);
    }
    if (o.modo === 'voando' && o.y <= (alturaEm(MAPA, o.x, o.z) ?? -1)) soltar(o);
  }

  function ovelhaSolta(o, dt) {
    o.pausa -= dt;
    if (o.pausa < -1.5) {
      o.pausa = acaso(1, 3);
      o.rumo = acaso(0, Math.PI * 2);
    }
    const andando = o.pausa < 0 && o.rumo !== undefined;
    if (andando) {
      mover(o, Math.cos(o.rumo) * 0.7 * dt, Math.sin(o.rumo) * 0.7 * dt);
      o.sprite.lado = Math.sign(Math.cos(o.rumo)) || 1;
    }
    mover(o, o.vx * dt, o.vz * dt, true);
    o.vx *= Math.exp(-3 * dt);
    o.vz *= Math.exp(-3 * dt);
    gravidade(o, dt);
    if (alturaEm(MAPA, o.x, o.z) === null && o.y <= -0.9) {
      // ovelha na água "nada" de volta para terra firme
      efeito('splash', o.x, -0.9, o.z, 0.8);
      som.agua();
      Object.assign(o, pontoEmTerra(pastor, 5), { y: 0, vx: 0, vz: 0 });
    }
    if (o.pausa < 0.9 && dist(o, pastor) < 0.7 && Math.abs(o.y - pastor.y) < 0.8) {
      o.modo = 'fila';
      fila.push(o);
      beee();
    }
    return andando;
  }

  function atualizarOvelhas(dt) {
    for (const o of [...ovelhas]) {
      let andando = true;
      if (o.modo === 'fila') andando = ovelhaNaFila(o, dt);
      else if (o.modo === 'voando') ovelhaVoando(o, dt);
      else andando = ovelhaSolta(o, dt);
      o.sprite.usar(andando ? 'sheep_move' : 'sheep_idle');
      desenhar(o, dt, 8);
    }
  }

  function atualizarSaqueadores(dt) {
    for (const s of [...saqueadores]) {
      const noChao = gravidade(s, dt);
      let andando = false;
      s.tonto -= dt;
      mover(s, s.vx * dt, s.vz * dt, true);
      s.vx *= Math.exp(-4 * dt);
      s.vz *= Math.exp(-4 * dt);
      const naAgua = alturaEm(MAPA, s.x, s.z) === null && s.y <= -0.9;
      if (naAgua || (s.vida <= 0 && s.tonto < 0.8 && noChao)) {
        efeito(naAgua ? 'splash' : 'dust', s.x, s.y, s.z, 1.4);
        if (naAgua) {
          som.agua();
          ui.avisar('TCHIBUM!');
        }
        remover(s);
        saqueadores.splice(saqueadores.indexOf(s), 1);
        continue;
      }
      if (s.tonto <= 0) {
        const dx = pastor.x - s.x, dz = pastor.z - s.z, d = Math.hypot(dx, dz) || 1;
        const v = CFG.velSaqueador * (1 + Math.min(estado.tempo / 600, 0.5));
        const ax = s.x, az = s.z;
        mover(s, (dx / d) * v * dt, (dz / d) * v * dt);
        if (Math.hypot(s.x - ax, s.z - az) < v * dt * 0.3 && noChao) s.vy = CFG.pulo; // preso: pula
        s.sprite.lado = Math.sign(dx) || 1;
        andando = true;
        if (d < 0.6 && Math.abs(pastor.y - s.y) < 0.8) dano(s);
      }
      // saqueador tonto balança
      s.sprite.plano.rotation.z = s.tonto > 0 ? Math.sin(estado.tempo * 25) * 0.15 : 0;
      s.sprite.usar(andando ? 'raider_run' : 'raider_idle');
      desenhar(s, dt, 9);
    }
  }

  function entregarNoCurral(dt) {
    estado.curralEspera -= dt;
    if (!fila.length || estado.curralEspera > 0 || !dentro(CURRAL, pastor.x, pastor.z)) return;
    estado.curralEspera = 0.18 / mods.curral;
    const o = fila.shift();
    remover(o);
    ovelhas.splice(ovelhas.indexOf(o), 1);
    estado.salvos++;
    som.salvo();
    efeito('dust', o.x, o.y, o.z, 1);
    novaOvelha();
    if (estado.salvos >= estado.meta) {
      estado.nivel++;
      estado.meta = proximaMeta(estado.meta, estado.nivel);
      som.nivel();
      ui.oferecerMelhoria(aplicarMelhoria);
    }
  }

  function aplicarMelhoria(id) {
    if (id === 'bota') mods.velocidade *= 1.12;
    if (id === 'quique') mods.quiques += 1;
    if (id === 'cabeca') mods.forca *= 1.25;
    if (id === 'mola') mods.pulo *= 1.12;
    if (id === 'porteira') mods.curral *= 1.6;
    if (id === 'coracao') estado.vidas++;
    ui.atualizar(estado, fila.length);
  }

  return {
    reiniciar,
    get pastor() { return pastor; },
    get estado() { return estado; },
    get contagem() { return { fila: fila.length, ovelhas: ovelhas.length, saqueadores: saqueadores.length }; },
    get saqueadores() { return saqueadores; },
    get ovelhas() { return ovelhas; },
    /** Um passo de simulação. Retorna true quando a partida acabou. */
    passo(dt, inp) {
      estado.tempo += dt;
      estado.invencivel -= dt;
      estado.onda -= dt;
      if (estado.onda <= 0) {
        estado.onda = Math.max(2.2, 7 - estado.tempo / 45);
        const teto = Math.min(CFG.maxSaqueadores, 2 + Math.floor(estado.tempo / 25));
        if (saqueadores.length < teto) novoSaqueador();
      }
      atualizarPastor(dt, inp);
      atualizarOvelhas(dt);
      atualizarSaqueadores(dt);
      entregarNoCurral(dt);
      desenhar(pastor, dt, 10);
      for (const e of [...efeitos]) {
        e.resta -= dt;
        e.b.animar(dt, 14);
        if (e.resta <= 0) {
          cena.remove(e.b.mesh);
          e.b.descartar();
          efeitos.splice(efeitos.indexOf(e), 1);
        }
      }
      ui.atualizar(estado, fila.length);
      return estado.vidas <= 0;
    },
  };
}
