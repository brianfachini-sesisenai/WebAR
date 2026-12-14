/* =============================================================================
 *  interface.js — HUD de monitoramento e painel de ficha técnica
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Augusto Pedroti Dantas
 *
 *  OBJETIVO
 *  Transformar os dados da telemetria em interface: os cards dos seis sensores,
 *  o selo de status geral, os minigráficos, o log de alarmes e o painel lateral
 *  com a ficha técnica da peça que o usuário tocar no modelo 3D.
 *
 *  TAREFAS
 *    [ ] Assinar a telemetria com Telemetria.assinar() e chamar Telemetria.iniciar()
 *    [ ] Montar os 6 cards de sensor dentro de #painel-sensores (uma vez só)
 *    [ ] Atualizar valor, unidade e cor de cada card a cada amostra
 *    [ ] Minigráfico por canal em <canvas>, usando canal.historico
 *    [ ] Selo de status geral em #selo-status
 *          parado → "MOTOR PARADO" · normal → "OPERAÇÃO NORMAL"
 *          atencao → "ATENÇÃO"      · critico → "CRÍTICO" (com a classe piscar)
 *    [ ] Painel #painel-ficha com nome, função, dados, manutenção e risco da peça
 *    [ ] Log de eventos em #log-eventos, com horário, registrando as TRANSIÇÕES
 *        de status (não repetir a mesma mensagem a cada amostra)
 *    [ ] Ligar os botões: #bt-motor, #bt-falha, #bt-explodir, #bt-reset,
 *        #bt-fechar-ficha
 *    [ ] Escrever css/interface.css
 *
 *  O QUE VOCÊ CONSOME (assinaturas completas em docs/contratos.md)
 *    Telemetria.assinar(cb)        → pacote com os 6 canais, a cada 500 ms
 *    Telemetria.iniciar()
 *    Telemetria.alternarMotor()    → liga/desliga
 *    Telemetria.alternarFalha()    → injeta/remove a falha de rolamento
 *    MOTOR.pecas[chave]            → ficha técnica da peça
 *    MOTOR.identificacao           → dados de placa
 *    Motor3D.alternarExplodida()   → vista explodida
 *    Motor3D.limparSelecao()
 *    evento 'peca:selecionada'     → e.detail.chave
 *    evento 'peca:limpa'
 *
 *  ⚠️ TRÊS REGRAS DE OURO
 *     1. Exiba canal.texto (já vem formatado em pt-BR, com vírgula decimal) e
 *        pinte conforme canal.status. Não recalcule o alarme aqui — a
 *        classificação já vem pronta da telemetria.
 *     2. Não escreva cor em hexadecimal: use as variáveis de css/base.css.
 *     3. Todo elemento de HUD que você criar deve nascer DENTRO de #hud. Na
 *        tela de AR a sessão roda em tela cheia imersiva e só o conteúdo desse
 *        contêiner aparece sobre a câmera — elemento criado fora dele some
 *        durante a AR, sem erro nenhum no console. Ver contratos.md, seção 6.
 * ========================================================================== */

'use strict';

/* TODO (Augusto): escrever a partir daqui.
 *
 * Esqueleto sugerido:
 *
 *   const Interface = (function () {
 *     function renderizarCards(pacote) { }
 *     function atualizarCards(pacote)  { }
 *     function desenharGrafico(canvas, historico, status) { }
 *     function atualizarSelo(pacote)   { }
 *     function abrirFicha(chave)       { }
 *     function fecharFicha()           { }
 *     function registrarEvento(texto, nivel) { }
 *     function ligarBotoes()           { }
 *
 *     return { iniciar: function () { } };
 *   })();
 *
 *   document.addEventListener('DOMContentLoaded', Interface.iniciar);
 */
