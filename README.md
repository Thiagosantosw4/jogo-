# BARREL RUN

Jogo de corrida infinita 2D inspirado no dinossauro do Google, feito com HTML5 Canvas e JavaScript puro, sem dependências externas.

## Funcionalidades

- Personagem 2D animado correndo e pulando
- Cenário contínuo em parallax (céu, nuvens, prédios e pista)
- Obstáculos de barris 2D com sequências e dificuldade progressiva
- Aumento contínuo de velocidade e bônus de dificuldade a cada 500 pontos
- Pontuação atual e recorde salvo no navegador (`localStorage`)
- Compatível com PC e celular

## Controles

- **PC:** `Espaço` ou `Seta para cima (↑)` para iniciar, pular e reiniciar
- **Celular / Mouse:** toque na tela para pular e use os botões **JOGAR** / **Jogar novamente**

## Como executar

1. Baixe ou clone este repositório.
2. Abra o arquivo `index.html` diretamente no navegador (ou sirva a pasta com `python -m http.server` / Live Server).

## Estrutura do projeto

- `index.html` — Estrutura da página e telas de interface
- `style.css` — Estilos responsivos e HUD
- `main.js` — Loop do jogo, física, colisões, dificuldade e renderização 2D
