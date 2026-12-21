# Campanha — plano de design (Fases 3 e 4)

Pedido do Loonnee em 2026-12-20. **Ainda não implementado**; é a proposta para aprovar.

## Fase 3 — Moedas e expansões
- Todo inimigo derrubado solta moedas (1 a 3; o grandão e o arqueiro soltam mais). O pastor coleta ao encostar; moedas somem em ~10 s.
- A ilha atual (24x16 tiles) pode crescer até **8 tiles** em volta. Cada expansão custa moedas e abre um terreno com **um elemento novo**:

| Expansão | Elemento novo | Efeito |
|---|---|---|
| 1 | Comerciante (Monk) | Vende melhorias e cura com moedas. |
| 2 | Torre de arqueiro (Tower, paga para ativar) | O arqueiro abate inimigos que passam por perto. |
| 3 | Treino (Barracks) | Libera o dash (Shift ou botão) e a habilidade de bonk em área. |
| 4 | Poço de lã | Ovelha dourada: vale mais pontos e dá 1 vida extra. |

- Ideias extras (a escolher): ovelha-bomba (explode ao bater), ovelha escudeira, mercado de upgrades temporários, desafio "ordenha" (guardar X ovelhas em 30 s por moedas), bandeira de checkpoint.

## Fase 4 — Chefe, portal e territórios
- Ao liberar todas as expansões aparece o **portal**. Ao tentar entrar surge o **chefe**.
- **Chefe guerreiro** (Warrior_Guard existe no pacote): defende quando atacado (sem dano). Ao usar o ataque fica vulnerável; é a hora do bonk. Barra de vida **grande no topo e no centro**, igual à do pastor.
- Vencido o chefe, o portal abre. No novo território o pastor volta ao primeiro terreno, **com todas as melhorias**, e os inimigos têm outra cor e são um pouco mais fortes.
- Territórios: **amarelo** (atual, fácil), **vermelho** (médio) e **preto** (difícil). O pacote tem unidades Yellow, Red e Black: troca de cor sem arte nova.
- **Final:** vence o último chefe, o pastor cai sobre várias ovelhas (resgatou todas) e a cena vira a tela "Sobre", com ovelhas e créditos.

## Ordem de corte se o prazo apertar (envio alvo 26/12)
1. Manter: moedas, comerciante, torre, chefe, portal, 2 territórios (amarelo e vermelho), final.
2. Cortar primeiro: território preto, dash, poço de lã, ideias extras.
3. Nunca cortar: tutorial, ranking, estabilidade.
