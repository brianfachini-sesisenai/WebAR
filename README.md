# Gêmeo Digital em Realidade Aumentada — Motor Industrial

> ⚠️ **Documentação parcialmente preenchida.** Os links do GitHub Pages, as capturas de tela em `docs/capturas/` e os detalhamentos individuais dos demais integrantes (`docs/parte-*.md`) devem ser adicionados após o merge dos PRs e a publicação.

Protótipo **WebAR** de visualização e monitoramento de um motor de indução
trifásico industrial, desenvolvido para a Unidade Curricular de *Realidade
Virtual aplicada à Simulação Industrial* — Turma MA77.

---

## 🔗 Links da entrega

| | |
|---|---|
| **Repositório** | https://github.com/brianfachini-sesisenai/WebAR |
| **Site no GitHub Pages** | _(preencher após publicação)_ |

---

## Objetivo do projeto

Demonstrar como um **Gêmeo Digital** em Realidade Aumentada no navegador (WebAR) apoia atividades de inspeção e manutenção industrial. Ao apontar a câmera para um marcador físico (ou usar o modo 3D em computadores sem câmera), o usuário visualiza um motor de indução trifásico de 10 peças, acompanha telemetria simulada em tempo real e consulta fichas técnicas e alertas de segurança por componente.

---

## Funcionamento passo a passo

1. **Captura da câmera:** o navegador solicita permissão de vídeo e envia o fluxo ao vivo para a cena WebAR.
2. **Rastreamento do marcador:** o AR.js identifica o marcador Hiro e calcula posição e orientação 3D em tempo real.
3. **Renderização do modelo:** o A-Frame renderiza o motor trifásico de 10 peças sobre o marcador, com rotação proporcional ao RPM e modo de vista explodida.
4. **Telemetria simulada:** os 6 canais de sensores (temperatura, vibração, corrente, tensão, rotação e fator de potência) atualizam cards, minigráficos e log de alarmes.
5. **Interação com peças:** o clique em qualquer componente abre sua ficha técnica e destaca os riscos associados.

---

## Instruções de uso

1. Imprima o arquivo [`assets/marcador-hiro.png`](assets/marcador-hiro.png) em **papel branco**, com no mínimo **8 × 8 cm** e mantendo a borda preta íntegra.
2. Acesse o link do site publicado no **GitHub Pages** (`https://...`) — **a Realidade Aumentada exige `https://` ou `localhost`**.
3. Clique em **Abrir em AR**, autorize a câmera e aponte para o marcador em ambiente bem iluminado.
4. Em computadores sem câmera, utilize **Abrir no modo 3D** (`visualizador.html`) como alternativa completa.

---

## Tecnologias utilizadas

- **HTML5 & CSS3** — estrutura semântica, variáveis CSS e layout responsivo
- **JavaScript** — simulação de telemetria, controle orbital e HUD interativo
- **A-Frame 1.5** — cena 3D WebGL e sistema de componentes
- **AR.js 3.4** — rastreamento de marcador Hiro via câmera no navegador

---

## Estrutura de arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Página inicial com apresentação, instruções e marcador Hiro |
| `ar.html` | Cena de Realidade Aumentada com câmera e marcador |
| `visualizador.html` | Modo 3D sem câmera com câmera orbital e lista de peças |
| `sobre.html` | Equipe, créditos e referências normativas |
| `css/base.css` | Variáveis de tema (`:root`), reset, classes de status e componentes base |
| `css/home.css` | Estilos das páginas de conteúdo (`index.html` e `sobre.html`) |
| `css/interface.css` | Estilos do HUD sobreposto às cenas AR e 3D |
| `js/motor3d.js` | Modelo 3D procedural do motor (10 peças, rotação, vista explodida) |
| `js/telemetria.js` | Simulação dos 6 sensores e injeção de falhas |
| `js/interface.js` | Cards de sensor, gráficos, alarmes e painel de ficha técnica |
| `js/orbita.js` | Controle de câmera orbital no modo 3D |
| `js/fichas.js` | Dados de placa e fichas técnicas das 10 peças |
| `js/app-ar.js` | Controle de detecção do marcador, erro de câmera e aviso HTTPS |
| `assets/marcador-hiro.png` | Marcador Hiro para impressão |
| `assets/favicon.svg` | Ícone da aplicação |

---

## Divisão de tarefas e equipe

| Integrante | Responsabilidade | Detalhamento |
|---|---|---|
| Brian Fachini | Modelo 3D, cena de AR e simulação de telemetria | [`docs/parte-brian.md`](docs/parte-brian.md) |
| Augusto Pedroti Dantas | Interface de monitoramento e ficha técnica | [`docs/parte-augusto.md`](docs/parte-augusto.md) |
| Adriel Soares | Modo 3D e controle de câmera orbital | [`docs/parte-adriel.md`](docs/parte-adriel.md) |
| André Matteussi | Base de dados técnica e referências normativas | [`docs/parte-andre.md`](docs/parte-andre.md) |
| Bruno Rafael Varela Nunes | Identidade visual, página inicial e documentação | [`docs/parte-bruno.md`](docs/parte-bruno.md) |

Detalhamento completo em [`docs/divisao-de-tarefas.md`](docs/divisao-de-tarefas.md) e contratos técnicos em [`docs/contratos.md`](docs/contratos.md).

---

## Capturas de tela

_(Adicionar imagens em `docs/capturas/` após a publicação no GitHub Pages.)_

---

## Referências normativas

- **NR-10** — Segurança em Instalações e Serviços em Eletricidade
- **NR-12** — Segurança no Trabalho em Máquinas e Equipamentos
- **ISO 10816-3** — Avaliação da vibração mecânica em máquinas industriais
- **ABNT NBR 17094-1** — Máquinas elétricas girantes: motores de indução
