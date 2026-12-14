/* =============================================================================
 *  fichas.js — Base de dados técnica do ativo
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: André Matteussi
 *
 *  OBJETIVO
 *  Reunir todo o conteúdo técnico do motor num único objeto, para que as telas
 *  apenas o consumam. Nenhum texto técnico deve ficar escrito dentro do HTML.
 *
 *  TAREFAS
 *    [ ] Preencher MOTOR.identificacao com os dados de placa (nameplate)
 *    [ ] Preencher as 10 peças de MOTOR.pecas (estrutura abaixo)
 *    [ ] Citar as normas aplicáveis em cada peça onde fizer sentido:
 *          NR-10 .............. risco elétrico, bloqueio e etiquetagem (LOTO)
 *          NR-12 .............. máquinas e partes móveis
 *          ISO 10816-3 ........ limiares de vibração (grupo 2, base rígida)
 *          ABNT NBR 17094-1 ... motores de indução
 *    [ ] Montar a página sobre.html com a equipe e as referências
 *
 *  ⚠️ NÃO MUDE AS CHAVES de MOTOR.pecas. Elas são iguais aos atributos
 *     data-peca do modelo 3D — se mudar, clicar na peça não abre ficha nenhuma.
 *     Ver docs/contratos.md, seção 2.
 * ========================================================================== */

'use strict';

const MOTOR = {

  /* Dados de placa do ativo. ------------------------------------------- */
  identificacao: {
    tag: '',            // ex.: 'MOT-TR-1042'
    descricao: '',      // o que o motor aciona
    local: '',          // onde está instalado na planta
    especificacoes: [
      // { rotulo: 'Potência nominal', valor: '15 kW (20 cv)' },
      // ... potência, carcaça, polos, rotação, tensão, corrente, rendimento,
      //     grau de proteção, classe de isolamento, refrigeração, etc.
    ]
  },

  /* ---------------------------------------------------------------------
   * Ficha de cada componente clicável na cena 3D.
   *
   * Modelo de preenchimento (um exemplo para servir de referência):
   *
   *   carcaca: {
   *     nome: 'Carcaça e aletas de refrigeração',
   *     funcao: 'O que a peça faz, em linguagem de treinamento operacional.',
   *     dados: [
   *       { rotulo: 'Material',       valor: 'Ferro fundido cinzento FC-200' },
   *       { rotulo: 'Grau de proteção', valor: 'IP55' }
   *     ],
   *     manutencao: 'Orientação prática de manutenção preventiva/preditiva.',
   *     risco: 'Alerta de segurança com a NR aplicável, ou null se não houver.'
   *   }
   * ------------------------------------------------------------------- */
  pecas: {
    carcaca:            { nome: '', funcao: '', dados: [], manutencao: '', risco: null },
    estator:            { nome: '', funcao: '', dados: [], manutencao: '', risco: null },
    rotor:              { nome: '', funcao: '', dados: [], manutencao: '', risco: null },
    eixo:               { nome: '', funcao: '', dados: [], manutencao: '', risco: null },
    rolamentoDianteiro: { nome: '', funcao: '', dados: [], manutencao: '', risco: null },
    rolamentoTraseiro:  { nome: '', funcao: '', dados: [], manutencao: '', risco: null },
    ventoinha:          { nome: '', funcao: '', dados: [], manutencao: '', risco: null },
    caixaLigacao:       { nome: '', funcao: '', dados: [], manutencao: '', risco: null },
    base:               { nome: '', funcao: '', dados: [], manutencao: '', risco: null },
    placa:              { nome: '', funcao: '', dados: [], manutencao: '', risco: null }
  }
};
