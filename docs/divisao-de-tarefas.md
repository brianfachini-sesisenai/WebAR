# Divisão de tarefas

Projeto: **Gêmeo Digital em Realidade Aumentada — Motor Industrial**
Turma MA77 — Realidade Virtual aplicada à Simulação Industrial

---

## 1. Regra que evita dor de cabeça

**Cada arquivo tem um dono só. Ninguém edita o arquivo do outro.**

Com a divisão abaixo, os cinco podem trabalhar ao mesmo tempo sem um único
conflito de merge. Se você precisar que algo mude num arquivo que não é seu,
**peça ao dono** — não edite por conta própria.

---

## 2. Quem faz o quê

### Brian Fachini — Núcleo 3D e Realidade Aumentada

| Arquivo | O que é |
|---|---|
| `js/motor3d.js` | Componente A-Frame que gera o motor 3D por código, com as 10 peças clicáveis, animação de rotação, vista explodida e cor térmica |
| `js/telemetria.js` | Simulação dos 6 sensores: modelo térmico, ruído, partida, injeção de falha e ponto de extensão para IoT real |
| `ar.html` | Cena de Realidade Aumentada com o marcador |
| `js/app-ar.js` | Detecção de marcador, erro de câmera e aviso de HTTPS |
| `api/*.js` | **API de telemetria** — funções serverless hospedadas na Vercel |
| `vercel.json` | Configuração de deploy da Vercel |

Também é responsável por: criar o repositório, integrar os Pull Requests e
publicar o projeto na Vercel.

> **Por que a API é do Brian e não de um sexto responsável:** a API é a outra
> metade da camada de dados. Ela e o `telemetria.js` precisam concordar no
> formato do JSON a cada mudança — separar os dois entre duas pessoas criaria
> exatamente o tipo de dependência cruzada que esta divisão evita.

### Augusto Pedroti Dantas — Interface de monitoramento

| Arquivo | O que é |
|---|---|
| `js/interface.js` | Cards de sensor, minigráficos, selo de status, log de alarmes e painel de ficha técnica |
| `css/interface.css` | Estilo de todo o HUD sobreposto à cena |

### Adriel Soares — Modo 3D

| Arquivo | O que é |
|---|---|
| `js/orbita.js` | Controle de câmera orbital (arrastar, roda do mouse, pinça) |
| `visualizador.html` | Tela 3D sem câmera, com a lista lateral de componentes |

> Esta parte é o **plano B obrigatório** da apresentação: se o computador da
> avaliação não tiver câmera, é ela que demonstra o projeto.

### André Matteussi — Conteúdo técnico

| Arquivo | O que é |
|---|---|
| `js/fichas.js` | Dados de placa do motor e ficha técnica das 10 peças |
| `sobre.html` | Equipe, créditos e referências normativas |

> É o que dá credibilidade de engenharia ao trabalho. Precisa citar NR-10,
> NR-12, ISO 10816-3 e ABNT NBR 17094-1 corretamente.

### Bruno Rafael Varela Nunes — Identidade visual e documentação

| Arquivo | O que é |
|---|---|
| `css/base.css` | Variáveis de cor, reset e classes de status — **base de todos os outros CSS** |
| `css/home.css` | Estilo das páginas de conteúdo |
| `index.html` | Página inicial com objetivo, passo a passo e o marcador |
| `README.md` | Documentação final da entrega |
| `docs/capturas/` | Capturas de tela do projeto |

> ⚠️ O bloco `:root` do `css/base.css` é **prioridade máxima**: enquanto as
> variáveis de cor não existirem, o Augusto e o Adriel não conseguem estilizar
> as telas deles. Suba só esse bloco primeiro, antes do resto.

---

## 3. Fluxo no Git

Cada um trabalha na própria branch e abre um Pull Request. Assim fica
registrado no histórico quem fez o quê — que é exatamente o que os critérios
de *versionamento* e *colaboração em equipe* avaliam.

```
main
 ├── parte/brian
 ├── parte/augusto
 ├── parte/adriel
 ├── parte/andre
 └── parte/bruno
```

Faça **commits pequenos e frequentes**, com mensagens que digam o que mudou.
Um commit gigante no fim não demonstra participação.

---

## 4. Ordem de execução

| Bloco | Quem | O quê |
|---|---|---|
| 0 | Brian | Commit inicial: esqueleto, contratos e documentação de apoio |
| 1 | Bruno | `css/base.css` — só o bloco `:root`, direto na `main` |
| 2 | **os 5 em paralelo** | Cada um na sua branch |
| 3 | Brian | Merge dos PRs, teste no celular, deploy na Vercel |
| 3b | Brian | API: implementar `/api`, publicar e apontar o `conectarFonteExterna` |
| 4 | Bruno + todos | Capturas, README final |
| 5 | **todos** | Postar os 2 links na plataforma — **individualmente** |

---

## 5. Antes de começar a programar

1. Leia [`contratos.md`](contratos.md) inteiro. São as assinaturas que ligam o
   seu módulo ao dos outros.
2. Confira no cabeçalho do seu arquivo a lista de tarefas e os avisos.
3. Escreva sua seção em `docs/parte-SEU-NOME.md` conforme for fazendo — não
   deixe para o fim, é dela que o README é montado.

---

## 6. Três pontos que podem custar nota

1. **⚠️ Pendência: hospedagem na Vercel em vez do GitHub Pages.** O enunciado
   pede, com estas palavras, que o site esteja publicado via GitHub Pages. A
   equipe optou pela Vercel porque o Pages não executa código no servidor e a
   API de telemetria precisa de funções serverless. **O Brian está alinhando
   isso com o professor** — confirmar o aval antes da entrega e guardar a
   resposta por escrito. Se não for liberado, o plano B é publicar nos dois a
   partir do mesmo repositório: Pages para o site, Vercel para a API.
2. **A Realidade Aumentada exige HTTPS.** Só funciona em `https://` ou
   `localhost`. A Vercel já entrega HTTPS — o que não funciona é abrir o
   `index.html` direto do disco. Teste sempre pelo link publicado.
3. **Todos precisam postar a entrega individualmente** na plataforma, com os
   dois links: o do repositório e o do site publicado.
