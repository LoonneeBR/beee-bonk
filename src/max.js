// Max, o border collie: preso numa armadilha no 1º território; depois ganha a casinha (e leva ovelhas
// ao curral) e, com 3 ossos da Caveira, vira montaria com efeito de "estrela" por alguns segundos.
import { MAPA, MAX } from './config.js';
import { alturaEm, dentro } from './logic.js';
import { Billboard, sombra, material } from './sprites.js';
import { som, beee } from './audio.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * `jogo` dá acesso ao estado da partida (ver criarJogo): getters estado/pastor/curral/ovelhas/saqueadores
 * e as ações que o Max precisa (marcar, oferecerUso, criarAlcance, guardar, atropelar, efeito, flutuar...).
 */
export function criarMax(jogo) {
  const { cena, ui, regioes, casaCurral } = jogo;
  let regiaoPresa = null;          // terreno onde o Max está preso (sorteado)
  let preso = null, casinha = null, cao = null;
  let levadas = [];                // ovelhas que seguem o Max até o curral
  let ossos = [];                  // ossos no chão
  let espera = 0;                  // intervalo entre entregas no curral

  // a oeste da casa do curral: o curral cresce só até x=18, então os dois nunca se sobrepõem
  const portaDaCasinha = () => ({ x: casaCurral.x - 2.4, z: casaCurral.z + 1.4 });

  function bicho(nome, x, z, escala) {
    const b = new Billboard(nome, escala), s = sombra(0.5 * escala);
    const a = { x, z, y: alturaEm(MAPA, x, z) ?? 0, b, s };
    cena.add(b.mesh, s);
    posicionar(a, 0);
    return a;
  }
  function posicionar(a, dt, fps = 10) {
    a.b.mesh.position.set(a.x, a.y, a.z);
    a.s.position.set(a.x, a.y + 0.02, a.z);
    a.b.animar(dt, fps);
  }
  function apagar(a) {
    if (!a) return null;
    cena.remove(a.b.mesh, a.s);
    a.b.descartar();
    if (a.anel) jogo.removerAlcance(a.anel);
    return null;
  }

  function soltarOvelhas() {
    if (cao) cao.voltando = false;
    for (const o of levadas) { o.modo = 'solta'; o.espera = 1; }
    levadas = [];
  }
  function criarCao() {
    const p = portaDaCasinha();
    cao = bicho('max_parado', p.x + 0.2, p.z + 0.5, 0.8);
    cao.alvo = null;
    cao.parado = 0;
    cao.descanso = 0;
    cao.voltando = false; // com o lote fechado, entrega tudo antes de buscar mais
  }

  /* ---------- armadilha e casinha ---------- */

  /** Novo território: sorteia onde o Max está preso, ou monta a casinha se ele já foi salvo. */
  function povoar() {
    const e = jogo.estado;
    if (!e.maxSalvo) {
      const ids = Object.keys(regioes);
      regiaoPresa = ids[Math.floor(Math.random() * ids.length)];
      return;
    }
    if (e.territorio >= 1) montarCasa();
  }
  /** Casinha ao lado do curral, com a placa de ativação (ou o cão, se já foi paga). */
  function montarCasa() {
    const e = jogo.estado, p = portaDaCasinha();
    casinha = bicho('casinha', p.x, p.z - 0.3, 1);
    if (e.maxAtivo) criarCao();
    else jogo.marcar({ tipo: 'ativar', papel: 'max', nome: 'Casa do Max', x: p.x, z: p.z + 1.2 });
  }

  /** Comprou o terreno sorteado: o Max aparece preso nele. Devolve true se apareceu. */
  function terrenoComprado(regiao) {
    if (jogo.estado.maxSalvo || regiao !== regiaoPresa) return false;
    const info = regioes[regiao];
    // ao lado da construção da região, num chão plano e sem parede logo atrás (o sprite inclina para trás)
    const vagas = [[3, 0.5], [-3, 0.5], [2.5, -1.5], [-2.5, -1.5], [0, -3]];
    const [dx, dz] = vagas.find(([dx, dz]) => alturaEm(MAPA, info.x + dx, info.z + dz) === 0 && alturaEm(MAPA, info.x + dx, info.z + dz - 1) === 0) ?? vagas[0];
    preso = bicho('max_preso', info.x + dx, info.z + dz, 0.85);
    preso.anel = jogo.criarAlcance(preso.x, preso.z, MAX.alcance);
    return true;
  }

  function libertar() {
    const { x, z } = preso;
    jogo.estado.maxSalvo = true;
    preso = apagar(preso);
    for (let i = 0; i < 6; i++) jogo.erguer('coracao', x + (Math.random() - 0.5) * 1.4, 0.5 + Math.random() * 0.8, z + Math.random() * 0.4, 1.1, 1.4 + Math.random() * 0.8);
    jogo.efeito('dust', x, 0, z, 1.6);
    som.vitoria();
    ui.banner('Você soltou o Max! ❤', '#ff8fb0');
    if (jogo.estado.territorio >= 1) montarCasa();
    ui.avisar(casinha ? 'A casinha do Max está ao lado do curral!' : 'A partir do território vermelho ele ganha uma casinha ao lado do curral.');
  }

  function ativarCasa() {
    jogo.estado.maxAtivo = true;
    criarCao();
    ui.avisar('Max vai juntar ovelhas e levar ao curral para você!');
  }

  /* ---------- coleta ---------- */

  /** Anda em linha reta (o cão passa por platôs); só a água segura. */
  function andar(a, alvo, dt) {
    const dx = alvo.x - a.x, dz = alvo.z - a.z, d = Math.hypot(dx, dz);
    if (d < 0.05) return d;
    const k = Math.min(d, MAX.velocidade * dt) / d;
    if (a.atravessa || alturaEm(MAPA, a.x + dx * k, a.z) !== null) a.x += dx * k;
    if (a.atravessa || alturaEm(MAPA, a.x, a.z + dz * k) !== null) a.z += dz * k;
    a.y += ((alturaEm(MAPA, a.x, a.z) ?? a.y) - a.y) * Math.min(1, dt * 10);
    if (Math.abs(dx) > 0.1) a.b.lado = Math.sign(dx);
    return d;
  }

  function coletar(dt) {
    const e = jogo.estado;
    if (e.rebanhoSalvo) soltarOvelhas(); // o que sobra no mapa é a munição contra o chefe
    const livre = (o) => o.modo === 'solta' && !o.dourada && !o.bomba && o.y > -0.3 && !(o.maxEvita > e.tempo);
    if (cao.alvo && !livre(cao.alvo)) cao.alvo = null;
    cao.descanso -= dt;
    // não busca ovelha com o rebanho salvo, o curral cheio (nada de ponto de graça) ou na missão de ovelhas
    const pode = !e.rebanhoSalvo && !jogo.curralCheio && e.missao?.tipo !== 'ovelhas' && cao.descanso <= 0 && !cao.voltando;
    if (!pode) cao.alvo = null;
    if (pode && levadas.length < MAX.carga && !cao.alvo) {
      cao.alvo = jogo.ovelhas.filter(livre).sort((a, b) => dist(a, cao) - dist(b, cao))[0] ?? null;
      cao.parado = 0;
    }
    const curral = jogo.curral, meio = { x: curral.x + curral.w / 2, z: curral.z + curral.d / 2 };
    const porta = portaDaCasinha();
    const casa = { x: porta.x + 0.2, z: porta.z + 0.5 };
    if (levadas.length >= MAX.carga || (!cao.alvo && levadas.length)) cao.voltando = true;
    const destino = cao.voltando ? meio : cao.alvo ?? casa;
    const antes = { x: cao.x, z: cao.z };
    const falta = andar(cao, destino, dt);
    const andou = dist(antes, cao) > MAX.velocidade * dt * 0.3;
    cao.parado = andou || falta < 0.6 ? 0 : cao.parado + dt;
    if (cao.atravessa && alturaEm(MAPA, cao.x, cao.z) !== null && andou) cao.atravessa = false;
    if (cao.alvo && destino === cao.alvo) {
      if (falta < 0.6) {
        cao.alvo.modo = 'max';
        levadas.push(cao.alvo);
        beee(1.1);
        cao.alvo = null;
      } else if (cao.parado > 2) { // água no caminho: esquece esta por um tempo
        cao.alvo.maxEvita = e.tempo + 12;
        cao.alvo = null;
        cao.parado = 0;
      }
    } else if (cao.parado > 1.5) { // voltando e preso pela água: nada até a outra margem
      cao.atravessa = true;
      cao.parado = 0;
    }
    espera -= dt;
    if (cao.voltando && levadas.length && espera <= 0 && dentro(curral, cao.x, cao.z)) {
      espera = MAX.entrega;
      jogo.guardar(levadas.shift());
      if (!levadas.length) {
        cao.voltando = false;
        cao.descanso = MAX.descanso;
      }
    }
    cao.b.usar(andou ? 'max_corre' : 'max_parado');
    posicionar(cao, dt, 12);
  }

  /** Ovelha levada pelo Max: anda em fila atrás dele. */
  function seguir(o, dt) {
    const i = levadas.indexOf(o);
    if (!cao || i < 0) { o.modo = 'solta'; return false; }
    const alvo = { x: cao.x - cao.b.lado * 0.7 * (i + 1), z: cao.z + 0.1 * i };
    const k = Math.min(1, dt * 7);
    o.x += (alvo.x - o.x) * k;
    o.z += (alvo.z - o.z) * k;
    o.y += (cao.y - o.y) * k;
    o.sprite.lado = cao.b.lado;
    return dist(o, alvo) > 0.15;
  }

  /* ---------- ossos e montaria ---------- */

  /** Missão cumprida: a Caveira larga um osso perto do pastor. */
  function soltarOsso() {
    const p = jogo.pastor, curral = jogo.curral;
    let lugar = { x: p.x, z: p.z };
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, x = p.x + Math.cos(a) * 2.2, z = p.z + Math.sin(a) * 2.2;
      if (alturaEm(MAPA, x, z) === 0 && !dentro(curral, x, z)) { lugar = { x, z }; break; }
    }
    ossos.push(bicho('osso', lugar.x, lugar.z, 1.1));
    ui.avisar('A Caveira deixou um osso no chão!');
  }

  function montar() {
    const e = jogo.estado;
    e.ossos -= MAX.ossos;
    e.montado = MAX.montaria;
    soltarOvelhas();
    cao = apagar(cao); // o Max sai da coleta enquanto é montaria
    jogo.efeito('dust', jogo.pastor.x, jogo.pastor.y, jogo.pastor.z, 2);
    som.nivel();
    ui.banner(`MONTARIA! Atropele os inimigos (${MAX.montaria}s)`, '#ffd23f');
  }

  function desmontar() {
    const e = jogo.estado;
    e.montado = 0;
    e.invencivel = 1.5; // um respiro para sair do meio dos inimigos
    material('max_montaria').color.set(0xffffff);
    jogo.efeito('dust', jogo.pastor.x, jogo.pastor.y, jogo.pastor.z, 2);
    if (e.maxAtivo && casinha) criarCao();
  }

  function cavalgar(dt) {
    const e = jogo.estado, p = jogo.pastor;
    if ((e.montado -= dt) <= 0) return desmontar();
    // efeito estrela: a cor gira; nos últimos 3 s pisca em branco avisando o fim
    const cor = material('max_montaria').color;
    if (e.montado < 3 && Math.floor(e.montado * 8) % 2) cor.set(0xffffff);
    else cor.setHSL((e.tempo * 1.4) % 1, 1, 0.72);
    for (const s of jogo.saqueadores) if (s.vida > 0 && dist(s, p) < MAX.contato && Math.abs(s.y - p.y) < 1.4) jogo.atropelar(s);
  }

  function atualizar(dt) {
    const e = jogo.estado;
    if (preso) jogo.oferecerUso(preso.anel, preso, MAX.alcance, 'Soltar o Max', libertar);
    for (const o of [...ossos]) {
      o.y = 0.25 + Math.sin(e.tempo * 4) * 0.1;
      posicionar(o, 0);
      if (dist(o, jogo.pastor) > 0.9 || jogo.pastor.y > 1.2) continue;
      ossos.splice(ossos.indexOf(o), 1);
      apagar(o);
      e.ossos++;
      som.compra();
      jogo.flutuar('+1 osso', jogo.pastor.x, jogo.pastor.y + 2, jogo.pastor.z, '#f6eed8', 1.2);
      if (!e.maxSalvo && e.ossos >= MAX.ossos) ui.avisar('Solte o Max da armadilha para montar nele!');
    }
    if (e.montado > 0) cavalgar(dt);
    else if (e.maxSalvo && e.ossos >= MAX.ossos) montar();
    else if (cao) coletar(dt);
    if (casinha) posicionar(casinha, 0);
  }

  /** Troca de território ou nova partida. */
  function limpar() {
    const e = jogo.estado;
    if (e) {
      e.ossos += ossos.length; // osso que ficou no chão vai junto
      e.montado = 0;
      material('max_montaria').color.set(0xffffff);
    }
    preso = apagar(preso);
    casinha = apagar(casinha);
    cao = apagar(cao);
    ossos.forEach(apagar);
    ossos = [];
    levadas = [];
  }

  return {
    povoar, limpar, atualizar, terrenoComprado, ativarCasa, soltarOsso, seguir,
    /** O sorteio de mina evita a armadilha. */
    perto: (p) => !!preso && dist(preso, p) < 3,
    get preso() { return preso; },
    get cao() { return cao; },
    get casinha() { return casinha; },
    get ossos() { return ossos; },
    get levadas() { return levadas; },
  };
}
