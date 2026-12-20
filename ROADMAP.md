# ROADMAP — Bééé-Bonk

**Status:** AGUARDANDO APROVAÇÃO (Fase 1)
**Próximo Passo:** jogar o protótipo e dizer se o controle e o bonk são gostosos.
**% Concluído:** 0% (só conta fase aprovada; 5 fases de peso igual)
**Atualizado em:** 2026-12-20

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
| 2. Os 10 minutos | 3 ilhas, ovelhas especiais, chefes, progressão entre partidas, tutorial | Fase 1 | NÃO INICIADA | — |
| 3. Polimento | Efeitos, tremor de tela, música melhor, segredo do pato, opção de volume | Fase 2 | NÃO INICIADA | — |
| 4. Publicação | SDK VibeJam, hospedagem HTTPS, capa 16:9, textos e créditos, envio | Conta e ID `vj_` (usuário) | NÃO INICIADA | — |
| 5. Ajustes por feedback | Balanceamento e correções permitidas | Fase 4 | NÃO INICIADA | — |

**Aceite da Fase 1:** o usuário joga e aprova o controle, a fila e o arremesso.

## Bloqueios e riscos
- Platôs escondem parte do que está logo ao norte deles (avaliar na Fase 2).
- O robô de teste não desvia; o tempo dele não mede a dificuldade.
- Partidas curtas: o robô de teste morre em cerca de 3 minutos; a jam exige 10 para avaliar (Fase 2).
- Licença do Tiny Swords: conferir na página do pacote antes de publicar; não subir `_assets/` em repositório público.
- Áudio e controles de toque ainda não foram testados por uma pessoa em aparelho real.

## Decisões pendentes
- Hospedagem (itch.io, GitHub Pages, Vercel...).
- Nome final.

## Depende do usuário
Criar conta na VibeJam, cadastrar o jogo (ID `vj_`) e pagar a inscrição por Pix.

## Histórico de aprovações
- 2026-12-20: Fase 1 (protótipo) aprovada pelo usuário.
- 2026-12-20: ideia "Bééé-Bonk em 2.5D" aprovada para protótipo.
