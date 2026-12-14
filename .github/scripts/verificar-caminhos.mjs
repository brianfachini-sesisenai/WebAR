/* =============================================================================
 *  verificar-caminhos.mjs — Checagem de arquivos referenciados que não existem
 * -----------------------------------------------------------------------------
 *  Percorre os arquivos .html do projeto, coleta todo src="..." e href="..."
 *  que aponte para um arquivo local e confere se ele realmente existe.
 *
 *  POR QUE ISSO EXISTE
 *  Um caminho errado em <script src> ou <link href> não gera erro visível: a
 *  página simplesmente abre sem estilo, ou o JavaScript não roda e o HUD some.
 *  No navegador isso aparece como "não funciona", sem pista nenhuma. Aqui,
 *  aparece como uma linha dizendo exatamente qual arquivo falta.
 *
 *  Uso:  node .github/scripts/verificar-caminhos.mjs
 *  Sai com código 1 se encontrar qualquer referência quebrada.
 * ========================================================================== */

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

/* Protocolos e âncoras que não são arquivo local — devem ser ignorados. */
const EXTERNO = /^(https?:|\/\/|#|mailto:|tel:|data:|javascript:)/i;

/* Captura o valor de src="..." e href="..." em qualquer tag. */
const ATRIBUTO = /\b(?:src|href)\s*=\s*"([^"]+)"/gi;

const problemas = [];
let referenciasConferidas = 0;

/** Lista os .html da raiz do projeto. */
function listarHtml() {
  return readdirSync('.').filter((nome) => nome.endsWith('.html'));
}

for (const arquivo of listarHtml()) {
  // Remove os comentários HTML antes de procurar referências. Caminho dentro
  // de comentário é código desligado — por exemplo um <a-asset-item> que só
  // será usado quando o arquivo existir. Acusar isso seria falso positivo.
  const conteudo = readFileSync(arquivo, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const base = dirname(arquivo);

  for (const [, valorBruto] of conteudo.matchAll(ATRIBUTO)) {
    const valor = valorBruto.trim();

    if (!valor || EXTERNO.test(valor)) continue;

    // Remove query string e âncora: "css/base.css?v=2#topo" → "css/base.css"
    const caminho = valor.split(/[?#]/)[0];
    if (!caminho) continue;

    // Caminho absoluto do site ("/api/leituras") é resolvido pelo servidor,
    // não pelo sistema de arquivos — não dá para conferir aqui.
    if (caminho.startsWith('/')) continue;

    referenciasConferidas++;

    if (!existsSync(normalize(join(base, caminho)))) {
      problemas.push({ arquivo, caminho });
    }
  }
}

console.log(`Referências locais conferidas: ${referenciasConferidas}`);

if (problemas.length > 0) {
  console.error(`\n❌ ${problemas.length} referência(s) apontando para arquivo inexistente:\n`);
  for (const { arquivo, caminho } of problemas) {
    console.error(`   ${arquivo}  →  ${caminho}`);
  }
  console.error('\nCorrija o caminho ou adicione o arquivo que falta.');
  process.exit(1);
}

console.log('✅ Nenhuma referência quebrada.');
