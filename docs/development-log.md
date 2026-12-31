# Registro

## 2026-12-20 — Fase 1 (protótipo)
- Implementado o ciclo recrutar → arremessar → entregar → melhorar → perder.
- `npm test`: 4 passaram. `npm run build`: ok (aviso de pacote acima de 500 kB, 137 kB comprimido).
- Navegador: telas desktop e 375x812 conferidas; `scripts/bot.js` jogou partidas de cerca de 3 min sem erros.
- Não testado: áudio de ouvido, toque em aparelho real, desempenho em celular fraco.

## 2026-12-20 — Fase 2 (parte 1)
- Fase 1 aprovada e registrada no commit ce85661 (local, sem remoto).
- Arqueiros com flechas, golpe de espada com tempo de reação, pancada do pastor, curva de dificuldade, máximo de 4 corações.
- `npm test`: 5 passaram. Build ok. Robô: 100 a 139 s por partida (antes cerca de 200 s), sem erros.

## 2026-12-20 — Fase 2 (parte 2): interface
- Menu inicial (Jogar, Ranking, Opções), pausa, fim de jogo e HUD com retrato e barra de vida, montados por `scripts/ui.py` a partir do pacote.
- Curral começa com 1/4 da área máxima e cresce; melhorias com limite de nível.
- Ranking e opções ficam no `localStorage` (apelido digitado, sem envio a servidor).
- `npm test`: 8 passaram. Build ok. Telas conferidas em 375x812 e 1024x700. Robô: partidas de 36 s e 115 s.
- Não testado: volumes de ouvido, toque em aparelho real.

## 2026-12-20 — Fase 2 (parte 3): ajustes pedidos
- Ovelha só podia ser recrutada em metade do ciclo de pasto; agora só há espera após arremesso, e o raio subiu de 0,7 para 0,95.
- Quem está no chão fica a 0,5 tile do paredão frontal dos platôs (o sprite inclinado afundava na parede). Medido: parou a 0,54; subir pulando continua funcionando.
- Tutorial em 3 cartões ao clicar em Jogar; nome pedido no fim da partida (só quem entra no top 10); tela Sobre com ovelhas e etiquetas que colidem com o mouse.
- SDK da VibeJam não tem ranking global; ranking global exigiria servidor próprio.
- \`npm test\`: 8 passaram. Build ok. Não testado: toque real, desempenho do Sobre em celular fraco.

## 2026-12-20 — Fases 3 e 4: campanha
- Mapa 40x32 com a ilha no centro (`src/mapa.js`); 4 regiões de terra (oeste, leste, norte, sul) compradas com moedas; a malha do terreno é refeita a cada compra.
- Inimigos soltam moedas; placas no chão (pise com moedas) compram expansões (8/16/24/32), torre de arqueiro (oeste), dash (sul), comerciante com loja (leste: cura e melhorias), mosteiro que gera ovelha dourada (norte).
- Com as 4 expansões abre o portal; entrar chama o chefe (guerreiro: guarda/ataque/cansado, só leva dano atacando ou cansado; barra grande no topo). Derrotado, o portal leva ao próximo território (amarelo, vermelho, preto), mantendo buffs, com inimigos mais rápidos e numerosos. No último, cena final: pastor cai sobre as ovelhas e vira a tela de créditos.
- `npm test`: 13 passaram. Build ok. Robô (partida de 112 s) sem erros. Simulado no navegador por código: compras, torre, dash, loja, chefe, 3 territórios, cena final.
- Não testado: equilíbrio com humano (preços, vida do chefe), toque real (botão Dash), áudio dos sons novos, desempenho em celular fraco, torre em combate real.

## 2026-12-20 — Ajustes da campanha (pedidos do usuário)
- Chefe agora é o lanceiro (estocada com investida em linha reta; sem guarda, sempre leva dano); barra grande no topo com a mesma arte da nossa e retrato (\`scripts/chefe.py\`).
- Mosteiro vende dash e pulo duplo (além de cura e melhorias); quartel libera ovelha-bomba (vermelha, explode em área ao acertar ou cair). A ovelha dourada foi removida (era a "amarela sem efeito").
- 8 terrenos (4 lados + 4 cantos); mosteiro, quartel e 6 torres são sorteados entre eles a cada partida e a cada território. Preços de expansão: 5 a 26.
- \`npm test\`: 13 passaram. Build ok. Robô 115 s sem erros. Simulado no navegador: sorteio, 8 compras, 6 torres, loja do mosteiro, pulo duplo, explosão (mataram 2 de 4 inimigos), lanceiro (andar, mira, investida, cansado), 3 territórios e final.
- Não testado: equilíbrio (8 expansões custam 124 moedas por território), som da explosão, toque real.

## 2026-12-20 — Ajustes de equilíbrio e lojas
- Torre atira no mesmo ritmo dos arqueiros inimigos (2,2 s). Expansão exige nível de coleta (1,1,2,2,3,3,4,5, +2 por território) além de ouro; preço base 6 a 34, +35% por território. Vida dos inimigos: amarelo 1 hit, vermelho 2, preto 3 (+1 no grandão).
- Habilidades saíram da loja: o monge (nos territórios 1 e 2, ao lado do mosteiro) dá uma bênção grátis por território, dash ou pulo duplo; a que sobra volta no segundo. O mosteiro segue vendendo cura e melhorias. Cada portal soma +1 ao nível máximo das melhorias.
- Tela de fim de jogo nova: placar grande com contagem, cartões de estatística, título "Rebanho resgatado!" na vitória.
- \`npm test\`: 15 passaram. Build ok. Simulado no navegador: trava por nível, bênção (dash) e sumiço do monge/itens, território 2 (inimigos com 2 de vida, preço 8), tela de fim. Não testado: equilíbrio real, toque.

## 2026-12-20 — Capa e menu
- Nova tela de capa (título grande, rebanho e pastor animados, "Começar"); clique/toque/Enter/Espaço leva ao menu e libera o áudio. O texto de dicas saiu do menu (as teclas já estão no tutorial).
- Verificado no navegador (capa, clique, menu). `npm test`: 15 passaram; build ok. Não testado: capa em celular real.

## 2026-12-20 — Monge e comerciante separados
- Mosteiro/monge: só bênção grátis (dash ou pulo duplo), uma por território, nos territórios 1 e 2; não há mais loja nele.
- Comerciante (novo edifício sorteado): cura e no máximo 1 nível de cada melhoria por território; o resto vem de ovelhas no curral.
- `npm test`: 15 passaram. Simulado no navegador: comerciante (1 compra remove o item), monge (só bênção, bênção concedida). Não testado: monge no território 2 e comerciante após o portal.

## 2026-12-21 — Ajustes pós-teste no celular
- Rótulo do monge não é mais cortado (a letra encolhe para caber). Opções: dificuldade (Normal/Difícil: +3 de teto, +1 por onda, ondas 25% mais rápidas, +1 arqueiro) e tamanho da interface (Pequeno/Médio/Grande, via CSS `zoom`), salvos no navegador.
- Setas sutis em volta do pastor apontando para o portal e para o chefe. Com todas as melhorias no máximo, cada ovelha entregue mostra "Curral cheio! Bom trabalho!".
- Chefe: vida 14/20/26 (antes 10/14/18). Ao chegar à metade fica furioso e encadeia 2/3/4 estocadas (amarelo/vermelho/preto); só descansa após a última.
- `npm test`: 16 passaram; build ok. Simulado no navegador: opções e persistência, seta do portal, furioso no amarelo (andar>mira>investida>mira>investida>cansado), aviso de curral cheio, rótulo do monge. Não testado: seta do chefe fora da tela, furioso vermelho/preto (2+ estocadas além do amarelo), interface grande/pequena no celular real.

## 2026-12-21 — Rodada 3 de ajustes
- Inimigos presos: depois de ~0,5 s sem sair do lugar (e pular), contornam andando de lado por 1,4 s.
- Nova habilidade Impacto (no ar, Ctrl/C ou botão de toque): mergulha e empurra os inimigos num raio de 3,2 para trás, sem dano. Entra como 3ª bênção do monge (monges só nos territórios 1 e 2: o jogador escolhe 2 das 3 habilidades).
- Comerciante/monge em cards num carrossel horizontal. Níveis mostram o atual (0/4, 0/3...). Placa sobre o curral: "Faltam N" e "Cheio".
- Fim de jogo sem rolagem (retrato 390x740 e paisagem 760x340), com trajeto das 3 torres e o pastor no território onde a partida acabou.
- `npm test`: 16 passaram; build ok. Simulado no navegador: empurrão do impacto (+3,0 de deslocamento), placa do curral, carrossel, fim de jogo nos dois formatos, rótulo da ovelha-bomba cabendo. Não testado: inimigo preso de verdade contornando, botão Impacto no toque real, Ctrl em outros navegadores.

## 2026-12-21 — Rodada 4
- Vinheta vermelha sutil nas laterais ao tomar dano (`#dano`, tokens no fim de styles.css).
- Nível das melhorias em barrinhas (cartas de melhoria e comerciante).
- Nova melhoria "Ímã de moedas" (3 níveis): alcance e velocidade de atração +60% por nível; ícone do Curral trocou para escudo.
- `npm test`: 16 passaram; build ok. Visto no navegador: vinheta ativa e barrinhas (2/4 cheias nas botas). Não medi o alcance real do ímã em jogo.

- Placa do curral agora mostra ovelha + "n/total" (ex.: 2/4) em vez de "Faltam N"; "Cheio" continua quando tudo está no máximo. Visto no navegador (2/4 com ícone).

- HUD: o texto "Amarelo · Nv N" virou a torre na cor do território + "Nv N" (public/ui/torre_0..2.png, do pacote Tiny Swords). Visto no navegador (torre vermelha, Nv 3).
- Fim de jogo: trajeto usa a torre de cada cor (amarela, vermelha, preta); as não alcançadas ficam esmaecidas.
- Árvores coladas embaixo de paredões tinham o tronco "engolido" pelo penhasco (sprite inclinado para trás): `por()` em world.js agora empurra árvores/arbustos para o sul até haver folga ao norte. Visto no navegador em duas regiões; não varri todos os 8 terrenos.

## 2026-12-21 — Rodada 5
- HUD sem o contador do curral (já aparece no próprio curral).
- Monge: título grande "ESCOLHA UMA BÊNÇÃO" e 3 cards lado a lado. Comerciante: cards em grade, sem rolagem (visto em desktop e 760x340).
- Atalhos: Ctrl+tecla (exceto R/zoom), menu de contexto, botão do meio, arrastar e seleção de texto bloqueados no jogo. Ctrl+W/T/N o navegador não permite bloquear.
- Placas de expansão mostram só o saco de moedas (G_Idle) e o preço.
- Animação de golpe sem ovelhas: o código já define pawn_hit (verificado por script), não encontrei falha; não confirmado visualmente.
- Sem ovelhas, atacar agora dá uma martelada: empurra (sem dano) inimigos até 1,6 à frente. Verificado por script (empurrão ~1,3; vida intacta).
- Placas de compra usam o ícone Icon_03 (moeda) em vez do saco G_Idle.
- Placas de compra: moeda flutuante removida; a placa mostra o ícone da moeda ao lado do preço (como no curral). Visto no navegador.
- HUD: o nível agora usa a casa azul (sprites/house.png) no lugar da torre do território.
- Nível do mapa agora aparece em placa sobre a casa azul (ícone da casa + "Nv N"), no padrão da placa do curral. Exigência de nível nas placas de compra: ícone da casa + "Nv N" em vermelho. Ícone recortado em public/ui/casa.png. Visto no navegador (casa); placa vermelha vista antes do recorte do ícone.
- Placa de nível alinhada exatamente sobre a casa (usa a posição real da casa exportada por world.js, sem deslocar em z) e sem ser coberta pelo telhado. Removido do HUD o chip de nível (agora só na casa).
- Interface menor: escalas 0,65 / 0,85 / 1,05 (antes 0,8 / 1 / 1,25); padrão médio = 0,85. Visto no navegador (HUD e botões menores).

## 2026-12-21 — Ranking global (Supabase)
- Projeto Supabase **dedicado** `beee-bonk-ranking` (sa-east-1), separado do outro projeto do usuário. Um primeiro rascunho foi aplicado por engano no projeto antigo e removido na hora (só objetos `bonk_*`, vazios).
- Segurança: tabelas sem acesso direto (RLS sem políticas); o cliente chama só 3 funções: `bonk_iniciar_partida`, `bonk_enviar_pontuacao`, `bonk_ranking_top`. O servidor sanitiza o nome (só letras/números/espaço/._-, máx. 14, sem HTML), calcula os pontos (cliente não envia pontos), exige sessão aberta no servidor, limita o tempo alegado ao tempo real decorrido e rejeita ovelhas/bonks por segundo implausíveis. Sessão vale para um envio. A tela renderiza com `textContent`.
- Cliente: `src/online.js` (fetch, timeout 6 s); sem internet cai para o ranking local. `limparNome` em `logic.js` (+1 teste).
- Testado: acesso direto à tabela negado; tempo falso rejeitado; reuso de sessão rejeitado; nome `<img onerror>` virou texto puro; fluxo completo no navegador (envio + leitura do top). Limite honesto: sem servidor autoritativo, um jogador técnico ainda pode mentir dentro dos limites plausíveis.
- Pendente: `npm test` 17 passam; não testado em celular nem com muitas partidas simultâneas.

## 2026-12-21 — Ranking global por conta VibeJam
- Escrita no ranking só com login VibeJam: o jogo manda o token do SDK à Edge Function `bonk-ranking` (fonte em `docs/supabase/functions/bonk-ranking/index.ts`), que pergunta ao VibeJam (`/api/sdk/me`) quem é o dono e usa `vibejam:<handle>` como identidade. O nome do ranking vem do perfil, sanitizado no servidor. As funções de escrita só aceitam a `service_role`.
- Regra: uma entrada por conta; só substitui se a pontuação for maior. Coluna `banido` para moderação manual.
- Testado de verdade: token falso → 401; chamada direta das funções de escrita com a chave pública → "permission denied"; leitura do top pública funciona; no banco: 46 → 16 (não substitui) → 141 (substitui), outra conta e reuso de sessão rejeitados. 17 testes e build OK.
- NÃO testado: caminho com login VibeJam real (precisa de uma conta logada) e se `/api/sdk/me` é aceito vindo do servidor. Se falhar, a função devolve 401 e o jogo cai para o ranking local.

## 2026-12-21 — Eventos de mapa e nova pontuação
- **Mina de ouro** (50% de chance a cada expansão comprada): `GoldMine_Active`; ao chegar a 7 tiles sai uma **ovelha dourada** que foge do pastor (3,6 tiles/s; o pastor base anda 4,2). Entregue no curral vale +100 pontos, e a mina vira `GoldMine_Destroyed`. A dourada nunca é arremessada.
- **Combo**: acertos em até 3 s sobem o multiplicador (x2 em 3, x3 em 6, x4 em 10, x5 em 15); dano ou 3 s sem acertar zera. Multiplica o ponto do acerto (5) e do abate (10/15/30/200).
- **Nota pela maior fileira** (S>=22 +0,20; A>=17 +0,15; B>=12 +0,10; C>=8 +0,05) e **bônus por não comprar vida** no comerciante (+0,30; cada compra de ensopado/coração tira 0,10). Multiplicador final = 1 + nota + vidas. Mostrado no game over.
- **Missão aleatória**: leve 3-5 ovelhas ao curral em (7 s por ovelha + 8 s); recompensa 20 de ouro (ícone G_Idle). Primeira entre 40 e 65 s; depois a cada 50-80 s.
- Servidor (migration v3 + Edge Function v2) repete a fórmula e valida plausibilidade. Números ajustáveis em `PONTOS`, `MISSAO` e `MINA` (`src/config.js`).
- Testado: 20 testes unitários; no navegador: mina criada, ovelha dourada surge, foge, é capturada e entregue (mina fecha), missão cumprida (+20), combo subindo com arremessos reais, tela de game over sem rolagem; no banco: mesmo caso do teste JS dá 750 nos dois. NÃO testado: celular, balanceamento (ritmo da missão e dificuldade de pegar a dourada), envio real com login VibeJam.
- Mudança de regra: a pontuação do ranking agora é outra (o tempo ainda soma 1 por segundo).

## 2026-12-21 — Sem dificuldade, Arquearia (risco) e corrida
- **Removido** o seletor de dificuldade (tela de pré-carga/"Jogar" e Opções). "Jogar" vai direto ao tutorial. O modo difícil (`CAMPANHA.dificil`) deixou de existir; o ranking sempre envia `normal`.
- **Arquearia** (novo edifício sorteado entre as 8 regiões, junto de mosteiro, quartel e comerciante; sobram 4 torres): placa "Risco n/3", de graça. Cada nível (até 3 por território, 9 no total) reduz o intervalo das ondas (-8%), soma +1 ao teto de inimigos, +chance de grandão e arqueiros, e **+0,05 no multiplicador até o fim da partida**. Ajuste em `CAMPANHA.risco` e `PONTOS.risco`.
- **Corrida**: com as 8 expansões compradas e **todas** as torres do terreno ativas (mín. 3), começa sozinha: passe por todas as torres (qualquer ordem) em tempo = trajeto mais curto x1,5 + 6 s. Anéis dourados e seta guiam. Concluir dá **+0,10** no multiplicador. Se o tempo acabar, só perde a chance. Se o pastor trocar de território (ou terminar o jogo) pelo portal com a corrida **ainda ativa**, o bônus de TODAS as corridas é invalidado. Ajuste em `CORRIDA` e `PONTOS.corrida`.
- Servidor: migration v4 e Edge Function v3 (p_risco <= 3 x (território+1), p_corridas <= território+1); mesma fórmula do jogo (270 nos dois no caso de teste).
- Testado: 21 testes unitários; no navegador: sem tela/opção de dificuldade, 3 níveis de risco (4ª ativação ignorada), corrida só começa na última torre, concluída (+bônus), abandono pelo portal invalida (mult 1,30 sem o bônus); no banco: 270 e risco 4 no território 0 rejeitado. NÃO testado: celular, balanceamento do tempo da corrida e do risco, impacto real do risco no ritmo de inimigos em partida jogada.
- Decisão minha (ambígua no pedido): corrida expirada não anula nada; só o abandono com a corrida ativa anula.

## 2026-12-21 — Sobre: colisão do mouse
- Causa 1: o painel usa CSS `zoom` (tamanho da interface); `getBoundingClientRect` volta em px de tela, mas o canvas desenha em px de layout. O ponteiro agora é convertido por `w / r.width` (antes errava mais longe do canto superior esquerdo).
- Causa 2: as ovelhas e o Clawd eram desenhados ~37 px acima do ponto de colisão. O sprite agora é centrado no corpo visível, então a colisão acontece onde se vê.
- Testado: canvas medido (726 px de layout x 617 px na tela) e captura com o cursor no centro (ovelhas afastadas ao redor). NÃO testado em celular/toque.

## 2026-12-21 — Risco com aceite e Caveira como NPC de missões
- **Risco (Arquearia):** pisar na placa não ativa mais; abre uma tela "Aceitar o risco n/3?" (jogo pausado) explicando mais inimigos x +5% de pontos, sem desfazer. Recusar/Esc não faz nada e a pergunta só volta depois de sair da placa e voltar.
- **Caveira** (`Dead.png` → `public/sprites/caveira.png`, ícone `public/ui/caveira.png`): é quem dá as missões. Surge perto do pastor (chão livre, 6–12 de distância), com seta e rótulo "Caveira: missão". Missão de ovelhas: a Caveira some em 45 s se ninguém falar com ela. Corrida das torres: aparece quando o mapa está liberado e todas as torres ativas, e fica até ser aceita. Falar com ela abre o aceite (alvo, tempo, recompensa). A missão/corrida só começa ao aceitar. Recusar mantém a Caveira.
- Se a corrida for aceita e o jogador sair pelo portal sem terminar, o bônus de corrida é invalidado (regra anterior mantida; sair com a Caveira ainda sem aceite não penaliza).
- Testado no navegador (harness): oferta da missão, recusa (nada começa, não reabre parado), aceite após sair e voltar, risco recusado/aceito, Caveira da corrida só após todas as torres, aceite inicia a corrida. 21 testes unitários e build ok. NÃO testado: toque/celular, equilíbrio do tempo de 45 s, visual do sprite em todos os quadros.

## 2026-12-21 — Missão da Caveira mais difícil
- Missão de ovelhas: 12 a 15 ovelhas em 2 s por ovelha (15 em 30 s, 12 em 24 s), recompensa 40 de ouro. Ajuste em `MISSAO` (`src/config.js`).
- Testado: 21 testes e build. NÃO validado jogando: se 15 ovelhas em 30 s é alcançável conforme o rebanho disponível.

## 2026-12-21 — Ovelha dourada: orientação da entrega
- Relato: o jogador tentou devolver a ovelha dourada na mina e nada aconteceu. Pela regra (pedido original) a entrega é no CURRAL, mas nada dizia isso depois de recrutá-la.
- Agora, ao recrutar a dourada: banner "Leve a ovelha dourada ao CURRAL!" e seta dourada apontando o curral enquanto ela estiver na fila.
- Testado (harness): recrutada, na mina nada acontece (esperado), no curral +1 dourada e a mina fecha. NÃO decidido: se a entrega também deve valer na mina.

## 2026-12-21 — Trajeto do game over com progresso real
- O pastor não fica mais parado na torre: anda, com animação, do centro da torre do território até a próxima (amarela→vermelha, vermelha→preta) conforme o progresso do território.
- Progresso = média de 3 metas: melhorias compradas no comerciante (de 7), expansões do mapa (de 8) e melhorias coletadas entregando ovelhas (soma dos níveis / soma dos tetos). Função pura `progressoTerritorio` (`src/logic.js`) + `jogo.progresso()`; sem texto de %.
- No território preto (último) ou ao vencer, o pastor fica na torre preta.
- Testado: 22 testes unitários, build e game over no navegador (4 expansões → pastor avançou um trecho de ~1/6 do caminho). NÃO testado em celular.

## 2026-12-22 — HUD de combo, cronômetros, pontos e dano
- **Combo:** grande, à esquerda no meio. O número é a quantidade de acertos seguidos; embaixo, o multiplicador em vigor (máx. x5; regra de pontos inalterada). Cor verde→amarelo→laranja→vermelho e tremida a partir de 4, máxima em 10 (`COMBO_VISUAL` em `src/config.js`). Ao acabar, mostra por 1,8 s os pontos que rendeu.
- **Topo central:** chefe, cronômetros da missão e da corrida (piscam nos últimos 5 s) e avisos empilhados, sem sobreposição.
- **Pontos sobre o inimigo** abatido pelo pastor (torre não pontua, então não mostra). Valor base, antes do multiplicador final.
- **Vida crítica** (1 ponto ou < 25%): tela avermelhada pulsando. **Dano:** vermelho forte, tremida da cena e "-1" sobre o pastor. Com "reduzir movimento", sem tremidas.
- Testado: 23 testes, build, navegador (desktop, 812x375 e 375x812), game over sem sobras. NÃO testado: partida jogada por pessoa e celular real.

## 2026-12-22 — Combo à direita e novo estilo
- Combo movido para a direita: etiqueta "COMBO", número inclinado com contorno grosso e brilho na cor do combo, selo "pontos ×N". Em telas baixas fica mais alto para não encostar no botão Bonk.
- Testado: build e capturas em 1024x768 e 812x375. NÃO testado: celular real.

## 2026-12-22 — Ctrl+W e atalhos do navegador
- Causa: o impacto usa Ctrl, e Ctrl + W (andar) fecha a aba. Página comum não consegue bloquear Ctrl+W/T/N.
- Durante a partida, fechar ou recarregar agora pausa o jogo e o navegador pede confirmação (`beforeunload`).
- Em tela cheia, no Chrome/Edge, o teclado é travado (Keyboard Lock): os atalhos vêm para o jogo; Esc pausa, segurar Esc sai.
- F1, F3 e F7 bloqueados; o texto da bênção agora cita C antes de Ctrl.
- Testado: evento `beforeunload` (menu não pede, partida pede e pausa), testes e build. NÃO testado: diálogo real do navegador e a trava de teclado em tela cheia (exigem gesto de uma pessoa).

## 2026-12-22 — Ícones próprios das melhorias
- Perna de mola, Ímã de moedas e Lã elástica usam as imagens enviadas pelo usuário (`public/ui/up_*.png`, fundo removido, 128 px).
- Textos ajustados. A Perna de mola passou a dar +10% de ALTURA por nível (antes +10% de velocidade do pulo, cerca de +21% de altura).
- Testado: 23 testes, build, loja no navegador (ícones carregam). NÃO testado: pulo em partida.

## 2026-12-22 — Ícone do Curral maior
- "Curral maior" usa a imagem enviada pelo usuário (`public/ui/up_curral.png`, fundo removido, 128 px).
- Testado: 23 testes, build, carta de melhoria no navegador.

## 2026-12-23 — Mira, portal, boss e fim do rebanho
- Balido da capa mais baixo (35% do volume de efeitos). Corrida das torres com menos tempo (fator 1,2 + 3 s).
- Mira híbrida: clique/toque num inimigo tem prioridade; sem inimigo no clique, vai no mais próximo.
- Ícone próprio das Botas de pastor. Setas animadas em cada placa de expansão.
- Com todas as melhorias no máximo e as 8 expansões: surgimento de ovelhas e inimigos para, o curral só recebe a dourada e o portal abre.
  Tempo parado antes de chamar o chefe não vale pontos.
- Portal com arte nova e confirmação (chefe, próximo território e fim). Removido o pinheiro que o cobria.
- Chefe só leva dano cansado (ovelha, bomba e flecha de torre); golpe bloqueado não conta combo.
- Testes: npm test (23 ok), build ok, roteiro no navegador (desktop). Sem teste em celular real nem partida jogada.
- Correção: tempo parado depois do chefe também não vale pontos; o preço da expansão fica por cima das setas. Conferido o final (3º território).

## 2026-12-23 — Curral dividido entre os mapas
- O total das melhorias (34 níveis) passa a ser liberado em 1/3 por território: 12, 22 e 34. Antes o primeiro já liberava 20.
- A meta de níveis do trajeto na tela final conta só a fatia do território atual.
- Testes: 23 passaram (o teste antigo de "+1 por portal" foi substituído); build ok; no navegador, o limite travou em 12, 22 e 34 forçando o território.

## 2026-12-23 — Interação com E, antimorte, contador de ovelhas e missão de combo
- Construções, placas, Caveira e portal mostram um círculo de alcance; só agem com E (botão Usar no toque). Curral, torres da corrida e mina seguem automáticos.
- Minas: chance 25% por terreno e no máximo 1 por território.
- Caveira também pede combo em 60 s (5 a 7 acertos no amarelo, 7 a 10 no vermelho, 9 a 12 no preto).
- Antimorte: na última vida, uma ovelha comum da fila morre no lugar do pastor. Ela sai da contagem de salvas (-10 pontos cada, pela própria fórmula; servidor inalterado) e nasce outra no pasto.
- HUD: salvas / total para encher o curral do território, com as perdidas em vermelho.
- Testes: 25 passaram; build ok; no navegador (roteiro, quadros avançados à mão): E, loja, monge, torre, risco, portal, antimorte, missão de combo, tela final, telas 375x812 e 740x360. Não testado em aparelho real nem em partida jogada.

## 2026-12-23 — Combo até 100, letras pixeladas e placar
- Cores do combo: verde em 2, amarelo em 50, laranja em 70, vermelho em 100; tremida de leve em 4 até o máximo em 100. Multiplicador de pontos sem mudança (×5 a partir de 15).
- Missão de combo da Caveira: 100 acertos seguidos em 60 s, em todos os territórios; a contagem da missão é o próprio combo.
- `src/letreiro.js`: letra em pixel art desenhada em código, usada no combo, nos pontos sobre os inimigos e no placar.
- Placar de pontos no HUD (pontos ganhos + bônus que multiplica no fim).
- Testes: 25 passaram; build ok. Telas conferidas no navegador em 1024x768, 740x360 e 375x812 (sem aparelho real nem partida jogada).

## 2026-12-23 — Chegada a um novo território
- Cartaz (jogo pausado) ao atravessar o portal: território e cor, trilha das torres com o pastor andando até a nova, o que ficou mais difícil e o que o jogador mantém.
- Botão "Continuar" libera após 2 s; Esc não pula o cartaz.
- A trilha das torres virou a classe `.trajeto`, usada também no fim de jogo.
- Testes: 25 passaram; build ok. Fluxo do portal conferido no navegador (amarelo → vermelho, estado forçado) em 1024x768, 740x360 e 375x812. Chegada ao preto não foi aberta.

## 2026-12-26 — Ativação por permanência e revisão mobile
- E e botão Usar removidos: ficar parado 1,2 s no círculo ativa (`ATIVACAO` em `config.js`); arco verde enche em sentido horário. Andar dentro congela, sair zera, e depois de ativar é preciso sair do círculo para rearmar.
- Sem ouro ou nível não carrega; o motivo aparece uma vez por visita.
- Mobile: ⛶ e pausa respondem ao segundo dedo (com o joystick pressionado); margens para entalhe (safe-area).
- Testes: 26 passaram; build ok. No navegador simulado (375x812 e 740x360): compra, loja, monge, risco, portal com chefe, arco, botões e margens de entalhe forçadas. Caveira não testada; sem aparelho real.
- Pular e Impacto subiram no toque para o selo "Entrar com VibeJam" (SDK) não os cobrir.

## 2026-12-28 — Ativação mais rápida
- `ATIVACAO.tempo` de 1,2 s para 0,6 s (ajuste feito pelo autor). Testes: 26 passaram; build ok.

## 2026-12-28 — Ativação em 0,4 s, curral que cresce por nível e recusa da Caveira
- `ATIVACAO.tempo` em 0,4 s (ajuste do autor).
- Curral: cresce 0,4 tile a cada Nv do território (e a cada "Curral maior"), até 5x5, com poeira nos cantos; volta a ficar pequeno num território novo.
- Missão recusada: a Caveira vai embora e só volta após o intervalo de missões (também na corrida).
- Testes: 26 passaram; build ok. No navegador: recusa e crescimento em 3 níveis. Recusa da corrida e troca de território não foram abertas na tela.

## 2026-12-28 — Monge no 3º território e comerciante no primeiro terreno
- O mosteiro passa a nascer nos 3 territórios: há uma bênção em cada um (dash, pulo duplo e impacto).
- No território amarelo, o primeiro terreno comprado traz sempre o comerciante; nos demais segue o sorteio.
- Testes: 26 passaram; build ok. No navegador (estado forçado): 1ª compra trouxe o comerciante; no 3º território o monge abriu a loja de bênçãos.

## 2026-12-28 — Companheiro Max, ossos e montaria
- Caveira (missões e corrida das torres) só a partir do território vermelho; cada missão cumprida larga um osso.
- Max (`src/max.js`): preso num terreno sorteado; solto ao ficar no círculo. A partir do vermelho tem casinha a oeste da casa do curral; ativar custa 60 e ele leva até 3 ovelhas por viagem (não contam para a missão). Quem não o soltar encontra a armadilha de novo no território seguinte.
- Montaria: 3 ossos (com o Max salvo) dão 15 s montado, um pulo extra, invencibilidade e atropelamento de inimigos (conta como acerto). O chefe não leva dano.
- Curral cresce só até x=18, para não cobrir as casas. Três cartões novos na chegada ao vermelho.
- Servidor do ranking: sem mudança (entregas e atropelamentos entram nos contadores já validados).
- Testes: 26 passaram; build ok. No navegador (estado forçado): resgate, casinha, coleta, ossos, montaria, pulo, curral 5x5, portal montado e cartões em 1024x768, 740x360 e 375x812. Não testado: partida jogada, aparelho real, chefe contra a montaria.

### Correções após revisão
- Soltar o Max só no vermelho agora cria a casinha na hora.
- Casinha custa 120 (antes 60). Max leva 3 ovelhas, descansa 16 s: cerca de 9 por minuto no teste (antes cerca de 40).
- Ele não busca ovelhas com o curral cheio nem durante a missão de ovelhas; se a água o prende na volta, atravessa nadando.
- Testes: 26 passaram; build ok; no navegador: resgate tardio, 2 min de coleta, cantos do mapa e pausa na missão.

## 2026-12-30 — Salto do chefe
- Novo golpe: canaliza (1,1 s), sai do mapa, alvo vermelho segue o pastor (1,2 s) e trava (1,15 s + 0,3 s de queda). Raio 2,6; 1 de dano; o salto termina sempre em "Cansado".
- Recarga de 9 s (6,3 s furioso); o chefe abre a luta com ele (cerca de 1 s).
- Revisão: tremor zerado fora da partida, chefe não canaliza flutuando, alvo travado mais visível.
- Impacto: câmera treme e árvores, casas, construções, torres e portal pulam em onda.
- Arte recortada dos dois desenhos enviados; versões vermelha e preta por troca de cores.
- Testes: 26 passaram; build ok. No navegador (estado forçado): dano parado, fuga andando, platô, chefe preto, reinício no ar, 375x812. Não testado: partida jogada, aparelho real.

- 2026-12-30: salto do chefe aprovado pelo usuário no localhost e publicado.
