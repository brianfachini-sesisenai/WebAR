# Gêmeo Digital em Realidade Aumentada — Motor Industrial

> [!NOTE]
> **Status:** aplicação publicada e documentação consolidada. Pendências: a
> captura da tela de Realidade Aumentada feita no tablet e os resumos
> individuais restantes em `docs/parte-*.md`.

Protótipo **WebAR** de visualização e monitoramento de um motor de indução trifásico industrial, desenvolvido na Unidade Curricular de **Realidade Virtual aplicada à Simulação Industrial** — **Turma MA77**.

---

## 🔗 Links da entrega

| Item | Endereço |
|---|---|
| **Repositório GitHub** | https://github.com/brianfachini-sesisenai/WebAR |
| **Aplicação publicada** | https://webar-tawny.vercel.app |
| **Documentação técnica** | [`docs/contratos.md`](docs/contratos.md) · [`docs/api.md`](docs/api.md) · [`docs/divisao-de-tarefas.md`](docs/divisao-de-tarefas.md) |

**Acesso rápido:**
[Realidade Aumentada](https://webar-tawny.vercel.app/ar.html) ·
[Modo 3D](https://webar-tawny.vercel.app/visualizador.html) ·
[Equipe e referências](https://webar-tawny.vercel.app/sobre.html)

> A aplicação é publicada na **Vercel**, e não no GitHub Pages, porque o Pages
> serve apenas arquivos estáticos e não executa a API de telemetria em `/api`.

---

## 🎯 Objetivo e modos de visualização

O projeto demonstra a aplicação de um **Gêmeo Digital** diretamente no navegador para apoiar atividades de inspeção, treinamento e manutenção industrial. O usuário visualiza um motor trifásico de 10 peças, acompanha 6 canais de telemetria simulada em tempo real e consulta fichas técnicas e alertas de segurança por componente.

| Modo | Página | Quando usar | Recursos principais |
|---|---|---|---|
| **Realidade Aumentada (WebAR)** | [`ar.html`](ar.html) | Tablet Android em paisagem, acessado por `https://` | Rastreamento do marcador Hiro, motor 3D sobreposto ao vídeo e HUD translúcido |
| **Visualizador 3D** | [`visualizador.html`](visualizador.html) | Inspeção sem câmera e sem marcador, e rede de segurança na apresentação | Câmera orbital (arrastar/zoom), lista lateral de peças e mesmo HUD de telemetria |

---

## ⚙️ Funcionamento passo a passo

```mermaid
flowchart LR
  A["1. Câmera do navegador"] --> B["2. AR.js (Marcador Hiro)"]
  B --> C["3. A-Frame (Motor 3D)"]
  C --> D["4. Telemetria (6 sensores)"]
  D --> E["5. HUD, Alarmes e Ficha Técnica"]
```

| Etapa | Descrição |
|---|---|
| **1. Captura da câmera** | O navegador solicita permissão de vídeo e transmite a imagem ao vivo para a cena WebAR. |
| **2. Rastreamento do marcador** | O **AR.js** detecta o marcador Hiro e calcula sua posição e orientação 3D em tempo real. |
| **3. Renderização do modelo** | O **A-Frame** exibe o motor trifásico de 10 peças com rotação proporcional ao RPM e vista explodida. |
| **4. Telemetria simulada** | O módulo de sensores simula temperatura, vibração, rotação, corrente, tensão e carga, alimentando cards, minigráficos e log de alarmes. |
| **5. Interação com componentes** | Ao tocar em uma peça no 3D (ou na lista lateral), a interface abre sua ficha técnica e destaca os riscos associados. |

---

## 📋 Instruções de uso

> [!IMPORTANT]
> A Realidade Aumentada no navegador exige contexto seguro (**`https://`** ou **`localhost`**). Nunca teste o modo AR abrindo `index.html` diretamente do disco (`file://`).

1. **Prepare o marcador:** abra [`assets/marcador-hiro.png`](assets/marcador-hiro.png) na tela de **outro aparelho** (celular ou notebook) e apoie na mesa.
2. **Baixe o brilho** desse aparelho — reflexo e excesso de luz atrapalham a detecção.
3. **Abra o site publicado** no tablet em paisagem, pelo link da Vercel (`https://webar-tawny.vercel.app/`).
4. **Clique em Abrir em AR**, autorize a câmera e aponte para o marcador, a uns 30 cm.
5. **Toque nas peças** do motor para ver as informações técnicas.

> Sem câmera disponível? Use **Abrir no modo 3D**, que não precisa de câmera nem de marcador.

| Requisito do marcador Hiro | Especificação |
|---|---|
| **Exibição** | Tela secundária (celular ou notebook) com brilho reduzido, sem reflexo |
| **Enquadramento** | Distância aproximada de 30 cm da câmera do tablet |
| **Integridade** | Borda preta completa e visível, sem cortes ou obstruções |

---

## 🛠️ Tecnologias utilizadas

| Tecnologia | Versão | Papel no projeto |
|---|---|---|
| **HTML5** | — | Estrutura semântica das páginas (`index.html`, `ar.html`, `visualizador.html`, `sobre.html`) |
| **CSS3** | — | Identidade visual com Custom Properties (`:root`), layout responsivo e HUD |
| **JavaScript** | ES5/ES6 | Simulação de telemetria, câmera orbital, fichas técnicas e reatividade do HUD |
| **A-Frame** | `1.5.0` | Renderização WebGL/3D declarativa e componentes customizados |
| **AR.js** | `3.4` | Rastreamento de marcador Hiro via câmera diretamente no navegador |
| **Lucide** | `1.91` | Conjunto de ícones do HUD (licença ISC), com os traçados SVG embutidos no código para não depender de CDN |

---

## 📁 Estrutura de arquivos

| Caminho | Responsável | Função |
|---|---|---|
| [`index.html`](index.html) | Bruno | Página inicial com apresentação, instruções e marcador Hiro |
| [`ar.html`](ar.html) | Brian | Cena de Realidade Aumentada com câmera e marcador |
| [`visualizador.html`](visualizador.html) | Adriel | Modo 3D sem câmera com câmera orbital e lista de peças |
| [`sobre.html`](sobre.html) | André | Equipe, créditos das bibliotecas e referências normativas |
| [`css/base.css`](css/base.css) | Bruno | Variáveis de tema (`:root`), reset, classes `.status-*` e componentes base |
| [`css/home.css`](css/home.css) | Bruno | Estilos das páginas de conteúdo (`index.html` e `sobre.html`) |
| [`css/interface.css`](css/interface.css) | Augusto | Estilos do HUD sobreposto às cenas AR e 3D |
| [`js/motor3d.js`](js/motor3d.js) | Brian | Modelo 3D procedural do motor (10 peças, rotação e vista explodida) |
| [`js/telemetria.js`](js/telemetria.js) | Brian | Simulação dos 6 sensores, estados e injeção de falhas |
| [`js/interface.js`](js/interface.js) | Augusto | Cards de sensor, minigráficos, selo de status, alarmes e ficha técnica |
| [`js/orbita.js`](js/orbita.js) | Adriel | Controle de câmera orbital no modo 3D |
| [`js/fichas.js`](js/fichas.js) | André | Dados de placa do motor e fichas técnicas das 10 peças |
| [`js/app-ar.js`](js/app-ar.js) | Brian | Detecção do marcador, tratamento de erro de câmera e aviso HTTPS |
| [`api/leituras.js`](api/leituras.js) | Brian | Função serverless de telemetria hospedada na Vercel |
| [`vercel.json`](vercel.json) | Brian | Configuração de deploy e rotas na Vercel |
| [`assets/marcador-hiro.png`](assets/marcador-hiro.png) | — | Marcador Hiro oficial para exibição em tela secundária |
| [`assets/favicon.svg`](assets/favicon.svg) | Bruno | Ícone vetorial da aplicação |

---

## 👥 Equipe e divisão de tarefas

| Integrante | Responsabilidade | Branch (Conventional Branch) | Relatório individual |
|---|---|---|---|
| **Brian Fachini** | Núcleo 3D, cena AR, simulação de telemetria, API, integração de PRs e deploy na Vercel | `feat/motor-3d-telemetria-ar` | [`docs/parte-brian.md`](docs/parte-brian.md) |
| **Augusto Pedroti Dantas** | Interface de monitoramento (cards, gráficos, alarmes e painel de ficha técnica) | `feat/interface-hud-monitoramento` | [`docs/parte-augusto.md`](docs/parte-augusto.md) |
| **Adriel Soares** | Modo 3D sem câmera e controle de câmera orbital | `feat/visualizador-3d-orbita` | [`docs/parte-adriel.md`](docs/parte-adriel.md) |
| **André Matteussi** | Base de dados técnica das peças e referências normativas | `feat/fichas-tecnicas` · `feat/pagina-sobre` · `docs/relatorio-base-tecnica` | [`docs/parte-andre.md`](docs/parte-andre.md) |
| **Bruno Rafael Varela Nunes** | Identidade visual, página inicial e documentação final | `feat/identidade-visual` · `fix/home-instrucoes-tablet-vercel` · `feat/css-tabelas-e-layout-sobre` · `docs/readme-vercel-e-relatorio` | [`docs/parte-bruno.md`](docs/parte-bruno.md) |

---

## 📸 Capturas de tela

### Página inicial

![Página inicial do projeto](docs/capturas/pagina-inicial.png)

### HUD de monitoramento

Os seis sensores em operação normal, com minigráficos e limiares de alarme.

![HUD de monitoramento em operação normal](docs/capturas/hud-operacao-normal.png)

### Ficha técnica por componente

Ao tocar numa peça do motor, o painel abre com função, dados de engenharia,
orientação de manutenção e o alerta de segurança da norma aplicável.

![Painel de ficha técnica da caixa de ligação](docs/capturas/ficha-tecnica.png)

### Vista explodida

![Motor em vista explodida](docs/capturas/vista-explodida.png)

### Equipe e referências

![Página de equipe e referências normativas](docs/capturas/equipe-referencias.png)

> As capturas do HUD foram feitas no modo sem câmera, para mostrar a interface
> com nitidez. A captura da tela de Realidade Aumentada com o vídeo da câmera
> precisa ser feita no tablet, e ainda está pendente — assim como a do modo 3D,
> que depende de `visualizador.html` ficar pronto.

---

## 📚 Referências normativas

| Norma | Escopo |
|---|---|
| **NR-10** | Segurança em instalações e serviços em eletricidade |
| **NR-12** | Segurança no trabalho em máquinas e equipamentos |
| **ISO 10816-3** | Avaliação de vibração mecânica |
| **ABNT NBR 17094-1** | Máquinas elétricas girantes: motores de indução |
