/* =============================================================================
 *  model-loader.js — Catálogo, carregamento e otimização de modelos GLB
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Adriel Soares
 *  BRANCH: feat/Modo-3D-e-controle-de-câmera-orbital
 *
 *  Carrega arquivos GLB com GLTFLoader, corrige normais ausentes (comuns em
 *  conversões CAD -> STL -> GLB), centraliza e normaliza a escala do conjunto
 *  para uso tanto no visualizador 3D quanto sobre o marcador WebAR.
 * ========================================================================== */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Catálogo de modelos GLB disponíveis no repositório.
 * Novos modelos convertidos para GLB podem ser adicionados aqui.
 */
export const CATALOGO_MODELOS = [
  {
    id: 'motor-iec-132s',
    nome: 'Motor Industrial IEC 132S',
    tag: 'IEC 132S',
    arquivo: '3D/ImageToStl.com_132S_LEFT.glb',
    descricao:
      'Motor de indução trifásico industrial convertido de CAD para malha GLB, com carcaça aletada, caixa de ligação e eixo de acionamento.',
    escala3D: 1.85,
    escalaAR: 1.05,
    // O arquivo veio de CAD, que trabalha com Z para cima; o glTF usa Y.
    // Sem esta correção o motor aparece apoiado na tampa, em vez de deitado
    // sobre os pés. Valor em radianos, como espera Object3D.rotation.set().
    rotacaoInicial: { x: -Math.PI / 2, y: 0, z: 0 }
  }
];

const loader = new GLTFLoader();
const cacheBuffers = new Map();

/**
 * Libera geometrias, materiais e texturas de um Object3D para evitar
 * vazamento de memória WebGL ao trocar modelos ou encerrar modos.
 */
export function disposeObject(root) {
  if (!root) return;

  root.traverse((node) => {
    if (!node.isMesh) return;

    if (node.geometry) {
      node.geometry.dispose();
    }

    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of materials) {
      if (!mat) continue;
      for (const value of Object.values(mat)) {
        if (value && typeof value === 'object' && value.isTexture) {
          value.dispose();
        }
      }
      mat.dispose();
    }
  });
}

/**
 * Calcula estatísticas geométricas (triângulos, malhas e dimensões originais).
 */
function extrairMetricas(root) {
  let triangulos = 0;
  let malhas = 0;

  root.traverse((node) => {
    if (!node.isMesh || !node.geometry) return;
    malhas += 1;
    const geom = node.geometry;
    if (geom.index) {
      triangulos += Math.round(geom.index.count / 3);
    } else if (geom.attributes.position) {
      triangulos += Math.round(geom.attributes.position.count / 3);
    }
  });

  const caixa = new THREE.Box3().setFromObject(root);
  const tamanho = new THREE.Vector3();
  caixa.getSize(tamanho);

  return { triangulos, malhas, tamanhoOriginal: tamanho };
}

/**
 * Trata geometrias e materiais de modelos convertidos de CAD/STL:
 * - Gera normais de vértice caso o GLB tenha apenas atributo POSITION
 * - Aplica acabamento metálico industrial realista em materiais sem textura
 *   e com roughness=1 / metalness=0 (padrão de conversores automáticos)
 */
function prepararMateriaisEGeometria(root) {
  const paletaPecas = [
    { color: 0x3b6e8c, metalness: 0.58, roughness: 0.36 }, // Carcaça industrial azul-aço
    { color: 0x2a4f66, metalness: 0.52, roughness: 0.42 }, // Componentes secundários
    { color: 0x94a3b8, metalness: 0.78, roughness: 0.28 }  // Eixo / partes usinadas
  ];

  let indiceMalha = 0;

  root.traverse((node) => {
    if (!node.isMesh) return;

    const geom = node.geometry;
    if (geom && !geom.attributes.normal) {
      geom.computeVertexNormals();
    }

    node.castShadow = true;
    node.receiveShadow = true;

    const matOriginal = node.material;
    const ehMaterialPadraoFosco =
      matOriginal &&
      !Array.isArray(matOriginal) &&
      !matOriginal.map &&
      matOriginal.metalness === 0 &&
      matOriginal.roughness >= 0.95;

    if (ehMaterialPadraoFosco) {
      const preset = paletaPecas[indiceMalha % paletaPecas.length];
      const novoMaterial = new THREE.MeshStandardMaterial({
        color: preset.color,
        metalness: preset.metalness,
        roughness: preset.roughness,
        side: THREE.DoubleSide
      });
      matOriginal.dispose();
      node.material = novoMaterial;
    } else if (matOriginal) {
      const lista = Array.isArray(matOriginal) ? matOriginal : [matOriginal];
      for (const m of lista) {
        if (m.isMeshStandardMaterial) {
          m.envMapIntensity = 1.1;
        }
      }
    }

    indiceMalha += 1;
  });
}

/**
 * Centraliza o modelo no eixo XZ e apoia sua base em y = 0, escalando
 * proporcionalmente para que a maior dimensão corresponda a `tamanhoAlvo`.
 */
function centralizarENormalizar(modeloBruto, tamanhoAlvo, rotacaoInicial) {
  const pivot = new THREE.Group();
  pivot.name = 'modelo-industrial-root';

  if (rotacaoInicial) {
    modeloBruto.rotation.set(
      rotacaoInicial.x || 0,
      rotacaoInicial.y || 0,
      rotacaoInicial.z || 0
    );
  }

  modeloBruto.updateMatrixWorld(true);

  const caixa = new THREE.Box3().setFromObject(modeloBruto);
  const tamanho = new THREE.Vector3();
  const centro = new THREE.Vector3();
  caixa.getSize(tamanho);
  caixa.getCenter(centro);

  const maiorDimensao = Math.max(tamanho.x, tamanho.y, tamanho.z) || 1;
  const fatorEscala = tamanhoAlvo / maiorDimensao;

  modeloBruto.scale.multiplyScalar(fatorEscala);
  modeloBruto.updateMatrixWorld(true);

  const caixaEscalada = new THREE.Box3().setFromObject(modeloBruto);
  const centroEscalado = new THREE.Vector3();
  caixaEscalada.getCenter(centroEscalado);

  modeloBruto.position.x -= centroEscalado.x;
  modeloBruto.position.z -= centroEscalado.z;
  modeloBruto.position.y -= caixaEscalada.min.y;

  pivot.add(modeloBruto);
  pivot.updateMatrixWorld(true);

  return pivot;
}

/**
 * Baixa o arquivo GLB em ArrayBuffer (com cache em memória e relatório de progresso).
 */
async function obterBufferGLB(url, onProgress) {
  if (cacheBuffers.has(url)) {
    if (onProgress) onProgress(100);
    return cacheBuffers.get(url);
  }

  const resposta = await fetch(url);
  if (!resposta.ok) {
    throw new Error(`Falha ao baixar o arquivo "${url}" (HTTP ${resposta.status}).`);
  }

  const totalBytes = Number(resposta.headers.get('content-length')) || 0;

  if (!resposta.body || !totalBytes) {
    const buffer = await resposta.arrayBuffer();
    cacheBuffers.set(url, buffer);
    if (onProgress) onProgress(100);
    return buffer;
  }

  const leitor = resposta.body.getReader();
  const partes = [];
  let recebidos = 0;

  while (true) {
    const { done, value } = await leitor.read();
    if (done) break;
    partes.push(value);
    recebidos += value.byteLength;
    if (onProgress) {
      const pct = Math.min(95, Math.round((recebidos / totalBytes) * 100));
      onProgress(pct);
    }
  }

  const combinado = new Uint8Array(recebidos);
  let offset = 0;
  for (const parte of partes) {
    combinado.set(parte, offset);
    offset += parte.byteLength;
  }

  const buffer = combinado.buffer;
  cacheBuffers.set(url, buffer);
  if (onProgress) onProgress(100);
  return buffer;
}

/**
 * Carrega um modelo do catálogo e retorna uma instância pronta e independente
 * para ser inserida na cena 3D ou na âncora do marcador AR.
 */
export async function carregarModeloGLB(modeloConfig, opcoes = {}) {
  const { tamanhoAlvo = modeloConfig.escala3D || 1.8, onProgress } = opcoes;

  const buffer = await obterBufferGLB(modeloConfig.arquivo, onProgress);

  // slice(0) evita transferir/invalidar o buffer mantido em cache
  const gltf = await new Promise((resolve, reject) => {
    loader.parse(buffer.slice(0), '', resolve, reject);
  });

  const cenaModelo = gltf.scene;
  const metricas = extrairMetricas(cenaModelo);
  prepararMateriaisEGeometria(cenaModelo);

  const grupoNormalizado = centralizarENormalizar(
    cenaModelo,
    tamanhoAlvo,
    modeloConfig.rotacaoInicial
  );

  return {
    objeto: grupoNormalizado,
    metricas,
    config: modeloConfig
  };
}
