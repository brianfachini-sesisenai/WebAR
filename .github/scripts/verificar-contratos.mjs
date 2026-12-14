/* =============================================================================
 *  verificar-contratos.mjs — Checagem automática dos contratos do projeto
 * -----------------------------------------------------------------------------
 *  Confere, a cada Pull Request, se os acordos de docs/contratos.md continuam
 *  valendo. São justamente os erros que NÃO aparecem no console do navegador:
 *  a peça não abre ficha, o card não aparece, o HUD some durante a AR — tudo
 *  em silêncio, e cada um achando que o bug é do outro.
 *
 *  ERROS (quebram o CI)   → contrato violado em código que já existe
 *  AVISOS (não quebram)   → pendência esperada enquanto o arquivo é esqueleto
 *
 *  Uso:  node .github/scripts/verificar-contratos.mjs
 * ========================================================================== */

import { readFileSync, existsSync } from 'node:fs';

const erros = [];
const avisos = [];

const ler = (caminho) => (existsSync(caminho) ? readFileSync(caminho, 'utf8') : null);

/* ---------------------------------------------------------------------------
 * CONTRATO 1 — As 10 peças de MOTOR.pecas (contratos.md, seção 2)
 * As chaves precisam bater com os data-peca do modelo 3D. Chave trocada =
 * clicar na peça não abre ficha nenhuma.
 * ------------------------------------------------------------------------ */
const PECAS = [
  'carcaca', 'estator', 'rotor', 'eixo', 'rolamentoDianteiro',
  'rolamentoTraseiro', 'ventoinha', 'caixaLigacao', 'base', 'placa'
];

const fichas = ler('js/fichas.js');
if (fichas) {
  const faltando = PECAS.filter((p) => !new RegExp(`\\b${p}\\s*:`).test(fichas));
  if (faltando.length > 0) {
    erros.push(`js/fichas.js: faltam as peças em MOTOR.pecas → ${faltando.join(', ')}`);
  }
}

/* ---------------------------------------------------------------------------
 * CONTRATO 2 — Os 6 canais de telemetria (contratos.md, seção 1)
 * Renomear um canal derruba o card correspondente, sem erro no console.
 * ------------------------------------------------------------------------ */
const CANAIS = ['temperatura', 'vibracao', 'rotacao', 'corrente', 'tensao', 'carga'];

const telemetria = ler('js/telemetria.js');
if (telemetria && !/TODO/.test(telemetria)) {
  const faltando = CANAIS.filter((c) => !telemetria.includes(c));
  if (faltando.length > 0) {
    erros.push(`js/telemetria.js: canais ausentes → ${faltando.join(', ')}`);
  }
} else if (telemetria) {
  avisos.push('js/telemetria.js ainda é esqueleto — canais não verificados.');
}

/* ---------------------------------------------------------------------------
 * CONTRATO 3 — Ids do HUD (contratos.md, seção 6)
 * O interface.js procura os elementos por id. Id ausente = aquela parte do
 * HUD não aparece, e sem erro no console.
 * ------------------------------------------------------------------------ */
const IDS_HUD = [
  'hud', 'selo-status', 'painel-sensores', 'painel-ficha',
  'bt-fechar-ficha', 'log-eventos', 'bt-motor', 'bt-falha',
  'bt-explodir', 'bt-reset'
];

for (const pagina of ['ar.html', 'visualizador.html']) {
  const html = ler(pagina);
  if (!html) continue;

  const faltando = IDS_HUD.filter((id) => !html.includes(`id="${id}"`));

  if (faltando.length === 0) continue;

  // Enquanto a página for esqueleto, isso é pendência e não erro.
  if (/TODO \(/.test(html)) {
    avisos.push(`${pagina}: esqueleto, faltam ${faltando.length} de ${IDS_HUD.length} ids do HUD.`);
  } else {
    erros.push(`${pagina}: ids de HUD ausentes → ${faltando.join(', ')}`);
  }
}

/* ---------------------------------------------------------------------------
 * CONTRATO 4 — A API é chamada por caminho relativo (api.md, seção 2)
 * URL absoluta quebra nos deploys de preview e no vercel dev.
 * ------------------------------------------------------------------------ */
for (const arquivo of ['js/telemetria.js', 'js/interface.js', 'js/app-ar.js']) {
  const conteudo = ler(arquivo);
  if (!conteudo) continue;

  // Procura apenas em chamadas fetch(), para não pegar URL citada em comentário.
  for (const [, url] of conteudo.matchAll(/fetch\(\s*['"`](https?:\/\/[^'"`]+)/gi)) {
    erros.push(`${arquivo}: fetch com URL absoluta (${url}). Use caminho relativo: '/api/leituras'.`);
  }
}

/* ---------------------------------------------------------------------------
 * CONTRATO 5 — Cores vêm das variáveis de css/base.css (contratos.md, seção 4)
 * Só base.css pode declarar hexadecimal; os demais consomem var(--cor-*).
 * ------------------------------------------------------------------------ */
for (const arquivo of ['css/interface.css', 'css/home.css']) {
  const css = ler(arquivo);
  if (!css) continue;

  const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const hexes = semComentarios.match(/#[0-9a-fA-F]{3,8}\b/g);

  if (hexes) {
    avisos.push(`${arquivo}: ${hexes.length} cor(es) em hexadecimal (${[...new Set(hexes)].slice(0, 4).join(', ')}). Prefira as variáveis de base.css.`);
  }
}

/* === Relatório ============================================================ */
if (avisos.length > 0) {
  console.log('\n⚠️  Avisos (não quebram o CI):\n');
  avisos.forEach((a) => console.log(`   · ${a}`));
}

if (erros.length > 0) {
  console.error('\n❌ Contratos violados:\n');
  erros.forEach((e) => console.error(`   · ${e}`));
  console.error('\nVeja docs/contratos.md antes de corrigir.');
  process.exit(1);
}

console.log('\n✅ Todos os contratos verificáveis estão em ordem.');
