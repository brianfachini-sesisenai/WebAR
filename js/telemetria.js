/* =============================================================================
 *  telemetria.js — Simulação dos sensores (camada de dados)
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Brian Fachini
 *
 *  O QUE FAZ
 *  Reproduz o comportamento de uma malha de seis sensores instalada no motor:
 *  temperatura de mancal, vibração, rotação, corrente, tensão e carga.
 *  Entrega as leituras já classificadas (normal / atenção / crítico) para a
 *  interface, a cada 500 ms.
 *
 *  POR QUE SIMULAR EM VEZ DE LER SENSOR REAL
 *  A simulação garante que o protótipo demonstre o ciclo completo — partida,
 *  regime, alarme e parada — em qualquer lugar, sem depender de hardware
 *  ligado na hora da avaliação. A interface, porém, foi escrita contra uma
 *  única porta de entrada (o método assinar()), de modo que trocar esta fonte
 *  por um broker MQTT ou uma API REST não exige alterar nenhuma outra parte do
 *  código. Ver conectarFonteExterna() no fim do arquivo e docs/api.md.
 *
 *  MODELAGEM FÍSICA APLICADA
 *  · Grandezas térmicas seguem um modelo de primeira ordem:
 *        T(k+1) = T(k) + (T_alvo − T(k)) · dt / τ
 *    ou seja, a temperatura NÃO salta: ela persegue o alvo com uma constante
 *    de tempo τ, exatamente como a massa metálica real do mancal.
 *  · Grandezas elétricas e mecânicas recebem ruído gaussiano em torno do alvo,
 *    representando a dispersão natural de leitura do sensor.
 *  · A partida reproduz a corrente de partida real do motor (Ip/In = 7,8),
 *    que decai conforme o rotor acelera.
 *
 *  LIMIARES DE ALARME
 *  · Vibração: ISO 10816-3, grupo 2 (máquinas acima de 15 kW, base rígida).
 *      zona A/B até 2,8 mm/s · zona C (alarme) 4,5 mm/s · zona D (trip) 7,1 mm/s
 *  · Temperatura de mancal: 80 °C de alarme e 95 °C de desarme, prática usual
 *    para rolamento lubrificado a graxa com isolamento classe F.
 *
 *  ⚠️ Os nomes dos seis canais são contrato com o interface.js do Augusto e
 *     com a API. Ver docs/contratos.md, seção 1.
 * ========================================================================== */

'use strict';

const Telemetria = (function () {

  /* === Parâmetros gerais da simulação ================================== */
  const INTERVALO_MS  = 500;   // período de amostragem (2 Hz)
  const TAM_HISTORICO = 60;    // amostras guardadas (≈ 30 s de janela)
  const TEMP_AMBIENTE = 28;    // °C — temperatura da casa de bombas

  /* Janela, em segundos, durante a qual nenhum alarme é gerado após a
   * partida. Equivale ao bloqueio de partida de um relé de proteção. */
  const BLOQUEIO_PARTIDA_S = 7;

  /* === Definição dos canais de medição =================================
   * alvo    → valor de regime com o motor sadio em carga nominal
   * repouso → valor com o motor desligado
   * ruido   → desvio padrão do ruído de leitura
   * tau     → constante de tempo em segundos; 0 = resposta imediata
   * alarme  → limiar de atenção (amarelo)
   * trip    → limiar crítico (vermelho)
   * casas   → casas decimais na exibição
   * ------------------------------------------------------------------- */
  const CANAIS = {
    temperatura: {
      nome: 'Temp. mancal LA', unidade: '°C', icone: 'thermometer',
      alvo: 62, repouso: TEMP_AMBIENTE, ruido: 0.25, tau: 18,
      alarme: 80, trip: 95, casas: 1,
      descricao: 'Termorresistência PT100 no alojamento do rolamento dianteiro.'
    },
    vibracao: {
      nome: 'Vibração RMS', unidade: 'mm/s', icone: 'activity',
      alvo: 2.1, repouso: 0.05, ruido: 0.12, tau: 3,
      alarme: 4.5, trip: 7.1, casas: 2,
      descricao: 'Acelerômetro radial no mancal LA. Limiares conforme ISO 10816-3.'
    },
    rotacao: {
      nome: 'Rotação', unidade: 'rpm', icone: 'rotate-cw',
      alvo: 1765, repouso: 0, ruido: 3.5, tau: 2,
      alarme: 1830, trip: 1900, casas: 0,
      descricao: 'Encoder incremental no eixo traseiro. Nominal de 1765 rpm.'
    },
    corrente: {
      nome: 'Corrente de linha', unidade: 'A', icone: 'zap',
      alvo: 28.8, repouso: 0, ruido: 0.35, tau: 1.5,
      alarme: 33.1, trip: 36.0, casas: 1,
      descricao: 'Transformador de corrente na fase R. Nominal de 28,8 A.'
    },
    tensao: {
      nome: 'Tensão de linha', unidade: 'V', icone: 'plug-zap',
      alvo: 380, repouso: 379, ruido: 1.8, tau: 0,
      alarme: 399, trip: 418, casas: 0,
      descricao: 'Medição entre fases no painel de alimentação.'
    },
    carga: {
      nome: 'Carga do motor', unidade: '%', icone: 'gauge',
      alvo: 78, repouso: 0, ruido: 1.2, tau: 2,
      alarme: 100, trip: 110, casas: 0,
      descricao: 'Relação entre a potência absorvida e a potência nominal.'
    }
  };

  /* === Estado interno ================================================== */
  let valores      = {};        // leitura atual de cada canal
  let historico    = {};        // série temporal de cada canal
  let estadoMotor  = 'parado';  // 'parado' | 'partindo' | 'operando'
  let falhaAtiva   = false;     // degradação do rolamento injetada
  let progFalha    = 0;         // evolução da falha, de 0 a 1
  let tempoLigado  = 0;         // segundos desde a partida
  let timer        = null;      // handle do setInterval
  let ouvintes     = [];        // callbacks registrados em assinar()
  let fonteExterna = null;      // função de leitura real, quando houver

  /* ---------------------------------------------------------------------
   * Ruído gaussiano pelo método de Box-Muller.
   * Usado no lugar de Math.random() puro porque a dispersão de um sensor
   * real é normal, e não uniforme — o gráfico fica com aparência realista.
   * ------------------------------------------------------------------- */
  function ruidoGaussiano() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();   // evita log(0)
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /* ---------------------------------------------------------------------
   * Valor de regime que cada canal deve perseguir neste instante.
   * ------------------------------------------------------------------- */
  function alvoAtual(chave) {
    const c = CANAIS[chave];

    if (estadoMotor === 'parado') return c.repouso;

    let alvo = c.alvo;

    /* Transitório de partida (3 s): a corrente dispara por causa da corrente
     * de partida, e rotação e carga ainda estão subindo. */
    if (estadoMotor === 'partindo') {
      const k = Math.min(tempoLigado / 3, 1);          // 0 → 1 ao longo de 3 s
      if (chave === 'corrente') alvo = c.alvo * (7.8 - 6.8 * k);
      if (chave === 'rotacao')  alvo = c.alvo * k;
      if (chave === 'carga')    alvo = c.alvo * k;
    }

    /* Degradação progressiva do rolamento dianteiro: a vibração cresce muito
     * (falha mecânica) e o atrito eleva a temperatura junto. A corrente sobe
     * pouco — o atrito extra exige um pouco mais de torque. */
    if (falhaAtiva) {
      if (chave === 'vibracao')    alvo += 6.8 * progFalha;
      if (chave === 'temperatura') alvo += 38  * progFalha;
      if (chave === 'corrente')    alvo += 3.2 * progFalha;
    }

    return alvo;
  }

  /* ---------------------------------------------------------------------
   * Classifica uma leitura em 'normal' | 'atencao' | 'critico'.
   *
   * Durante a partida nenhum alarme é gerado. A corrente de partida de um
   * motor de indução chega a 7,8 vezes a nominal, o que ultrapassa de longe
   * o limiar de desarme — e é comportamento esperado, não anomalia. Relés de
   * proteção reais bloqueiam o alarme justamente nessa janela.
   *
   * A janela de bloqueio cobre a aceleração inteira MAIS a margem de decaimento
   * da corrente: não basta liberar quando o rotor atinge a rotação nominal,
   * porque a corrente ainda leva alguns segundos para assentar no valor de
   * regime. Sem essa margem, o alarme falso aparecia logo depois da partida.
   * ------------------------------------------------------------------- */
  function classificar(chave, valor) {
    if (estadoMotor === 'partindo') return 'normal';
    if (estadoMotor === 'operando' && tempoLigado < BLOQUEIO_PARTIDA_S) return 'normal';

    const c = CANAIS[chave];
    if (valor >= c.trip)   return 'critico';
    if (valor >= c.alarme) return 'atencao';
    return 'normal';
  }

  /** Status geral do ativo = o pior status entre todos os canais. */
  function estadoGeral() {
    if (estadoMotor === 'parado') return 'parado';
    let pior = 'normal';
    for (const chave in CANAIS) {
      const s = classificar(chave, valores[chave]);
      if (s === 'critico') return 'critico';
      if (s === 'atencao') pior = 'atencao';
    }
    return pior;
  }

  /* ---------------------------------------------------------------------
   * Um passo da simulação: atualiza todos os canais e notifica a interface.
   * ------------------------------------------------------------------- */
  function passo() {
    const dt = INTERVALO_MS / 1000;

    if (estadoMotor !== 'parado') {
      tempoLigado += dt;
      if (estadoMotor === 'partindo' && tempoLigado >= 3) estadoMotor = 'operando';
    }

    // A falha evolui ao longo de ~25 s até o nível máximo.
    if (falhaAtiva && progFalha < 1) {
      progFalha = Math.min(progFalha + dt / 25, 1);
    }

    for (const chave in CANAIS) {
      const c    = CANAIS[chave];
      const alvo = alvoAtual(chave);

      if (c.tau > 0) {
        // Resposta de primeira ordem: persegue o alvo com inércia.
        valores[chave] += (alvo - valores[chave]) * (dt / c.tau);
      } else {
        valores[chave] = alvo;
      }

      // Ruído de leitura (menor com o motor parado, onde quase não há vibração).
      const fator = estadoMotor === 'parado' ? 0.15 : 1;
      valores[chave] += ruidoGaussiano() * c.ruido * fator;

      if (valores[chave] < 0) valores[chave] = 0;

      historico[chave].push(valores[chave]);
      if (historico[chave].length > TAM_HISTORICO) historico[chave].shift();
    }

    notificar();
  }

  /* ---------------------------------------------------------------------
   * Monta o pacote entregue à interface e dispara os callbacks.
   * Este objeto é o contrato entre a camada de dados e a camada visual.
   * ------------------------------------------------------------------- */
  function notificar() {
    const pacote = {
      estadoMotor: estadoMotor,
      estadoGeral: estadoGeral(),
      falhaAtiva : falhaAtiva,
      tempoLigado: tempoLigado,
      canais     : {}
    };

    for (const chave in CANAIS) {
      const c = CANAIS[chave];
      pacote.canais[chave] = {
        nome      : c.nome,
        unidade   : c.unidade,
        icone     : c.icone,
        descricao : c.descricao,
        alarme    : c.alarme,
        trip      : c.trip,
        valor     : valores[chave],
        // Já formatado no padrão brasileiro, com vírgula decimal.
        texto     : valores[chave].toFixed(c.casas).replace('.', ','),
        status    : estadoMotor === 'parado' ? 'normal' : classificar(chave, valores[chave]),
        historico : historico[chave].slice()
      };
    }

    ouvintes.forEach(function (fn) {
      try {
        fn(pacote);
      } catch (e) {
        // Um ouvinte com erro não pode derrubar os demais nem parar a amostragem.
        console.error('[telemetria] erro em um ouvinte:', e);
      }
    });
  }

  /* === API pública ===================================================== */
  return {

    /** Prepara os canais em repouso e começa a amostragem. */
    iniciar: function () {
      for (const chave in CANAIS) {
        valores[chave]   = CANAIS[chave].repouso;
        historico[chave] = [];
      }
      if (timer) clearInterval(timer);
      timer = setInterval(passo, INTERVALO_MS);
      notificar();
    },

    /** Interrompe a amostragem. */
    parar: function () {
      if (timer) clearInterval(timer);
      timer = null;
    },

    /** Registra um callback chamado a cada amostra com o pacote de leituras. */
    assinar: function (callback) {
      ouvintes.push(callback);
      return callback;
    },

    /** Liga o motor: entra no transitório de partida. */
    ligar: function () {
      if (estadoMotor !== 'parado') return;
      estadoMotor = 'partindo';
      tempoLigado = 0;
    },

    /** Desliga o motor: os canais decaem para o repouso e a falha é limpa. */
    desligar: function () {
      estadoMotor = 'parado';
      tempoLigado = 0;
      falhaAtiva  = false;
      progFalha   = 0;
    },

    /** Alterna ligado/desligado. Retorna o novo estado. */
    alternarMotor: function () {
      if (estadoMotor === 'parado') this.ligar();
      else this.desligar();
      return estadoMotor;
    },

    /** Injeta ou remove a falha de rolamento. Retorna se ficou ativa. */
    alternarFalha: function () {
      falhaAtiva = !falhaAtiva;
      if (!falhaAtiva) progFalha = 0;
      return falhaAtiva;
    },

    /** Leitura pontual de um canal, para quem não quiser assinar o fluxo. */
    leitura: function (chave) { return valores[chave] || 0; },

    /** 'parado' | 'partindo' | 'operando' */
    estadoMotor: function () { return estadoMotor; },

    /** Metadados dos canais: nome, unidade, limiares. */
    canais: function () { return CANAIS; },

    /* -------------------------------------------------------------------
     * PONTO DE EXTENSÃO — integração com dados reais.
     *
     * Basta fornecer uma função que devolva um objeto com os seis canais:
     *
     *     Telemetria.conectarFonteExterna(async function () {
     *       const r = await fetch('/api/leituras');
     *       if (!r.ok) throw new Error('API indisponível');
     *       return await r.json();
     *     });
     *
     * A partir daí a simulação é substituída pelas leituras reais e toda a
     * interface continua funcionando sem nenhuma alteração.
     * Especificação completa do endpoint em docs/api.md.
     * ----------------------------------------------------------------- */
    conectarFonteExterna: function (fnLeitura) {
      fonteExterna = fnLeitura;
      if (timer) clearInterval(timer);

      timer = setInterval(async function () {
        try {
          const dados = await fonteExterna();

          for (const chave in CANAIS) {
            if (typeof dados[chave] === 'number') {
              valores[chave] = dados[chave];
              historico[chave].push(dados[chave]);
              if (historico[chave].length > TAM_HISTORICO) historico[chave].shift();
            }
          }

          // Acima de 50 rpm consideramos o motor em operação.
          estadoMotor = valores.rotacao > 50 ? 'operando' : 'parado';
          notificar();

        } catch (e) {
          // Falha de rede mantém a última leitura válida na tela, em vez de zerar.
          console.warn('[telemetria] falha ao ler a fonte externa:', e);
        }
      }, INTERVALO_MS);
    }
  };
})();
