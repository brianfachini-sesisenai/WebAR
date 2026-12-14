/* =============================================================================
 *  app-ar.js — Orquestração da cena de Realidade Aumentada
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Brian Fachini
 *
 *  O QUE FAZ
 *  Cuida do que é específico da tela de AR: avisar quando o marcador aparece
 *  ou some, detectar página fora de HTTPS, tratar negação de câmera e congelar
 *  o HUD quando o rastreamento se perde. A cena fica em ar.html; a telemetria
 *  e o HUD são genéricos e servem às duas telas.
 *
 *  DISPOSITIVO: tablet Android (Chrome), com o marcador Hiro exibido na tela
 *  de outro aparelho. Ver docs/divisao-de-tarefas.md, seção 8.
 * ========================================================================== */

'use strict';

const AppAR = (function () {

  let marcadorVisivel = false;

  /** Atalho curto para buscar elemento por id. */
  function $(id) { return document.getElementById(id); }

  /* ---------------------------------------------------------------------
   * A API getUserMedia só libera a câmera em contexto seguro: https:// ou
   * localhost. Abrir o arquivo direto do disco (file://) nunca funciona.
   *
   * Esta é a causa número um de "a câmera não abre" — e o navegador não
   * explica o motivo, só nega. Por isso o aviso é explícito.
   * ------------------------------------------------------------------- */
  function verificarAmbienteSeguro() {
    const seguro = window.isSecureContext ||
                   location.hostname === 'localhost' ||
                   location.hostname === '127.0.0.1';

    if (!seguro) {
      const aviso = $('aviso-https');
      if (aviso) aviso.classList.remove('oculto');
      console.warn('[app-ar] página fora de HTTPS: a câmera não será liberada.');
    }

    return seguro;
  }

  /* ---------------------------------------------------------------------
   * Eventos do AR.js disparados na entidade <a-marker>.
   *
   * Quando o marcador some, NÃO escondemos o HUD: congelamos a última
   * leitura na tela. Num tablet na mão, o marcador sai de quadro o tempo
   * todo, e um painel que pisca a cada movimento é inútil para leitura.
   * ------------------------------------------------------------------- */
  function monitorarMarcador() {
    const marcador = $('marcador');
    if (!marcador) return;

    marcador.addEventListener('markerFound', function () {
      marcadorVisivel = true;
      document.body.classList.add('marcador-ativo');

      const dica = $('dica-marcador');
      if (dica) dica.classList.add('oculto');
    });

    marcador.addEventListener('markerLost', function () {
      marcadorVisivel = false;
      document.body.classList.remove('marcador-ativo');

      // A dica volta, mas os cards de telemetria permanecem como estavam.
      const dica = $('dica-marcador');
      if (dica) dica.classList.remove('oculto');
    });
  }

  /* ---------------------------------------------------------------------
   * Erro ao inicializar a câmera: permissão negada, câmera ocupada por
   * outro aplicativo, ou aparelho sem câmera.
   * ------------------------------------------------------------------- */
  function tratarErroCamera() {
    const cena = document.querySelector('a-scene');
    if (!cena) return;

    function mostrarAviso(evento) {
      console.warn('[app-ar] falha ao iniciar a câmera:', evento && evento.type);
      const aviso = $('aviso-camera');
      if (aviso) aviso.classList.remove('oculto');
    }

    // O AR.js emite nomes diferentes conforme a versão e o motivo da falha.
    cena.addEventListener('camera-error', mostrarAviso);
    cena.addEventListener('camera-init-failed', mostrarAviso);

    // Rede de segurança: se em 8 segundos nenhum vídeo tiver aparecido na
    // página, provavelmente a permissão foi negada sem disparar evento.
    setTimeout(function () {
      if (!document.querySelector('video')) mostrarAviso({ type: 'timeout' });
    }, 8000);
  }

  /* ---------------------------------------------------------------------
   * Captura da tela da cena, para as evidências do README.
   * O componente screenshot é nativo do A-Frame.
   * ------------------------------------------------------------------- */
  function capturarTela() {
    const cena = document.querySelector('a-scene');
    if (cena && cena.components && cena.components.screenshot) {
      cena.components.screenshot.capture('perspective');
    } else {
      console.warn('[app-ar] componente de captura indisponível nesta cena.');
    }
  }

  return {
    iniciar: function () {
      verificarAmbienteSeguro();
      monitorarMarcador();
      tratarErroCamera();
    },

    /** true enquanto o marcador estiver sendo rastreado. */
    marcadorVisivel: function () { return marcadorVisivel; },

    capturarTela: capturarTela
  };
})();

document.addEventListener('DOMContentLoaded', function () {
  AppAR.iniciar();
});
