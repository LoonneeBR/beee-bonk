// HUD e telas. Não contém regras de jogo: só mostra estado e devolve escolhas.
import { sortearMelhorias, tetoMelhoria, totalOvelhas, ovelhasLiquidas, comboMult, resumoPontos, comboVisual, vidaCritica } from './logic.js';
import { desenharLetreiro, milhar } from './letreiro.js';
import { MISSAO, PONTOS, MAX } from './config.js';

const $ = (s) => document.querySelector(s);
const TERRITORIOS = ['Amarelo', 'Vermelho', 'Preto'];
const TELAS = ['capa', 'menu', 'confirma', 'tutorial', 'about', 'rank', 'options', 'pause', 'upgrade', 'loja', 'final', 'over', 'territorio', 'novidades'];
const tempo = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Nível das melhorias em barrinhas: cheias = nível atual, vazias = o que falta até o máximo. */
function barrinhas(nivel, max) {
  const e = document.createElement('span');
  e.className = 'barrinhas';
  e.setAttribute('aria-label', `Nível ${nivel} de ${max}`);
  for (let i = 0; i < max; i++) e.append(Object.assign(document.createElement('i'), { className: i < nivel ? 'cheia' : '' }));
  return e;
}

function el(tag, texto) {
  const e = document.createElement(tag);
  e.textContent = texto; // textContent: o nome digitado nunca vira HTML
  return e;
}

/** Número que sobe de 0 até o valor (sem animação se o usuário pediu menos movimento). */
function contar(campo, alvo) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { campo.textContent = alvo; return; }
  const ini = performance.now(), dur = 900;
  const passo = (agora) => {
    const k = Math.min((agora - ini) / dur, 1);
    campo.textContent = Math.round(alvo * (1 - (1 - k) ** 3));
    if (k < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

export function criarUI() {
  let avisoFim, lojaApi = null, confirmaApi = null, resumoCombo = null;
  const ui = {
    pausado: false,
    tela: 'capa',
    mostrar(nome) {
      ui.tela = nome;
      for (const id of TELAS) $('#' + id).hidden = id !== nome;
      document.activeElement?.blur(); // senão o Espaço "clica" no botão de novo
      ui.aoMudar?.(nome);
    },
    atualizar(e, rebanho) {
      const vida = Math.max(e.vidas, 0);
      $('#barraCheia').style.width = `${(vida / e.vidaMax) * 100}%`;
      $('#barra').style.setProperty('--parte', `${100 / e.vidaMax}%`);
      $('#barra').setAttribute('aria-valuemax', e.vidaMax);
      $('#barra').setAttribute('aria-valuenow', vida);
      $('#barraTexto').textContent = `${vida} / ${e.vidaMax}`;
      // salvas / total para encher o curral; as que morreram aparecem em vermelho
      const contagem = `${e.salvos}/${totalOvelhas(e)}`;
      if ($('#flock').textContent !== contagem) $('#flock').textContent = contagem;
      $('#perdidas').hidden = !e.perdidas;
      $('#perdidas').textContent = `(-${e.perdidas})`;
      $('#bonks').textContent = e.bonks;
      // ossos da Caveira (3 viram montaria); montado, mostra o tempo que resta
      const osso = e.montado > 0 ? `${Math.ceil(e.montado)}s` : `${e.ossos}/${MAX.ossos}`;
      $('#chipOsso').hidden = !(e.ossos || e.montado > 0 || e.territorio >= 1);
      if ($('#ossos').textContent !== osso) $('#ossos').textContent = osso;
      $('#moedas').textContent = e.moedas;
      // textos e combo só tocam no DOM quando mudam
      const dizer = (id, texto) => { const n = $(id); if (n.textContent !== texto) n.textContent = texto; };
      $('#perigo').hidden = !vidaCritica(e.vidas, e.vidaMax);
      // letreiros pixelados (placar e combo): só redesenham quando o texto ou a cor mudam
      const letreiro = (id, texto, cor) => {
        const tela = $(id), chave = texto + cor;
        if (tela.dataset.chave === chave) return;
        tela.dataset.chave = chave;
        tela.setAttribute('aria-label', texto);
        desenharLetreiro(tela, texto, cor);
      };
      // placar: pontos já ganhos (os mesmos que sobem dos inimigos); o bônus ao lado multiplica no fim
      const placar = resumoPontos(e);
      letreiro('#placarTitulo', 'PONTOS', '#fff6df');
      letreiro('#placarN', milhar(placar.base), '#ffd23f');
      dizer('#placarMult', `bônus ×${placar.mult.toLocaleString('pt-BR')}`);
      // combo (2+ acertos): número = acertos seguidos; embaixo, o multiplicador em vigor. Ao acabar, mostra o total ganho.
      const caixa = $('#combo'), vivo = e.combo >= 2;
      if (resumoCombo && performance.now() > resumoCombo.ate) resumoCombo = null;
      caixa.hidden = !vivo && !resumoCombo;
      if (!caixa.hidden) {
        const n = vivo ? e.combo : resumoCombo.acertos, v = comboVisual(n);
        caixa.style.setProperty('--cor', v.cor);
        caixa.style.setProperty('--tremor', vivo ? v.tremor : 0);
        caixa.classList.toggle('treme', vivo && v.tremor > 0);
        caixa.classList.toggle('fim', !vivo);
        letreiro('#comboTitulo', 'COMBO', '#fff6df');
        letreiro('#comboN', vivo ? `${n}x` : `+${milhar(resumoCombo.pontos)}`, vivo ? v.cor : '#ffd23f'); // dourado = pontos
        dizer('#comboHits', vivo ? `pontos ×${comboMult(n)}` : `pontos no combo ${n}x`);
      }
      // cronômetros das missões (topo, centralizados); piscam em vermelho nos últimos 5 s
      const relogio = (id, ativo, texto) => {
        $(id).hidden = !ativo;
        if (!ativo) return;
        const s = Math.max(0, Math.ceil(ativo.resta));
        dizer(id + 'Tempo', tempo(s));
        dizer(id + 'Txt', texto);
        $(id).classList.toggle('urgente', s <= 5);
      };
      const m = e.missao, cr = e.corrida?.estado === 'ativa' ? e.corrida : null;
      relogio('#missao', m, m && `Missão: ${m.feitas}/${m.alvo} ${m.tipo === 'combo' ? 'de combo' : 'ovelhas'} · +${MISSAO.ouro} de ouro`);
      relogio('#corrida', cr, cr && `Corrida: ${cr.passou}/${cr.pontos.length} torres · não saia pelo portal`);
    },
    /** Mostra a dica de ativação (fique parado); sem texto, esconde. */
    usar(texto) {
      if ((ui.textoUsar ?? null) === (texto ?? null)) return;
      ui.textoUsar = texto ?? null;
      $('#usarDica').hidden = !texto;
      $('#usarTxt').textContent = texto ?? '';
    },
    /** O combo acabou: mostra por um instante quantos pontos ele rendeu. */
    fimCombo(acertos, pontos) {
      resumoCombo = { acertos, pontos, ate: performance.now() + 1800 };
    },
    /** Liga/desliga os avisos de partida (combo, cronômetros e vida crítica); somem em menus e no fim de jogo. */
    avisosDePartida(sim) {
      resumoCombo = null;
      $('#combo').hidden = true;
      $('#perigo').hidden = true;
      $('#relogios').hidden = !sim;
      ui.usar(null);
    },
    /** Vinheta vermelha sutil nas laterais quando o pastor leva dano. */
    flashDano() {
      const d = $('#dano');
      d.classList.remove('flash');
      void d.offsetWidth; // reinicia a animação
      d.classList.add('flash');
      const c = $('#game'); // treme a cena 3D
      c.classList.remove('sacode');
      void c.offsetWidth;
      c.classList.add('sacode');
    },
    avisar(texto) {
      $('#toast').textContent = texto;
      clearTimeout(avisoFim);
      avisoFim = setTimeout(() => { $('#toast').textContent = ''; }, 1600);
    },
    /** Retorna false quando todas as melhorias já estão no máximo. */
    oferecerMelhoria(niveis, aplicar, territorio = 0) {
      const opcoes = sortearMelhorias(niveis, Math.random, territorio);
      if (!opcoes.length) return false;
      $('#cards').replaceChildren(...opcoes.map((m) => {
        const b = document.createElement('button'), img = new Image(), meio = el('span', m.nome);
        const nivel = niveis[m.id] ?? 0;
        b.type = 'button';
        b.className = 'botao';
        img.src = `./ui/${m.icone}.png`;
        img.alt = '';
        meio.append(el('small', m.desc));
        b.append(img, meio, barrinhas(nivel, tetoMelhoria(m, territorio))); // nível atual (começa em 0)
        b.onclick = () => {
          aplicar(m.id);
          ui.mostrar(null);
          ui.pausado = false;
        };
        return b;
      }));
      ui.pausado = true;
      ui.mostrar('upgrade');
      return true;
    },
    /** Barra grande do chefe no topo (com retrato); info = { nome, vida, max, retrato } ou null. */
    chefe(info) {
      $('#chefeBox').hidden = !info;
      if (!info) return;
      $('#chefeNome').textContent = info.nome;
      if (info.retrato) $('#chefeRetrato').src = info.retrato;
      $('#chefeCheia').style.width = `${(info.vida / info.max) * 100}%`;
      $('#chefeTexto').textContent = `${Math.ceil(info.vida)} / ${info.max}`;
    },
    /** Faixa grande no meio da tela (novo território, chefe, portal). */
    banner(texto, cor = '#fff') {
      const b = $('#banner');
      b.textContent = texto;
      b.style.color = cor;
      b.classList.remove('mostra');
      void b.offsetWidth; // reinicia a animação
      b.classList.add('mostra');
    },
    dashLiberado(sim) {
      $('#btnDash').hidden = !sim;
    },
    impactoLiberado(sim) {
      $('#btnSlam').hidden = !sim;
    },
    /** Mosteiro (bênção do monge + loja): o jogo fica pausado. api = { itens(), comprar(id), fechar(), moedas() }. */
    abrirLoja(api) {
      lojaApi = api;
      $('#lojaTitulo').textContent = api.titulo;
      $('#loja').classList.toggle('monge', !api.moedas); // monge: título grande e 3 cards lado a lado
      $('#lojaMoedas').hidden = !api.moedas;
      const montar = () => {
        if (api.moedas) $('#lojaMoedas').textContent = `Suas moedas: ${api.moedas()}`;
        const itens = api.itens();
        $('#lojaItens').replaceChildren(...(itens.length ? itens : [{ vazio: true }]).map((i) => {
          if (i.vazio) return el('p', api.moedas ? 'Nada para comprar agora. Melhorias novas vêm ao levar ovelhas ao curral!' : 'O monge não tem mais bênçãos agora.');
          const b = document.createElement('button'), img = new Image(), meio = el('b', i.nome);
          b.type = 'button';
          b.className = 'carta';
          b.disabled = (api.moedas?.() ?? 0) < i.custo;
          img.src = `./ui/${i.icone}.png`;
          img.alt = '';
          meio.append(el('small', i.desc));
          b.append(img, meio, i.custo === 0 ? el('em', 'Bênção') : (i.max ? barrinhas(i.nivel, i.max) : el('em', '')), el('strong', i.custo === 0 ? 'Grátis' : `${i.custo} moedas`));
          b.onclick = () => { api.comprar(i.id); montar(); };
          return b;
        }));
      };
      montar();
      ui.pausado = true;
      ui.mostrar('loja');
    },
    /** Pede um "aceito" ao jogador (jogo pausado). api = { titulo, texto, icone, aceitar(), recusar() }. */
    confirmar(api) {
      confirmaApi = api;
      $('#confirmaTitulo').textContent = api.titulo;
      $('#btnConfirmaSim').textContent = api.sim ?? 'Aceitar';
      $('#btnConfirmaNao').textContent = api.nao ?? 'Recusar';
      $('#confirmaTexto').textContent = api.texto;
      $('#confirmaIcone').src = `./ui/${api.icone ?? 'i_sword'}.png`;
      ui.pausado = true;
      ui.mostrar('confirma');
    },
    responderConfirma(sim) {
      if (ui.tela !== 'confirma') return;
      const api = confirmaApi;
      confirmaApi = null;
      ui.pausado = false;
      ui.mostrar(null);
      (sim ? api.aceitar : api.recusar)?.();
    },
    /** Chegada a um território novo. O botão só libera depois de um instante, para ninguém pular sem querer. */
    novoTerritorio({ nome, cor, torre, fita, sub, perigos, novidades }) {
      $('#territorio').style.setProperty('--cor', cor);
      $('#terrTitulo').className = `fita ${fita}`;
      $('#terrTitulo').textContent = `Território ${nome}`;
      // trilha: o pastor sai da torre anterior e caminha até a nova, que acende quando ele chega
      const nos = [...document.querySelectorAll('#terrTrajeto .no')], p = $('#terrTrajeto .trajeto-pastor');
      const centro = (i) => ((i + 0.5) / nos.length) * 100;
      const marcar = (aqui) => nos.forEach((n, i) => { n.classList.toggle('feito', i < aqui); n.classList.toggle('aqui', i === aqui); });
      marcar(torre - 1);
      p.style.transition = 'none';
      p.style.left = `${centro(torre - 1)}%`;
      setTimeout(() => { p.style.transition = ''; p.style.left = `${centro(torre)}%`; }, 900);
      setTimeout(() => marcar(torre), 2500);
      $('#terrSub').textContent = sub;
      $('#terrLista').replaceChildren(...perigos.map((texto) => Object.assign(document.createElement('li'), { textContent: texto })));
      const botao = $('#btnTerr');
      botao.disabled = true;
      ui.pausado = true;
      ui.mostrar('territorio');
      setTimeout(() => { botao.disabled = false; }, 2000);
      const voltar = () => {
        ui.pausado = false;
        ui.mostrar(null);
      };
      $('#btnNovidades').onclick = voltar;
      botao.onclick = novidades ? () => ui.mostrar('novidades') : voltar;
    },
    fecharLoja() {
      if (ui.tela !== 'loja') return;
      lojaApi?.fechar();
      lojaApi = null;
      ui.pausado = false;
      ui.mostrar(null);
    },
    preencherRank(lista, destaque, vazio = 'Nenhuma partida ainda.') {
      const linhas = lista.map((r, i) => {
        const tr = document.createElement('tr');
        if (i === destaque) tr.className = 'novo';
        tr.append(...[i + 1, r.nome, r.pontos, r.salvos, tempo(r.tempo)].map((v) => el('td', v)));
        return tr;
      });
      if (!linhas.length) {
        const tr = document.createElement('tr'), td = el('td', vazio);
        td.colSpan = 5;
        tr.append(td);
        linhas.push(tr);
      }
      $('#rankLinhas').replaceChildren(...linhas);
    },
    fim(e, pontos, posicao, venceu = false) {
      $('#nomeOk').hidden = true;
      $('#overTitulo').textContent = venceu ? 'Rebanho resgatado!' : 'Fim de pasto';
      $('#overTitulo').className = `fita ${venceu ? 'fita-amarela' : 'fita-vermelha'}`;
      const rec = $('#recorde');
      rec.hidden = posicao < 0;
      rec.textContent = posicao === 0 ? '🏆 Novo recorde!' : posicao > 0 ? `${posicao + 1}º lugar no seu ranking` : '';
      $('#stSalvos').textContent = `${e.salvos}/${totalOvelhas(e)}` + (e.perdidas ? ` (-${e.perdidas})` : '');
      $('#stBonks').textContent = e.bonks;
      $('#stTempo').textContent = tempo(e.tempo);
      $('#stMoedas').textContent = e.moedas;
      // trajeto das 3 torres: feitas ficam acesas; o pastor aparece no território onde terminou
      const nos = [...document.querySelectorAll('#trajeto .no')], aqui = venceu ? nos.length - 1 : Math.min(e.territorio, nos.length - 1);
      nos.forEach((n, i) => { n.classList.toggle('feito', venceu || i < e.territorio); n.classList.toggle('aqui', i === aqui); });
      // o pastor anda do centro da torre atual até a próxima, conforme o progresso do território
      const p = $('#trajetoPastor'), centro = (i) => ((i + 0.5) / nos.length) * 100;
      const frac = venceu || aqui >= nos.length - 1 ? 0 : Math.min(1, Math.max(0, e.progressoTerr ?? 0));
      const alvo = centro(aqui) + frac * (centro(aqui + 1) - centro(aqui));
      p.classList.toggle('morto', !venceu);
      p.style.transition = 'none';
      p.style.left = `${centro(aqui)}%`;
      void p.offsetWidth; // reinicia a animação de caminhada
      p.style.transition = '';
      p.style.left = `${alvo}%`;
      const r = resumoPontos(e);
      $('#notaFim').textContent = `Nota ${r.nota} · combo máx. x${comboMult(e.comboMax)} · bônus x${r.mult.toLocaleString('pt-BR')}` + (r.bonusRisco || r.corridas ? `\nrisco +${Math.round(r.bonusRisco * 100)}% · corridas +${Math.round(r.corridas * PONTOS.corrida * 100)}%` : '');
      if (e.perdidas) {
        const menos = (e.salvos - ovelhasLiquidas(e)) * PONTOS.entrega; // sem entregas não há o que descontar
        $('#notaFim').textContent += `\novelhas perdidas: ${e.perdidas}` + (menos ? ` (−${menos} pontos)` : '');
      }
      contar($('#pontosGrande'), pontos);
      ui.mostrar('over');
    },
  };
  return ui;
}
