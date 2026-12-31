// Estado e regras em tempo real: pastor, rebanho, inimigos, moedas, expansões, chefe e territórios.
import * as THREE from 'three';
import { CFG, CAMPANHA, MELHORIAS, MAPA, REGIOES, PONTOS, MISSAO, MINA, CORRIDA, MISSAO_COMBO, ALCANCE, ATIVACAO, MAX } from './config.js';
import { alturaEm, pontoNaTrilha, forcaDoBonk, proximaMeta, dentro, ondaEm, curralNo, custoExpansao, nivelExigido, tetoMelhoria, sortearConstrucoes, trazerPara, comboMult, progressoTerritorio, carregarAtivacao } from './logic.js';
import { Billboard, Rotulo, RotuloPontos, sombra, material } from './sprites.js';
import { som, beee } from './audio.js';
import { criarMax } from './max.js';

const DEGRAU = 0.15;
const geoFlecha = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); // deitada, ponta para +x
const acaso = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const SALTO = ['canaliza', 'sobe', 'alvo', 'queda', 'impacto']; // fases do salto do chefe

// Regiões compráveis: onde fica o edifício (x,z) e a placa de compra do terreno (px,pz) na ilha inicial.
// Cada partida sorteia que edifício nasce em cada uma (ver sortearConstrucoes).
const REGIOES_INFO = {
  oeste: { nome: 'Oeste', x: 4.5, z: 14.5, px: 9.5, pz: 17.5 },
  leste: { nome: 'Leste', x: 35.5, z: 14.5, px: 30.5, pz: 17.5 },
  norte: { nome: 'Norte', x: 19.5, z: 4.8, px: 19.5, pz: 10.5 },
  sul: { nome: 'Sul', x: 19.5, z: 25.5, px: 19.5, pz: 21.5 },
  noroeste: { nome: 'Noroeste', x: 5.5, z: 4.8, px: 10.5, pz: 11.5 },
  nordeste: { nome: 'Nordeste', x: 33.5, z: 4.8, px: 29.5, pz: 11.5 },
  sudoeste: { nome: 'Sudoeste', x: 5.5, z: 25.5, px: 14.5, pz: 22.5 },
  sudeste: { nome: 'Sudeste', x: 33.5, z: 25.5, px: 27.5, pz: 21.5 },
};
const SPRITE_TIPO = {
  torre: { nome: 'tower', escala: 0.75 },
  mosteiro: { nome: 'monastery', escala: 0.6 },
  comerciante: { nome: 'house', escala: 0.9 },
  quartel: { nome: 'barracks', escala: 0.7 },
  arquearia: { nome: 'archery', escala: 0.7 },
};
const NOME_TIPO = { arquearia: 'arquearia (mais risco, mais pontos)', torre: 'torre de arqueiro', mosteiro: 'mosteiro (bênção do monge)', comerciante: 'comerciante', quartel: 'quartel (ovelha-bomba)' };
const PORTAL = { x: 27.5, z: 18.5 };

export function criarJogo(cena, ui, mundo) {
  let ovelhas = [], fila = [], saqueadores = [], efeitos = [], flechas = [], moedas = [], tiros = [];
  let pastor, trilha, mods, estado, curral = curralNo(0);
  // o risco (Arquearia) acelera as ondas até o fim da partida
  const ondaAtual = () => ondaEm(estado.tempoTerr + 60 * estado.territorio, CFG.maxSaqueadores, { ...terr(), risco: estado.risco });
  let marcadores = [], construcoes = [], torres = [], portal = null, chefe = null, minas = [], alvoSalto = null, onda = null, tremor = 0, aneisCorrida = [], caveira = null, caveiraProx = 0, flutuantes = [];
  let usaveis = []; // o que está ao alcance neste quadro: só o mais próximo carrega
  const carga = { chave: null, t: 0, trava: null, avisado: null };

  const terr = () => CAMPANHA.territorios[estado.territorio];
  /** Nome da folha de sprite do inimigo no território atual (ex.: raider_run_y). */
  const spr = (papel, acao) => `${papel}_${acao}_${terr().id}`;

  function ator(nome, x, z, escala = 1, raio = 0.3, tinta = null) {
    const a = { x, z, y: alturaEm(MAPA, x, z) ?? 0, vx: 0, vz: 0, vy: 0, sprite: new Billboard(nome, escala, tinta), sombra: sombra(raio) };
    cena.add(a.sprite.mesh, a.sombra);
    return a;
  }
  /** Círculo no chão que mostra o alcance de interação. */
  function criarAlcance(x, z, raio) {
    const m = new THREE.Mesh(new THREE.RingGeometry(raio - 0.1, raio, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
    m.position.set(x, 0.045, z);
    cena.add(m);
    return m;
  }
  /** Arco verde que enche em sentido horário, a partir do topo, por cima do círculo (filho dele). */
  function desenharCarga(anel, raio, progresso) {
    let arco = anel.userData.arco;
    if (!arco) {
      arco = anel.userData.arco = new THREE.Mesh(
        new THREE.RingGeometry(raio - 0.18, raio + 0.02, 96, 1, Math.PI / 2, -Math.PI * 2).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x35e04a, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      );
      arco.position.y = 0.008;
      anel.add(arco);
    }
    arco.geometry.setDrawRange(0, Math.round(progresso * 96) * 6);
    arco.visible = progresso > 0;
  }
  function descartarCarga(anel) {
    const arco = anel.userData.arco;
    if (!arco) return;
    anel.remove(arco);
    arco.geometry.dispose();
    arco.material.dispose();
    delete anel.userData.arco;
  }
  function removerAlcance(m) {
    descartarCarga(m);
    cena.remove(m);
    m.geometry.dispose();
    m.material.dispose();
  }
  /** Deixa o círculo branco; se o pastor está dentro, entra na disputa. `impedido` é o motivo para não carregar. */
  function oferecerUso(anel, alvo, raio, texto, acao, alturaMax = 0.5, impedido = null) {
    anel.material.color.set(0xffffff);
    anel.material.opacity = 0.4;
    if (anel.userData.arco) anel.userData.arco.visible = false;
    const d = dist(alvo, pastor);
    if (d <= raio && pastor.y <= alturaMax) usaveis.push({ d, anel, texto, acao, impedido, x: alvo.x, z: alvo.z, raio });
  }
  /** Carrega o círculo mais próximo enquanto o pastor fica parado nele; cheio, executa a ação. */
  function resolverUso(dt, inp) {
    const alvo = usaveis.sort((a, b) => a.d - b.d)[0];
    usaveis = [];
    const impedido = alvo?.impedido;
    const { progresso, ativou } = carregarAtivacao(carga, {
      alvo: impedido ? null : alvo, pastor, dt, tempo: ATIVACAO.tempo,
      parado: Math.hypot(inp.x, inp.z) < ATIVACAO.zonaMorta,
    });
    // sem ouro ou nível: avisa o motivo uma vez por visita ao círculo
    if (impedido && carga.avisado !== alvo.anel) ui.avisar(impedido);
    carga.avisado = impedido ? alvo.anel : null;
    ui.usar(alvo && !impedido && !carga.trava ? alvo.texto : null);
    if (!alvo || impedido) return;
    desenharCarga(alvo.anel, alvo.raio, progresso);
    if (ativou && !ui.pausado) {
      alvo.anel.userData.arco.visible = false;
      ui.usar(null);
      alvo.acao();
    }
  }
  function remover(a) {
    cena.remove(a.sprite.mesh, a.sombra);
    a.sprite.descartar();
  }

  function pontoEmTerra(longeDe, minimo) {
    for (let i = 0; i < 300; i++) {
      const x = acaso(1, MAPA[0].length - 1), z = acaso(1, MAPA.length - 1);
      if (alturaEm(MAPA, x, z) === 0 && !dentro(curral, x, z) && (!longeDe || dist({ x, z }, longeDe) >= minimo)) return { x, z };
    }
    return { x: CFG.inicio.x, z: CFG.inicio.z };
  }

  /** Anda respeitando paredões; `podeCair` deixa empurrões jogarem o alvo na água. */
  function mover(a, dx, dz, podeCair = false) {
    for (const [mx, mz] of [[dx, 0], [0, dz]]) {
      const h = alturaEm(MAPA, a.x + mx, a.z + mz);
      // O sprite é inclinado para trás: colado na frente de um platô ele "afunda" na parede.
      // Quem está no chão fica a CFG.folgaParede de distância do paredão (ao norte).
      // Quem já está na faixa (empurrado, nascido ali) pode sair, mas não avançar mais.
      const naFaixa = (x, z) => (alturaEm(MAPA, x, z - CFG.folgaParede) ?? 0) > a.y + DEGRAU;
      const encostaNaParede = naFaixa(a.x + mx, a.z + mz) && (!naFaixa(a.x, a.z) || mz < 0);
      if (h === null ? podeCair : h <= a.y + DEGRAU && !encostaNaParede) {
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

  /** Sprite que sobe e some (ouro da missão, corações). */
  function erguer(folha, x, y, z, escala = 1, dura = 1.8) {
    const b = new Billboard(folha, escala);
    b.mesh.position.set(x, y, z);
    cena.add(b.mesh);
    efeitos.push({ b, resta: dura, sobe: true });
  }

  /* ---------- ovelhas ---------- */

  /** `tinta`: cor opcional (ovelha-bomba). */
  function novaOvelha(longeDe = pastor, tinta = null) {
    const p = pontoEmTerra(longeDe, 5);
    const o = ator('sheep_idle', p.x, p.z, 0.9, 0.28, tinta);
    o.modo = 'solta';
    o.pausa = acaso(0, 2);
    ovelhas.push(o);
    return o;
  }

  /* ---------- moedas ---------- */

  function soltarMoedas(x, z, y, qtd) {
    for (let i = 0; i < qtd; i++) {
      const b = new Billboard('coin', 0.5);
      cena.add(b.mesh);
      const ang = acaso(0, Math.PI * 2), v = acaso(1, 3);
      moedas.push({ x, z, y: y + 0.4, vx: Math.cos(ang) * v, vz: Math.sin(ang) * v, vy: acaso(3, 5), b, idade: 0 });
    }
  }
  function removerMoeda(m) {
    cena.remove(m.b.mesh);
    m.b.descartar();
    moedas.splice(moedas.indexOf(m), 1);
  }
  function atualizarMoedas(dt) {
    for (const m of [...moedas]) {
      m.idade += dt;
      const chao = alturaEm(MAPA, m.x, m.z);
      m.vy -= CFG.gravidade * dt;
      m.x += m.vx * dt;
      m.z += m.vz * dt;
      m.y += m.vy * dt;
      if (chao !== null && m.y < chao + 0.15) {
        m.y = chao + 0.15;
        m.vy = m.vy < -2 ? -m.vy * 0.4 : 0;
        m.vx *= 0.7;
        m.vz *= 0.7;
      }
      const d = dist(m, pastor);
      if (m.idade > 0.5 && d < 2.4 * mods.ima) { // ímã: a moeda voa até o pastor (alcance cresce com a melhoria)
        m.x += ((pastor.x - m.x) / (d || 1)) * 7 * mods.ima * dt;
        m.z += ((pastor.z - m.z) / (d || 1)) * 7 * mods.ima * dt;
      }
      if (m.idade > 0.3 && d < 0.8 && Math.abs(pastor.y + 0.3 - m.y) < 1.3) {
        estado.moedas++;
        som.moeda();
        if (!estado.viuMoeda) {
          estado.viuMoeda = true;
          ui.avisar('Moedas! Compre terrenos nas placas douradas.');
        }
        removerMoeda(m);
        continue;
      }
      if (m.idade > CAMPANHA.duracaoMoeda || m.y < -3) {
        removerMoeda(m);
        continue;
      }
      m.b.mesh.visible = m.idade < CAMPANHA.duracaoMoeda - 3 || Math.floor(m.idade * 8) % 2 === 0; // pisca ao sumir
      m.b.mesh.position.set(m.x, m.y, m.z);
      m.b.animar(dt, 1);
    }
  }

  /* ---------- inimigos ---------- */

  function novoSaqueador() {
    const onda = ondaAtual();
    const arqueiros = saqueadores.filter((i) => i.tipo === 'archer').length;
    // garante o primeiro arqueiro e depois mistura com os guerreiros
    const tipo = arqueiros < onda.maxArqueiros && (arqueiros === 0 || Math.random() < 0.35) ? 'archer' : 'raider';
    const p = pontoEmTerra(pastor, 7);
    const s = ator(spr(tipo, 'idle'), p.x, p.z, 0.95, 0.35);
    s.tipo = tipo;
    s.golpe = null;
    s.recarga = 0.4;
    s.tonto = 0.7; // tempo para o jogador perceber a chegada
    s.grande = tipo === 'raider' && Math.random() < onda.chanceGrandao;
    s.vida = estado.territorio + 1 + (s.grande ? 1 : 0); // amarelo 1 hit, vermelho 2, preto 3; o grandão aguenta +1
    if (s.grande) s.sprite.mesh.scale.setScalar(1.3); // o grandão aguenta dois bonks
    saqueadores.push(s);
    efeito('splash', s.x, s.y, s.z, 0.6);
  }

  /* ---------- reinício e territórios ---------- */

  /** Remove tudo que é dinâmico (menos o pastor): ovelhas, inimigos, moedas, construções, chefe. */
  function limparMundo() {
    setaPortal.visible = setaChefe.visible = setaCorrida.visible = setaCaveira.visible = setaCurral.visible = false;
    removerCaveira();
    max.limpar();
    [...ovelhas, ...saqueadores].forEach(remover);
    efeitos.forEach((e) => { cena.remove(e.b.mesh); e.b.descartar(); });
    flechas.forEach((f) => cena.remove(f.mesh));
    tiros.forEach((t) => cena.remove(t.mesh));
    [...moedas].forEach(removerMoeda);
    marcadores.forEach(removerMarcador);
    construcoes.forEach((c) => {
      if (c.anel) removerAlcance(c.anel);
      cena.remove(c.b.mesh, c.s);
      c.b.descartar();
      if (c.monge) { cena.remove(c.monge.mesh); c.monge.descartar(); }
      if (c.mongeRot) { cena.remove(c.mongeRot.mesh); c.mongeRot.descartar(); }
    });
    for (const t of torres) { cena.remove(t.arqueiro.mesh); t.arqueiro.descartar(); }
    minas.forEach((m) => { cena.remove(m.b.mesh, m.s); m.b.descartar(); });
    minas = [];
    limparAneisCorrida();
    flutuantes.forEach(removerFlutuante);
    flutuantes = [];
    if (portal) removerPortal();
    removerAlvo();
    assentar();
    tremor = 0;
    if (chefe) { remover(chefe); chefe.rotulo.mesh.parent?.remove(chefe.rotulo.mesh); chefe.rotulo.descartar(); }
    ovelhas = [];
    fila = [];
    saqueadores = [];
    efeitos = [];
    flechas = [];
    tiros = [];
    marcadores = [];
    construcoes = [];
    torres = [];
    chefe = null;
    ui.chefe(null);
  }

  /** Povoa a ilha inicial: ovelhas, pontos de compra. */
  function povoar() {
    for (let i = 0; i < CFG.ovelhasNoMapa; i++) novaOvelha();
    // três ovelhas já perto, para o primeiro bonk acontecer nos primeiros segundos
    ovelhas.slice(0, 3).forEach((o, i) => { o.x = [17.6, 21.4, 22.4][i]; o.z = 18.5; o.y = 0; });
    estado.layout = sortearConstrucoes(Object.keys(REGIOES_INFO), Math.random); // muda a cada partida e a cada território
    for (const [regiao, r] of Object.entries(REGIOES_INFO)) marcadores.push(criarMarcador({ tipo: 'expansao', regiao, nome: r.nome, x: r.px, z: r.pz }));
    estado.compras = {};
    estado.expansoes = 0;
    estado.bomba = false;
    estado.bombaEm = 0;
    max.povoar();
  }

  function reiniciar() {
    limparMundo();
    Object.assign(carga, { chave: null, t: 0, trava: null, avisado: null });
    if (pastor) remover(pastor);
    mundo.fechar();
    mods = { velocidade: 1, quiques: CFG.quiquesBase, forca: 1, pulo: 1, curral: 1, ima: 1 };
    curral = curralNo(0);
    mundo.ajustarCurral(curral);
    estado = {
      tempo: 0, tempoTerr: 0, salvos: 0, bonks: 0, vidas: CFG.coracoes, vidaMax: CFG.coracoes, niveis: {}, nivel: 0,
      meta: CFG.metaMelhoria, onda: 4, recarga: 0, invencivel: 0, curralEspera: 0,
      combo: 0, comboT: 0, comboMax: 0, comboPontos: 0, abates: 0, pontosAbate: 0, douradas: 0, fileiraMax: 0, vidasCompradas: 0, missoes: 0, perdidas: 0, risco: 0, riscoTerr: 0, corrida: null, corridasFeitas: 0, corridaInvalida: false, corridaTerr: false, missao: null, missaoEm: acaso(...MISSAO.primeira),
      moedas: 0, territorio: 0, nivelBase: 0, maxSalvo: false, maxAtivo: false, ossos: 0, montado: 0, bencao: false, dash: false, pulo2: false, impacto: false, dashT: 0, dashRecarga: 0, vitoria: false, rebanhoSalvo: false, tempoParado: 0, loja: false, lojaComprou: {},
    };
    pastor = ator('pawn_idle', CFG.inicio.x, CFG.inicio.z, 1, 0.35);
    trilha = [{ x: pastor.x, z: pastor.z }];
    povoar();
    ui.dashLiberado(false);
    ui.impactoLiberado(false);
    ui.atualizar(estado, 0);
  }

  /** Passa ao próximo território: só a ilha inicial de novo, mas com todos os buffs. */
  function proximoTerritorio() {
    if (estado.corrida?.estado === 'ativa') estado.corridaInvalida = true; // trocou pelo portal com a corrida em andamento
    estado.corrida = null;
    estado.corridaTerr = false;
    estado.riscoTerr = 0; // os 3 níveis de risco são por território; o risco acumulado fica
    limparMundo();
    mundo.fechar();
    estado.territorio++;
    estado.nivelBase = estado.nivel; // o curral recomeça pequeno e volta a crescer no território novo
    curral = curralNo(estado.niveis.curral ?? 0);
    mundo.ajustarCurral(curral);
    estado.rebanhoSalvo = false;
    estado.tempoTerr = 0;
    estado.onda = 6;
    estado.vidas = estado.vidaMax;
    estado.invencivel = 2;
    estado.loja = false;
    estado.lojaComprou = {};
    estado.bencao = false; // o monge oferece uma nova bênção neste território
    Object.assign(pastor, { x: CFG.inicio.x, z: CFG.inicio.z, y: 0, vx: 0, vz: 0, vy: 0 });
    trilha = [{ x: pastor.x, z: pastor.z }];
    povoar();
    som.nivel();
    anunciarTerritorio();
  }
  /** Cartaz de chegada (jogo pausado): deixa claro que é um território novo, mais difícil, e não um recomeço. */
  function anunciarTerritorio() {
    const n = estado.territorio, t = terr();
    ui.novoTerritorio({
      novidades: n === 1, // no vermelho, 3 cartões das mecânicas novas
      nome: t.nome,
      cor: t.cor,
      torre: n,
      fita: n === 1 ? '' : 'fita-azul',
      sub: `Território ${n + 1} de ${CAMPANHA.territorios.length}: a dificuldade aumentou!`,
      perigos: [
        `Inimigos aguentam ${n + 1} golpes`,
        `Eles correm ${Math.round((t.vel - 1) * 100)}% mais rápido`,
        'Mais inimigos, mais arqueiros e mais grandões',
        'O chefe está mais forte e se cansa por menos tempo',
      ],
    });
  }

  /* ---------- arremesso e golpes ---------- */

  function soltar(o, vx = 0, vz = 0) {
    o.modo = 'solta';
    o.vx = vx;
    o.vz = vz;
    o.vy = vx || vz ? 3 : 0;
    o.pausa = 1.2;
    o.espera = 1.2; // só pode ser recrutada de novo depois de se recompor
    o.ultimo = null;
    o.sprite.plano.rotation.z = 0;
  }

  /** Sem ovelhas na fila o pastor ainda ataca: uma martelada que empurra (sem dano) quem estiver à frente. */
  function marteladaSemOvelha() {
    const lado = pastor.sprite.lado || 1;
    som.bonk();
    efeito('dust', pastor.x + lado * 0.7, pastor.y, pastor.z, 1);
    for (const s of saqueadores) {
      const dx = s.x - pastor.x, dz = s.z - pastor.z, d = Math.hypot(dx, dz);
      if (d > 1.6 || dx * lado < -0.2 || Math.abs(s.y - pastor.y) > 1) continue;
      golpear(s, dx / (d || 1), dz / (d || 1), 0.9, 0);
    }
    if (!estado.avisouSemOvelha) {
      estado.avisouSemOvelha = true;
      ui.avisar('Sem ovelhas: martelada! Recrute mais para arremessar.');
    }
  }

  function lancar(dir, escolhido) {
    if (estado.recarga > 0) return;
    estado.recarga = CFG.recargaArremesso;
    pastor.golpe = 0;
    const ib = fila.findIndex((x) => x.bomba); // a ovelha-bomba sai primeiro
    // a ovelha dourada nunca é arremessada: ela é entregue no curral
    const ult = fila.map((x) => !x.dourada).lastIndexOf(true);
    const o = ib >= 0 ? fila.splice(ib, 1)[0] : ult >= 0 ? fila.splice(ult, 1)[0] : null;
    if (!o) return marteladaSemOvelha();
    // mira híbrida: o inimigo clicado tem prioridade; sem clique em inimigo, vai no mais próximo
    let alvo = escolhido && ((escolhido === chefe && !chefe.noAr) || saqueadores.includes(escolhido)) && escolhido.vida > 0 ? escolhido : null;
    if (!alvo) {
      let menor = CFG.alcanceArremesso;
      for (const s of saqueadores) if (s.vida > 0 && dist(s, pastor) < menor) { menor = dist(s, pastor); alvo = s; }
      // o chefe só entra na mira automática quando pode levar dano, ou quando não há mais ninguém
      if (chefe && !chefe.noAr && dist(chefe, pastor) < (chefe.fase === 'cansado' || !alvo ? menor : 0)) alvo = chefe;
    }
    const longe = alvo ? dist(alvo, pastor) || 1 : 1;
    const d = alvo ? { x: (alvo.x - pastor.x) / longe, z: (alvo.z - pastor.z) / longe } : dir;
    Object.assign(o, {
      modo: 'voando', x: pastor.x, z: pastor.z, y: pastor.y + 0.6,
      vx: d.x * CFG.velArremesso, vz: d.z * CFG.velArremesso, vy: 2.2, quiques: mods.quiques,
    });
    o.sprite.lado = Math.sign(d.x) || 1;
    pastor.sprite.lado = o.sprite.lado;
    som.lanca();
  }

  /* ---------- combo e pontos ---------- */

  /** Um acerto do pastor: sobe o combo (zera se ficar 3 s sem acertar ou levar dano) e pontua × combo. */
  function acerto() {
    if (!estado.combo) estado.comboPontos = 0;
    estado.bonks++;
    estado.combo++;
    estado.comboT = PONTOS.janelaCombo;
    estado.comboMax = Math.max(estado.comboMax, estado.combo);
    if (estado.missao?.tipo === 'combo') estado.missao.feitas = estado.combo; // a missão mostra o mesmo número do combo
    const pontos = PONTOS.acerto * comboMult(estado.combo);
    estado.pontosAbate += pontos;
    estado.comboPontos += pontos;
    return pontos;
  }
  function premiarAbate(valor) {
    estado.abates++;
    const pontos = valor * comboMult(estado.combo);
    estado.pontosAbate += pontos;
    estado.comboPontos += pontos;
    return pontos;
  }
  /** Fim do combo (tempo esgotado ou dano): avisa o total que ele rendeu. */
  function fimCombo() {
    if (estado.combo >= 2) ui.fimCombo(estado.combo, estado.comboPontos);
    estado.combo = 0;
    const m = estado.missao; // missão de combo: quebrou antes do alvo, recomeça a contagem
    if (m?.tipo === 'combo' && m.feitas < m.alvo) m.feitas = 0;
  }

  /** Texto que sobe e some (pontos sobre o inimigo, "-1" sobre o pastor). */
  function flutuar(texto, x, y, z, cor, tamanho = 1) {
    subir(new Rotulo(texto, cor), x, y, z, tamanho);
  }
  /** Pontos ganhos: mesma letra dourada do placar. */
  function flutuarPontos(pontos, x, y, z, tamanho = 1) {
    subir(new RotuloPontos(`+${pontos}`), x, y, z, tamanho);
  }
  function subir(r, x, y, z, tamanho) {
    r.plano.material.depthTest = false; // nunca fica escondido atrás do cenário
    r.plano.renderOrder = 6;
    r.mesh.scale.setScalar(tamanho);
    r.mesh.position.set(x, y, z);
    cena.add(r.mesh);
    flutuantes.push({ r, resta: 1 });
  }
  function removerFlutuante(f) {
    cena.remove(f.r.mesh);
    f.r.descartar();
  }

  /** Empurra e fere um inimigo comum; solta moedas quando ele cai. Serve ao bonk e à torre. */
  /** `credito`: o abate vale pontos (bonk e bomba do pastor; a torre não pontua). */
  function golpear(s, nx, nz, forca, dano = 1, credito = false, doAcerto = 0) {
    s.vx = nx * CFG.empurrao * forca;
    s.vz = nz * CFG.empurrao * forca;
    s.vy = 4;
    s.tonto = 1.1;
    s.golpe = null; // a pancada interrompe o ataque
    s.vida -= dano;
    if (s.vida <= 0 && !s.pagou) {
      s.pagou = true;
      soltarMoedas(s.x, s.z, s.y, s.grande ? CAMPANHA.moedas.grandao : CAMPANHA.moedas[s.tipo]);
      if (credito) { // mostra o que este golpe rendeu (acerto + abate)
        const pontos = doAcerto + premiarAbate(s.grande ? PONTOS.abate.grandao : PONTOS.abate[s.tipo] ?? PONTOS.abate.raider);
        flutuarPontos(pontos, s.x, s.y + (s.grande ? 2.3 : 1.8), s.z);
      }
    }
    efeito('dust', s.x, s.y, s.z, 1.6 * forca);
  }

  function bonk(s, o) {
    const f = forcaDoBonk(fila.length) * mods.forca;
    const m = Math.hypot(o.vx, o.vz) || 1;
    const pontos = acerto();
    som.bonk();
    golpear(s, o.vx / m, o.vz / m, f, 1, true, pontos);
  }

  function dano(s) {
    if (estado.invencivel > 0 || estado.dashT > 0 || estado.montado > 0) return;
    if (estado.vidas <= 1 && sacrificar()) return; // última vida: uma ovelha morre no lugar do pastor
    estado.vidas--;
    fimCombo(); // levar dano quebra o combo
    flutuar('-1', pastor.x, pastor.y + 2, pastor.z, '#ff4a3a', 1.4);
    estado.invencivel = CFG.invencivel;
    som.dano();
    ui.flashDano();
    ui.avisar('Ai! O rebanho se assustou!');
    // metade da fila se espalha
    for (const o of fila.splice(Math.floor(fila.length / 2))) soltar(o, acaso(-4, 4), acaso(-4, 4));
    const m = dist(s, pastor) || 1;
    pastor.vx = ((pastor.x - s.x) / m) * 6;
    pastor.vz = ((pastor.z - s.z) / m) * 6;
  }

  /** Antimorte: tira uma ovelha comum da fila (nunca a dourada nem a bomba). Devolve false se não houver. */
  function sacrificar() {
    const o = fila.findLast((x) => !x.bomba && !x.dourada);
    if (!o) return false;
    fila.splice(fila.indexOf(o), 1);
    ovelhas.splice(ovelhas.indexOf(o), 1);
    remover(o);
    efeito('explosao', o.x, o.y, o.z, 1);
    beee(0.6);
    novaOvelha(); // outra nasce no pasto: sem isso faltaria munição contra o chefe
    estado.perdidas++;
    estado.invencivel = CFG.invencivel;
    flutuar('-1 ovelha', pastor.x, pastor.y + 2, pastor.z, '#ff4a3a', 1.2);
    ui.flashDano();
    ui.banner('Uma ovelha se sacrificou por você!', '#ff7b6b');
    return true;
  }

  /** Onda de choque da aterrissagem: empurra os inimigos próximos para longe (sem dano). */
  function impactoNoChao() {
    const { raio, forca } = CAMPANHA.impacto;
    efeito('dust', pastor.x, pastor.y, pastor.z, 3.2);
    som.bonk();
    const empurrar = (a) => {
      const d = dist(a, pastor) || 0.01;
      return d < raio && Math.abs(a.y - pastor.y) < 1.3 ? [(a.x - pastor.x) / d, (a.z - pastor.z) / d] : null;
    };
    for (const s of saqueadores) {
      const n = empurrar(s);
      if (n) golpear(s, n[0], n[1], forca, 0);
    }
    if (chefe && chefe.fase !== 'morto' && !chefe.noAr) {
      const n = empurrar(chefe);
      if (n) mover(chefe, n[0] * 1.6, n[1] * 1.6);
    }
  }

  function atualizarPastor(dt, inp) {
    const noChao = gravidade(pastor, dt);
    const v = CFG.velocidade * mods.velocidade;
    const m = Math.hypot(inp.x, inp.z);
    if (m) pastor.dir = { x: inp.x / m, z: inp.z / m };
    estado.dashRecarga -= dt;
    if (inp.dash && estado.dash && estado.dashRecarga <= 0) {
      estado.dashT = CAMPANHA.dash.duracao;
      estado.dashRecarga = CAMPANHA.dash.recarga;
      efeito('dust', pastor.x, pastor.y, pastor.z, 1);
      som.dash();
    }
    if (estado.dashT > 0) {
      estado.dashT -= dt;
      const d = pastor.dir ?? { x: pastor.sprite.lado, z: 0 };
      mover(pastor, d.x * CAMPANHA.dash.velocidade * dt, d.z * CAMPANHA.dash.velocidade * dt);
    } else {
      mover(pastor, (inp.x * v + pastor.vx) * dt, (inp.z * v + pastor.vz) * dt);
    }
    pastor.vx *= Math.exp(-6 * dt);
    pastor.vz *= Math.exp(-6 * dt);
    if (noChao) pastor.aereos = 0; // pulos no ar já gastos
    if (inp.pular && noChao) {
      pastor.vy = CFG.pulo * mods.pulo;
      som.pulo();
    } else if (inp.pular && (pastor.aereos ?? 0) < (estado.pulo2 ? 1 : 0) + (estado.montado > 0 ? 1 : 0)) {
      pastor.aereos = (pastor.aereos ?? 0) + 1; // pulo duplo do mosteiro e/ou o pulo extra da montaria
      pastor.vy = CFG.pulo * mods.pulo * 0.9;
      efeito('dust', pastor.x, pastor.y, pastor.z, 0.8);
      som.pulo();
    }
    if (inp.impacto && estado.impacto && !noChao && !pastor.mergulho) { // pulo + Ctrl: mergulha no chão
      pastor.mergulho = true;
      pastor.vy = -CAMPANHA.impacto.mergulho;
      som.dash();
    }
    if (pastor.mergulho && noChao) {
      pastor.mergulho = false;
      impactoNoChao();
    }
    if (inp.x && pastor.golpe == null) pastor.sprite.lado = Math.sign(inp.x);
    if (dist(pastor, trilha[0]) > 0.08) {
      trilha.unshift({ x: pastor.x, z: pastor.z });
      if (trilha.length > 1200) trilha.pop();
    }
    estado.recarga -= dt;
    if (inp.lancar) lancar(pastor.dir ?? { x: 1, z: 0 }, inp.alvo);
    if (pastor.golpe != null && (pastor.golpe += dt) >= 0.3) pastor.golpe = null;
    pastor.andando = m > 0;
    pastor.sprite.usar(estado.montado > 0 ? 'max_montaria' : pastor.golpe != null ? 'pawn_hit' : m ? 'pawn_run' : 'pawn_idle');
    pastor.sprite.mesh.visible = estado.montado > 0 || estado.invencivel <= 0 || Math.floor(estado.invencivel * 12) % 2 === 0;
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
    if (chefe && chefe.fase !== 'morto' && !chefe.noAr && o.ultimo !== chefe && dist(chefe, o) < 1.2 && Math.abs(chefe.y - o.y) < 2) {
      acertarChefe(o);
      return;
    }
    const alvo = saqueadores.find((s) => s !== o.ultimo && dist(s, o) < 0.75 && Math.abs(s.y - o.y) < 1.4);
    if (alvo && o.bomba) return explodir(o);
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
    if (o.modo === 'voando' && o.y <= (alturaEm(MAPA, o.x, o.z) ?? -1)) {
      if (o.bomba) explodir(o); // a bomba também explode ao cair
      else soltar(o);
    }
  }

  function ovelhaSolta(o, dt, recrutavel = true) {
    o.pausa -= dt;
    if (o.espera > 0) o.espera -= dt;
    if (o.pausa < -1.5) {
      o.pausa = acaso(1, 3);
      o.rumo = acaso(0, Math.PI * 2);
    }
    let fugindo = false;
    if (o.dourada && recrutavel && dist(o, pastor) < MINA.fuga) { // ovelha dourada foge do pastor
      const d = dist(o, pastor) || 1, k = (MINA.velDourada * dt) / d;
      mover(o, (o.x - pastor.x) * k, (o.z - pastor.z) * k);
      o.sprite.lado = Math.sign(o.x - pastor.x) || 1;
      fugindo = true;
    }
    const andando = fugindo || (o.pausa < 0 && o.rumo !== undefined);
    if (andando && !fugindo) {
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
    // raio generoso: a arte é bem maior que o ponto dos pés
    if (recrutavel && !(o.espera > 0) && dist(o, pastor) < CFG.raioRecrutar && Math.abs(o.y - pastor.y) < 0.8) {
      o.modo = 'fila';
      fila.push(o);
      beee(o.bomba ? 1.6 : 1);
      if (o.dourada) ui.banner('Leve a ovelha dourada ao CURRAL!', '#ffd23f'); // não é na mina: a entrega é no curral
    }
    return andando;
  }

  function atualizarOvelhas(dt) {
    for (const o of [...ovelhas]) {
      let andando = true;
      if (o.modo === 'fila') andando = ovelhaNaFila(o, dt);
      else if (o.modo === 'voando') {
        ovelhaVoando(o, dt);
        if (!ovelhas.includes(o)) continue; // explodiu
      }
      else if (o.modo === 'max') andando = max.seguir(o, dt);
      else andando = ovelhaSolta(o, dt);
      o.sprite.usar(andando ? 'sheep_move' : 'sheep_idle');
      desenhar(o, dt, 8);
    }
  }

  /* ---------- flechas inimigas ---------- */

  function atirar(s) {
    // flechas miram onde o pastor está no instante do disparo
    const dx = pastor.x - s.x, dz = pastor.z - s.z, d = Math.hypot(dx, dz) || 1;
    const mesh = new THREE.Mesh(geoFlecha, material('arrow'));
    mesh.rotation.y = Math.atan2(-dz, dx);
    cena.add(mesh);
    const y = s.y + 0.45;
    const vy = (pastor.y + 0.4 - y) / (d / CFG.velFlecha); // sobe ou desce até o peito do pastor
    const f = { mesh, x: s.x, z: s.z, y, vy, vx: (dx / d) * CFG.velFlecha, vz: (dz / d) * CFG.velFlecha, resta: 1.4 };
    mesh.position.set(f.x, f.y, f.z);
    flechas.push(f);
    som.flecha();
  }

  function atualizarFlechas(dt) {
    for (const f of [...flechas]) {
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      f.y += f.vy * dt;
      f.resta -= dt;
      f.mesh.position.set(f.x, f.y, f.z);
      let acabou = f.resta <= 0 || (alturaEm(MAPA, f.x, f.z) ?? -1) > f.y; // paredão segura a flecha
      if (!acabou && dist(f, pastor) < 0.38 && Math.abs(pastor.y + 0.4 - f.y) < 0.45) {
        dano(f); // pular alto desvia
        acabou = true;
      }
      // o rebanho serve de escudo, mas a ovelha atingida foge
      const escudo = !acabou && fila.find((o) => dist(f, o) < 0.3 && Math.abs(o.y + 0.3 - f.y) < 0.5);
      if (escudo) {
        fila.splice(fila.indexOf(escudo), 1);
        soltar(escudo, f.vx * 0.4, f.vz * 0.4);
        beee(1.5);
        acabou = true;
      }
      if (acabou) {
        cena.remove(f.mesh);
        flechas.splice(flechas.indexOf(f), 1);
      }
    }
  }

  /** Decide o que o inimigo faz: perseguir, golpear ou atirar. Retorna true se andou. */
  function agir(s, dt, noChao) {
    const dx = pastor.x - s.x, dz = pastor.z - s.z, d = Math.hypot(dx, dz) || 1;
    const arqueiro = s.tipo === 'archer';
    s.recarga -= dt;

    if (s.golpe != null) {
      const duracao = arqueiro ? CFG.duracaoTiro : CFG.duracaoEspada;
      const antes = s.golpe / duracao;
      s.golpe += dt;
      const agora = s.golpe / duracao;
      const marco = arqueiro ? 0.7 : 0.5; // quadro em que o golpe acerta
      if (antes < marco && agora >= marco) {
        if (arqueiro) atirar(s);
        else {
          som.espada();
          if (d < 1.25 && Math.abs(pastor.y - s.y) < 0.8 && dx * s.sprite.lado > -0.4) dano(s);
        }
      }
      if (agora >= 1) {
        s.golpe = null;
        s.recarga = arqueiro ? acaso(0.8, 1.6) : 0.35;
      }
      return false;
    }

    s.sprite.lado = Math.sign(dx) || 1;
    const alcance = arqueiro ? CFG.alcanceArqueiro : 0.95;
    const fugir = arqueiro && d < 3;
    if (!fugir && d <= alcance && s.recarga <= 0 && Math.abs(pastor.y - s.y) < (arqueiro ? 1.5 : 0.8)) {
      s.golpe = 0;
      s.variante = Math.random() < 0.5 ? '' : '2';
      return false;
    }
    if (!fugir && d <= (arqueiro ? 5.5 : 0.7)) return false; // já está em posição

    const base = arqueiro ? CFG.velArqueiro : CFG.velSaqueador;
    const v = base * terr().vel * (1 + Math.min(estado.tempoTerr / 400, 0.6)) * (fugir ? -1 : 1);
    const ax = s.x, az = s.z;
    let mx = dx / d, mz = dz / d;
    if (s.desvio > 0) { // contornando: anda de lado (perpendicular ao alvo) misturado com um pouco de avanço
      s.desvio -= dt;
      mx = mx * 0.35 - (dz / d) * s.ladoDesvio * 0.9;
      mz = mz * 0.35 + (dx / d) * s.ladoDesvio * 0.9;
    }
    mover(s, mx * v * dt, mz * v * dt);
    if (Math.hypot(s.x - ax, s.z - az) < Math.abs(v) * dt * 0.3 && noChao) {
      s.vy = CFG.pulo; // preso: pula e, se continuar preso, procura outra rota
      s.preso = (s.preso ?? 0) + dt;
      if (s.preso > 0.5) { s.desvio = 1.4; s.ladoDesvio = Math.random() < 0.5 ? 1 : -1; s.preso = 0; }
    } else s.preso = Math.max(0, (s.preso ?? 0) - dt);
    if (fugir) s.sprite.lado *= -1;
    return true;
  }

  /** Evita que os inimigos fiquem empilhados no mesmo ponto. */
  function separar(dt) {
    for (let i = 0; i < saqueadores.length; i++)
      for (let j = i + 1; j < saqueadores.length; j++) {
        const a = saqueadores[i], b = saqueadores[j], d = dist(a, b);
        if (d >= 0.7 || d === 0) continue;
        const mx = ((b.x - a.x) / d) * dt, mz = ((b.z - a.z) / d) * dt;
        mover(a, -mx, -mz);
        mover(b, mx, mz);
      }
  }

  function atualizarSaqueadores(dt) {
    separar(dt);
    for (const s of [...saqueadores]) {
      const noChao = gravidade(s, dt);
      s.tonto -= dt;
      mover(s, s.vx * dt, s.vz * dt, true);
      s.vx *= Math.exp(-4 * dt);
      s.vz *= Math.exp(-4 * dt);
      const naAgua = alturaEm(MAPA, s.x, s.z) === null && s.y <= -0.9;
      if (naAgua || (s.vida <= 0 && s.tonto < 0.6 && noChao)) {
        efeito(naAgua ? 'splash' : 'dust', s.x, s.y, s.z, 1.4);
        if (naAgua) {
          som.agua();
          ui.avisar('TCHIBUM!');
        }
        remover(s);
        saqueadores.splice(saqueadores.indexOf(s), 1);
        continue;
      }
      const andando = s.tonto <= 0 && agir(s, dt, noChao);
      // inimigo tonto balança
      s.sprite.plano.rotation.z = s.tonto > 0 ? Math.sin(estado.tempo * 25) * 0.15 : 0;
      if (s.golpe != null) {
        const arqueiro = s.tipo === 'archer';
        s.sprite.usar(arqueiro ? spr('archer', 'shoot') : spr('raider', 'attack' + s.variante));
        s.sprite.fixar(s.golpe / (arqueiro ? CFG.duracaoTiro : CFG.duracaoEspada));
        desenhar(s, 0, 9);
      } else {
        s.sprite.usar(spr(s.tipo, andando ? 'run' : 'idle'));
        desenhar(s, dt, 9);
      }
    }
  }

  /* ---------- curral e melhorias ---------- */

  // Placa em cima do curral: quantas ovelhas faltam para a próxima melhoria; "Cheio" quando tudo está no máximo
  const iconeOvelha = Object.assign(new Image(), { src: './ui/i_sheep.png' });
  const iconeCasa = Object.assign(new Image(), { src: './ui/casa.png' });
  // nível do mapa sobre a casa azul (mesma posição da casa em world.js: decorarBase)
  const rotuloNivel = new Rotulo('', '#ffd23f');
  rotuloNivel.mesh.scale.setScalar(1.35);
  // exatamente sobre a casa (mesmo x/z): o desalinhamento vinha de deslocar a placa em z (perspectiva)
  rotuloNivel.mesh.position.set(mundo.casa.x, 3.3, mundo.casa.z);
  rotuloNivel.plano.material.depthTest = false; // o telhado não cobre a placa
  rotuloNivel.mesh.renderOrder = 10;
  rotuloNivel.plano.renderOrder = 10;
  cena.add(rotuloNivel.mesh);
  const rotuloCurral = new Rotulo('', '#ffd23f');
  rotuloCurral.mesh.scale.setScalar(1.35); // placa um pouco maior que as de compra
  cena.add(rotuloCurral.mesh);
  const curralCheio = () => MELHORIAS.every((m) => (estado.niveis[m.id] ?? 0) >= tetoMelhoria(m, estado.territorio));
  /** Melhorias no máximo e mapa todo liberado: nada mais surge e o portal do chefe abre. */
  function conferirRebanho() {
    if (estado.rebanhoSalvo || estado.expansoes < Object.keys(REGIOES_INFO).length || !curralCheio()) return;
    estado.rebanhoSalvo = true;
    estado.missao = null;
    if (caveira && caveira.oferta.tipo !== 'corrida') removerCaveira();
    ui.avisar('Rebanho salvo! As ovelhas que restam são sua munição.');
    abrirPortal();
  }
  function atualizarRotuloCurral() {
    const cheio = curralCheio();
    // "2/5" + ovelha: entregues desde a última melhoria / total necessário para a próxima
    const falta = Math.max(estado.meta - estado.salvos, 0), total = estado.meta - (estado.metaAnterior ?? 0);
    rotuloCurral.definir(cheio ? 'Cheio' : `${total - falta}/${total}`, cheio ? '#8dff9a' : '#ffd23f', cheio ? null : iconeOvelha);
    rotuloCurral.mesh.position.set(curral.x + curral.w / 2, 1.1, curral.z - 0.1);
    rotuloCurral.mesh.visible = true;
    rotuloNivel.definir(`Nv ${estado.nivel}`, '#ffd23f', iconeCasa);
    rotuloNivel.mesh.visible = true;
  }

  function entregarNoCurral(dt) {
    estado.curralEspera -= dt;
    if (!fila.length || estado.curralEspera > 0 || !dentro(curral, pastor.x, pastor.z)) return;
    estado.curralEspera = 0.18 / mods.curral;
    // a ovelha-bomba fica na fila; com o rebanho salvo só a dourada entra (as outras são a munição do chefe)
    const i = fila.findIndex((x) => !x.bomba && (!estado.rebanhoSalvo || x.dourada));
    if (i < 0) return;
    guardar(fila.splice(i, 1)[0]);
  }

  /** Uma ovelha entra no curral. As que o Max leva não contam para a missão da Caveira. */
  function guardar(o, peloMax = false) {
    remover(o);
    ovelhas.splice(ovelhas.indexOf(o), 1);
    efeito('dust', o.x, o.y, o.z, 1);
    estado.salvos++;
    if (!peloMax && estado.missao?.tipo === 'ovelhas') estado.missao.feitas++;
    som.salvo();
    if (o.dourada) fecharMina(o);
    else novaOvelha();
    if (curralCheio()) ui.avisar('Curral cheio! Bom trabalho!');
    if (estado.salvos >= estado.meta) {
      estado.nivel++;
      crescerCurral();
      estado.metaAnterior = estado.meta;
      estado.meta = proximaMeta(estado.meta, estado.nivel);
      som.nivel();
      if (!ui.oferecerMelhoria(estado.niveis, aplicarMelhoria, estado.territorio)) estado.vidas = estado.vidaMax; // tudo no máximo: cura
    }
  }

  /** O curral ganha um degrau a cada Nv deste território (e a cada "Curral maior"); poeira nos cantos mostra a mudança. */
  function crescerCurral() {
    const novo = curralNo(estado.nivel - estado.nivelBase + (estado.niveis.curral ?? 0));
    if (novo.w === curral.w) return;
    curral = novo;
    mundo.ajustarCurral(curral);
    for (const x of [curral.x, curral.x + curral.w]) for (const z of [curral.z, curral.z + curral.d]) efeito('dust', x, 0, z, 1.5);
  }

  function aplicarMelhoria(id) {
    const nivel = (estado.niveis[id] = (estado.niveis[id] ?? 0) + 1);
    if (id === 'bota') mods.velocidade *= 1.1;
    if (id === 'quique') mods.quiques += 1;
    if (id === 'cabeca') mods.forca *= 1.2;
    if (id === 'mola') mods.pulo *= Math.sqrt(1.1); // altura do pulo cresce com o quadrado da velocidade: +10% de altura por nível
    if (id === 'ima') mods.ima += 0.6; // alcance 2,4 → 4,2 → 6,0 → 7,9
    if (id === 'curral') {
      mods.curral *= 1.3;
      crescerCurral();
    }
    if (id === 'coracao') {
      estado.vidaMax++;
      estado.vidas++;
    }
    ui.atualizar(estado, fila.length);
  }

  /* ---------- pontos de compra, construções e loja ---------- */

  const max = criarMax({
    cena, ui, regioes: REGIOES_INFO, casaCurral: mundo.casa,
    get estado() { return estado; }, get pastor() { return pastor; }, get curral() { return curral; },
    get ovelhas() { return ovelhas; }, get saqueadores() { return saqueadores; }, get curralCheio() { return curralCheio(); },
    marcar: (def) => marcadores.push(criarMarcador(def)),
    criarAlcance, removerAlcance, oferecerUso, efeito, flutuar, erguer,
    guardar: (o) => guardar(o, true),
    atropelar(s) { // montaria: encostar derrota; conta como acerto (combo e pontos)
      const d = dist(s, pastor) || 1, pontos = acerto();
      som.bonk();
      golpear(s, (s.x - pastor.x) / d, (s.z - pastor.z) / d, 2, s.vida, true, pontos);
    },
  });

  const iconeMoeda = Object.assign(new Image(), { src: './ui/i_coin.png' });
  function criarMarcador(def) {
    const moeda = new Billboard('gold', 0.7); // Icon_03
    const rotulo = new Rotulo(def.nome);
    const anel = new THREE.Mesh(
      new THREE.RingGeometry(ALCANCE.placa - 0.1, ALCANCE.placa, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.7, depthWrite: false }),
    );
    moeda.mesh.position.set(def.x, 0.45, def.z);
    rotulo.mesh.position.set(def.x, 1.05, def.z);
    rotulo.mesh.scale.setScalar(1.3); // mesmo porte da placa do curral
    rotulo.plano.renderOrder = 5; // o preço fica por cima das setas de expansão
    anel.position.set(def.x, 0.04, def.z);
    cena.add(moeda.mesh, rotulo.mesh, anel);
    const setas = def.tipo === 'expansao' ? criarSetasExpansao(def) : [];
    return { def, moeda, rotulo, anel, setas };
  }
  /** Três divisas no chão, da placa para o lado onde o terreno novo vai surgir. */
  function criarSetasExpansao(def) {
    const r = REGIOES_INFO[def.regiao], d = Math.hypot(r.x - def.x, r.z - def.z) || 1, dx = (r.x - def.x) / d, dz = (r.z - def.z) / d;
    const forma = new THREE.Shape();
    forma.moveTo(0.28, 0); forma.lineTo(-0.1, 0.42); forma.lineTo(-0.3, 0.42); forma.lineTo(0.06, 0); forma.lineTo(-0.3, -0.42); forma.lineTo(-0.1, -0.42); forma.closePath();
    return [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(def.x + dx * (1.25 + i * 0.55), 0.06, def.z + dz * (1.25 + i * 0.55));
      m.rotation.y = -Math.atan2(dz, dx);
      m.renderOrder = 4;
      cena.add(m);
      return m;
    });
  }
  function removerMarcador(p) {
    cena.remove(p.moeda.mesh, p.rotulo.mesh, p.anel, ...p.setas);
    for (const m of p.setas) { m.geometry.dispose(); m.material.dispose(); }
    p.moeda.descartar();
    p.rotulo.descartar();
    descartarCarga(p.anel);
    p.anel.geometry.dispose();
    p.anel.material.dispose();
  }

  /** Preço atual de uma placa (expansão sobe a cada compra; torre sobe a cada torre ativa). */
  function custoDe(def) {
    if (def.tipo === 'expansao') return custoExpansao(estado.expansoes, estado.territorio);
    if (def.papel === 'risco') return 0; // a Arquearia é de graça: o preço é o risco
    if (def.papel === 'torre') return CAMPANHA.custoTorre + 2 * torres.length;
    if (def.papel === 'max') return MAX.custo;
    return CAMPANHA.custoBomba;
  }

  function comprarPonto(p, custo) {
    estado.moedas -= custo;
    removerMarcador(p);
    marcadores.splice(marcadores.indexOf(p), 1);
    som.compra();
    const { def } = p;
    efeito('dust', def.x, 0, def.z, 1.6);
    if (def.tipo === 'expansao') {
      // no primeiro território, o primeiro terreno comprado é sempre o do comerciante
      if (estado.territorio === 0 && estado.expansoes === 0) estado.layout = trazerPara(estado.layout, def.regiao, 'comerciante');
      estado.expansoes++;
      estado.compras[def.regiao] = true;
      mundo.abrir(def.regiao);
      construir(def.regiao);
      const caoPreso = max.terrenoComprado(def.regiao);
      if (minas.length < MINA.max && Math.random() < MINA.chance) criarMina(def.regiao);
      for (let i = 0; i < 3; i++) novaOvelha(pastor); // ovelhas novas para a terra nova
      ui.avisar(`Terreno ${def.nome} liberado: ${NOME_TIPO[estado.layout[def.regiao]]}!` + (minaNova ? ` Há uma mina de ouro aqui!` : '') + (caoPreso ? ' Um cão está preso aqui!' : ''));
      minaNova = null;
    } else if (def.papel === 'torre') {
      ativarTorre(def.regiao);
      ui.avisar('Torre ativada! O arqueiro defende a região.');
    } else if (def.papel === 'max') {
      max.ativarCasa();
    } else if (def.papel === 'bomba') {
      estado.bomba = true;
      estado.bombaEm = 3; // a primeira chega logo
      ui.avisar('Ovelhas-bomba liberadas! Jogue uma nos inimigos.');
    }
  }

  function atualizarPontos(dt) {
    for (const p of marcadores) {
      const { def } = p;
      if (def.papel === 'risco') { atualizarRisco(p); continue; }
      const custo = custoDe(def);
      if (custo === Infinity) {
        p.moeda.mesh.visible = p.rotulo.mesh.visible = p.anel.visible = false;
        p.setas.forEach((m) => { m.visible = false; });
        continue;
      }
      // expansão exige nível de coleta mínimo: ouro sozinho não basta
      const nivelReq = def.tipo === 'expansao' ? nivelExigido(estado.expansoes, estado.territorio) : 0;
      const trancado = estado.nivel < nivelReq;
      const tem = estado.moedas >= custo && !trancado;
      // expansão mostra só o preço (ou o nível exigido); torre/quartel mantêm o nome
      const nome = def.tipo === 'expansao' ? '' : `${def.nome} `;
      p.rotulo.definir(trancado ? `Nv ${nivelReq}` : `${nome}${custo}`, trancado ? '#ff4a3a' : tem ? '#ffd23f' : '#ff7b6b', trancado ? iconeCasa : iconeMoeda); // exigência: casa azul + nível em vermelho // moeda ao lado do preço, como no curral
      p.moeda.mesh.visible = false; // a moeda flutuante foi trocada pelo ícone na placa
      p.setas.forEach((m, i) => { // onda de luz correndo para o lado da expansão; douradas quando dá para comprar
        m.visible = true;
        m.material.color.set(tem ? 0xffd23f : 0xffffff);
        m.material.opacity = 0.25 + 0.6 * Math.max(0, Math.sin(estado.tempo * 4 - i * 1.1));
      });
      p.rotulo.mesh.visible = p.anel.visible = true;
      p.moeda.mesh.position.y = 0.45 + Math.sin(estado.tempo * 3) * 0.08;
      p.moeda.animar(0, 1);
      const acao = def.tipo === 'expansao' ? 'Comprar terreno' : `Comprar ${def.nome}`;
      const falta = custo - estado.moedas;
      const impedido = tem ? null
        : trancado ? `Precisa do nível ${nivelReq}: leve ovelhas ao curral!` : `Falta${falta > 1 ? 'm' : ''} ${falta} moeda${falta > 1 ? 's' : ''}`;
      oferecerUso(p.anel, def, ALCANCE.placa, acao, () => comprarPonto(p, custo), 0.5, impedido);
    }
  }

  /* ---------- Arquearia: risco ---------- */

  const iconeEspada = Object.assign(new Image(), { src: './ui/i_sword.png' });
  /** Placa da Arquearia: cada ativação (até 3 por território) acelera as ondas e soma no multiplicador até o fim da partida. */
  function atualizarRisco(p) {
    const n = estado.riscoTerr, max = CAMPANHA.risco.max, cheio = n >= max;
    p.moeda.mesh.visible = false;
    p.rotulo.mesh.visible = p.anel.visible = !cheio;
    if (cheio) return;
    p.rotulo.definir(`Risco ${n + 1}/${max}`, '#ff7b6b', iconeEspada);
    oferecerUso(p.anel, p.def, ALCANCE.placa, 'Aceitar o risco', () => perguntarRisco(p, n, max));
  }
  function perguntarRisco(p, n, max) {
    ui.confirmar({
      titulo: `Aceitar o risco ${n + 1}/${max}?`,
      icone: 'i_sword',
      texto: `Os inimigos surgem mais rápido e em maior número até o fim da partida. Em troca, +${Math.round(PONTOS.risco * 100)}% nos pontos finais. Não dá para desfazer.`,
      aceitar: () => {
        estado.risco++;
        estado.riscoTerr++;
        som.chefe();
        efeito('explosao', p.def.x, 0, p.def.z, 1.3);
        ui.banner(`Risco ${estado.riscoTerr}/${max} aceito!`, '#ff7b6b');
        ui.avisar(`Bônus de risco total: +${Math.round(estado.risco * PONTOS.risco * 100)}%`);
      },
    });
  }

  /* ---------- corrida pelas torres ---------- */

  function limparAneisCorrida() {
    for (const m of aneisCorrida) { cena.remove(m); m.geometry.dispose(); m.material.dispose(); }
    aneisCorrida = [];
  }
  /** Com o mapa todo liberado e TODAS as torres ativas (mín. 3): passe por todas, em qualquer ordem, antes do tempo acabar. */
  function planoCorrida() {
    // tempo = trajeto mais curto (vizinho mais próximo, partindo do pastor) na velocidade base, com folga
    let atual = { x: pastor.x, z: pastor.z }, resto = torres.map((t) => ({ x: t.x, z: t.z, passou: false })), total = 0;
    const pontos = [...resto];
    while (resto.length) {
      resto.sort((a, b) => dist(a, atual) - dist(b, atual));
      total += dist(resto[0], atual);
      atual = resto.shift();
    }
    const tempo = Math.ceil((total / CFG.velocidade) * CORRIDA.fator + CORRIDA.folga);
    return { pontos, tempo };
  }
  function iniciarCorrida({ pontos, tempo }) {
    estado.corridaTerr = true;
    estado.corrida = { estado: 'ativa', pontos, passou: 0, resta: tempo };
    for (const t of pontos) {
      const anel = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85, depthWrite: false }));
      anel.position.set(t.x, 0.05, t.z);
      cena.add(anel);
      t.anel = anel;
      aneisCorrida.push(anel);
    }
    som.chefe();
    ui.banner(`CORRIDA! Passe por ${pontos.length} torres em ${tempo}s`, '#ffd23f');
    ui.avisar('Sair pelo portal antes de terminar anula o bônus de corrida!');
  }
  function atualizarCorrida(dt) {
    const c = estado.corrida;
    if (!c) {
      // mapa todo liberado + todas as torres do terreno ativas (a última compra dispara a corrida)
      const totalTorres = Object.values(estado.layout).filter((t) => t === 'torre').length;
      if (estado.territorio >= 1 && !estado.corridaTerr && estado.expansoes === Object.keys(REGIOES_INFO).length && torres.length >= Math.max(CORRIDA.minTorres, totalTorres) && !chefe && caveiraProx <= 0 && caveira?.oferta.tipo !== 'corrida') criarCaveira({ tipo: 'corrida' });
      return;
    }
    if (c.estado !== 'ativa') return;
    c.resta -= dt;
    for (const t of c.pontos) {
      if (t.passou || dist(t, pastor) > CORRIDA.raio || pastor.y > 1.5) continue;
      t.passou = true;
      c.passou++;
      cena.remove(t.anel);
      efeito('dust', t.x, 0, t.z, 1.4);
      som.compra();
    }
    if (c.passou >= c.pontos.length) {
      c.estado = 'feita';
      estado.corridasFeitas++;
      limparAneisCorrida();
      ui.banner(`Corrida vencida! +${Math.round(PONTOS.corrida * 100)}% de pontos`, '#8dff9a');
      som.vitoria();
      max.soltarOsso();
    } else if (c.resta <= 0) {
      c.estado = 'falhou';
      limparAneisCorrida();
      ui.banner('Corrida perdida: o tempo acabou', '#ff7b6b');
    } else if (portal?.estado === 'aberto' && dist(PORTAL, pastor) < 4 && !c.avisou) {
      c.avisou = true;
      ui.avisar('Corrida em andamento! Entrar no portal agora anula o bônus de corrida.');
    }
  }

  /* ---------- mina de ouro e ovelha dourada ---------- */

  /** Ao liberar um terreno, pode nascer uma mina; perto dela, sai uma ovelha dourada que foge do pastor. */
  let minaNova = null; // nome do terreno que ganhou mina (avisado depois da mensagem do terreno)
  function criarMina(regiao) {
    const r = REGIOES[regiao], info = REGIOES_INFO[regiao];
    for (let i = 0; i < 120; i++) {
      const p = { x: acaso(r.x0 + 1.5, r.x1 - 1.5), z: acaso(r.z0 + 2, r.z1 - 1.5) };
      if (alturaEm(MAPA, p.x, p.z) !== 0 || dentro(curral, p.x, p.z) || dist(p, info) < 3 || dist(p, pastor) < 4 || max.perto(p) || minas.some((m) => dist(m, p) < 4)) continue;
      const b = new Billboard('goldmine_active', 0.6), s = sombra(0.9);
      b.mesh.position.set(p.x, 0, p.z);
      s.position.set(p.x, 0.02, p.z);
      cena.add(b.mesh, s);
      minas.push({ ...p, b, s, surgiu: false, ativa: true });
      minaNova = info.nome;
      return;
    }
  }
  function atualizarMinas() {
    for (const m of minas) {
      if (m.surgiu || !m.ativa || dist(m, pastor) > MINA.despertar) continue;
      m.surgiu = true;
      const o = ator('sheep_idle', m.x, m.z + 0.9, 1, 0.3, '#ffd23f');
      Object.assign(o, { modo: 'solta', pausa: 0, dourada: true, mina: m });
      ovelhas.push(o);
      efeito('dust', m.x, 0, m.z + 0.9, 1.8);
      som.nivel();
      ui.banner('Ovelha dourada!', '#ffd23f');
      ui.avisar('Ela foge de você: encurrale e leve ao curral!');
    }
  }
  /** Ovelha dourada entregue: pontos extras e a mina fecha. */
  function fecharMina(o) {
    estado.douradas++;
    o.mina.ativa = false;
    o.mina.b.usar('goldmine_destroyed');
    efeito('explosao', o.mina.x, 0, o.mina.z, 1.4);
    ui.banner(`+${PONTOS.dourada} pontos!`, '#ffd23f');
  }

  /* ---------- missão aleatória ---------- */

  function atualizarMissao(dt) {
    const m = estado.missao;
    if (m) {
      m.resta -= dt;
      if (m.feitas >= m.alvo) {
        estado.missao = null;
        estado.missoes++;
        estado.moedas += MISSAO.ouro;
        estado.missaoEm = acaso(...MISSAO.intervalo);
        som.compra();
        erguer('g_idle', curral.x + curral.w / 2, 0.9, curral.z + curral.d / 2, 0.9); // o ouro sobe do curral
        ui.banner(`Missão cumprida! +${MISSAO.ouro} de ouro`, '#ffd23f');
        max.soltarOsso();
      } else if (m.resta <= 0) {
        estado.missao = null;
        estado.missaoEm = acaso(...MISSAO.intervalo);
        ui.banner('Missão expirou', '#ff7b6b');
      }
    } else if (estado.territorio >= 1 && !estado.rebanhoSalvo && (estado.missaoEm -= dt) <= 0 && !estado.loja && !chefe && !caveira) {
      const tipo = Math.random() < MISSAO_COMBO.chance ? 'combo' : 'ovelhas';
      const faixa = tipo === 'combo' ? [MISSAO_COMBO.alvo, MISSAO_COMBO.alvo] : MISSAO.alvo;
      criarCaveira({ tipo, alvo: Math.round(acaso(faixa[0], faixa[1])) }); // a Caveira oferece; o jogador aceita
    }
  }

  /* ---------- Caveira: quem dá as missões ---------- */

  function removerCaveira() {
    if (!caveira) return;
    cena.remove(caveira.b.mesh, caveira.s, caveira.rot.mesh);
    caveira.b.descartar();
    caveira.rot.descartar();
    removerAlcance(caveira.anel);
    caveira = null;
  }
  /** Faz a Caveira surgir perto do pastor, num chão livre. A missão só começa se o jogador aceitar. */
  function criarCaveira(oferta) {
    removerCaveira();
    for (let i = 0; i < 80; i++) {
      const ang = Math.random() * Math.PI * 2, d = acaso(6, 12);
      const p = { x: pastor.x + Math.cos(ang) * d, z: pastor.z + Math.sin(ang) * d };
      if (alturaEm(MAPA, p.x, p.z) !== 0 || dentro(curral, p.x, p.z) || construcoes.some((c) => dist(c, p) < 3) || marcadores.some((m) => dist(m.def, p) < 2)) continue;
      const b = new Billboard('caveira', 0.55), s = sombra(0.5), rot = new Rotulo('Caveira: missão', '#f2ead2');
      b.mesh.position.set(p.x, 0, p.z);
      s.position.set(p.x, 0.02, p.z);
      rot.mesh.position.set(p.x, 1.5, p.z);
      cena.add(b.mesh, s, rot.mesh);
      efeito('dust', p.x, 0, p.z, 1.2);
      caveira = { ...p, b, s, rot, oferta, anel: criarAlcance(p.x, p.z, ALCANCE.caveira), resta: oferta.tipo === 'corrida' ? Infinity : 45 };
      som.chefe();
      ui.banner('A Caveira surgiu! Fale com ela', '#f2ead2');
      return;
    }
    caveiraProx = 2; // sem lugar livre agora: tenta de novo daqui a pouco
    if (oferta.tipo !== 'corrida') estado.missaoEm = 2;
  }
  function atualizarCaveira(dt) {
    if (!caveira) {
      caveiraProx -= dt;
      return;
    }
    const c = caveira;
    c.b.animar(dt, 7);
    if ((c.resta -= dt) <= 0) {
      removerCaveira();
      estado.missaoEm = acaso(...MISSAO.intervalo);
      ui.avisar('A Caveira foi embora...');
      return;
    }
    oferecerUso(c.anel, c, ALCANCE.caveira, 'Falar com a Caveira', () => falarComCaveira(c.oferta));
  }
  /** Missão recusada: a Caveira some e só volta depois de um intervalo (vale também para a corrida). */
  function dispensarCaveira() {
    removerCaveira();
    estado.missaoEm = caveiraProx = acaso(...MISSAO.intervalo);
    ui.avisar('A Caveira foi embora...');
  }
  function falarComCaveira(o) {
    if (o.tipo === 'corrida') {
      const plano = planoCorrida();
      ui.confirmar({
        titulo: 'Corrida das torres',
        icone: 'caveira',
        texto: `Passe por todas as ${plano.pontos.length} torres em ${plano.tempo}s. Vencer dá +${Math.round(PONTOS.corrida * 100)}% nos pontos. Atenção: se sair pelo portal antes de terminar, o bônus de corrida é perdido.`,
        aceitar: () => { removerCaveira(); iniciarCorrida(plano); },
        recusar: dispensarCaveira,
      });
    } else {
      const combo = o.tipo === 'combo';
      const resta = combo ? MISSAO_COMBO.tempo : o.alvo * MISSAO.segPorOvelha + MISSAO.folga;
      const pedido = combo ? `Emende ${o.alvo} acertos seguidos` : `Leve ${o.alvo} ovelhas ao curral`;
      ui.confirmar({
        titulo: 'Missão da Caveira',
        icone: 'caveira',
        texto: `${pedido} em ${resta}s. Recompensa: ${MISSAO.ouro} de ouro.`,
        aceitar: () => {
          removerCaveira();
          estado.missao = { tipo: o.tipo, alvo: o.alvo, feitas: 0, resta };
          ui.banner(`Missão: ${combo ? `combo de ${o.alvo}` : `${o.alvo} ovelhas`} em ${resta}s`, '#ffd23f');
        },
        recusar: dispensarCaveira,
      });
    }
  }

  /** Constrói o edifício sorteado para a região e, se preciso, a placa que o ativa. */
  function construir(regiao) {
    const info = REGIOES_INFO[regiao], tipo = estado.layout[regiao], spr = SPRITE_TIPO[tipo];
    const b = new Billboard(spr.nome, spr.escala);
    b.mesh.position.set(info.x, 0, info.z);
    const s = sombra(0.6 * spr.escala);
    s.position.set(info.x, 0.02, info.z);
    cena.add(b.mesh, s);
    const c = { regiao, tipo, x: info.x, z: info.z, b, s };
    if (tipo === 'comerciante') {
      c.mongeRot = new Rotulo('Comerciante', '#ffd23f');
      c.mongeRot.mesh.position.set(info.x, 2.4, info.z);
      cena.add(c.mongeRot.mesh);
    }
    if (tipo === 'mosteiro') {
      c.monge = new Billboard('monk_idle', 0.6);
      c.monge.mesh.position.set(info.x + 1.7, 0, info.z + 0.6);
      c.mongeRot = new Rotulo('Monge: bênção', '#ffd23f');
      c.mongeRot.mesh.position.set(info.x + 1.7, 1.6, info.z + 0.6);
      cena.add(c.monge.mesh, c.mongeRot.mesh);
    }
    if (tipo === 'comerciante' || tipo === 'mosteiro') c.anel = criarAlcance(info.x, info.z, ALCANCE.loja);
    construcoes.push(c);
    if (tipo === 'arquearia') {
      c.mongeRot = new Rotulo('Arquearia', '#ff7b6b');
      c.mongeRot.mesh.position.set(info.x, 2.6, info.z);
      cena.add(c.mongeRot.mesh);
    }
    if (tipo === 'torre' || tipo === 'quartel' || tipo === 'arquearia') {
      const papel = { torre: 'torre', quartel: 'bomba', arquearia: 'risco' }[tipo];
      marcadores.push(criarMarcador({ tipo: 'ativar', papel, regiao, nome: { torre: 'Torre', bomba: 'Ovelha-bomba', risco: 'Risco' }[papel], x: info.x, z: info.z + 3.2 }));
    }
  }

  function ativarTorre(regiao) {
    const base = construcoes.find((c) => c.regiao === regiao);
    const arqueiro = new Billboard('aliado_idle', 0.55);
    arqueiro.mesh.position.set(base.x, 2.35, base.z + 0.15);
    cena.add(arqueiro.mesh);
    torres.push({ x: base.x, z: base.z, recarga: 0.5, arqueiro, disparo: null });
  }

  function atualizarTorres(dt) {
    for (const torre of torres) {
      torre.recarga -= dt;
      let alvo, menor = CAMPANHA.torre.alcance;
      for (const s of chefe && !chefe.noAr ? [...saqueadores, chefe] : saqueadores) {
        if (s.vida <= 0 || s.tonto > 0.5) continue;
        const d = dist(s, torre);
        if (d < menor) { menor = d; alvo = s; }
      }
      if (alvo) torre.arqueiro.lado = Math.sign(alvo.x - torre.x) || 1;
      if (alvo && torre.recarga <= 0) {
        torre.recarga = CAMPANHA.torre.recarga;
        torre.disparo = 0;
        const mesh = new THREE.Mesh(geoFlecha, material('arrow'));
        mesh.position.set(torre.x, 2.3, torre.z);
        cena.add(mesh);
        tiros.push({ mesh, alvo, resta: 0.3, ox: torre.x, oy: 2.3, oz: torre.z });
        som.flecha();
      }
      if (torre.disparo != null) {
        torre.disparo += dt;
        torre.arqueiro.usar('aliado_shoot');
        torre.arqueiro.fixar(Math.min(torre.disparo / 0.5, 0.99));
        if (torre.disparo >= 0.5) torre.disparo = null;
      } else torre.arqueiro.usar('aliado_idle');
      torre.arqueiro.animar(dt, 6);
    }
  }

  function atualizarTiros(dt) {
    for (const t of [...tiros]) {
      t.resta -= dt;
      const k = 1 - Math.max(t.resta, 0) / 0.3;
      const ax = t.alvo.x, ay = t.alvo.y + 0.4, az = t.alvo.z;
      t.mesh.position.set(t.ox + (ax - t.ox) * k, t.oy + (ay - t.oy) * k, t.oz + (az - t.oz) * k);
      t.mesh.rotation.y = Math.atan2(-(az - t.oz), ax - t.ox);
      if (t.resta > 0) continue;
      cena.remove(t.mesh);
      tiros.splice(tiros.indexOf(t), 1);
      if (t.alvo === chefe) {
        if (chefe.fase !== 'morto') ferirChefe(0.5); // flecha de torre arranha o chefe
      } else if (saqueadores.includes(t.alvo) && t.alvo.vida > 0) {
        const d = Math.hypot(ax - t.ox, az - t.oz) || 1;
        golpear(t.alvo, (ax - t.ox) / d, (az - t.oz) / d, 0.8);
        som.bonk();
      }
    }
  }

  /** O monge aparece nos territórios 1 e 2 e dá UMA bênção grátis por território (dash ou pulo duplo). */
  const habilidadesLivres = () => [!estado.dash && 'dash', !estado.pulo2 && 'pulo2', !estado.impacto && 'impacto'].filter(Boolean);
  const bencaoDisponivel = () => !estado.bencao && habilidadesLivres().length > 0;

  /** Mosteiro: SÓ bênção (grátis, uma por território): dash ou pulo duplo. */
  function itensMonge() {
    const itens = [];
    if (bencaoDisponivel()) {
      if (!estado.dash) itens.push({ id: 'dash', nome: 'Bênção: Dash', desc: 'Shift / L: corrida curta que desvia de golpes. Só uma bênção por território!', custo: 0, icone: 'i_arrow' });
      if (!estado.pulo2) itens.push({ id: 'pulo2', nome: 'Bênção: Pulo duplo', desc: 'Pule de novo no ar. Só uma bênção por território!', custo: 0, icone: 'i_up' });
      if (!estado.impacto) itens.push({ id: 'impacto', nome: 'Bênção: Impacto', desc: 'No ar, C (ou Ctrl): mergulha e empurra os inimigos para trás. Só uma bênção por território!', custo: 0, icone: 'i_hammer' });
    }
    return itens;
  }
  function receberBencao(id) {
    estado.bencao = true; // a outra volta no monge do próximo território
    if (id === 'dash') {
      estado.dash = true;
      ui.dashLiberado(true);
    } else if (id === 'impacto') {
      estado.impacto = true;
      ui.impactoLiberado(true);
    } else estado.pulo2 = true;
    som.nivel();
    ui.banner('Bênção recebida!', '#ffd23f');
    ui.fecharLoja();
    return true;
  }

  /** Comerciante: cura e UM nível de cada melhoria por território; o resto vem do curral. */
  function itensLoja() {
    const itens = [];
    if (estado.vidas < estado.vidaMax) {
      itens.push({ id: 'cura', nome: 'Ensopado quente', desc: 'Recupera 1 coração', custo: CAMPANHA.custoCura, icone: 'i_meat' });
    }
    for (const m of MELHORIAS) {
      const nivel = estado.niveis[m.id] ?? 0, teto = tetoMelhoria(m, estado.territorio);
      if (nivel < teto && !estado.lojaComprou[m.id]) itens.push({ id: m.id, nome: m.nome, desc: m.desc, custo: CAMPANHA.custoMelhoria, icone: m.icone, nivel, max: teto });
    }
    return itens;
  }
  function comprarLoja(id) {
    const item = itensLoja().find((i) => i.id === id);
    if (!item || estado.moedas < item.custo) return false;
    estado.moedas -= item.custo;
    if (id === 'cura' || id === 'coracao') estado.vidasCompradas++; // comprar vida reduz o bônus final
    if (id === 'cura') estado.vidas = Math.min(estado.vidaMax, estado.vidas + 1);
    else {
      estado.lojaComprou[id] = true;
      aplicarMelhoria(id);
    }
    som.compra();
    ui.atualizar(estado, fila.length);
    return true;
  }
  function fecharLoja() {
    estado.loja = false;
  }
  function atualizarLoja() {
    const mosteiro = construcoes.find((c) => c.tipo === 'mosteiro');
    if (mosteiro) {
      const tem = bencaoDisponivel();
      mosteiro.monge.mesh.visible = mosteiro.mongeRot.mesh.visible = tem; // o monge só está lá enquanto há bênção
      mosteiro.monge.animar(1 / 30, 6);
    }
    for (const c of construcoes) {
      if (!c.anel) continue;
      const monge = c.tipo === 'mosteiro';
      c.anel.visible = !monge || bencaoDisponivel();
      if (c.anel.visible) oferecerUso(c.anel, c, ALCANCE.loja, monge ? 'Falar com o Monge' : 'Abrir a loja', () => abrirLojaDe(monge));
    }
  }
  function abrirLojaDe(monge) {
    estado.loja = true;
    if (monge) ui.abrirLoja({ titulo: 'ESCOLHA UMA BÊNÇÃO', itens: itensMonge, comprar: receberBencao, fechar: fecharLoja });
    else ui.abrirLoja({ titulo: 'Comerciante', itens: itensLoja, comprar: comprarLoja, fechar: fecharLoja, moedas: () => estado.moedas });
  }

  /* ---------- ovelha-bomba (quartel) ---------- */

  /** Quando liberada, uma ovelha explosiva nasce a cada `aCada` segundos (uma por vez no mapa). */
  function atualizarBomba(dt) {
    if (!estado.bomba) return;
    if (estado.rebanhoSalvo && ovelhas.length) return; // nada mais surge (a não ser que acabem as ovelhas)
    estado.bombaEm -= dt;
    if (estado.bombaEm <= 0 && !ovelhas.some((o) => o.bomba)) {
      estado.bombaEm = CAMPANHA.bomba.aCada;
      const o = novaOvelha(pastor, 0xff5a3a);
      o.bomba = true;
      ui.avisar('Uma ovelha-bomba apareceu! (vermelha)');
    }
  }

  /** Explosão em área: fere todos os inimigos e o chefe por perto. */
  function explodir(o) {
    const { raio, dano: forca } = CAMPANHA.bomba;
    efeito('explosao', o.x, o.y, o.z, 2.2);
    som.explosao();
    for (const s of [...saqueadores]) {
      const d = dist(s, o);
      if (d < raio && s.vida > 0) golpear(s, (s.x - o.x) / (d || 1), (s.z - o.z) / (d || 1), 1.3, forca, true);
    }
    if (chefe && dist(chefe, o) < raio + 1) ferirChefe(forca);
    acerto();
    remover(o);
    ovelhas.splice(ovelhas.indexOf(o), 1);
  }

  /* ---------- portal e chefe ---------- */

  function abrirPortal() {
    const b = new Billboard('portal', 1.1), s = sombra(1.4), rotulo = new Rotulo('Portal', '#e9c8ff');
    b.mesh.position.set(PORTAL.x, 0, PORTAL.z);
    s.position.set(PORTAL.x, 0.02, PORTAL.z);
    rotulo.mesh.position.set(PORTAL.x, 3.6, PORTAL.z);
    cena.add(b.mesh, s, rotulo.mesh);
    portal = { b, s, rotulo, estado: 'pronto', anel: criarAlcance(PORTAL.x, PORTAL.z, ALCANCE.portal) };
    ui.banner('O portal abriu!', '#b15cff');
    som.chefe();
  }
  function removerPortal() {
    cena.remove(portal.b.mesh, portal.s, portal.rotulo.mesh);
    removerAlcance(portal.anel);
    portal.b.descartar();
    portal.rotulo.descartar();
    portal = null;
  }

  /* ---------- setas indicadoras (sutis, giram em volta do pastor) ---------- */
  function criarSeta(cor) {
    const forma = new THREE.Shape();
    forma.moveTo(0.34, 0); forma.lineTo(-0.2, 0.22); forma.lineTo(-0.08, 0); forma.lineTo(-0.2, -0.22); forma.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    m.renderOrder = 5;
    m.scale.setScalar(1.5);
    m.visible = false;
    cena.add(m);
    return m;
  }
  const setaPortal = criarSeta(0xb15cff), setaChefe = criarSeta(0xff5a3a), setaCorrida = criarSeta(0xffd23f), setaCaveira = criarSeta(0xf2ead2), setaCurral = criarSeta(0xffd23f);
  function apontar(seta, alvo, minimo, raio) {
    const dx = alvo.x - pastor.x, dz = alvo.z - pastor.z, d = Math.hypot(dx, dz);
    seta.visible = d > minimo;
    if (!seta.visible) return;
    seta.position.set(pastor.x + (dx / d) * raio, pastor.y + 0.12, pastor.z + (dz / d) * raio);
    seta.rotation.y = -Math.atan2(dz, dx);
    seta.material.opacity = 0.35 + 0.2 * Math.sin(estado.tempo * 4);
  }
  function atualizarSetas() {
    if (portal && portal.estado !== 'selado') apontar(setaPortal, PORTAL, 3.5, 2.1); else setaPortal.visible = false;
    if (chefe && chefe.fase !== 'morto' && !chefe.noAr) apontar(setaChefe, chefe, 6, 1.7); else setaChefe.visible = false;
    const c = estado.corrida;
    const prox = c?.estado === 'ativa' ? c.pontos.filter((t) => !t.passou).sort((a, b) => dist(a, pastor) - dist(b, pastor))[0] : null;
    if (prox) apontar(setaCorrida, prox, 2.5, 2.5); else setaCorrida.visible = false;
    if (caveira) apontar(setaCaveira, caveira, 3, 2.2); else setaCaveira.visible = false;
    // com a ovelha dourada na fila, a seta mostra o caminho do curral
    if (fila.some((o) => o.dourada) && !dentro(curral, pastor.x, pastor.z)) apontar(setaCurral, { x: curral.x + curral.w / 2, z: curral.z + curral.d / 2 }, 2, 2.3); else setaCurral.visible = false;
  }

  function atualizarPortal(dt) {
    if (!portal) return;
    portal.b.animar(dt);
    portal.b.plano.scale.setScalar(1 + Math.sin(estado.tempo * 3) * 0.012);
    const fim = estado.territorio >= CAMPANHA.territorios.length - 1;
    const texto = portal.estado === 'selado' ? 'Selado' : portal.estado === 'pronto' ? 'Portal do chefe' : fim ? 'Entrar: fim!' : 'Próximo território';
    portal.rotulo.definir(texto, '#fff6df');
    portal.b.plano.material.color.set(portal.estado === 'selado' ? '#6a6a78' : '#ffffff');
    portal.anel.visible = portal.estado !== 'selado';
    if (portal.anel.visible) oferecerUso(portal.anel, PORTAL, ALCANCE.portal, 'Entrar no portal', () => perguntarPortal(fim), 0.7);
  }
  function perguntarPortal(fim) {
    const chefao = portal.estado === 'pronto';
    const corrida = estado.corrida?.estado === 'ativa' && !chefao ? ' Atenção: a corrida em andamento será perdida e anula o bônus de corrida.' : '';
    ui.confirmar({
      titulo: chefao ? 'Enfrentar o chefe?' : fim ? 'Encerrar a jornada?' : 'Atravessar o portal?',
      icone: 'portal',
      texto: (chefao ? 'O portal se sela e o Lanceiro aparece. Ele só leva dano quando estiver cansado.' : fim ? 'Você termina a campanha e vê sua pontuação.' : 'Você deixa este território e não volta.') + corrida,
      sim: 'Entrar',
      nao: 'Ainda não',
      aceitar: () => {
        if (chefao) return invocarChefe();
        if (!fim) return proximoTerritorio();
        if (estado.corrida?.estado === 'ativa') estado.corridaInvalida = true;
        estado.vitoria = true;
        som.vitoria();
      },
    });
  }

  function invocarChefe() {
    portal.estado = 'selado';
    const p = pontoEmTerra(pastor, 8);
    const c = ator(`lanceiro_idle_${terr().id}`, p.x, p.z, 0.8, 0.8);
    Object.assign(c, { vida: terr().chefeVida, max: terr().chefeVida, fase: 'andar', tFase: 0, flash: 0, dx: 1, dz: 0, bateu: false, recargaSalto: CAMPANHA.salto.primeiro, noAr: false, rotulo: new Rotulo('Lanceiro') });
    cena.add(c.rotulo.mesh);
    chefe = c;
    efeito('explosao', c.x, c.y, c.z, 1.6);
    som.chefe();
    ui.banner(`Chefe ${terr().nome}!`, terr().cor);
    ui.avisar('Ele só leva dano quando estiver CANSADO!');
    ui.chefe({ nome: `Lanceiro ${terr().nome}`, vida: c.vida, max: c.max, retrato: `./ui/chefe_${terr().id}.png` });
  }

  function mudarFase(fase) {
    chefe.fase = fase;
    chefe.tFase = 0;
    chefe.bateu = false;
    const txt = { andar: chefe.furia ? ['Furioso!', '#ff4a3a'] : ['Lanceiro', '#fff6df'], mira: ['Cuidado!', '#ff7b6b'], investida: ['!!!', '#ff7b6b'], canaliza: ['Canalizando!', '#ffd84a'], cansado: ['Cansado', '#8dff9a'] }[fase];
    if (txt) chefe.rotulo.definir(...txt);
  }

  /** Ovelha arremessada acertou o chefe: só vale com ele cansado; fora disso ela quica sem dano e sem combo. */
  function acertarChefe(o) {
    o.ultimo = chefe;
    if (o.bomba) return explodir(o);
    if (chefe.fase !== 'cansado') {
      som.escudo();
      flutuar('Bloqueou!', chefe.x, chefe.y + 2.4, chefe.z, '#cfd6e6', 1);
      soltar(o, -o.vx * 0.3, -o.vz * 0.3);
      return;
    }
    acerto();
    som.bonk();
    efeito('dust', chefe.x, chefe.y + 0.5, chefe.z, 1.8);
    ferirChefe(1);
    soltar(o, -o.vx * 0.2, -o.vz * 0.2);
  }

  function ferirChefe(n) {
    if (!chefe || chefe.fase !== 'cansado') return; // vale para ovelha, bomba e flecha de torre
    chefe.vida -= n;
    chefe.flash = 0.25;
    if (!chefe.furia && chefe.vida > 0 && chefe.vida <= chefe.max / 2) { // na metade da vida: fica furioso
      chefe.furia = true;
      chefe.rotulo.definir('Furioso!', '#ff4a3a');
      ui.banner('O chefe ficou furioso!', '#ff4a3a');
      som.chefe();
      efeito('explosao', chefe.x, chefe.y + 0.5, chefe.z, 1.2);
    }
    const info = { nome: `Lanceiro ${terr().nome}`, vida: Math.max(chefe.vida, 0), max: chefe.max, retrato: `./ui/chefe_${terr().id}.png` };
    ui.chefe(info);
    if (chefe.vida > 0) return;
    chefe.fase = 'morto';
    flutuarPontos(premiarAbate(PONTOS.abate.chefe), chefe.x, chefe.y + 3, chefe.z, 1.6);
    efeito('explosao', chefe.x, chefe.y, chefe.z, 2.6);
    som.vitoria();
    soltarMoedas(chefe.x, chefe.z, chefe.y + 0.5, CAMPANHA.moedas.chefe);
    remover(chefe);
    cena.remove(chefe.rotulo.mesh);
    chefe.rotulo.descartar();
    chefe = null;
    ui.chefe(null);
    portal.estado = 'aberto';
    ui.banner('Chefe derrotado!', '#8dff9a');
  }

  /* ---------- salto do chefe: alvo no chão, queda e onda de choque ---------- */
  function criarAlvo() {
    const R = CAMPANHA.salto.raio;
    const mat = (opacity) => new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity, depthTest: false, depthWrite: false });
    const g = new THREE.Group();
    const borda = new THREE.Mesh(new THREE.RingGeometry(R - 0.14, R, 64).rotateX(-Math.PI / 2), mat(0.95));
    const cheio = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), mat(0.28));
    borda.renderOrder = cheio.renderOrder = 4; // desenhado por cima de platôs: o aviso nunca se esconde
    g.add(cheio, borda);
    g.userData = { cheio, borda };
    cena.add(g);
    return g;
  }
  function removerAlvo() {
    if (!alvoSalto) return;
    cena.remove(alvoSalto);
    for (const m of alvoSalto.children) { m.geometry.dispose(); m.material.dispose(); }
    alvoSalto = null;
  }
  /** Mostra ou esconde o chefe inteiro (ele sai do mapa durante o salto). */
  function chefeVisivel(v) {
    chefe.sprite.mesh.visible = chefe.sombra.visible = chefe.rotulo.mesh.visible = v;
  }
  /** Aproxima o desenho da câmera sem mudar onde ele aparece: os anéis do impacto não somem no chão. */
  function adiantar(c) {
    c.sprite.mesh.position.set(c.x, c.y + 0.4, c.z + 0.46);
  }
  function atualizarSalto(c, dt) {
    const S = CAMPANHA.salto;
    const folha = `salto_${terr().id}`;
    const quadro = (i) => { c.sprite.usar(folha); c.sprite.fixar((i + 0.5) / 6); };
    const solo = () => alturaEm(MAPA, c.x, c.z) ?? 0;
    if (c.fase === 'canaliza') { // carrega a lança: três quadros, tremendo cada vez mais
      const k = c.tFase / S.canaliza;
      c.sprite.lado = Math.sign(pastor.x - c.x) || 1;
      quadro(Math.min(2, Math.floor(k * 3)));
      c.sombra.position.set(c.x, solo() + 0.02, c.z);
      adiantar(c);
      c.sprite.mesh.position.x += Math.sin(estado.tempo * 55) * 0.07 * k;
      c.rotulo.mesh.position.set(c.x, c.y + 3.1, c.z);
      if (c.tFase >= S.canaliza) {
        c.noAr = true;
        efeito('dust', c.x, c.y + 0.3, c.z, 2.2);
        som.pulo();
        mudarFase('sobe');
      }
    } else if (c.fase === 'sobe') {
      const k = Math.min(1, c.tFase / S.sobe);
      quadro(2);
      c.sombra.visible = c.rotulo.mesh.visible = false;
      c.sprite.mesh.position.set(c.x, c.y + 16 * k * k, c.z);
      if (k >= 1) {
        chefeVisivel(false);
        alvoSalto = criarAlvo();
        mudarFase('alvo');
      }
    } else if (c.fase === 'alvo') { // o alvo persegue o pastor e depois trava (pisca e enche)
      const trava = c.tFase >= S.persegue;
      if (!trava && alturaEm(MAPA, pastor.x, pastor.z) !== null) {
        c.x = pastor.x;
        c.z = pastor.z;
        c.y = solo();
      }
      const total = S.persegue + S.travado + S.queda;
      marcarAlvo(c, c.tFase / total, trava);
      if (c.tFase >= S.persegue + S.travado) {
        chefeVisivel(true);
        c.sombra.visible = c.rotulo.mesh.visible = false;
        mudarFase('queda');
      }
    } else if (c.fase === 'queda') {
      const k = Math.min(1, c.tFase / S.queda);
      quadro(3);
      c.sprite.mesh.position.set(c.x, c.y + 14 * (1 - k * k), c.z);
      marcarAlvo(c, (S.persegue + S.travado + c.tFase) / (S.persegue + S.travado + S.queda), true);
      if (k >= 1) {
        impactar(c);
        mudarFase('impacto');
      }
    } else if (c.fase === 'impacto') {
      quadro(c.tFase < S.impacto * 0.55 ? 4 : 5);
      adiantar(c);
      c.rotulo.mesh.visible = false;
      if (c.tFase >= S.impacto) {
        c.rotulo.mesh.visible = true;
        c.sprite.usar(`lanceiro_idle_${terr().id}`);
        mudarFase('cansado'); // o salto sempre termina numa brecha para o jogador
      }
    }
  }
  function marcarAlvo(c, progresso, trava) {
    alvoSalto.position.set(c.x, c.y + 0.07, c.z);
    alvoSalto.userData.cheio.scale.setScalar(Math.max(0.05, Math.min(1, progresso)));
    alvoSalto.userData.borda.material.opacity = trava ? 0.8 + 0.2 * Math.sign(Math.sin(estado.tempo * 30)) : 0.85;
  }
  function impactar(c) {
    removerAlvo();
    c.noAr = false;
    chefeVisivel(true);
    // só a distância no chão conta: pular no lugar não escapa (dash e montaria continuam protegendo)
    if (dist(c, pastor) <= CAMPANHA.salto.raio) dano(c);
    for (const o of ovelhas) {
      const d = dist(c, o) || 1;
      if (o.modo === 'solta' && d < CAMPANHA.salto.raio + 1) soltar(o, ((o.x - c.x) / d) * 6, ((o.z - c.z) / d) * 6);
    }
    for (let i = 0; i < 6; i++) efeito('dust', c.x + Math.cos(i * 1.05) * 2, c.y + 0.2, c.z + Math.sin(i * 1.05) * 1.6, 1.8);
    efeito('explosao', c.x, c.y, c.z, 1.6);
    som.explosao();
    abalar(c);
  }
  /** Onda do impacto: a câmera treme e tudo que está de pé sobe e desce, do centro para fora. */
  function abalar(origem) {
    assentar();
    const alvos = [
      ...mundo.enfeites(),
      ...construcoes.flatMap((k) => (k.monge ? [k.b.mesh, k.monge.mesh] : [k.b.mesh])),
      ...torres.map((t) => t.arqueiro.mesh),
      ...minas.map((m) => m.b.mesh),
      ...(portal ? [portal.b.mesh] : []),
      ...(max.casinha ? [max.casinha.b.mesh] : []),
    ];
    onda = { t: 0, itens: alvos.map((mesh) => ({ mesh, y0: mesh.position.y, atraso: Math.hypot(mesh.position.x - origem.x, mesh.position.z - origem.z) / 22 })) };
    tremor = 0.45;
  }
  function assentar() {
    for (const i of onda?.itens ?? []) i.mesh.position.y = i.y0;
    onda = null;
  }
  function atualizarOnda(dt) {
    tremor = Math.max(0, tremor - dt * 0.9);
    if (!onda) return;
    onda.t += dt;
    let ativo = false;
    for (const { mesh, y0, atraso } of onda.itens) {
      const t = onda.t - atraso;
      mesh.position.y = y0 + (t > 0 && t < 0.45 ? Math.sin((t / 0.45) * Math.PI) * 0.55 : 0);
      if (t < 0.45) ativo = true;
    }
    if (!ativo) assentar();
  }

  /** Lanceiro: anda até perto, mira (aviso), investe em linha reta e descansa. Só é vulnerável descansando. */
  function atualizarChefe(dt) {
    const c = chefe;
    if (!c) return;
    const L = CAMPANHA.lanceiro;
    const saltando = SALTO.includes(c.fase);
    const noChao = c.noAr ? true : gravidade(c, dt); // canalizando ou no impacto ele continua no chão
    c.tFase += dt;
    c.flash = Math.max(0, c.flash - dt);
    const dx = pastor.x - c.x, dz = pastor.z - c.z, d = Math.hypot(dx, dz) || 1;
    c.rotulo.mesh.position.set(c.x, c.y + 2.6, c.z);
    c.sprite.plano.rotation.z = c.flash > 0 ? Math.sin(estado.tempo * 60) * 0.12 : 0;
    if (saltando) return atualizarSalto(c, dt);
    c.recargaSalto -= dt;
    if (c.fase === 'andar') {
      c.sprite.lado = Math.sign(dx) || 1;
      c.sprite.usar(`lanceiro_run_${terr().id}`);
      const v = L.velAndar * terr().vel;
      const ax = c.x, az = c.z;
      if (d > 4) mover(c, (dx / d) * v * dt, (dz / d) * v * dt);
      if (Math.hypot(c.x - ax, c.z - az) < v * dt * 0.3 && d > 4 && noChao) c.vy = CFG.pulo; // preso: pula
      // salto: pronto a cada tantos segundos, de qualquer distância (é o jeito dele alcançar quem foge)
      if (c.tFase > 1 && c.recargaSalto <= 0) {
        c.recargaSalto = CAMPANHA.salto.recarga * (c.furia ? 0.7 : 1);
        mudarFase('canaliza');
        som.chefe();
      } else if (c.tFase > 1.4 && d < 7) {
        // furioso: encadeia (nº do território + 2) estocadas; só descansa depois da última
        c.golpes = c.furia ? CAMPANHA.territorios.findIndex((t) => t.id === terr().id) + 2 : 1;
        c.encadeia = false;
        mudarFase('mira');
      }
      desenhar(c, dt, 8);
    } else if (c.fase === 'mira') {
      c.sprite.lado = Math.sign(dx) || 1;
      c.sprite.usar(`lanceiro_idle_${terr().id}`);
      c.dx = dx / d; // a direção trava no fim da mira: quem se mexer a tempo escapa
      c.dz = dz / d;
      if (c.tFase >= L.mira * (c.encadeia ? 0.6 : 1)) mudarFase('investida');
      desenhar(c, dt, 10);
    } else if (c.fase === 'investida') {
      c.sprite.usar(`lanceiro_attack_${terr().id}`);
      c.sprite.lado = Math.sign(c.dx) || 1;
      c.sprite.fixar(Math.min(c.tFase / L.investida, 0.99));
      mover(c, c.dx * L.velInvestida * dt, c.dz * L.velInvestida * dt);
      if (!c.bateu && d < 1.1 && Math.abs(pastor.y - c.y) < 0.9) {
        c.bateu = true;
        dano(c); // pular ou usar o dash desvia da estocada
      }
      if (c.tFase >= L.investida) {
        c.golpes--;
        c.encadeia = c.golpes > 0;
        mudarFase(c.encadeia ? 'mira' : 'cansado');
      }
      desenhar(c, 0, 8);
    } else if (c.fase === 'cansado') {
      c.sprite.usar(`lanceiro_idle_${terr().id}`);
      if (c.tFase >= terr().cansaco) mudarFase('andar');
      desenhar(c, dt, 5);
    }
  }

  /* ---------- menu ---------- */

  /** Cena de fundo do menu: ovelhas pastam, sem inimigos nem recrutamento. */
  function passeio(dt) {
    for (const p of marcadores) [p.moeda.mesh, p.rotulo.mesh, p.anel, ...p.setas].forEach((m) => { m.visible = false; }); // sem placas no menu
    for (const c of construcoes) if (c.anel) c.anel.visible = false;
    if (portal) portal.anel.visible = false;
    rotuloCurral.mesh.visible = false;
    rotuloNivel.mesh.visible = false;
    for (const o of ovelhas) {
      const andando = ovelhaSolta(o, dt, false);
      o.sprite.usar(andando ? 'sheep_move' : 'sheep_idle');
      desenhar(o, dt, 8);
    }
    desenhar(pastor, dt, 10);
  }

  /** Só no localhost (?boss=1, 2 ou 3): pula direto para a luta do chefe, com as melhorias do mapa. */
  function testarChefe(territorio) {
    estado.territorio = territorio;
    for (const m of MELHORIAS) estado.niveis[m.id] = tetoMelhoria(m, territorio);
    estado.dash = estado.pulo2 = estado.impacto = true;
    ui.dashLiberado(true);
    ui.impactoLiberado(true);
    estado.rebanhoSalvo = true; // sem inimigos comuns; as ovelhas soltas são a munição
    abrirPortal();
    invocarChefe();
  }

  return {
    reiniciar,
    testarChefe: import.meta.env.DEV ? testarChefe : undefined, // fora do build publicado
    passeio,
    get curral() { return curral; },
    get pastor() { return pastor; },
    get estado() { return estado; },
    get contagem() { return { fila: fila.length, ovelhas: ovelhas.length, saqueadores: saqueadores.length }; },
    get saqueadores() { return saqueadores; },
    get ovelhas() { return ovelhas; },
    get flechas() { return flechas; },
    get moedas() { return moedas; },
    get marcadores() { return marcadores; },
    get portal() { return portal; },
    get chefe() { return chefe; },
    get tremor() { return tremor; },
    get torres() { return torres; },
    get minas() { return minas; },
    get caveira() { return caveira; },
    get max() { return max; },
    /** Progresso (0..1) no território atual, para o trajeto da tela final. */
    progresso() {
      // níveis: conta só a fatia deste território (os anteriores já vêm cheios pelo portal)
      const soma = (t) => (t < 0 ? 0 : MELHORIAS.reduce((s, m) => s + tetoMelhoria(m, t), 0));
      const antes = soma(estado.territorio - 1);
      return progressoTerritorio({
        loja: MELHORIAS.filter((m) => estado.lojaComprou[m.id]).length, lojaMax: MELHORIAS.length,
        expansoes: estado.expansoes, expansoesMax: Object.keys(REGIOES_INFO).length,
        niveis: MELHORIAS.reduce((s, m) => s + (estado.niveis[m.id] ?? 0), 0) - antes,
        niveisMax: soma(estado.territorio) - antes,
      });
    },
    /** Um passo de simulação. Retorna true quando a partida acabou (derrota ou vitória). */
    passo(dt, inp) {
      estado.tempo += dt;
      estado.tempoTerr += dt;
      // rebanho salvo e sem chefe (antes ou depois dele) não há risco: esse tempo não vale pontos
      conferirRebanho();
      if (estado.rebanhoSalvo && !chefe) estado.tempoParado += dt;
      estado.invencivel -= dt;
      estado.onda -= dt;
      if ((estado.comboT -= dt) <= 0 && estado.combo) fimCombo(); // 3 s sem acertar quebra o combo
      estado.fileiraMax = Math.max(estado.fileiraMax, fila.length);
      if (estado.onda <= 0 && !estado.rebanhoSalvo) {
        const onda = ondaAtual();
        estado.onda = onda.intervalo;
        const teto = chefe ? Math.min(onda.teto, 4) : onda.teto; // durante o chefe, menos capangas
        for (let i = 0; i < onda.porOnda && saqueadores.length < teto; i++) novoSaqueador();
      }
      atualizarPastor(dt, inp);
      atualizarOvelhas(dt);
      atualizarSaqueadores(dt);
      atualizarChefe(dt);
      atualizarFlechas(dt);
      atualizarTiros(dt);
      atualizarTorres(dt);
      atualizarMoedas(dt);
      atualizarPontos(dt);
      atualizarLoja();
      atualizarBomba(dt);
      atualizarMinas();
      atualizarMissao(dt);
      atualizarCorrida(dt);
      atualizarCaveira(dt);
      max.atualizar(dt);
    atualizarOnda(dt); // depois do Max, que reposiciona a casinha a cada quadro
      atualizarPortal(dt);
      resolverUso(dt, inp);
      atualizarSetas();
      entregarNoCurral(dt);
      atualizarRotuloCurral();
      if (estado.montado > 0) desenhar(pastor, pastor.andando ? dt : 0, 12);
      else {
        if (pastor.golpe != null) pastor.sprite.fixar(pastor.golpe / 0.3);
        desenhar(pastor, pastor.golpe != null ? 0 : dt, 10);
      }
      for (const e of [...efeitos]) {
        e.resta -= dt;
        e.b.animar(dt, 14);
        if (e.sobe) e.b.mesh.position.y += dt * 1.1;
        if (e.resta <= 0) {
          cena.remove(e.b.mesh);
          e.b.descartar();
          efeitos.splice(efeitos.indexOf(e), 1);
        }
      }
      for (const f of [...flutuantes]) {
        f.resta -= dt;
        f.r.mesh.position.y += dt * 0.9;
        f.r.plano.material.opacity = Math.min(1, f.resta * 2.5);
        if (f.resta <= 0) {
          removerFlutuante(f);
          flutuantes.splice(flutuantes.indexOf(f), 1);
        }
      }
      ui.atualizar(estado, fila.length);
      return estado.vidas <= 0 || estado.vitoria;
    },
  };
}
