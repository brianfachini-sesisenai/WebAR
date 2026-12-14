/* =============================================================================
 *  telemetria.js — Simulador de sensores (camada de dados / "IoT")
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Brian Fachini
 *
 *  OBJETIVO
 *  Reproduzir a malha de sensores instalada no motor e entregar as leituras
 *  para a interface por um único canal (o método assinar), de modo que trocar
 *  a simulação por um broker MQTT ou uma API REST não exija alterar mais nada.
 *
 *  CANAIS A IMPLEMENTAR
 *    temperatura  °C     mancal LA        alarme 80   · trip 95
 *    vibracao     mm/s   RMS radial       alarme 4,5  · trip 7,1   (ISO 10816-3)
 *    rotacao      rpm    nominal 1765
 *    corrente     A      nominal 28,8
 *    tensao       V      nominal 380
 *    carga        %      nominal 78
 *
 *  TAREFAS
 *    [ ] Modelo térmico de 1ª ordem: T += (T_alvo − T) · dt/τ (temperatura tem
 *        inércia, não pode saltar de valor)
 *    [ ] Ruído de leitura gaussiano (Box-Muller), não uniforme
 *    [ ] Transitório de partida com corrente de partida Ip/In = 7,8
 *    [ ] Injeção progressiva de falha de rolamento (vibração e temperatura sobem)
 *    [ ] Classificação automática em normal / atencao / critico
 *    [ ] Histórico de ~60 amostras por canal, para os minigráficos
 *    [ ] Ponto de extensão conectarFonteExterna() para IoT real
 *
 *  ⚠️ O formato do pacote entregue em assinar() é contrato com a interface do
 *     Augusto. Ver docs/contratos.md, seção 1, antes de mudar qualquer campo.
 * ========================================================================== */

'use strict';

const Telemetria = (function () {

  // TODO (Brian): estado interno, definição dos canais e laço de amostragem.

  return {
    /** Inicia a amostragem dos sensores. Chamar uma vez, no load da página. */
    iniciar: function () { /* TODO */ },

    /** Interrompe a amostragem. */
    parar: function () { /* TODO */ },

    /** Registra um callback chamado a cada amostra com o pacote de leituras. */
    assinar: function (callback) { /* TODO */ },

    /** Liga o motor (entra no transitório de partida). */
    ligar: function () { /* TODO */ },

    /** Desliga o motor. */
    desligar: function () { /* TODO */ },

    /** Alterna ligado/desligado. Retorna o novo estado. */
    alternarMotor: function () { /* TODO */ },

    /** Injeta ou remove a falha de rolamento. Retorna boolean. */
    alternarFalha: function () { /* TODO */ },

    /** Leitura pontual de um canal. */
    leitura: function (chave) { /* TODO */ },

    /** 'parado' | 'partindo' | 'operando' */
    estadoMotor: function () { /* TODO */ },

    /** Metadados dos canais: nome, unidade, limiares. */
    canais: function () { /* TODO */ },

    /** Substitui a simulação por uma fonte de dados real (MQTT/REST). */
    conectarFonteExterna: function (fnLeitura) { /* TODO */ }
  };
})();
