# Parte de Bruno Rafael Varela Nunes

**Responsabilidade:** Identidade visual, página inicial e documentação da entrega

## Arquivos que eu desenvolvi

- `css/base.css` — reset CSS, variáveis de tema (`:root`), classes de status (`.status-*`), escala tipográfica, componentes reutilizáveis e grid responsivo
- `css/home.css` — layout e estilização das páginas de conteúdo (`index.html` e `sobre.html`), consumindo apenas as variáveis de `base.css`
- `index.html` — página inicial do projeto com apresentação, objetivo, funcionamento, instruções de uso, marcador Hiro para impressão e tecnologias
- `assets/favicon.svg` — ícone vetorial da aplicação nas cores da identidade visual
- `README.md` — documentação consolidada da entrega

## O que eu implementei

Construí a fundação visual do projeto em `css/base.css`, definindo o contrato de 13 variáveis CSS no `:root` (`--cor-fundo`, `--cor-superficie`, `--cor-borda`, `--cor-texto`, `--cor-texto-fraco`, `--cor-destaque`, `--cor-normal`, `--cor-atencao`, `--cor-critico`, `--cor-info`, `--raio`, `--espaco` e `--fonte-mono`) e as quatro classes de status compartilhadas (`.status-normal`, `.status-atencao`, `.status-critico` e `.status-parado`) que expõem `--cor-status` para o restante da equipe.

Em seguida, desenvolvi a página inicial (`index.html`) e seu estilo (`css/home.css`), apresentando o propósito do Gêmeo Digital, o fluxo da solução em cinco etapas, o passo a passo de uso no tablet em paisagem com o marcador Hiro (`assets/marcador-hiro.png`) em tela secundária e os links diretos para o modo AR (`ar.html`), modo 3D (`visualizador.html`) e página da equipe (`sobre.html`).

## Decisões técnicas

- **Paleta escura com contraste WCAG AA:** optei por fundo escuro (`#0b0f14` e `#141b24`) para evitar ofuscamento quando o HUD for sobreposto ao vídeo da câmera na tela de AR, ajustando o vermelho crítico para `#f87171` a fim de manter contraste acessível em texto pequeno.
- **Zero cores hexadecimais em `home.css`:** todas as cores de `home.css` referenciam as variáveis de `base.css`, permitindo ajustar o tema inteiro em um único arquivo; apenas o fundo do marcador Hiro usa `white` para garantir leitura confiável na impressão.
- **Largura de leitura e responsividade:** o conteúdo foi limitado a `76ch` com adaptação para telas de até `360px`, empilhando os botões principais em coluna no celular.

## Dificuldades e como resolvi

- **Contraste do marcador Hiro sobre tema escuro:** um fundo escuro ao redor do marcador prejudicaria a detecção na tela secundária; resolvi aplicando preenchimento branco ao redor da imagem dentro do card `.marcador`.
- **Alinhamento com módulos paralelos:** como os demais integrantes dependem das variáveis de `base.css`, priorizei a definição do `:root` e das classes `.status-*` antes de estilizar a página inicial.

## Referências que usei

- [MDN — Using CSS custom properties (variables)](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties)
- [W3C — Web Content Accessibility Guidelines (WCAG) 2.1 Contrast](https://www.w3.org/TR/WCAG21/#contrast-minimum)
- [Contratos técnicos do projeto (`docs/contratos.md`)](contratos.md)
