/* =============================================================================
 *  api/leituras.js — Endpoint de telemetria (função serverless na Vercel)
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Brian Fachini
 *
 *  OBJETIVO
 *  Entregar as leituras dos seis sensores em JSON, para o front consumir via
 *  Telemetria.conectarFonteExterna(). É a razão de o projeto ser publicado na
 *  Vercel e não no GitHub Pages: o Pages serve apenas arquivos estáticos e não
 *  executa código no servidor.
 *
 *  ROTA
 *    GET /api/leituras
 *
 *  Site e API ficam na mesma origem, então o front chama por caminho relativo
 *  — nada de URL absoluta no fetch, e nenhum CORS para configurar.
 *
 *  RESPOSTA (as 6 chaves são contrato — ver docs/contratos.md, seção 7)
 *    {
 *      "temperatura": 61.8,   // °C
 *      "vibracao":     2.14,  // mm/s RMS
 *      "rotacao":   1764,     // rpm
 *      "corrente":    28.7,   // A
 *      "tensao":     379,     // V
 *      "carga":       78,     // %
 *      "timestamp": "2026-12-14T13:05:22.000Z"   // opcional
 *    }
 *
 *  Em caso de falha da fonte, responder 503 com { "erro": "descrição" }.
 *  O front trata e segue com a última leitura válida.
 *
 *  TAREFAS
 *    [ ] Ler a fonte real (API do dispositivo, broker MQTT, banco, planilha…)
 *    [ ] Normalizar a resposta para as 6 chaves acima, sempre como números
 *    [ ] Tratar indisponibilidade da fonte com 503 e mensagem clara
 *    [ ] Apontar o Telemetria.conectarFonteExterna() para cá no front
 *    [ ] Testar localmente com `vercel dev` antes de publicar
 *
 *  ⚠️ CREDENCIAIS NUNCA NO CÓDIGO. Se a fonte exigir token ou senha, cadastre
 *     em Environment Variables no painel da Vercel e leia com process.env.
 *     Este repositório é público — chave commitada fica exposta no histórico
 *     mesmo depois de removida.
 *
 *  ⚠️ SÓ MANTENHA ESTE ENDPOINT SE HOUVER FONTE DE DADOS REAL. Sem um sensor
 *     ou broker de verdade por trás, uma API devolvendo número aleatório só
 *     acrescenta um ponto de falha: a simulação do telemetria.js já faz isso,
 *     melhor e sem depender de rede.
 * ========================================================================== */

/* CommonJS (module.exports) de propósito: é o que a Vercel executa sem nenhuma
 * configuração extra. Para ESM (export default) o arquivo teria de se chamar
 * .mjs, ou o projeto precisaria de package.json com "type": "module". */
module.exports = async function handler(request, response) {
  // TODO (Brian): escrever a partir daqui.
  //
  // Esqueleto:
  //   try {
  //     const dados = await lerFonteReal();
  //     response.status(200).json({
  //       temperatura: dados.temp,
  //       vibracao:    dados.vib,
  //       rotacao:     dados.rpm,
  //       corrente:    dados.amp,
  //       tensao:      dados.volt,
  //       carga:       dados.load,
  //       timestamp:   new Date().toISOString()
  //     });
  //   } catch (e) {
  //     response.status(503).json({ erro: 'fonte de dados indisponível' });
  //   }

  response.status(501).json({ erro: 'endpoint ainda não implementado' });
};
