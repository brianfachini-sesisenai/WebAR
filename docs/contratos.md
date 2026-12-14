# Contratos entre os módulos

> **Leia antes de escrever qualquer linha de código.**
> Este documento é o "acordo" entre as partes do projeto. Enquanto todo mundo
> respeitar estas assinaturas, os cinco módulos podem ser desenvolvidos **em
> paralelo** e vão funcionar juntos no final, sem retrabalho.
>
> Se você precisar mudar algo aqui, **avise o grupo antes** — mexer num contrato
> quebra o código de outra pessoa.

---

## 1. Camada de dados → Interface (`telemetria.js`)

Arquivo pronto e commitado. Quem consome: `interface.js` (Augusto).

```js
// Inicia a amostragem dos sensores (chamar uma única vez, no load da página)
Telemetria.iniciar();

// Registra um callback chamado a cada 500 ms com a leitura atual
Telemetria.assinar(function (pacote) {
  // atualizar a interface aqui
});

// Comandos (ligados aos botões do HUD)
Telemetria.alternarMotor();   // liga / desliga o motor
Telemetria.alternarFalha();   // injeta / remove a falha de rolamento
Telemetria.desligar();        // força parada
Telemetria.estadoMotor();     // 'parado' | 'partindo' | 'operando'
Telemetria.canais();          // metadados (nome, unidade, limiares)
```

### Formato do `pacote` recebido

```js
{
  estadoMotor: 'parado' | 'partindo' | 'operando',
  estadoGeral: 'parado' | 'normal' | 'atencao' | 'critico',
  falhaAtiva : false,
  tempoLigado: 12.5,              // segundos desde a partida

  canais: {
    temperatura: {
      nome     : 'Temp. mancal LA',
      unidade  : '°C',
      icone    : '🌡',
      descricao: 'Termorresistência PT100 no alojamento do rolamento dianteiro.',
      valor    : 61.84,            // número bruto, para cálculos
      texto    : '61,8',           // já formatado em pt-BR, para exibir
      status   : 'normal',         // 'normal' | 'atencao' | 'critico'
      alarme   : 80,               // limiar amarelo
      trip     : 95,               // limiar vermelho
      historico: [ /* até 60 amostras, ≈ 30 s */ ]
    },
    vibracao: { /* idem */ },
    rotacao : { /* idem */ },
    corrente: { /* idem */ },
    tensao  : { /* idem */ },
    carga   : { /* idem */ }
  }
}
```

**Regra de ouro da interface:** exiba sempre `canal.texto` (já vem com vírgula
decimal) e pinte o card conforme `canal.status`. Nunca refaça o cálculo de
alarme na interface — a classificação já vem pronta.

### Integração com IoT real (opcional, se sobrar tempo)

```js
Telemetria.conectarFonteExterna(async function () {
  const r = await fetch('https://SEU-ENDPOINT/leituras');
  return await r.json();   // { temperatura, vibracao, rotacao, corrente, tensao, carga }
});
```

---

## 2. Base de dados técnica (`fichas.js`)

Responsável: **André**. Quem consome: `interface.js` e `sobre.html`.

```js
MOTOR.identificacao.tag             // 'MOT-TR-1042'
MOTOR.identificacao.descricao
MOTOR.identificacao.local
MOTOR.identificacao.especificacoes  // [ { rotulo, valor }, ... ]

MOTOR.pecas['rolamentoDianteiro']   // ficha de uma peça
// {
//   nome      : 'Rolamento dianteiro (lado acionado — LA)',
//   funcao    : 'texto explicativo...',
//   dados     : [ { rotulo, valor }, ... ],
//   manutencao: 'texto de manutenção preventiva...',
//   risco     : 'NR-12 — ...'   ou   null  (quando não há risco específico)
// }
```

### ⚠️ Chaves obrigatórias

As chaves de `MOTOR.pecas` **precisam ser exatamente estas** — são as mesmas que
o `motor3d.js` escreve no atributo `data-peca` de cada parte do modelo 3D:

| Chave | Peça |
|---|---|
| `carcaca` | Carcaça e aletas de refrigeração |
| `estator` | Estator e enrolamento |
| `rotor` | Rotor gaiola de esquilo |
| `eixo` | Eixo de acionamento |
| `rolamentoDianteiro` | Rolamento dianteiro (LA) |
| `rolamentoTraseiro` | Rolamento traseiro (LNA) |
| `ventoinha` | Ventoinha e defletor de ar |
| `caixaLigacao` | Caixa de ligação |
| `base` | Base e pés de fixação |
| `placa` | Placa de identificação |

Errar uma chave = clicar na peça no 3D e não abrir ficha nenhuma.

---

## 3. Modelo 3D ↔ Interface (`motor3d.js`)

Responsável: **Brian**. Quem consome: `interface.js`, `visualizador.html`, `ar.html`.

### Como colocar o motor numa cena

```html
<a-entity motor-industrial="escala: 1" position="0 0 0"></a-entity>
```

### API pública (objeto global `Motor3D`)

```js
Motor3D.selecionarPeca('eixo');   // destaca a peça e dispara 'peca:selecionada'
Motor3D.limparSelecao();          // remove o destaque
Motor3D.alternarExplodida();      // liga/desliga a vista explodida → boolean
Motor3D.resetar();                // volta à vista montada, sem seleção
Motor3D.listarPecas();            // ['carcaca', 'estator', ...]
Motor3D.pronto();                 // true quando o modelo já foi construído
```

### Eventos disparados no `document`

```js
// O usuário tocou/clicou numa peça do modelo 3D
document.addEventListener('peca:selecionada', function (e) {
  console.log(e.detail.chave);   // ex.: 'rolamentoDianteiro'
});

// A seleção foi limpa
document.addEventListener('peca:limpa', function () { /* fechar painel */ });

// O modelo terminou de ser construído na cena
document.addEventListener('motor:pronto', function () { /* liberar HUD */ });
```

> O caminho inverso também vale: a lista de peças em HTML (modo 3D do Adriel)
> chama `Motor3D.selecionarPeca(chave)`, e o próprio componente dispara o evento
> `peca:selecionada` — assim a interface reage igual, não importa se o clique
> veio do 3D ou da lista lateral.

---

## 4. Variáveis de estilo (`css/base.css`)

Responsável: **Bruno**. Quem consome: **todo mundo**.

Nunca escreva cor em hexadecimal direto no seu CSS. Use as variáveis, para o
site inteiro ficar coerente e o Bruno conseguir ajustar a identidade visual num
lugar só:

```css
var(--cor-fundo)        var(--cor-superficie)    var(--cor-borda)
var(--cor-texto)        var(--cor-texto-fraco)   var(--cor-destaque)
var(--cor-normal)       var(--cor-atencao)       var(--cor-critico)
var(--cor-info)
var(--raio)             var(--espaco)            var(--fonte-mono)
```

### Classes de status já padronizadas

Use estas classes para pintar qualquer indicador conforme o `status` do canal:

```html
<div class="status-normal">  <!-- verde    -->
<div class="status-atencao"> <!-- amarelo  -->
<div class="status-critico"> <!-- vermelho -->
<div class="status-parado">  <!-- cinza    -->
```

---

## 5. Ordem de carregamento dos scripts

Em qualquer página nova, mantenha **exatamente esta ordem** — há dependência
entre os arquivos:

```html
<!-- 1. Bibliotecas externas (A-Frame e, se for AR, o AR.js) -->
<script src="https://aframe.io/releases/1.5.0/aframe.min.js"></script>

<!-- 2. Dados (não dependem de nada) -->
<script src="js/fichas.js"></script>
<script src="js/telemetria.js"></script>

<!-- 3. Componentes A-Frame (precisam do A-Frame já carregado) -->
<script src="js/motor3d.js"></script>

<!-- 4. Interface (precisa de fichas.js + telemetria.js + motor3d.js) -->
<script src="js/interface.js"></script>
```

---

## 6. Ids dos elementos do HUD

Contrato entre quem escreve o HTML (Brian em `ar.html`, Adriel em
`visualizador.html`) e quem escreve o JavaScript da interface (Augusto).
O JS procura os elementos por **id**: se o id não existir, aquela parte do HUD
simplesmente não aparece — e sem erro no console, o que é pior para depurar.

### ⚠️ Antes da tabela: tudo dentro de `#hud`

Na tela de AR sem marcador, a sessão roda em **tela cheia imersiva** e o HTML só
aparece por cima da câmera se for declarado como **DOM overlay** — e o overlay
aceita **um único elemento**.

Por isso existe a regra: **todo o HUD fica dentro de um `<div id="hud">`.**

```html
<div id="hud">
  <header class="hud-topo"> … #selo-status … </header>
  <section id="painel-sensores"></section>
  <aside   id="painel-ficha"></aside>
  <section id="log-eventos"></section>
  <nav class="barra-comandos"> … os botões … </nav>
</div>
```

Vale para `ar.html` e para `visualizador.html`, para as duas telas ficarem
iguais e o `interface.js` não precisar saber em qual delas está rodando.
Elemento de HUD solto fora de `#hud` simplesmente não aparece durante a AR.

### Comuns às duas telas

| Id | O que é | Quem preenche |
|---|---|---|
| `hud` | Contêiner único de todo o HUD | — |
| `selo-status` | Selo de status geral do ativo | Augusto (texto e classe) |
| `painel-sensores` | Contêiner dos 6 cards de sensor | Augusto (monta os cards) |
| `painel-ficha` | Painel lateral da ficha técnica | Augusto (monta o conteúdo) |
| `bt-fechar-ficha` | Botão de fechar o painel | — |
| `log-eventos` | Lista do log de alarmes | Augusto (insere as linhas) |
| `bt-motor` | Ligar / parar o motor | — |
| `bt-falha` | Injetar / remover a falha | — |
| `bt-explodir` | Vista explodida | — |
| `bt-reset` | Reset da visualização | — |

### Só na tela de AR (`ar.html`)

| Id | O que é |
|---|---|
| `marcador` | A entidade `<a-marker>` |
| `dica-marcador` | Dica "aponte a câmera para o marcador" |
| `aviso-https` | Aviso de página servida fora de HTTPS |

### Só no modo 3D (`visualizador.html`)

| Id | O que é |
|---|---|
| `lista-pecas` | `<ul>` da lista lateral de componentes |

> Os botões não precisam de nada especial no HTML além do id: o `interface.js`
> se encarrega de ligar cada um ao comando certo.

---

## 7. API de telemetria (Vercel)

Responsável: **Brian**. Quem consome: `js/telemetria.js`.

> 📘 **Documentação completa em [`api.md`](api.md)**: endpoints, formatos,
> códigos de erro, variáveis de ambiente e desenvolvimento local.
> A seção abaixo é só o resumo do contrato com o front.

### Por que o projeto saiu do GitHub Pages

O GitHub Pages só serve arquivos estáticos — não executa código no servidor.
Para ter um endpoint de verdade é preciso um serviço que rode funções, e por
isso o projeto inteiro passou a ser publicado na **Vercel**: site e API no
mesmo deploy, a partir do mesmo repositório.

| O que | Onde fica | Como é servido |
|---|---|---|
| Site (HTML, CSS, JS, modelo 3D) | raiz do repositório | arquivos estáticos |
| API de telemetria | pasta `/api` | funções serverless |

**Consequência importante: site e API ficam na mesma origem.** Isso elimina o
CORS e permite chamar a API por caminho relativo, sem precisar escrever o
domínio em lugar nenhum:

```js
fetch('/api/leituras')        // ✅ funciona em produção e no vercel dev
```

Nada de `https://meu-projeto.vercel.app/api/leituras` no código — URL absoluta
quebra quando o domínio muda e atrapalha o desenvolvimento local.

### Estrutura

Funções serverless ficam na pasta `/api` na raiz do repositório. Cada arquivo
vira um endpoint, com o caminho igual ao nome do arquivo:

```
api/leituras.js   →   https://SEU-PROJETO.vercel.app/api/leituras
```

### Contrato do endpoint

```
GET /api/leituras
```

Resposta `200 OK`, `Content-Type: application/json`:

```json
{
  "temperatura": 61.8,
  "vibracao": 2.14,
  "rotacao": 1764,
  "corrente": 28.7,
  "tensao": 379,
  "carga": 78,
  "timestamp": "2026-12-14T13:05:22.000Z"
}
```

**As seis chaves são obrigatórias e têm exatamente estes nomes** — são as
mesmas dos canais da seção 1. Todos os valores são números, nas unidades já
definidas: °C, mm/s, rpm, A, V e %. O `timestamp` é opcional.

Se a API não conseguir obter os dados (broker fora do ar, por exemplo),
responda `503` com `{ "erro": "descrição" }`. O front trata a falha e continua
com a última leitura válida.

### Como o front consome

Nada na interface muda. O `telemetria.js` troca a simulação pela fonte real:

```js
Telemetria.conectarFonteExterna(async function () {
  const r = await fetch('/api/leituras');
  if (!r.ok) throw new Error('API indisponível');
  return await r.json();
});
```

Cards, alarmes, gráficos e a cor térmica do modelo 3D continuam funcionando
sem nenhuma alteração — é para isso que o ponto de extensão existe.

### ⚠️ Armadilhas da integração

1. **CORS: não é problema aqui.** Site e API estão na mesma origem, então não
   há requisição cross-origin. Só vira problema se alguém escrever a URL
   absoluta no `fetch` — use sempre o caminho relativo `/api/leituras`.
2. **HTTPS obrigatório.** Uma página servida em `https://` não consegue buscar
   dados em `http://`: o navegador bloqueia como *mixed content*. A Vercel já
   entrega HTTPS, então a atenção é só se a API for buscar dados em outra
   fonte — essa fonte também precisa ser HTTPS.
3. **MQTT não roda no navegador puro.** Se a fonte for um broker MQTT, é a
   função da Vercel que fala com ele e devolve JSON; o navegador só fala MQTT
   sobre WebSocket seguro (`wss://`), o que nem todo broker expõe. Essa é,
   aliás, a melhor justificativa técnica para a API existir.
4. **Credenciais nunca no código.** Se a fonte exigir token ou senha, use as
   *Environment Variables* da Vercel e leia com `process.env`. O repositório é
   público — qualquer chave commitada está exposta, mesmo que removida depois.

### Se não houver fonte de dados real

**Não crie a API.** Sem um sensor ou broker de verdade por trás, um endpoint que
devolve número aleatório só acrescenta um ponto de falha — a simulação do
`telemetria.js` já faz isso melhor, e offline. A API só se justifica quando há
dado real para entregar.
