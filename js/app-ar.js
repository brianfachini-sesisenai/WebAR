/* =============================================================================
 *  app-ar.js — Orquestração da cena de Realidade Aumentada
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Brian Fachini
 *
 *  OBJETIVO
 *  Cuidar do que é específico da tela de AR: detectar o marcador, orientar o
 *  usuário e tratar as falhas. A cena fica em ar.html; a telemetria e o HUD
 *  são genéricos e servem às duas telas.
 *
 *  DISPOSITIVO: tablet Android (Chrome).
 *  ABORDAGEM: AR.js com marcador Hiro exibido na tela de outro aparelho —
 *  não há impressora, e esta é a única opção que funciona em qualquer tablet.
 *  Ver docs/divisao-de-tarefas.md, seção 8.
 *
 *  TAREFAS
 *    [ ] Verificar contexto seguro (window.isSecureContext). A câmera só abre
 *        em https:// ou localhost; abrir o arquivo direto do disco NÃO
 *        funciona. É a causa nº 1 de "a câmera não abre" — mostrar #aviso-https
 *    [ ] Ouvir markerFound / markerLost na entidade #marcador, escondendo e
 *        mostrando a dica #dica-marcador
 *    [ ] Congelar a última leitura do HUD quando o marcador se perder, em vez
 *        de sumir com tudo da tela
 *    [ ] Tratar negação de permissão de câmera com mensagem clara e link para
 *        o modo 3D (visualizador.html)
 *    [ ] Botão de captura de tela, para as evidências do README
 *
 *  UPGRADE OPCIONAL (só depois da entrega fechada)
 *    AR sem marcador via WebXR, que exige ARCore no aparelho. A detecção é:
 *      navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')
 *    Se um dia entrar, a sessão roda em tela cheia imersiva e o HUD precisa
 *    ser declarado como DOM overlay — é por isso que todo o HUD já vive
 *    dentro de #hud. Ver docs/contratos.md, seção 6.
 * ========================================================================== */

'use strict';

/* TODO (Brian): escrever a partir daqui. */
