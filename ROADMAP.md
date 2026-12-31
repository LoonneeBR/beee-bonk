# ROADMAP — Bééé-Bonk

**Status:** EM ANDAMENTO (Fases 2, 3 e 4 aguardando aprovação; 5 e 6 em andamento)
**Próximo Passo:** você joga no computador e no celular e aponta ajustes de equilíbrio (salto do chefe, Max, montaria, missões, corrida) e aprova a publicação do salto; conferir o envio na VibeJam (meta 26/12).
**% Concluído:** 14% (1 de 7 fases aprovada; pesos iguais)
**Atualizado em:** 2026-12-30

## Objetivo
Jogo de navegador 2.5D para a Vibe Jam Dezembro 2026: um pastor cujo rebanho é a arma.

## Critérios de sucesso
- Enviado e aprovado na jam, com pelo menos 5 avaliações (mínimo para o pódio).
- Um estranho quer jogar por 10 minutos ou mais.
- Funciona no computador e no celular.

## Prazos da jam
- Meta interna de envio: **26/12**. Inscrições fecham em **31/12**; revisão leva até 48h.
- Depois de 31/12 só entram correções críticas. Votação fecha em 11/01.

## Stack
JavaScript, Three.js, Vite. Arte Tiny Swords (Pixel Frog). Som sintetizado em WebAudio.

## Fases
| Fase | Entregáveis | Dependências | Status | Testes/evidências |
|---|---|---|---|---|
| 1. Protótipo | Câmera 2.5D, ilha, rebanho em fila, arremesso, saqueadores, curral, melhorias, som, toque | — | APROVADA | 4 testes unitários; build; robô jogador; telas desktop e celular |
| 2. Base e interface | Arqueiros, golpes animados, dificuldade, menu (Jogar, Ranking, Opções, Sobre), tutorial em 3 cartões, barra de vida com retrato, curral que cresce, melhorias com limite, nome no fim da partida, ajuste de hitbox e colisão | Fase 1 | AGUARDANDO APROVAÇÃO | 8 testes; build; robô jogador; telas conferidas no navegador |
| 3. Moedas e expansões | Inimigos soltam moedas; comprar 8 terrenos em volta da ilha; cada um traz um edifício sorteado a cada partida (mosteiro: dash e pulo duplo; quartel: ovelha-bomba; torres de arqueiro) | Fase 2 | AGUARDANDO APROVAÇÃO | 15 testes unitários; compras de 4 expansões, torre e dash simuladas no navegador; robô sem erros |
| 4. Chefe, portal e territórios | Chefe lanceiro (estocada com investida) e barra grande com retrato; portal; territórios amarelo, vermelho e preto com buffs mantidos; final com cena das ovelhas e créditos | Fase 3 | AGUARDANDO APROVAÇÃO | Simulado no navegador: chefe com guarda/vulnerável, portal, 3 territórios, cena final; sem teste de equilíbrio por humano |
| 5. Polimento | Efeitos, tremor de tela, música melhor, segredo do pato; eventos (mina e ovelha dourada, Caveira, risco, corrida, companheiro Max e montaria), HUD de combo/cronômetros/pontos, vida crítica e dano | Fase 4 | EM ANDAMENTO | 26 testes unitários; build; telas conferidas no navegador; sem teste de equilíbrio por humano |
| 6. Publicação | SDK VibeJam, hospedagem HTTPS, ranking global, capa 16:9, textos e créditos, envio | Conta e ID `vj_` (usuário) | EM ANDAMENTO | SDK no index.html; repositório público; Vercel; ranking global testado no servidor; envio e capa com o usuário (não conferidos aqui) |
| 7. Ajustes por feedback | Balanceamento e correções permitidas | Fase 6 | NÃO INICIADA | — |

Detalhes da campanha (Fases 3 e 4): `docs/game-design.md`.

**Aceite da Fase 1:** o usuário joga e aprova o controle, a fila e o arremesso.

## Bloqueios e riscos
- Platôs escondem parte do que está logo ao norte deles.
- Escopo da campanha é grande para o prazo de envio (26/12); ver ordem de corte em `docs/game-design.md`.
- O robô de teste não desvia; o tempo dele não mede a dificuldade.
- A avaliação exige 10 minutos somados com a aba visível, não numa só partida. Partidas de cerca de 2 min precisam de motivo para recomeçar: as moedas e expansões (Fase 3) e os territórios (Fase 4) são o motivo para voltar.
- Licença do Tiny Swords: conferir na página do pacote antes de publicar; não subir `_assets/` em repositório público.
- Áudio e controles de toque ainda não foram testados por uma pessoa em aparelho real.

## Decisões pendentes
- Hospedagem (itch.io, GitHub Pages, Vercel...).
- Nome final.

## Depende do usuário
Criar conta na VibeJam, cadastrar o jogo (ID `vj_`) e pagar a inscrição por Pix.

## Histórico de aprovações
- 2026-12-20: pedido de campanha (moedas, expansões, chefe, portal, 3 territórios, final) registrado; aguardando aprovação do plano.
- 2026-12-20: Fase 1 (protótipo) aprovada pelo usuário.
- 2026-12-20: ideia "Bééé-Bonk em 2.5D" aprovada para protótipo.
