/* =============================================================================
 *  ar-viewer.js — Módulo de Realidade Aumentada (WebAR) com AR.js + Three.js
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Adriel Soares
 *  BRANCH: feat/Modo-3D-e-controle-de-câmera-orbital
 *
 *  Responsabilidades:
 *    - Validar HTTPS / suporte à câmera antes de iniciar
 *    - Inicializar câmera traseira via AR.js (ArToolkitSource)
 *    - Calibrar e rastrear o marcador físico Hiro (markers/patt.hiro)
 *    - Ancorar o modelo GLB ao marcador com suavização de pose (ArSmoothedControls)
 *    - Atualizar perspectiva pela movimentação física do dispositivo (sem OrbitControls)
 *    - Reportar ganho/perda de rastreamento e erros claros ao usuário
 *    - Encerrar completamente a sessão de câmera e liberar recursos ao sair do AR
 * ========================================================================== */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { carregarModeloGLB, disposeObject } from './model-loader.js';

const CAMERA_PARA_URL = 'markers/camera_para.dat';
const HIRO_PATTERN_URL = 'markers/patt.hiro';

let moduloArThreex = null;

/**
 * Carrega o módulo ESM do AR.js sob demanda (não impacta o carregamento do Modo 3D).
 */
async function carregarBibliotecaAR() {
  if (!moduloArThreex) {
    moduloArThreex = await import('ar-threex');
  }
  return moduloArThreex;
}

/**
 * Traduz erros nativos de câmera/WebAR em mensagens claras em português.
 */
function traduzirErroCamera(erro) {
  const nome = erro?.name || '';
  const msg = String(erro?.message || erro || '');

  if (nome === 'NotAllowedError' || nome === 'PermissionDeniedError') {
    return {
      titulo: 'Permissão de câmera negada',
      mensagem:
        'O navegador bloqueou o acesso à câmera. Libere a permissão nas configurações do site e tente novamente.'
    };
  }

  if (nome === 'NotFoundError' || nome === 'DevicesNotFoundError' || nome === 'OverconstrainedError') {
    return {
      titulo: 'Câmera indisponível',
      mensagem:
        'Nenhuma câmera compatível foi encontrada neste dispositivo. Você pode continuar explorando o modelo no Modo 3D.'
    };
  }

  if (nome === 'NotReadableError' || nome === 'TrackStartError') {
    return {
      titulo: 'Câmera em uso por outro aplicativo',
      mensagem:
        'Feche outros aplicativos ou abas que estejam usando a câmera e tente novamente.'
    };
  }

  if (msg.includes('HTTPS')) {
    return {
      titulo: 'Conexão segura (HTTPS) necessária',
      mensagem: msg
    };
  }

  return {
    titulo: 'Falha ao inicializar o WebAR',
    mensagem:
      msg ||
      'Não foi possível iniciar o rastreamento de Realidade Aumentada neste navegador. Utilize o Modo 3D como alternativa.'
  };
}

export class ARViewer {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onStatusRastreamento = callbacks.onStatusRastreamento || null;
    this.onProgresso = callbacks.onProgresso || null;

    this.ativo = false;
    this.iniciando = false;
    this.frameId = null;
    this.escalaUsuario = 1.0;
    this.marcadorVisivel = false;

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this._envRenderTarget = null;

    this.arToolkitSource = null;
    this.arToolkitContext = null;
    this.arMarkerControls = null;
    this.smoothedControls = null;
    this.markerRoot = null;
    this.smoothedRoot = null;
    this.ancoraModelo = null;
    this.modeloAtual = null;
    this.videoElemento = null;
    this._resizeObserver = null;
  }

  /**
   * Valida contexto seguro e disponibilidade das APIs de mídia do navegador.
   */
  _validarRequisitos() {
    if (!window.isSecureContext) {
      throw new Error(
        'O acesso à câmera exige conexão HTTPS (como GitHub Pages ou Vercel) ou localhost.'
      );
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error(
        'Este navegador não oferece suporte à API de câmera (getUserMedia).'
      );
    }
  }

  /**
   * Inicializa a sessão de câmera, o rastreamento Hiro e posiciona o modelo GLB.
   */
  async iniciar(modeloConfig) {
    if (this.iniciando) return;
    this.iniciando = true;

    try {
      this.parar();
      this._validarRequisitos();

      if (this.onProgresso) this.onProgresso('Carregando motor WebAR...', 15);
      const {
        ArToolkitSource,
        ArToolkitContext,
        ArMarkerControls,
        ArSmoothedControls
      } = await carregarBibliotecaAR();

      // 1. Cena, câmera controlada pelo AR.js (sem OrbitControls) e renderizador transparente
      this.scene = new THREE.Scene();
      this.camera = new THREE.Camera();
      this.scene.add(this.camera);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      // Ambiente PBR + iluminação direcional para leitura clara dos detalhes no mundo real
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this._envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this._envRenderTarget.texture;
      pmrem.dispose();

      const luzAmbiente = new THREE.HemisphereLight(0xffffff, 0x334155, 0.95);
      this.scene.add(luzAmbiente);

      const luzDirecional = new THREE.DirectionalLight(0xffffff, 1.9);
      luzDirecional.position.set(2.5, 4.5, 3.0);
      this.scene.add(luzDirecional);

      const luzPreenchimento = new THREE.DirectionalLight(0xbae6fd, 0.7);
      luzPreenchimento.position.set(-3.0, 2.0, -2.5);
      this.scene.add(luzPreenchimento);

      // 2. Carrega o modelo GLB em paralelo ou antes de exibir a câmera
      if (this.onProgresso) this.onProgresso('Preparando modelo 3D para AR...', 35);
      const { objeto: modeloNormalizado } = await carregarModeloGLB(modeloConfig, {
        tamanhoAlvo: modeloConfig.escalaAR || 1.05,
        onProgress: (pct) => {
          if (this.onProgresso) {
            this.onProgresso('Carregando modelo GLB...', Math.round(35 + pct * 0.25));
          }
        }
      });

      // 3. Solicita acesso à câmera via AR.js
      if (this.onProgresso) this.onProgresso('Solicitando permissão da câmera...', 65);
      this.arToolkitSource = new ArToolkitSource({
        sourceType: 'webcam',
        sourceWidth: 640,
        sourceHeight: 480,
        displayWidth: this.container.clientWidth || window.innerWidth,
        displayHeight: this.container.clientHeight || window.innerHeight
      });

      await new Promise((resolve, reject) => {
        this.arToolkitSource.init(
          () => resolve(),
          (erro) => reject(erro)
        );
      });

      this.videoElemento = this.arToolkitSource.domElement;
      if (this.videoElemento) {
        this.videoElemento.setAttribute('playsinline', '');
        this.videoElemento.setAttribute('muted', '');
        this.videoElemento.muted = true;
        // Move o vídeo para dentro do container dedicado (#ar-stage) e garante reprodução contínua
        this.container.appendChild(this.videoElemento);
        if (typeof this.videoElemento.play === 'function') {
          this.videoElemento.play().catch(() => {});
        }
      }

      this.container.appendChild(this.renderer.domElement);

      // 4. Inicializa o contexto de rastreamento ARToolKit (calibração de câmera)
      if (this.onProgresso) this.onProgresso('Calibrando rastreamento de marcador...', 85);
      this.arToolkitContext = new ArToolkitContext({
        cameraParametersUrl: CAMERA_PARA_URL,
        detectionMode: 'mono',
        maxDetectionRate: 60,
        canvasWidth: 640,
        canvasHeight: 480
      });

      await new Promise((resolve) => {
        this.arToolkitContext.init(() => {
          this.camera.projectionMatrix.copy(
            this.arToolkitContext.getProjectionMatrix()
          );
          resolve();
        });
      });

      // 5. Configura a entidade do marcador Hiro + suavização de pose
      this.markerRoot = new THREE.Group();
      this.markerRoot.visible = false;
      this.scene.add(this.markerRoot);

      this.arMarkerControls = new ArMarkerControls(
        this.arToolkitContext,
        this.markerRoot,
        {
          type: 'pattern',
          patternUrl: HIRO_PATTERN_URL,
          changeMatrixMode: 'modelViewMatrix'
        }
      );

      this.smoothedRoot = new THREE.Group();
      this.smoothedRoot.visible = false;
      this.scene.add(this.smoothedRoot);

      this.smoothedControls = new ArSmoothedControls(this.smoothedRoot, {
        lerpPosition: 0.45,
        lerpQuaternion: 0.35,
        lerpScale: 0.5,
        minVisibleDelay: 0.0,
        minUnvisibleDelay: 0.35
      });

      // Âncora do modelo centralizada sobre o marcador (base apoiada em y = 0)
      this.ancoraModelo = new THREE.Group();
      this.ancoraModelo.scale.setScalar(this.escalaUsuario);
      this.modeloAtual = modeloNormalizado;
      this.ancoraModelo.add(this.modeloAtual);
      this.smoothedRoot.add(this.ancoraModelo);

      // Ajusta proporção do vídeo e do canvas de sobreposição
      this._observarRedimensionamento();
      this._ajustarDimensoes();

      // Reajusta quando os metadados do vídeo chegarem
      if (this.videoElemento) {
        this.videoElemento.addEventListener('loadedmetadata', this._ajustarDimensoes, {
          once: true
        });
      }

      this.ativo = true;
      this.marcadorVisivel = false;
      if (this.onStatusRastreamento) this.onStatusRastreamento(false);
      if (this.onProgresso) this.onProgresso('Câmera pronta!', 100);

      this._loop();
    } catch (erro) {
      this.parar();
      const traduzido = traduzirErroCamera(erro);
      const err = new Error(traduzido.mensagem);
      err.titulo = traduzido.titulo;
      throw err;
    } finally {
      this.iniciando = false;
    }
  }

  /**
   * Troca o modelo 3D ancorado ao marcador sem precisar reiniciar a câmera.
   */
  async trocarModelo(modeloConfig, onProgress) {
    if (!this.ativo || !this.ancoraModelo) return;

    const { objeto: novoModelo } = await carregarModeloGLB(modeloConfig, {
      tamanhoAlvo: modeloConfig.escalaAR || 1.05,
      onProgress
    });

    if (this.modeloAtual) {
      this.ancoraModelo.remove(this.modeloAtual);
      disposeObject(this.modeloAtual);
    }

    this.modeloAtual = novoModelo;
    this.ancoraModelo.add(this.modeloAtual);
  }

  /**
   * Ajusta a escala visual do modelo sobre o marcador físico.
   */
  definirEscala(valor) {
    this.escalaUsuario = THREE.MathUtils.clamp(Number(valor) || 1.0, 0.3, 3.0);
    if (this.ancoraModelo) {
      this.ancoraModelo.scale.setScalar(this.escalaUsuario);
    }
  }

  _observarRedimensionamento() {
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this._ajustarDimensoes());
      this._resizeObserver.observe(this.container);
    } else {
      window.addEventListener('resize', this._ajustarDimensoes);
    }
  }

  /**
   * Mantém vídeo e canvas WebGL com exatamente o mesmo tamanho e proporção
   * centralizados no viewport, preservando o alinhamento óptico do marcador.
   */
  _ajustarDimensoes = () => {
    if (!this.container || !this.renderer) return;

    const boxW = Math.max(this.container.clientWidth, 1);
    const boxH = Math.max(this.container.clientHeight, 1);

    const videoW = this.videoElemento?.videoWidth || 640;
    const videoH = this.videoElemento?.videoHeight || 480;
    const videoAspect = videoW / videoH;
    const boxAspect = boxW / boxH;

    let renderW;
    let renderH;
    if (boxAspect > videoAspect) {
      renderW = boxW;
      renderH = boxW / videoAspect;
    } else {
      renderH = boxH;
      renderW = boxH * videoAspect;
    }

    if (this.videoElemento) {
      this.videoElemento.style.width = `${renderW}px`;
      this.videoElemento.style.height = `${renderH}px`;
    }

    this.renderer.setSize(Math.round(renderW), Math.round(renderH), false);
    this.renderer.domElement.style.width = `${renderW}px`;
    this.renderer.domElement.style.height = `${renderH}px`;
  };

  _loop = () => {
    if (!this.ativo) {
      this.frameId = null;
      return;
    }

    if (
      this.arToolkitSource &&
      this.arToolkitSource.ready &&
      this.arToolkitContext
    ) {
      this.arToolkitContext.update(this.arToolkitSource.domElement);

      if (this.smoothedControls && this.markerRoot) {
        this.smoothedControls.update(this.markerRoot);
      }

      const visivelAgora = Boolean(this.smoothedRoot?.visible);
      if (visivelAgora !== this.marcadorVisivel) {
        this.marcadorVisivel = visivelAgora;
        if (this.onStatusRastreamento) {
          this.onStatusRastreamento(visivelAgora);
        }
      }
    }

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }

    this.frameId = requestAnimationFrame(this._loop);
  };

  /**
   * Encerra a sessão AR, interrompe TODAS as trilhas da câmera e libera WebGL.
   */
  parar() {
    this.ativo = false;
    this.marcadorVisivel = false;

    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }

    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    } else {
      window.removeEventListener('resize', this._ajustarDimensoes);
    }

    // Interrompe todas as trilhas de mídia da câmera (libera LED / hardware)
    const videos = new Set();
    if (this.videoElemento) videos.add(this.videoElemento);
    if (this.arToolkitSource?.domElement) videos.add(this.arToolkitSource.domElement);
    this.container?.querySelectorAll('video').forEach((v) => videos.add(v));

    for (const video of videos) {
      const stream = video.srcObject;
      if (stream && typeof stream.getTracks === 'function') {
        for (const track of stream.getTracks()) {
          track.stop();
        }
      }
      video.srcObject = null;
      if (video.parentNode) {
        video.parentNode.removeChild(video);
      }
    }
    this.videoElemento = null;

    if (this.modeloAtual) {
      if (this.ancoraModelo) this.ancoraModelo.remove(this.modeloAtual);
      disposeObject(this.modeloAtual);
      this.modeloAtual = null;
    }

    if (this._envRenderTarget) {
      this._envRenderTarget.dispose();
      this._envRenderTarget = null;
    }

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement?.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
      this.renderer = null;
    }

    // Remove eventuais elementos residuais no palco AR
    if (this.container) {
      this.container.innerHTML = '';
    }

    this.arMarkerControls = null;
    this.smoothedControls = null;
    this.arToolkitContext = null;
    this.arToolkitSource = null;
    this.markerRoot = null;
    this.smoothedRoot = null;
    this.ancoraModelo = null;
    this.scene = null;
    this.camera = null;
  }
}
