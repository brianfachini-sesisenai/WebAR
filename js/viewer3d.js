/* =============================================================================
 *  viewer3d.js — Visualizador 3D interativo com Three.js
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Adriel Soares
 *  BRANCH: feat/Modo-3D-e-controle-de-câmera-orbital
 *
 *  Gerencia cena, câmera de perspectiva, iluminação de estúdio, ambiente PBR,
 *  piso de referência, carregamento de modelos GLB e renderização sob demanda.
 * ========================================================================== */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ControleOrbital } from './orbita.js';
import { carregarModeloGLB, disposeObject } from './model-loader.js';

export class Viewer3D {
  constructor(container) {
    this.container = container;
    this.ativo = false;
    this.frameId = null;
    this.modeloAtual = null;
    this.wireframe = false;
    this.precisaRenderizar = false;
    this.framesInercia = 0;

    this._inicializarCena();
    this._observarRedimensionamento();
  }

  _inicializarCena() {
    const largura = Math.max(this.container.clientWidth, 1);
    const altura = Math.max(this.container.clientHeight, 1);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(42, largura / altura, 0.05, 80);
    this.camera.position.set(2.2, 1.45, 2.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(largura, altura);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    // Ambiente PBR procedural (reflexos realistas em peças metálicas sem texturas extras)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this._envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this._envRenderTarget.texture;
    pmrem.dispose();

    // Iluminação de estúdio (ambiente + principal com sombra + recorte traseiro)
    const luzHemisferica = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
    this.scene.add(luzHemisferica);

    const luzPrincipal = new THREE.DirectionalLight(0xffffff, 2.1);
    luzPrincipal.position.set(4.2, 6.5, 4.8);
    luzPrincipal.castShadow = true;
    luzPrincipal.shadow.mapSize.set(1024, 1024);
    luzPrincipal.shadow.camera.near = 0.5;
    luzPrincipal.shadow.camera.far = 22;
    const limiteSombra = 3.2;
    luzPrincipal.shadow.camera.left = -limiteSombra;
    luzPrincipal.shadow.camera.right = limiteSombra;
    luzPrincipal.shadow.camera.top = limiteSombra;
    luzPrincipal.shadow.camera.bottom = -limiteSombra;
    luzPrincipal.shadow.bias = -0.0005;
    this.scene.add(luzPrincipal);

    const luzRecorte = new THREE.DirectionalLight(0x7dd3fc, 0.85);
    luzRecorte.position.set(-4.5, 3.0, -3.8);
    this.scene.add(luzRecorte);

    // Piso de referência (grade industrial + plano receptor de sombra)
    this.grupoPiso = new THREE.Group();

    const grade = new THREE.GridHelper(8, 24, 0x38bdf8, 0x223042);
    grade.material.transparent = true;
    grade.material.opacity = 0.32;
    this.grupoPiso.add(grade);

    const planoSombra = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 48),
      new THREE.ShadowMaterial({ opacity: 0.34 })
    );
    planoSombra.rotation.x = -Math.PI / 2;
    planoSombra.position.y = -0.002;
    planoSombra.receiveShadow = true;
    this.grupoPiso.add(planoSombra);

    this.scene.add(this.grupoPiso);

    // Controles orbitais
    this.orbita = new ControleOrbital(this.camera, this.renderer.domElement, {
      onMudanca: () => this.solicitarRender()
    });
  }

  _observarRedimensionamento() {
    this._redimensionar = () => {
      if (!this.container || !this.renderer) return;
      const largura = Math.max(this.container.clientWidth, 1);
      const altura = Math.max(this.container.clientHeight, 1);
      this.camera.aspect = largura / altura;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(largura, altura);
      this.solicitarRender();
    };

    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(this._redimensionar);
      this._resizeObserver.observe(this.container);
    } else {
      window.addEventListener('resize', this._redimensionar);
    }
  }

  /**
   * Carrega e exibe um modelo GLB, liberando o anterior da GPU.
   */
  async carregarModelo(modeloConfig, onProgress) {
    const resultado = await carregarModeloGLB(modeloConfig, {
      tamanhoAlvo: modeloConfig.escala3D || 1.85,
      onProgress
    });

    if (this.modeloAtual) {
      this.scene.remove(this.modeloAtual);
      disposeObject(this.modeloAtual);
      this.modeloAtual = null;
    }

    this.modeloAtual = resultado.objeto;
    this.aplicarWireframe(this.wireframe);
    this.scene.add(this.modeloAtual);

    this.orbita.enquadrarObjeto(this.modeloAtual);
    this.solicitarRender();

    return resultado.metricas;
  }

  ativar() {
    if (this.ativo) return;
    this.ativo = true;
    this.orbita.definirHabilitado(true);
    this._redimensionar();
    this.solicitarRender();
  }

  pausar() {
    this.ativo = false;
    this.orbita.definirHabilitado(false);
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  /**
   * Agenda renderização sob demanda (evita uso contínuo de GPU quando a cena está parada).
   */
  solicitarRender() {
    if (!this.ativo) return;
    this.precisaRenderizar = true;
    this.framesInercia = Math.max(this.framesInercia, 36);

    if (this.frameId === null) {
      this._loop();
    }
  }

  _loop = () => {
    if (!this.ativo) {
      this.frameId = null;
      return;
    }

    const emMovimento = this.orbita.atualizar();
    this.renderer.render(this.scene, this.camera);

    if (emMovimento || this.precisaRenderizar || this.framesInercia > 0) {
      this.precisaRenderizar = false;
      if (this.framesInercia > 0) this.framesInercia -= 1;
      this.frameId = requestAnimationFrame(this._loop);
    } else {
      this.frameId = null;
    }
  };

  resetarCamera() {
    this.orbita.resetar(true);
    this.solicitarRender();
  }

  aproximar() {
    this.orbita.aproximar();
  }

  afastar() {
    this.orbita.afastar();
  }

  definirAutoRotacao(ativo) {
    this.orbita.definirAutoRotacao(ativo);
    if (ativo) this.solicitarRender();
  }

  definirPisoVisivel(visivel) {
    this.grupoPiso.visible = Boolean(visivel);
    this.solicitarRender();
  }

  aplicarWireframe(ativo) {
    this.wireframe = Boolean(ativo);
    if (!this.modeloAtual) return;

    this.modeloAtual.traverse((node) => {
      if (!node.isMesh || !node.material) return;
      const materiais = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of materiais) {
        if ('wireframe' in m) {
          m.wireframe = this.wireframe;
        }
      }
    });

    this.solicitarRender();
  }

  dispose() {
    this.pausar();

    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
    } else {
      window.removeEventListener('resize', this._redimensionar);
    }

    if (this.modeloAtual) {
      this.scene.remove(this.modeloAtual);
      disposeObject(this.modeloAtual);
      this.modeloAtual = null;
    }

    if (this._envRenderTarget) {
      this._envRenderTarget.dispose();
    }

    this.orbita.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
