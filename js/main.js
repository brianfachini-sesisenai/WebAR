/* =============================================================================
 *  main.js — Orquestração da interface, seleção de modelos e alternância 3D/AR
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Adriel Soares
 *  BRANCH: feat/Modo-3D-e-controle-de-câmera-orbital
 *
 *  Garante:
 *    - Alternância instantânea entre Modo 3D e WebAR sem recarregar a página
 *    - Exclusividade de recursos (nunca há duas renderizações ou sessões de
 *      câmera ativas simultaneamente)
 *    - Integração com dados técnicos já existentes em js/fichas.js (MOTOR)
 *    - Interface responsiva para desktop, tablet e celular
 * ========================================================================== */

import { CATALOGO_MODELOS } from './model-loader.js';
import { Viewer3D } from './viewer3d.js';
import { ARViewer } from './ar-viewer.js';

const estado = {
  modo: null, // '3d' | 'ar'
  transicionando: false,
  modeloAtual: CATALOGO_MODELOS[0],
  autoRotacao: false,
  wireframe: false,
  pisoVisivel: true,
  hudAberto: false,
  pecaSelecionada: null,
  ultimaAcaoErro: null
};

const dom = {
  layout: document.getElementById('app-layout'),
  drawerBackdrop: document.getElementById('drawer-backdrop'),
  btnAbrirDrawer: document.getElementById('btn-abrir-drawer'),
  btnFecharDrawer: document.getElementById('btn-fechar-drawer'),

  btnModo3D: document.getElementById('btn-modo-3d'),
  btnModoAR: document.getElementById('btn-modo-ar'),
  navMobile3D: document.getElementById('nav-mobile-3d'),
  navMobileAR: document.getElementById('nav-mobile-ar'),
  navMobileInfo: document.getElementById('nav-mobile-info'),
  navMobileReset: document.getElementById('nav-mobile-reset'),

  listaModelos: document.getElementById('lista-modelos'),
  infoPoligonos: document.getElementById('info-poligonos'),
  infoModeloNome: document.getElementById('info-modelo-nome'),
  infoModeloDesc: document.getElementById('info-modelo-desc'),
  specsResumo: document.getElementById('specs-resumo'),
  badgeModeloAtivo: document.getElementById('badge-modelo-ativo'),

  btnResetVisao: document.getElementById('btn-reset-visao'),
  btnAbrirMarcador: document.getElementById('btn-abrir-marcador'),
  btnToggleHud: document.getElementById('btn-toggle-hud'),
  btnHudTopo: document.getElementById('btn-hud-topo'),
  listaPecas: document.getElementById('lista-pecas'),
  hud: document.getElementById('hud'),
  btExplodirHud: document.getElementById('bt-explodir'),
  btResetHud: document.getElementById('bt-reset'),
  guiaGestos3D: document.getElementById('guia-gestos-3d'),
  guiaGestosAR: document.getElementById('guia-gestos-ar'),

  pillModo: document.getElementById('pill-modo'),
  textoModoAtivo: document.getElementById('texto-modo-ativo'),

  viewport3D: document.getElementById('viewport-3d'),
  canvas3DHost: document.getElementById('canvas-3d-host'),
  btnZoomIn: document.getElementById('btn-zoom-in'),
  btnZoomOut: document.getElementById('btn-zoom-out'),
  btnAutoRotate: document.getElementById('btn-auto-rotate'),
  btnWireframe: document.getElementById('btn-wireframe'),
  btnGrid: document.getElementById('btn-grid'),
  btnReset3D: document.getElementById('btn-reset-3d'),

  viewportAR: document.getElementById('viewport-ar'),
  arStage: document.getElementById('ar-stage'),
  arStatusBanner: document.getElementById('ar-status-banner'),
  arStatusTexto: document.getElementById('ar-status-texto'),
  arReticula: document.getElementById('ar-reticula'),
  inputEscalaAR: document.getElementById('input-escala-ar'),
  valorEscalaAR: document.getElementById('valor-escala-ar'),
  btnARMarcador: document.getElementById('btn-ar-marcador'),
  btnSairAR: document.getElementById('btn-sair-ar'),

  overlayCarregamento: document.getElementById('overlay-carregamento'),
  carregamentoTitulo: document.getElementById('carregamento-titulo'),
  carregamentoSubtitulo: document.getElementById('carregamento-subtitulo'),
  barraProgresso: document.getElementById('barra-progresso'),

  overlayErro: document.getElementById('overlay-erro'),
  erroTitulo: document.getElementById('erro-titulo'),
  erroMensagem: document.getElementById('erro-mensagem'),
  btnErroTentar: document.getElementById('btn-erro-tentar'),
  btnErroVoltar3D: document.getElementById('btn-erro-voltar-3d'),

  modalMarcador: document.getElementById('modal-marcador'),
  btnFecharModal: document.getElementById('btn-fechar-modal'),
  btnModalAtivarAR: document.getElementById('btn-modal-ativar-ar')
};

let viewer3D = null;
let arViewer = null;

/* ---------------------------------------------------------------------------
 * UTILITÁRIOS DE INTERFACE
 * ------------------------------------------------------------------------ */
function verificarSuporteWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function mostrarCarregamento(titulo, subtitulo = '', percentual = 10) {
  dom.carregamentoTitulo.textContent = titulo;
  dom.carregamentoSubtitulo.textContent = subtitulo;
  dom.barraProgresso.style.width = `${Math.max(5, Math.min(100, percentual))}%`;
  dom.overlayCarregamento.classList.remove('oculto');
}

function atualizarProgresso(percentual, subtitulo) {
  dom.barraProgresso.style.width = `${Math.max(5, Math.min(100, percentual))}%`;
  if (subtitulo) {
    dom.carregamentoSubtitulo.textContent = subtitulo;
  }
}

function ocultarCarregamento() {
  dom.overlayCarregamento.classList.add('oculto');
}

function mostrarErro(titulo, mensagem, acaoTentar = null) {
  ocultarCarregamento();
  dom.erroTitulo.textContent = titulo;
  dom.erroMensagem.textContent = mensagem;
  estado.ultimaAcaoErro = acaoTentar;
  dom.btnErroTentar.classList.toggle('oculto', !acaoTentar);
  dom.overlayErro.classList.remove('oculto');
}

function ocultarErro() {
  dom.overlayErro.classList.add('oculto');
}

function definirDrawerAberto(aberto) {
  dom.layout.classList.toggle('drawer-aberto', Boolean(aberto));
}

function definirModalMarcador(aberto) {
  dom.modalMarcador.classList.toggle('oculto', !aberto);
}

function definirHudAberto(aberto) {
  estado.hudAberto = Boolean(aberto);
  dom.hud?.classList.toggle('hud-recolhido', !estado.hudAberto);
  document.body.classList.toggle('hud-aberto', estado.hudAberto);
  dom.btnToggleHud?.setAttribute('aria-pressed', String(estado.hudAberto));
  dom.btnHudTopo?.setAttribute('aria-pressed', String(estado.hudAberto));

  const textoBtn = dom.btnToggleHud?.querySelector('span');
  if (textoBtn) {
    textoBtn.textContent = estado.hudAberto
      ? 'Ocultar telemetria (HUD)'
      : 'Exibir telemetria (HUD)';
  }

  // Dispara resize para o interface.js redimensionar os minigráficos dos sensores
  if (estado.hudAberto) {
    window.dispatchEvent(new Event('resize'));
  }
}

function renderizarListaPecas() {
  if (!dom.listaPecas || typeof window.MOTOR === 'undefined' || !window.MOTOR?.pecas) {
    return;
  }

  dom.listaPecas.innerHTML = '';

  for (const [chave, ficha] of Object.entries(window.MOTOR.pecas)) {
    const li = document.createElement('li');
    const bt = document.createElement('button');
    bt.type = 'button';
    bt.className = 'item-peca';
    bt.dataset.peca = chave;
    bt.textContent = ficha.nome || chave;

    bt.addEventListener('click', () => {
      selecionarPeca(chave);
      definirDrawerAberto(false);
    });

    li.appendChild(bt);
    dom.listaPecas.appendChild(li);
  }
}

function selecionarPeca(chave) {
  estado.pecaSelecionada = chave;
  dom.listaPecas?.querySelectorAll('.item-peca').forEach((bt) => {
    bt.classList.toggle('ativo', bt.dataset.peca === chave);
  });

  if (typeof window.Interface !== 'undefined' && typeof window.Interface.abrirFicha === 'function') {
    window.Interface.abrirFicha(chave);
  }
}

function limparSelecaoPeca() {
  estado.pecaSelecionada = null;
  dom.listaPecas?.querySelectorAll('.item-peca.ativo').forEach((bt) => {
    bt.classList.remove('ativo');
  });
}

function atualizarStatusRastreamentoAR(rastreado) {
  dom.arStatusBanner.classList.toggle('rastreado', rastreado);
  dom.arReticula.classList.toggle('encontrado', rastreado);
  dom.arStatusTexto.textContent = rastreado
    ? 'Marcador identificado — movimente o dispositivo ao redor'
    : 'Marcador fora de vista — aponte a câmera para o marcador Hiro';
}

function atualizarBotoesModo(modo) {
  const eh3D = modo === '3d';

  dom.btnModo3D.classList.toggle('ativo', eh3D);
  dom.btnModo3D.setAttribute('aria-selected', String(eh3D));
  dom.btnModoAR.classList.toggle('ativo', !eh3D);
  dom.btnModoAR.setAttribute('aria-selected', String(!eh3D));

  dom.navMobile3D.classList.toggle('ativo', eh3D);
  dom.navMobileAR.classList.toggle('ativo', !eh3D);

  dom.pillModo.classList.toggle('modo-ar', !eh3D);
  dom.textoModoAtivo.textContent = eh3D
    ? 'Visualização 3D · Câmera Orbital'
    : 'Realidade Aumentada · Marcador Hiro';

  dom.guiaGestos3D.classList.toggle('oculto', !eh3D);
  dom.guiaGestosAR.classList.toggle('oculto', eh3D);
}

/* ---------------------------------------------------------------------------
 * CATÁLOGO DE MODELOS E DADOS TÉCNICOS (integração com js/fichas.js)
 * ------------------------------------------------------------------------ */
function renderizarListaModelos() {
  dom.listaModelos.innerHTML = '';

  for (const modelo of CATALOGO_MODELOS) {
    const bt = document.createElement('button');
    bt.type = 'button';
    bt.className = 'item-modelo';
    bt.role = 'option';
    bt.dataset.modeloId = modelo.id;

    const ativo = estado.modeloAtual.id === modelo.id;
    bt.classList.toggle('ativo', ativo);
    bt.setAttribute('aria-selected', String(ativo));

    bt.innerHTML = `
      <span>${modelo.nome}</span>
      <span class="item-modelo-tag">${modelo.tag}</span>
    `;

    bt.addEventListener('click', () => selecionarModelo(modelo));
    dom.listaModelos.appendChild(bt);
  }
}

function atualizarDetalhesModelo(modelo, metricas = null) {
  dom.infoModeloNome.textContent = modelo.nome;
  dom.infoModeloDesc.textContent = modelo.descricao;
  dom.badgeModeloAtivo.textContent = `${modelo.tag} · GLB`;

  if (metricas) {
    const triFormatado = metricas.triangulos.toLocaleString('pt-BR');
    dom.infoPoligonos.textContent = `${triFormatado} triângulos`;
  }

  // Aproveita dados técnicos de js/fichas.js (André) quando disponíveis
  dom.specsResumo.innerHTML = '';
  const specs = [];

  if (typeof window.MOTOR !== 'undefined' && window.MOTOR?.identificacao) {
    const id = window.MOTOR.identificacao;
    if (id.tag) specs.push({ rotulo: 'Tag', valor: id.tag });
    if (Array.isArray(id.especificacoes)) {
      const chavesDesejadas = ['Potência nominal', 'Rotação nominal', 'Grau de proteção'];
      for (const item of id.especificacoes) {
        if (chavesDesejadas.includes(item.rotulo)) {
          specs.push(item);
        }
      }
    }
  }

  if (specs.length === 0) {
    specs.push(
      { rotulo: 'Arquivo', valor: modelo.arquivo.split('/').pop() },
      { rotulo: 'Formato', valor: 'glTF 2.0 Binary (.glb)' }
    );
  }

  for (const spec of specs) {
    const dt = document.createElement('dt');
    dt.textContent = spec.rotulo;
    const dd = document.createElement('dd');
    dd.textContent = spec.valor;
    dom.specsResumo.append(dt, dd);
  }
}

async function selecionarModelo(modelo) {
  if (estado.transicionando) return;
  estado.modeloAtual = modelo;
  renderizarListaModelos();
  atualizarDetalhesModelo(modelo);
  definirDrawerAberto(false);

  if (estado.modo === '3d' && viewer3D) {
    try {
      ocultarErro();
      mostrarCarregamento('Carregando modelo 3D...', modelo.nome, 15);
      const metricas = await viewer3D.carregarModelo(modelo, (pct) => {
        atualizarProgresso(pct, `Baixando malha GLB (${pct}%)...`);
      });
      atualizarDetalhesModelo(modelo, metricas);
      ocultarCarregamento();
    } catch (erro) {
      mostrarErro(
        'Não foi possível carregar o modelo GLB',
        erro.message || 'Verifique se o arquivo 3D está disponível no servidor.',
        () => selecionarModelo(modelo)
      );
    }
  } else if (estado.modo === 'ar' && arViewer && arViewer.ativo) {
    try {
      mostrarCarregamento('Atualizando modelo AR...', modelo.nome, 20);
      await arViewer.trocarModelo(modelo, (pct) => atualizarProgresso(pct));
      ocultarCarregamento();
    } catch (erro) {
      mostrarErro(
        'Erro ao trocar modelo no WebAR',
        erro.message || 'Não foi possível carregar o modelo selecionado.',
        () => selecionarModelo(modelo)
      );
    }
  }
}

/* ---------------------------------------------------------------------------
 * ALTERNÂNCIA ENTRE MODOS (3D <-> WebAR) SEM RECARREGAR A PÁGINA
 * ------------------------------------------------------------------------ */
async function ativarModo3D() {
  if (estado.transicionando) return;
  if (estado.modo === '3d' && viewer3D && viewer3D.modeloAtual) {
    definirDrawerAberto(false);
    return;
  }

  estado.transicionando = true;
  ocultarErro();
  definirDrawerAberto(false);

  try {
    // 1. Encerra sessão AR ativa e libera câmera antes de exibir o 3D
    if (arViewer) {
      arViewer.parar();
    }
    dom.viewportAR.classList.add('oculto');
    dom.viewport3D.classList.remove('oculto');

    estado.modo = '3d';
    atualizarBotoesModo('3d');

    // 2. Inicializa Viewer3D na primeira vez
    if (!viewer3D) {
      viewer3D = new Viewer3D(dom.canvas3DHost);
    }
    viewer3D.ativar();

    // 3. Carrega modelo selecionado caso ainda não esteja carregado
    if (!viewer3D.modeloAtual) {
      mostrarCarregamento(
        'Carregando modelo 3D...',
        estado.modeloAtual.nome,
        15
      );
      const metricas = await viewer3D.carregarModelo(estado.modeloAtual, (pct) => {
        atualizarProgresso(pct, `Baixando malha GLB (${pct}%)...`);
      });
      atualizarDetalhesModelo(estado.modeloAtual, metricas);
    }

    ocultarCarregamento();
  } catch (erro) {
    mostrarErro(
      'Erro ao inicializar o Visualizador 3D',
      erro.message || 'Não foi possível carregar a cena tridimensional.',
      () => ativarModo3D()
    );
  } finally {
    estado.transicionando = false;
  }
}

async function ativarModoAR() {
  if (estado.transicionando) return;
  if (estado.modo === 'ar' && arViewer && arViewer.ativo) {
    definirDrawerAberto(false);
    return;
  }

  estado.transicionando = true;
  ocultarErro();
  definirDrawerAberto(false);
  definirModalMarcador(false);

  try {
    // 1. Pausa e oculta o visualizador 3D (impede renderização simultânea)
    if (viewer3D) {
      viewer3D.pausar();
    }
    dom.viewport3D.classList.add('oculto');
    dom.viewportAR.classList.remove('oculto');

    estado.modo = 'ar';
    atualizarBotoesModo('ar');

    // 2. Instancia e inicia o módulo WebAR
    if (!arViewer) {
      arViewer = new ARViewer(dom.arStage, {
        onStatusRastreamento: (rastreado) => atualizarStatusRastreamentoAR(rastreado),
        onProgresso: (mensagem, pct) => {
          mostrarCarregamento('Iniciando Realidade Aumentada...', mensagem, pct);
        }
      });
    }

    arViewer.definirEscala(Number(dom.inputEscalaAR.value) || 1.0);
    mostrarCarregamento(
      'Iniciando Realidade Aumentada...',
      'Preparando câmera e marcador Hiro',
      10
    );

    await arViewer.iniciar(estado.modeloAtual);
    ocultarCarregamento();
  } catch (erro) {
    mostrarErro(
      erro.titulo || 'Não foi possível iniciar o WebAR',
      erro.message || 'Falha ao abrir a câmera ou inicializar o rastreamento.',
      () => ativarModoAR()
    );
  } finally {
    estado.transicionando = false;
  }
}

function restaurarVisualizacaoInicial() {
  if (estado.modo === '3d' && viewer3D) {
    viewer3D.resetarCamera();
  } else if (estado.modo === 'ar' && arViewer) {
    dom.inputEscalaAR.value = '1.0';
    dom.valorEscalaAR.textContent = '1,0×';
    arViewer.definirEscala(1.0);
  }
  definirDrawerAberto(false);
}

/* ---------------------------------------------------------------------------
 * EVENTOS DA INTERFACE
 * ------------------------------------------------------------------------ */
function registrarEventos() {
  // Troca de modos (sidebar e nav mobile)
  dom.btnModo3D.addEventListener('click', () => ativarModo3D());
  dom.btnModoAR.addEventListener('click', () => ativarModoAR());
  dom.navMobile3D.addEventListener('click', () => ativarModo3D());
  dom.navMobileAR.addEventListener('click', () => ativarModoAR());

  // Drawer mobile
  dom.btnAbrirDrawer.addEventListener('click', () => definirDrawerAberto(true));
  dom.btnFecharDrawer.addEventListener('click', () => definirDrawerAberto(false));
  dom.drawerBackdrop.addEventListener('click', () => definirDrawerAberto(false));
  dom.navMobileInfo.addEventListener('click', () => {
    const aberto = dom.layout.classList.contains('drawer-aberto');
    definirDrawerAberto(!aberto);
  });

  // Reset de visualização
  dom.btnResetVisao.addEventListener('click', restaurarVisualizacaoInicial);
  dom.btnReset3D.addEventListener('click', restaurarVisualizacaoInicial);
  dom.navMobileReset.addEventListener('click', restaurarVisualizacaoInicial);

  // Integração com o HUD compartilhado (#hud, #bt-explodir, #bt-reset)
  dom.btnToggleHud?.addEventListener('click', () => {
    definirHudAberto(!estado.hudAberto);
    definirDrawerAberto(false);
  });
  dom.btnHudTopo?.addEventListener('click', () => definirHudAberto(!estado.hudAberto));

  dom.btExplodirHud?.addEventListener('click', () => {
    estado.wireframe = !estado.wireframe;
    dom.btnWireframe.setAttribute('aria-pressed', String(estado.wireframe));
    dom.btExplodirHud.classList.toggle('ativo', estado.wireframe);
    viewer3D?.aplicarWireframe(estado.wireframe);
  });

  dom.btResetHud?.addEventListener('click', () => {
    estado.wireframe = false;
    dom.btnWireframe.setAttribute('aria-pressed', 'false');
    viewer3D?.aplicarWireframe(false);
    limparSelecaoPeca();
    restaurarVisualizacaoInicial();
  });

  document.addEventListener('click', (event) => {
    if (event.target?.id === 'bt-fechar-ficha') {
      limparSelecaoPeca();
    }
  });
  document.addEventListener('peca:limpa', limparSelecaoPeca);

  // Controles flutuantes do modo 3D
  dom.btnZoomIn.addEventListener('click', () => viewer3D?.aproximar());
  dom.btnZoomOut.addEventListener('click', () => viewer3D?.afastar());

  dom.btnAutoRotate.addEventListener('click', () => {
    estado.autoRotacao = !estado.autoRotacao;
    dom.btnAutoRotate.setAttribute('aria-pressed', String(estado.autoRotacao));
    viewer3D?.definirAutoRotacao(estado.autoRotacao);
  });

  dom.btnWireframe.addEventListener('click', () => {
    estado.wireframe = !estado.wireframe;
    dom.btnWireframe.setAttribute('aria-pressed', String(estado.wireframe));
    viewer3D?.aplicarWireframe(estado.wireframe);
  });

  dom.btnGrid.addEventListener('click', () => {
    estado.pisoVisivel = !estado.pisoVisivel;
    dom.btnGrid.setAttribute('aria-pressed', String(estado.pisoVisivel));
    viewer3D?.definirPisoVisivel(estado.pisoVisivel);
  });

  // Controles do modo WebAR
  dom.inputEscalaAR.addEventListener('input', () => {
    const valor = Number(dom.inputEscalaAR.value);
    dom.valorEscalaAR.textContent = `${valor.toFixed(1).replace('.', ',')}×`;
    arViewer?.definirEscala(valor);
  });

  dom.btnSairAR.addEventListener('click', () => ativarModo3D());

  // Modal do marcador Hiro
  dom.btnAbrirMarcador.addEventListener('click', () => {
    definirDrawerAberto(false);
    definirModalMarcador(true);
  });
  dom.btnARMarcador.addEventListener('click', () => definirModalMarcador(true));
  dom.btnFecharModal.addEventListener('click', () => definirModalMarcador(false));
  dom.btnModalAtivarAR.addEventListener('click', () => ativarModoAR());
  dom.modalMarcador.addEventListener('click', (event) => {
    if (event.target === dom.modalMarcador) definirModalMarcador(false);
  });

  // Botões do overlay de erro
  dom.btnErroTentar.addEventListener('click', () => {
    if (typeof estado.ultimaAcaoErro === 'function') {
      estado.ultimaAcaoErro();
    }
  });
  dom.btnErroVoltar3D.addEventListener('click', () => ativarModo3D());

  // Atalho ESC para fechar modal ou drawer
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      definirModalMarcador(false);
      definirDrawerAberto(false);
    }
  });

  // Encerra câmera com segurança ao sair ou fechar a aba
  window.addEventListener('pagehide', () => {
    if (arViewer) arViewer.parar();
  });
}

/* ---------------------------------------------------------------------------
 * INICIALIZAÇÃO
 * ------------------------------------------------------------------------ */
function iniciar() {
  renderizarListaModelos();
  renderizarListaPecas();
  atualizarDetalhesModelo(estado.modeloAtual);
  registrarEventos();

  if (!verificarSuporteWebGL()) {
    mostrarErro(
      'WebGL indisponível neste navegador',
      'Seu navegador ou dispositivo não suporta aceleração gráfica WebGL, necessária para exibir o modelo 3D e o modo WebAR.'
    );
    return;
  }

  // Permite abrir diretamente em AR via ?modo=ar (opcional), padrão: Modo 3D
  const params = new URLSearchParams(window.location.search);
  if (params.get('modo') === 'ar') {
    ativarModoAR();
  } else {
    ativarModo3D();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', iniciar);
} else {
  iniciar();
}
