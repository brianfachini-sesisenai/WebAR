/* =============================================================================
 *  app-ar.js — Orquestração da cena de Realidade Aumentada
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Brian Fachini
 *
 *  OBJETIVO
 *  Cuidar do que é específico da tela de AR: avisar quando o marcador aparece
 *  ou some, tratar erro de permissão de câmera e orientar o usuário. A cena em
 *  si fica em ar.html; a telemetria e o HUD são genéricos e servem às duas telas.
 *
 *  TAREFAS
 *    [ ] Verificar contexto seguro (window.isSecureContext). A câmera só abre em
 *        https:// ou localhost — abrir o arquivo direto do disco NÃO funciona.
 *        É a causa nº 1 de "a câmera não abre": mostrar #aviso-https nesse caso.
 *    [ ] Ouvir markerFound / markerLost na entidade #marcador e mostrar ou
 *        esconder a dica #dica-marcador
 *    [ ] Congelar a última leitura do HUD quando o marcador some, em vez de
 *        sumir com tudo da tela
 *    [ ] Tratar negação de permissão de câmera com mensagem clara e link para
 *        o modo 3D como alternativa
 *    [ ] Tela de ajuda inicial ("aponte a câmera para o marcador")
 *    [ ] Botão de captura de tela, para as evidências do README
 * ========================================================================== */

'use strict';

/* TODO (Brian): escrever a partir daqui. */
