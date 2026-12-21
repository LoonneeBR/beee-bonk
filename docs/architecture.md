# Arquitetura

| Arquivo | Responsabilidade |
|---|---|
| `src/main.js` | Renderizador, câmera e laço principal |
| `src/game.js` | Regras em tempo real (pastor, ovelhas, saqueadores, curral) |
| `src/logic.js` | Regras puras e testáveis |
| `src/config.js` | Balanceamento, mapa e curral |
| `src/world.js` | Ilha 3D montada dos tiles |
| `src/sprites.js` | Billboards animados e sombras |
| `src/input.js`, `src/audio.js`, `src/ui.js` | Entrada, som sintetizado, HUD e telas |

## Decisões
- **2.5D com câmera sem rotação:** os sprites só têm vista lateral.
- **Som sintetizado:** sem arquivos e sem problema de licença.
- **Sem servidor e sem dados pessoais:** o único login será o SDK da VibeJam.
- **`public/sprites/`** contém só os sprites usados, copiados por `scripts/setup.sh`.

## Interface e dados locais (2026-12-20)
- `src/ui.js` controla telas e HUD; `src/storage.js` guarda volume, apelido e top 10 no `localStorage`.
- O ranking é local de cada navegador; não há servidor nem coleta de dados.
- `public/ui/` é gerado por `python scripts/ui.py` (precisa do Pillow e da pasta `_assets`).
