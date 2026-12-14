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
| `api/*.js` | **API de telemetria** — funções serverless na Vercel. Documentação completa em [`api.md`](api.md) |
| `vercel.json` | Configuração de deploy da Vercel |
| `.github/` | Workflow de CI e scripts de verificação |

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

> Com os tablets garantidos, esta tela deixa de ser o plano B e passa a ser o
> **modo de inspeção sem marcador**: serve para examinar o motor de perto no
> notebook, é o ambiente onde os outros quatro testam o trabalho deles sem
> precisar de câmera e marcador, e continua sendo a rede de segurança se a
> câmera falhar na hora. Segue obrigatória.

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

### Padrão de nome de branch (Conventional Branch)

Toda branch, exceto a `main`, segue:

```
<tipo>/<descricao>
```

Em minúsculas, com palavras separadas por hífen. **O CI valida isso
automaticamente em todo Pull Request** — nome fora do padrão reprova a
verificação e o PR não deve ser mergeado assim.

| Prefixo | Quando usar |
|---|---|
| `feat/` ou `feature/` | nova funcionalidade |
| `fix/` ou `bugfix/` | correção de bug |
| `hotfix/` | correção urgente |
| `release/` | branch de lançamento |
| `chore/` | tarefas sem relação com o código (dependências, configuração) |
| `docs/` | documentação |
| `test/` | testes |
| `refactor/` | reestruturação sem mudar comportamento |
| `perf/` | melhoria de performance |
| `style/` | formatação, espaçamento |

### Branches deste projeto

```
main
 ├── feat/motor-3d-telemetria-ar        Brian
 ├── feat/api-telemetria                Brian
 ├── feat/interface-hud-monitoramento   Augusto
 ├── feat/visualizador-3d-orbita        Adriel
 ├── feat/fichas-tecnicas-e-sobre       André
 ├── feat/identidade-visual-home        Bruno
 └── docs/readme-e-relatorio            Bruno
```

Correções entram como `fix/<o-que-foi-corrigido>` — por exemplo
`fix/marcador-nao-detectado`.

Se você já criou uma branch com nome fora do padrão:

```
git branch -m <novo-nome>
git push origin -u <novo-nome>
git push origin --delete <nome-antigo>
```

### Commits

Faça **commits pequenos e frequentes**, com mensagens que digam o que mudou.
Um commit gigante no fim não demonstra participação.

### Verificação automática (CI)

Todo Pull Request dispara o workflow `.github/workflows/ci.yml`, que confere:

| Verificação | O que pega |
|---|---|
| Nome da branch | Nome fora do padrão Conventional Branch |
| Sintaxe | Erro de sintaxe em qualquer `.js` ou `.json` |
| Caminhos | `<script src>` ou `<link href>` apontando para arquivo inexistente |
| Contratos | Chave de peça, canal de telemetria ou id de HUD fora do combinado |

São justamente os erros que **não aparecem no console do navegador**: a tela
abre em branco e ninguém sabe por quê. O CI aponta o arquivo antes do merge.

Enquanto um arquivo ainda for esqueleto, as pendências dele saem como
**aviso**, não como erro — o CI não fica vermelho à toa.

---

## 4. Ordem de execução

| Bloco | Quem | O quê |
|---|---|---|
| 0 | Brian | Commit inicial: esqueleto, contratos e documentação de apoio |
| 1 | Bruno | `css/base.css` — só o bloco `:root`, direto na `main` |
| 2 | **os 5 em paralelo** | Cada um na sua branch |
| 3 | Brian | Merge dos PRs, **teste no tablet da apresentação**, deploy na Vercel |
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

---

## 7. Dispositivo alvo: tablet

A equipe conseguiu **tablets Android** para a apresentação. Isso faz do tablet
o dispositivo de referência do projeto — não o celular, nem o notebook.

**Restrição importante: não há impressora disponível.** A solução não pode
depender de marcador impresso em papel. Isso muda a abordagem da AR, não a
arquitetura: ver a seção 8.

**O que isso muda na prática:**

| Área | Antes | Agora |
|---|---|---|
| Layout | celular em pé, 360 px | **tablet em paisagem**, ~1024 px ou mais |
| AR | um dos caminhos | **o caminho principal da demonstração** |
| Modo 3D | plano B se não houver câmera | inspeção sem marcador, e rede de segurança |
| Interação | mouse e toque | **toque em tela grande** |

**Consequências que valem atenção:**

1. **Projetem para tela grande, não para celular.** No tablet em paisagem o HUD
   inteiro cabe na tela ao mesmo tempo: cards, painel de ficha e log podem
   conviver sem rolagem. Nada de esconder informação atrás de menu.
2. **A interação é por toque**, em tela grande. Alvos de no mínimo 44 px.
3. **Testem com o tablet que será usado na apresentação**, não com outro
   parecido. Câmera, resolução e suporte a AR variam entre modelos.

---

## 8. Como a AR funciona sem marcador impresso

### ✅ Decisão: AR.js com o marcador exibido em outra tela

Abre-se o `assets/marcador-hiro.png` na tela de um celular ou notebook, apoiado
na mesa, e o tablet aponta para ela. Zero papel.

**Por que essa e não a outra.** Existe uma alternativa sem marcador nenhum
(WebXR), mas ela depende de o tablet ter suporte a ARCore — e não foi possível
verificar isso antes da entrega. Num tablet incompatível, a demonstração
simplesmente não aconteceria. O caminho do marcador funciona em **qualquer**
Android com câmera. Com prazo curto e sem como testar, escolhe-se o que não
pode falhar.

**Cuidado prático:** baixe o brilho do aparelho que exibe o marcador. Tela
muito clara ou com reflexo atrapalha a detecção — é o equivalente ao papel
brilhante.

### Upgrade opcional, depois da entrega fechada

AR sem marcador, com o componente `ar-hit-test` do A-Frame: o aparelho detecta
a mesa e o motor é posicionado com um toque. Funciona com o nosso motor gerado
por código, sem precisar de `.glb`. Exige ARCore. A detecção em tempo de
execução é uma linha:

```js
navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')
```

### ⚠️ Por que o HUD continua dentro de `#hud`

No AR.js essa regra não é obrigatória — o HUD é HTML comum sobre o vídeo. Mas
mantivemos: **todo o HUD fica dentro de um `<div id="hud">`**, nas duas telas.

O motivo é o upgrade acima. A sessão WebXR roda em tela cheia imersiva, e lá o
HTML só aparece se for declarado como DOM overlay — que aceita um único
elemento. Seguir a regra agora não custa nada e deixa esse caminho aberto;
descobrir depois obrigaria a remontar o HUD inteiro. Está na seção 6 do
`contratos.md` e vale para o Augusto, o Brian e o Adriel.
