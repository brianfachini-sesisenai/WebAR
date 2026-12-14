/* =============================================================================
 *  motor3d.js — Modelo 3D paramétrico do motor (componente A-Frame)
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Brian Fachini
 *
 *  OBJETIVO
 *  Gerar o motor por código (sem importar .glb), com cada peça nascendo como
 *  uma entidade separada e nomeada. Isso mantém o repositório leve, faz o site
 *  carregar rápido no celular e torna trivial tornar cada peça clicável,
 *  destacá-la e aplicar a vista explodida.
 *
 *  USO NA CENA
 *    <a-entity motor-industrial="escala: 1"></a-entity>
 *
 *  AS 10 PEÇAS (as chaves são contrato com fichas.js — não mudar)
 *    carcaca · estator · rotor · eixo · rolamentoDianteiro · rolamentoTraseiro
 *    ventoinha · caixaLigacao · base · placa
 *
 *  TAREFAS
 *    [ ] Construir a geometria das 10 peças a partir das dimensões reais de uma
 *        carcaça IEC 160M, cada uma com o atributo data-peca e a classe clicavel
 *    [ ] Carcaça com aletas de refrigeração longitudinais
 *    [ ] Ventoinha com pás e tampa defletora
 *    [ ] Girar eixo, rotor e ventoinha na velocidade lida de Telemetria (tick)
 *    [ ] Vista explodida animada
 *    [ ] Cor térmica: carcaça e rolamento de cinza → laranja → vermelho conforme
 *        a temperatura do mancal
 *    [ ] Destaque com contorno na peça selecionada
 *    [ ] Materiais com metalness/roughness, em vez de cor chapada
 *
 *  ⚠️ A API pública Motor3D e os eventos disparados são contrato com a interface
 *     do Augusto e com o modo 3D do Adriel. Ver docs/contratos.md, seção 3.
 * ========================================================================== */

'use strict';

/* ---------------------------------------------------------------------------
 * COMPONENTE A-FRAME
 * ------------------------------------------------------------------------ */
AFRAME.registerComponent('motor-industrial', {

  schema: {
    escala:   { type: 'number',  default: 1 },
    girar:    { type: 'boolean', default: true },
    clicavel: { type: 'boolean', default: true }
  },

  init: function () {
    // TODO (Brian): construir as peças e, ao terminar, avisar a interface:
    //   document.dispatchEvent(new CustomEvent('motor:pronto'));
  },

  tick: function (tempo, dt) {
    // TODO (Brian): girar as peças solidárias ao eixo conforme o RPM atual.
  }
});

/* ---------------------------------------------------------------------------
 * API PÚBLICA — consumida pela interface (Augusto) e pelo modo 3D (Adriel).
 *
 * Eventos que este módulo deve disparar no document:
 *   'peca:selecionada'  detail: { chave }   — usuário tocou numa peça
 *   'peca:limpa'                            — seleção removida
 *   'motor:pronto'                          — modelo construído na cena
 * ------------------------------------------------------------------------ */
const Motor3D = {

  /** Destaca a peça e dispara 'peca:selecionada'. */
  selecionarPeca: function (chave) { /* TODO */ },

  /** Remove o destaque atual e dispara 'peca:limpa'. */
  limparSelecao: function () { /* TODO */ },

  /** Liga/desliga a vista explodida. Retorna o novo estado (boolean). */
  alternarExplodida: function () { /* TODO */ },

  /** Volta à vista montada, sem seleção. */
  resetar: function () { /* TODO */ },

  /** Lista as chaves de todas as peças do modelo. */
  listarPecas: function () { /* TODO */ },

  /** true quando o modelo já foi construído na cena. */
  pronto: function () { /* TODO */ }
};
