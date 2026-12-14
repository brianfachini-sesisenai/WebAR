/* =============================================================================
 *  orbita.js — Controle de câmera orbital (Three.js OrbitControls + gestos)
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Adriel Soares
 *  BRANCH: feat/Modo-3D-e-controle-de-câmera-orbital
 *
 *  Encapsula o OrbitControls do Three.js com:
 *    - Rotação orbital suave (damping)
 *    - Zoom (roda do mouse e pinça com dois dedos)
 *    - Pan (botão direito ou arraste com dois dedos)
 *    - Limites verticais (impede atravessar o piso / virar de cabeça para baixo)
 *    - Limites de distância mínima e máxima calculados a partir do modelo
 *    - Enquadramento automático e reset animado (botão ou duplo clique)
 * ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class ControleOrbital {
  constructor(camera, domElement, opcoes = {}) {
    this.camera = camera;
    this.domElement = domElement;
    this.onMudanca = opcoes.onMudanca || null;

    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.85;
    this.controls.zoomSpeed = 0.95;
    this.controls.panSpeed = 0.75;
    this.controls.screenSpacePanning = true;

    // Limites verticais: mantém a câmera em ângulo confortável acima do piso
    this.controls.minPolarAngle = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.495;

    // Limites padrão de distância (reajustados dinamicamente ao enquadrar o modelo)
    this.controls.minDistance = 0.7;
    this.controls.maxDistance = 8.0;

    // Gestos nativos em telas sensíveis ao toque (celular / tablet)
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };

    this.posicaoInicial = new THREE.Vector3(2.2, 1.45, 2.5);
    this.alvoInicial = new THREE.Vector3(0, 0.55, 0);

    // Estado da transição suave de reset
    this._animacaoReset = null;
    this._ultimoToque = 0;

    this._aoMudar = () => {
      if (this.onMudanca) this.onMudanca();
    };

    this._aoIniciarInteracao = () => {
      // Interrompe reset animado caso o usuário assuma o controle
      this._animacaoReset = null;
      if (this.onMudanca) this.onMudanca();
    };

    this._aoDuploClique = () => {
      this.resetar(true);
    };

    this._aoToqueRapido = (event) => {
      if (event.touches.length !== 1) return;
      const agora = performance.now();
      if (agora - this._ultimoToque < 280) {
        event.preventDefault();
        this.resetar(true);
        this._ultimoToque = 0;
      } else {
        this._ultimoToque = agora;
      }
    };

    this.controls.addEventListener('change', this._aoMudar);
    this.controls.addEventListener('start', this._aoIniciarInteracao);
    this.domElement.addEventListener('dblclick', this._aoDuploClique);
    this.domElement.addEventListener('touchstart', this._aoToqueRapido, { passive: false });
  }

  /**
   * Calcula automaticamente distância, alvo e limites da câmera para enquadrar
   * o modelo 3D centralizado em perspectiva isométrica de 3/4.
   */
  enquadrarObjeto(objeto) {
    const caixa = new THREE.Box3().setFromObject(objeto);
    const esfera = new THREE.Sphere();
    caixa.getBoundingSphere(esfera);

    const raio = Math.max(esfera.radius, 0.35);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const distanciaBase = (raio / Math.sin(fovRad / 2)) * 1.18;

    const azimute = THREE.MathUtils.degToRad(38);
    const elevacao = THREE.MathUtils.degToRad(24);

    const alvo = esfera.center.clone();
    const posicao = new THREE.Vector3(
      alvo.x + distanciaBase * Math.cos(elevacao) * Math.sin(azimute),
      alvo.y + distanciaBase * Math.sin(elevacao),
      alvo.z + distanciaBase * Math.cos(elevacao) * Math.cos(azimute)
    );

    this.alvoInicial.copy(alvo);
    this.posicaoInicial.copy(posicao);

    this.controls.minDistance = Math.max(raio * 1.15, 0.55);
    this.controls.maxDistance = Math.max(raio * 6.5, 5.5);

    this.camera.near = Math.max(raio * 0.02, 0.02);
    this.camera.far = Math.max(raio * 40, 60);
    this.camera.updateProjectionMatrix();

    this.resetar(false);
  }

  /**
   * Restaura a câmera à posição inicial (com interpolação suave opcional).
   */
  resetar(animado = true) {
    if (!animado) {
      this._animacaoReset = null;
      this.camera.position.copy(this.posicaoInicial);
      this.controls.target.copy(this.alvoInicial);
      this.controls.update();
      if (this.onMudanca) this.onMudanca();
      return;
    }

    this._animacaoReset = {
      inicio: performance.now(),
      duracao: 420,
      posOrigem: this.camera.position.clone(),
      alvoOrigem: this.controls.target.clone()
    };

    if (this.onMudanca) this.onMudanca();
  }

  /**
   * Aproxima ou afasta a câmera mantendo o foco no centro do modelo.
   */
  aplicarZoom(fator) {
    this._animacaoReset = null;
    const deslocamento = this.camera.position.clone().sub(this.controls.target);
    const novaDistancia = THREE.MathUtils.clamp(
      deslocamento.length() * fator,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    deslocamento.setLength(novaDistancia);
    this.camera.position.copy(this.controls.target).add(deslocamento);
    this.controls.update();
    if (this.onMudanca) this.onMudanca();
  }

  aproximar() {
    this.aplicarZoom(0.8);
  }

  afastar() {
    this.aplicarZoom(1.25);
  }

  definirAutoRotacao(ativo) {
    this.controls.autoRotate = Boolean(ativo);
    this.controls.autoRotateSpeed = 1.8;
    if (this.onMudanca) this.onMudanca();
  }

  definirHabilitado(habilitado) {
    this.controls.enabled = Boolean(habilitado);
  }

  /**
   * Atualiza damping e eventual animação de reset.
   * Retorna `true` se a câmera ainda está em movimento (exige novo frame).
   */
  atualizar() {
    let ativo = false;

    if (this._animacaoReset) {
      const { inicio, duracao, posOrigem, alvoOrigem } = this._animacaoReset;
      const t = Math.min(1, (performance.now() - inicio) / duracao);
      // Ease-out cúbico
      const ease = 1 - Math.pow(1 - t, 3);

      this.camera.position.lerpVectors(posOrigem, this.posicaoInicial, ease);
      this.controls.target.lerpVectors(alvoOrigem, this.alvoInicial, ease);

      if (t >= 1) {
        this._animacaoReset = null;
      } else {
        ativo = true;
      }
    }

    const mudou = this.controls.update();
    return ativo || mudou || this.controls.autoRotate;
  }

  dispose() {
    this.controls.removeEventListener('change', this._aoMudar);
    this.controls.removeEventListener('start', this._aoIniciarInteracao);
    this.domElement.removeEventListener('dblclick', this._aoDuploClique);
    this.domElement.removeEventListener('touchstart', this._aoToqueRapido);
    this.controls.dispose();
  }
}
