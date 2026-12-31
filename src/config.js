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
  maxSaqueadores: 22,
  velSaqueador: 2.15,
  velArqueiro: 1.8,
  velFlecha: 8,
  alcanceArqueiro: 7,
  duracaoEspada: 0.7,     // o dano sai na metade: dá para fugir do golpe
  duracaoTiro: 1.05,      // a flecha sai em 70%
  recargaArremesso: 0.28,
  invencivel: 1.3,        // segundos sem tomar dano depois de um golpe
  coracoes: 3,
  raioRecrutar: 0.95,     // distância (tiles) para pegar uma ovelha
  folgaParede: 0.5,       // distância mínima do paredão de um platô, para quem está no chão
  metaMelhoria: 4,
  inicio: { x: 19.5, z: 18.5 },   // onde o pastor nasce (já no deslocamento do mapa)        // ovelhas salvas para a primeira melhoria
};

export { MAPA, REGIOES, ORIGEM } from './mapa.js';

// Curral quadrado: começa com 1,5 tile de lado (1/4 da área máxima) e cresce a cada melhoria.
export const CURRAL = { cx: 19.5, cz: 15.5, lado: 1.5, passo: 0.4, max: 5, esquerda: 18 }; // cresce `passo` tiles por Nv do território, até `max`; não passa de x=`esquerda` (casa e casinha)

// Max, o border collie. custo = ativar a casinha; carga = ovelhas por viagem; ossos = quantos viram montaria.
export const MAX = { custo: 120, carga: 3, velocidade: 3, descanso: 16, entrega: 0.5, alcance: 1.3, ossos: 3, montaria: 15, contato: 1.2 };

// Melhorias: `max` é o total na campanha inteira, liberado aos poucos (1/3 por território).
// Somados: 12 níveis no amarelo, 22 no vermelho e 34 no preto.
export const MELHORIAS = [
  { id: 'bota', nome: 'Botas de pastor', desc: 'Você e o rebanho correm mais', max: 6, icone: 'up_bota' },
  { id: 'quique', nome: 'Lã elástica', desc: 'A ovelha quica em mais 1 inimigo', max: 5, icone: 'up_quique' },
  { id: 'cabeca', nome: 'Cabeça dura', desc: 'Bonks empurram mais longe', max: 5, icone: 'i_hammer' },
  { id: 'mola', nome: 'Perna de mola', desc: '+10% de altura no pulo', max: 4, icone: 'up_mola' },
  { id: 'curral', nome: 'Curral maior', desc: 'Curral aumenta e recebe mais rápido', max: 5, icone: 'up_curral' },
  { id: 'ima', nome: 'Ímã de moedas', desc: 'Atrai moedas de mais longe', max: 5, icone: 'up_ima' },
  { id: 'coracao', nome: 'Ensopado', desc: '+1 de vida máxima e recupera 1', max: 4, icone: 'i_meat' },
];

// Campanha: moedas, expansões, chefe e territórios.
export const CAMPANHA = {
  custoExpansao: [6, 10, 14, 18, 22, 26, 30, 34], // preço da 1ª a 8ª expansão no 1º território
  encarecePorTerritorio: 0.35, // +35% por território (o ouro acumulado passa pelo portal)
  nivelExpansao: [1, 1, 2, 2, 3, 3, 4, 5], // nível de coleta mínimo para comprar a 1ª..8ª expansão (+2 por território)
  custoTorre: 8,          // +2 por torre já ativa
  custoBomba: 20,         // libera o respawn de ovelhas explosivas (quartel)
  bomba: { aCada: 22, raio: 2.2, dano: 2 },
  custoCura: 6,
  custoMelhoria: 14,
  moedas: { raider: 1, archer: 2, grandao: 3, chefe: 14 },
  duracaoMoeda: 14,       // segundos até a moeda sumir
  dash: { velocidade: 15, duracao: 0.16, recarga: 1.4 },
  // chefe lanceiro: mira (aviso), investida em linha reta e descanso
  lanceiro: { mira: 0.8, investida: 0.45, velInvestida: 13, velAndar: 1.6 },
  // salto do chefe: canaliza, sai da tela, o alvo segue o pastor e trava; o tempo travado tem que dar
  // para sair do raio andando (raio / velocidade do pastor + folga)
  salto: { raio: 2.6, canaliza: 1.1, sobe: 0.45, persegue: 1.2, travado: 1.15, queda: 0.3, impacto: 0.7, recarga: 9, primeiro: 1 },
  // Arquearia: cada nível de risco (até `max` por território) acelera as ondas; o bônus de pontos está em PONTOS.risco
  risco: { max: 3, intervalo: 0.08, teto: 1, grandao: 0.02, arqueiros: 0.5 },
  // impacto no chão (pulo + Ctrl): mergulho rápido e onda que empurra os inimigos para trás
  impacto: { raio: 3.2, forca: 2.2, mergulho: 22 },
  torre: { alcance: 6.5, recarga: 2.2 }, // mesmo ritmo dos arqueiros inimigos (~2,2 s por flecha)
  // vel: multiplica a velocidade dos inimigos; teto: inimigos extras; grandao: chance extra de inimigo forte
  territorios: [
    { id: 'y', nome: 'Amarelo', cor: '#f2c230', vel: 1.0, teto: 0, grandao: 0, arqueiros: 0, chefeVida: 14, cansaco: 2.2 },
    { id: 'r', nome: 'Vermelho', cor: '#e0453a', vel: 1.1, teto: 3, grandao: 0.08, arqueiros: 1, chefeVida: 20, cansaco: 1.8 },
    { id: 'k', nome: 'Preto', cor: '#3a3a46', vel: 1.2, teto: 6, grandao: 0.16, arqueiros: 2, chefeVida: 26, cansaco: 1.5 },
  ],
};

// Pontuação (o servidor repete estas regras em docs/supabase/ranking.sql: mude os dois juntos).
export const PONTOS = {
  entrega: 10,            // ovelha entregue no curral
  acerto: 5,              // cada bonk acertado (multiplicado pelo combo)
  abate: { raider: 10, archer: 15, grandao: 30, chefe: 200 }, // bônus por inimigo derrotado (também × combo)
  dourada: 100,           // ovelha dourada entregue
  // ovelha que morre para salvar o pastor (antimorte) sai da contagem de ovelhas salvas: -entrega pontos
  janelaCombo: 3,         // segundos para o próximo acerto manter o combo
  combo: [[15, 5], [10, 4], [6, 3], [3, 2]], // [a partir de N acertos seguidos, multiplicador]
  // nota pela MAIOR fileira de ovelhas na partida: bônus somado ao multiplicador final
  notas: [['S', 22, 0.2], ['A', 17, 0.15], ['B', 12, 0.1], ['C', 8, 0.05]],
  // comprar vida no comerciante (ensopado ou coração) reduz o bônus: 0 compras = +0,30; cada compra tira 0,10
  vidas: { bonus: 0.3, porCompra: 0.1 },
  risco: 0.05,            // +0,05 no multiplicador por nível de risco ativado na Arquearia (vale até o fim da partida)
  corrida: 0.1,           // +0,10 por corrida concluída (zera se uma corrida em andamento for abandonada pelo portal)
};

// Missão da Caveira: leve X ovelhas ao curral antes do tempo acabar.
// alvo: sorteio de ovelhas pedidas; tempo = alvo x segPorOvelha + folga (ex.: 15 ovelhas em 30 s).
export const MISSAO = { ouro: 40, alvo: [12, 15], segPorOvelha: 2, folga: 0, primeira: [40, 65], intervalo: [50, 80] };

// Outra missão da Caveira: emendar N acertos seguidos antes do tempo acabar.
export const MISSAO_COMBO = { alvo: 100, tempo: 60, chance: 0.5 }; // alvo = acertos seguidos; chance = quantas ofertas são de combo

// Ativação por permanência: ficar parado no círculo por `tempo` segundos ativa. `zonaMorta` é o quanto
// o joystick pode tremer (0 a 1) sem contar como movimento.
export const ATIVACAO = { tempo: 0.4, zonaMorta: 0.2 };

// Raio (em tiles) do círculo de interação: ficar parado dentro dele carrega a ativação.
export const ALCANCE = { placa: 1.2, loja: 1.8, caveira: 1.4, portal: 1.7 };

// Visual do indicador de combo (pelo nº de acertos seguidos): cores e a partir de quando treme.
export const COMBO_VISUAL = {
  cores: [[2, '#35c435'], [50, '#ffd61f'], [70, '#ff8a1a'], [100, '#e8241c']], // [acertos, cor]; entre eles a cor faz transição
  tremeDe: 4,  // primeiro nº de acertos que treme (bem de leve)
  tremeMin: 0.12, // força da tremida no primeiro nível (menos que isso não se vê)
  maximo: 100, // a partir daqui, tremida no máximo
};

// Corrida: com o mapa todo liberado, passe por todas as torres aliadas antes do tempo acabar.
export const CORRIDA = { minTorres: 3, raio: 1.3, folga: 3, fator: 1.2 };

// Mina de ouro: chance por expansão comprada (no máximo `max` por território); a ovelha dourada foge do pastor.
export const MINA = { chance: 0.25, max: 1, despertar: 7, velDourada: 3.6, fuga: 3.5 };
