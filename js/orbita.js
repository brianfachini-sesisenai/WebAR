/* =============================================================================
 *  orbita.js — Controle de câmera orbital do modo 3D
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Adriel Soares
 *
 *  OBJETIVO
 *  Componente A-Frame que faz a câmera girar em torno do motor: arrastar gira,
 *  roda do mouse aproxima, pinça de dois dedos aproxima no celular.
 *
 *  POR QUE ESCREVER À MÃO EM VEZ DE USAR BIBLIOTECA
 *  O A-Frame não traz controle orbital nativo, e um componente de terceiros
 *  seria mais uma dependência de CDN. São ~60 linhas de trigonometria: fica
 *  leve, sem dependência extra, e é código nosso.
 *
 *  COMO FUNCIONA — COORDENADAS ESFÉRICAS
 *  A posição da câmera é descrita por três números, em vez de x/y/z:
 *      raio     → distância até o alvo
 *      azimute  → ângulo horizontal (gira em volta)
 *      elevacao → ângulo vertical (sobe e desce)
 *  Conversão para cartesiano:
 *      x = alvo.x + raio · cos(elevacao) · sin(azimute)
 *      y = alvo.y + raio · sin(elevacao)
 *      z = alvo.z + raio · cos(elevacao) · cos(azimute)
 *  Depois é só mandar a câmera olhar para o alvo com object3D.lookAt().
 *  Use THREE.MathUtils.degToRad() para converter graus em radianos.
 *
 *  TAREFAS
 *    [ ] Registrar o componente com AFRAME.registerComponent('orbita-camera', …)
 *    [ ] schema: raio, raioMin, raioMax, azimute, elevacao, alvo, velocidade
 *    [ ] aplicarPosicao() — converter esférico → cartesiano e posicionar a câmera
 *    [ ] Arrastar com o mouse (mousedown / mousemove / mouseup)
 *    [ ] Zoom com a roda do mouse (wheel)
 *    [ ] Arrastar com 1 dedo e pinçar com 2 dedos (touchstart/move/end)
 *    [ ] Travar a elevação entre -80° e +80°, senão a cena vira de cabeça pra baixo
 *    [ ] Travar o raio entre 0,6 m e 4 m
 *    [ ] Método resetar(), para o botão "resetar câmera"
 *    [ ] Montar a página visualizador.html
 *
 *  COMO SERÁ USADO NA PÁGINA
 *    <a-entity camera
 *              orbita-camera="raio: 1.6; alvo: 0 0 0"
 *              look-controls="enabled: false"
 *              wasd-controls="enabled: false"></a-entity>
 *
 *  ⚠️ look-controls e wasd-controls PRECISAM estar desabilitados, senão disputam
 *     o controle da câmera com este componente e a cena treme.
 *  ⚠️ Chame e.preventDefault() no touchmove, senão a página rola junto enquanto
 *     a pessoa tenta girar o modelo.
 * ========================================================================== */

'use strict';

/* TODO (Adriel): escrever a partir daqui. */
