# API de Telemetria — documentação técnica

**Responsável:** Brian Fachini
**Hospedagem:** Vercel (funções serverless)
**Consumida por:** `js/telemetria.js` → e, através dele, por todo o HUD

---

## 1. Para que esta API existe

A aplicação é estática: HTML, CSS e JavaScript servidos direto ao navegador.
Isso basta para tudo, **menos** para uma coisa — falar com uma fonte de dados
real que o navegador não alcança sozinho.

Três casos em que o navegador não resolve e a API resolve:

| Situação | Por que o navegador não dá conta |
|---|---|
| Fonte MQTT | O navegador só fala MQTT sobre WebSocket seguro (`wss://`), que nem todo broker expõe. A função fala MQTT normal e devolve JSON. |
| Fonte sem CORS | Uma API de terceiro que não libera CORS é bloqueada pelo navegador. A função busca no servidor, onde CORS não existe. |
| Fonte com credencial | Token no JavaScript do front fica visível para qualquer um. Na função, fica em variável de ambiente. |

> ### ⚠️ Antes de implementar, confirme que há fonte real
> Se o grupo **não** tiver sensor, broker ou API de verdade por trás, **não
> implemente esta API**. Um endpoint que devolve número aleatório é pior que a
> simulação do `telemetria.js`: acrescenta latência, depende de rede e pode
> falhar na apresentação. A simulação já faz isso melhor e offline.
>
> Neste caso, apague `api/` e `vercel.json` e siga 100% estático.

---

## 2. URL base

A API é publicada **junto com o site, no mesmo domínio**. Por isso o front
sempre usa **caminho relativo**:

```js
fetch('/api/leituras')     // ✅ correto
```

```js
fetch('https://webar.vercel.app/api/leituras')   // ❌ nunca
```

Caminho relativo funciona em produção, nos deploys de preview de cada branch e
no `vercel dev` local, sem nenhuma troca de configuração. URL absoluta quebra
nos três momentos em que o domínio muda.

**Consequência boa:** como site e API estão na mesma origem, **não há CORS**.
Nenhum cabeçalho a configurar, nenhum preflight.

---

## 3. Convenções

Valem para todos os endpoints.

| Regra | Detalhe |
|---|---|
| Método | Somente `GET`. Nada nesta API altera estado. |
| Formato | `application/json`, sempre. Erro também é JSON. |
| Números | Tipo `number` puro — nunca string, nunca com vírgula. A formatação em pt-BR é feita no front. |
| Unidades | Fixas por canal (tabela na seção 4). A API nunca muda de unidade. |
| Datas | ISO 8601 em UTC: `2026-12-14T13:05:22.000Z` |
| Cache | Desativado via `vercel.json` (`Cache-Control: no-store`). Leitura de sensor não pode vir de cache. |
| Idioma | Chaves em português, sem acento e em *camelCase*, acompanhando o resto do projeto. |

---

## 4. `GET /api/leituras`

**O endpoint principal.** Devolve a leitura instantânea dos seis canais.

### Requisição

```http
GET /api/leituras
```

Sem parâmetros, sem cabeçalhos obrigatórios.

### Resposta `200 OK`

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

### Campos

| Campo | Tipo | Unidade | Obrigatório | Descrição |
|---|---|---|---|---|
| `temperatura` | number | °C | ✅ | Temperatura do mancal dianteiro (LA) |
| `vibracao` | number | mm/s RMS | ✅ | Vibração radial no mancal LA |
| `rotacao` | number | rpm | ✅ | Rotação do eixo |
| `corrente` | number | A | ✅ | Corrente de linha |
| `tensao` | number | V | ✅ | Tensão entre fases |
| `carga` | number | % | ✅ | Carga em relação à potência nominal |
| `timestamp` | string | ISO 8601 | ❌ | Momento da leitura |

> **As seis chaves são contrato.** São exatamente os canais definidos na seção
> 1 do [`contratos.md`](contratos.md). Renomear qualquer uma quebra o HUD
> inteiro: os cards somem sem erro no console.

### Observações de implementação

- Devolva **sempre os seis campos**, mesmo que um sensor esteja indisponível.
  Se um valor não existir, use a última leitura válida — o front não espera
  campo faltando.
- `rotacao` é o que o front usa para saber se o motor está ligado: valor acima
  de 50 rpm é interpretado como motor em operação.
- Não classifique alarme aqui. Os limiares vivem no `telemetria.js` e no
  `fichas.js`; a API entrega número cru.

---

## 5. `GET /api/status`

Verificação de saúde. Serve para checar, sem abrir o site, se a API está de pé
e se ela consegue falar com a fonte de dados. Economiza muito tempo de
depuração no dia da apresentação.

### Resposta `200 OK`

```json
{
  "ok": true,
  "fonte": "conectada",
  "ultimaLeitura": "2026-12-14T13:05:22.000Z",
  "versao": "1.0.0"
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `ok` | boolean | `true` se a API responde |
| `fonte` | string | `"conectada"`, `"indisponivel"` ou `"simulada"` |
| `ultimaLeitura` | string \| null | Horário da última leitura bem-sucedida |
| `versao` | string | Versão da API, para conferir qual deploy está no ar |

Este endpoint **nunca** devolve erro: se a fonte estiver fora, responde `200`
com `"fonte": "indisponivel"`. É isso que permite distinguir "a API caiu" de
"a API está viva, mas o sensor não responde".

---

## 6. `GET /api/historico` *(opcional)*

Só implemente se sobrar tempo. O front já mantém as últimas 60 amostras em
memória para os minigráficos, então **isto não é necessário** para a entrega.

### Requisição

```http
GET /api/historico?canal=temperatura&limite=60
```

| Parâmetro | Tipo | Padrão | Descrição |
|---|---|---|---|
| `canal` | string | — | Um dos seis nomes de canal. Obrigatório. |
| `limite` | number | 60 | Quantidade de amostras, máximo 500 |

### Resposta `200 OK`

```json
{
  "canal": "temperatura",
  "unidade": "°C",
  "amostras": [
    { "t": "2026-12-14T13:05:22.000Z", "v": 61.8 },
    { "t": "2026-12-14T13:05:52.000Z", "v": 62.1 }
  ]
}
```

Amostras em ordem cronológica, da mais antiga para a mais recente.

---

## 7. Erros

Todo erro devolve JSON com a mesma forma:

```json
{
  "erro": "fonte de dados indisponível",
  "detalhe": "timeout ao conectar no broker MQTT",
  "timestamp": "2026-12-14T13:05:22.000Z"
}
```

| Código | Quando usar |
|---|---|
| `200` | Sucesso |
| `400` | Parâmetro inválido (ex.: `canal` que não existe) |
| `405` | Método diferente de `GET` |
| `500` | Erro inesperado dentro da função |
| `503` | A função está viva, mas a fonte de dados não respondeu |

**`503` é o caso importante.** O `telemetria.js` trata essa resposta mantendo a
última leitura válida na tela, em vez de zerar o HUD. Nunca devolva `200` com
valores inventados quando a fonte falhar — isso esconde o problema e mostra
dado falso na apresentação.

---

## 8. Variáveis de ambiente

> ⚠️ **Nenhuma credencial vai para o repositório.** Ele é público: qualquer
> chave commitada fica no histórico do Git para sempre, mesmo que removida no
> commit seguinte.

Cadastre em **Vercel → Settings → Environment Variables** e leia com
`process.env`:

```js
const url   = process.env.FONTE_URL;
const token = process.env.FONTE_TOKEN;
```

| Variável | Exemplo | Para quê |
|---|---|---|
| `FONTE_URL` | `https://iot.exemplo.com/leituras` | Endereço da fonte real |
| `FONTE_TOKEN` | *(secreto)* | Autenticação, se a fonte exigir |
| `FONTE_TIMEOUT_MS` | `4000` | Tempo máximo de espera |

Depois de criar ou alterar uma variável, é preciso **republicar** — a Vercel
não injeta valores novos em um deploy que já existe.

---

## 9. Como o front consome

Nada no HUD muda. O `telemetria.js` troca a simulação pela fonte real por um
único ponto de extensão:

```js
Telemetria.conectarFonteExterna(async function () {
  const r = await fetch('/api/leituras');
  if (!r.ok) throw new Error('API indisponível');
  return await r.json();
});
```

A partir daí, cards, minigráficos, selo de status, log de alarmes e a cor
térmica do modelo 3D passam a refletir dados reais — **sem uma linha alterada**
no `interface.js` ou no `motor3d.js`. É para isso que o ponto de extensão
existe.

Se a chamada falhar, o `telemetria.js` registra o aviso no console e mantém a
última leitura. A tela não pisca nem zera.

---

## 10. Desenvolvimento local

```powershell
npm i -g vercel
```

```powershell
vercel dev
```

Sobe o site e as funções de `/api` juntos em `http://localhost:3000`, na mesma
origem — igual à produção. Testar com `vercel dev` é o que garante que o
caminho relativo `/api/leituras` vai funcionar publicado.

Abrir o `index.html` direto do disco **não** serve: não há `/api`, e a câmera
da AR também não abre fora de `https://` ou `localhost`.

Para testar só o endpoint:

```powershell
curl http://localhost:3000/api/leituras
```

---

## 11. Estrutura dos arquivos

```
api/
├── leituras.js     GET /api/leituras   — obrigatório
├── status.js       GET /api/status     — recomendado
└── historico.js    GET /api/historico  — opcional
vercel.json         cabeçalhos e configuração de deploy
```

Na Vercel, **cada arquivo em `/api` vira um endpoint automaticamente**, com a
rota igual ao nome do arquivo. Não existe roteador para configurar.

As funções usam **CommonJS** (`module.exports`), que é o que a Vercel executa
sem configuração extra. Para usar `export default`, o arquivo teria de ser
`.mjs` ou o projeto precisaria de um `package.json` com `"type": "module"` —
configuração a mais sem ganho nenhum aqui.

```js
module.exports = async function handler(request, response) {
  response.status(200).json({ ok: true });
};
```

---

## 12. Checklist de implementação

- [ ] Confirmar que existe fonte de dados real (senão, não implementar)
- [ ] Cadastrar as variáveis de ambiente na Vercel
- [ ] `api/leituras.js` — ler a fonte e normalizar para os seis campos
- [ ] Tratar indisponibilidade com `503` e mensagem clara
- [ ] Aplicar timeout na chamada à fonte (função travada vira página travada)
- [ ] `api/status.js` — verificação de saúde
- [ ] Testar com `vercel dev` e `curl`
- [ ] Apontar o `conectarFonteExterna()` no front
- [ ] Publicar e conferir pelo endereço real, no tablet
- [ ] Registrar o que foi feito em [`parte-brian.md`](parte-brian.md)

---

## 13. Documentos relacionados

| Documento | Conteúdo |
|---|---|
| [`contratos.md`](contratos.md) | Contratos entre todos os módulos — a seção 1 define os canais |
| [`divisao-de-tarefas.md`](divisao-de-tarefas.md) | Quem faz o quê e fluxo de trabalho no Git |
