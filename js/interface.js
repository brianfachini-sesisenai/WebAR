/* =============================================================================
 *  interface.js — HUD de monitoramento e painel de ficha técnica
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Augusto Pedroti Dantas
 *
 *  O QUE FAZ
 *  Transforma os dados da telemetria em interface: os seis cards de sensor com
 *  minigráfico, o selo de status geral, o log de alarmes e o painel lateral com
 *  a ficha técnica da peça tocada no modelo 3D.
 *
 *  DE ONDE VÊM OS DADOS
 *  Tudo chega por um único ponto: Telemetria.assinar(), chamado a cada 500 ms
 *  com o pacote dos seis canais já classificados. Este arquivo não calcula
 *  alarme nem formata número — recebe pronto e desenha.
 *  Ver docs/contratos.md, seções 1 e 2.
 *
 *  ⚠️ TRÊS REGRAS SEGUIDAS AQUI
 *   1. Exibe canal.texto, que já vem formatado em pt-BR, e pinta conforme
 *      canal.status. A classificação de alarme não é refeita.
 *   2. Nenhuma cor em hexadecimal: tudo sai das variáveis de css/base.css.
 *   3. Todo elemento criado nasce dentro de #hud. Na tela de AR o HUD precisa
 *      ser um contêiner único; elemento criado fora dele não apareceria.
 * ========================================================================== */

'use strict';

const Interface = (function () {

  /* Último status conhecido de cada canal, para detectar a TRANSIÇÃO de
   * estado e registrar o alarme uma única vez, em vez de repetir a mensagem
   * a cada amostra. */
  let statusAnterior = {};

  /* Os cards são montados uma vez só, na primeira amostra recebida. */
  let cardsMontados = false;

  /* Cache dos elementos de cada card, para não varrer o DOM a 2 Hz. */
  let elementosCard = {};

  /* Nº máximo de linhas no log, para ele não crescer sem limite. */
  const MAX_LINHAS_LOG = 30;

  function $(id) { return document.getElementById(id); }

  /* ---------------------------------------------------------------------
   * Monta os seis cards de sensor. Chamado uma vez.
   * ------------------------------------------------------------------- */
  function renderizarCards(pacote) {
    const painel = $('painel-sensores');
    if (!painel) return;

    painel.innerHTML = '';

    for (const chave in pacote.canais) {
      const canal = pacote.canais[chave];

      const card = document.createElement('article');
      card.className = 'card-sensor status-normal';
      card.setAttribute('data-canal', chave);
      card.setAttribute('title', canal.descricao);

      card.innerHTML =
        '<header class="card-topo">' +
          '<span class="card-icone" aria-hidden="true">' + canal.icone + '</span>' +
          '<span class="card-nome">' + canal.nome + '</span>' +
        '</header>' +
        '<p class="card-valor mono">' +
          '<span class="card-numero">--</span>' +
          '<span class="card-unidade">' + canal.unidade + '</span>' +
        '</p>' +
        '<canvas class="card-grafico" aria-hidden="true"></canvas>' +
        '<footer class="card-limiar">alarme ' + canal.alarme + ' ' + canal.unidade + '</footer>';

      painel.appendChild(card);

      elementosCard[chave] = {
        card:   card,
        numero: card.querySelector('.card-numero'),
        canvas: card.querySelector('.card-grafico')
      };

      prepararCanvas(elementosCard[chave].canvas);
    }
  }

  /* ---------------------------------------------------------------------
   * Ajusta o canvas à densidade de pixels da tela.
   *
   * Sem isso o minigráfico fica borrado no tablet, que tem mais pixels
   * físicos do que lógicos: o canvas precisa ser desenhado na resolução
   * real e exibido no tamanho do CSS.
   * ------------------------------------------------------------------- */
  function prepararCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const largura = canvas.clientWidth  || 150;
    const altura  = canvas.clientHeight || 36;

    canvas.width  = Math.round(largura * dpr);
    canvas.height = Math.round(altura  * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);   // desenha em coordenadas CSS
  }

  /* ---------------------------------------------------------------------
   * Atualiza valor, cor e gráfico de cada card.
   * ------------------------------------------------------------------- */
  function atualizarCards(pacote) {
    for (const chave in pacote.canais) {
      const canal = pacote.canais[chave];
      const el = elementosCard[chave];
      if (!el) continue;

      el.numero.textContent = canal.texto;

      // A classe de status define --cor-status, que o CSS usa na borda e no texto.
      const classe = 'card-sensor status-' + canal.status +
                     (canal.status === 'critico' ? ' piscar' : '');
      if (el.card.className !== classe) el.card.className = classe;

      desenharGrafico(el.canvas, canal);
    }
  }

  /* ---------------------------------------------------------------------
   * Minigráfico (sparkline) de um canal.
   *
   * Desenha a série das últimas amostras e, quando o limiar de alarme cai
   * dentro da faixa visível, uma linha tracejada marcando-o. Isso dá
   * contexto: o operador vê não só o valor, mas o quanto falta para o
   * alarme.
   * ------------------------------------------------------------------- */
  function desenharGrafico(canvas, canal) {
    const serie = canal.historico;
    if (!serie || serie.length < 2) return;

    const ctx = canvas.getContext('2d');
    const L = canvas.clientWidth  || 150;
    const A = canvas.clientHeight || 36;

    ctx.clearRect(0, 0, L, A);

    // Faixa vertical, com 10 % de folga para a linha não encostar nas bordas.
    let min = Math.min.apply(null, serie);
    let max = Math.max.apply(null, serie);
    if (max - min < 1e-6) { max = min + 1; }       // série constante
    const folga = (max - min) * 0.1;
    min -= folga;
    max += folga;

    const y = function (v) { return A - ((v - min) / (max - min)) * A; };

    // Cor do status atual, lida do CSS para não duplicar a paleta no JS.
    const cor = getComputedStyle(canvas).getPropertyValue('--cor-status').trim()
                || getComputedStyle(canvas).color;

    // Linha tracejada do limiar de alarme, se estiver visível na faixa.
    if (canal.alarme > min && canal.alarme < max) {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = cor;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(0, y(canal.alarme));
      ctx.lineTo(L, y(canal.alarme));
      ctx.stroke();
      ctx.restore();
    }

    // Série.
    ctx.beginPath();
    serie.forEach(function (v, i) {
      const px = (i / (serie.length - 1)) * L;
      if (i === 0) ctx.moveTo(px, y(v));
      else         ctx.lineTo(px, y(v));
    });
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Ponto na leitura mais recente.
    const ultimo = serie[serie.length - 1];
    ctx.beginPath();
    ctx.arc(L - 1.5, y(ultimo), 2, 0, Math.PI * 2);
    ctx.fillStyle = cor;
    ctx.fill();
  }

  /* ---------------------------------------------------------------------
   * Selo de status geral do ativo.
   * ------------------------------------------------------------------- */
  const TEXTO_SELO = {
    parado:  'MOTOR PARADO',
    normal:  'OPERAÇÃO NORMAL',
    atencao: 'ATENÇÃO',
    critico: 'CRÍTICO'
  };

  function atualizarSelo(pacote) {
    const selo = $('selo-status');
    if (!selo) return;

    const estado = pacote.estadoGeral;
    const texto = TEXTO_SELO[estado] || estado;

    if (selo.textContent !== texto) selo.textContent = texto;

    selo.className = 'selo status-' + estado +
                     (estado === 'critico' ? ' piscar' : '');
  }

  /* ---------------------------------------------------------------------
   * Painel lateral com a ficha técnica da peça.
   * ------------------------------------------------------------------- */
  function abrirFicha(chave) {
    const painel = $('painel-ficha');
    if (!painel) return;

    const ficha = MOTOR.pecas[chave];
    if (!ficha || !ficha.nome) {
      console.warn('[interface] sem ficha cadastrada para:', chave);
      return;
    }

    let html =
      '<button id="bt-fechar-ficha" class="bt-fechar" aria-label="Fechar ficha técnica">✕</button>' +
      '<h2 class="ficha-titulo">' + ficha.nome + '</h2>' +
      '<p class="ficha-funcao">' + ficha.funcao + '</p>';

    if (ficha.dados && ficha.dados.length) {
      html += '<h3 class="ficha-secao">Dados técnicos</h3><dl class="ficha-dados">';
      ficha.dados.forEach(function (d) {
        html += '<dt>' + d.rotulo + '</dt><dd class="mono">' + d.valor + '</dd>';
      });
      html += '</dl>';
    }

    if (ficha.manutencao) {
      html += '<h3 class="ficha-secao">Manutenção</h3>' +
              '<p class="ficha-texto">' + ficha.manutencao + '</p>';
    }

    // O bloco de risco só aparece quando existe — ficha.risco pode ser null.
    if (ficha.risco) {
      html += '<div class="ficha-risco"><strong>⚠ Segurança</strong><p>' +
              ficha.risco + '</p></div>';
    }

    painel.innerHTML = html;
    painel.classList.remove('oculto');
    painel.scrollTop = 0;

    // O botão foi recriado junto com o conteúdo, então religamos o clique.
    const fechar = $('bt-fechar-ficha');
    if (fechar) {
      fechar.addEventListener('click', function () {
        if (typeof Motor3D !== 'undefined') Motor3D.limparSelecao();
        else fecharFicha();
      });
    }
  }

  function fecharFicha() {
    const painel = $('painel-ficha');
    if (painel) painel.classList.add('oculto');
  }

  /* ---------------------------------------------------------------------
   * Log de eventos e alarmes.
   * ------------------------------------------------------------------- */
  function registrarEvento(texto, nivel) {
    const log = $('log-eventos');
    if (!log) return;

    const linha = document.createElement('p');
    linha.className = 'log-linha status-' + (nivel || 'normal');
    linha.innerHTML = '<span class="log-hora">' +
                      new Date().toLocaleTimeString('pt-BR') +
                      '</span> ' + texto;

    // Mais recente no topo: num log de alarme é o que importa ler primeiro.
    log.insertBefore(linha, log.firstChild);

    while (log.childElementCount > MAX_LINHAS_LOG) {
      log.removeChild(log.lastChild);
    }
  }

  /* ---------------------------------------------------------------------
   * Detecta mudanças de status e registra o alarme uma única vez.
   * ------------------------------------------------------------------- */
  function verificarAlarmes(pacote) {
    for (const chave in pacote.canais) {
      const canal = pacote.canais[chave];
      const antes = statusAnterior[chave];

      if (antes && antes !== canal.status) {
        if (canal.status === 'critico') {
          registrarEvento(
            '<strong>CRÍTICO:</strong> ' + canal.nome + ' em ' + canal.texto + ' ' +
            canal.unidade + ' (desarme: ' + canal.trip + ')', 'critico');

        } else if (canal.status === 'atencao') {
          registrarEvento(
            '<strong>ALARME:</strong> ' + canal.nome + ' em ' + canal.texto + ' ' +
            canal.unidade + ' (alarme: ' + canal.alarme + ')', 'atencao');

        } else if (antes !== 'normal') {
          registrarEvento(
            canal.nome + ' voltou à faixa de operação', 'normal');
        }
      }

      statusAnterior[chave] = canal.status;
    }
  }

  /* ---------------------------------------------------------------------
   * Recebe cada amostra e repassa para as funções de desenho.
   * ------------------------------------------------------------------- */
  function aoReceberDados(pacote) {
    if (!cardsMontados) {
      renderizarCards(pacote);
      cardsMontados = true;
    }
    atualizarCards(pacote);
    atualizarSelo(pacote);
    verificarAlarmes(pacote);
  }

  /* ---------------------------------------------------------------------
   * Liga os botões do HUD aos comandos.
   * ------------------------------------------------------------------- */
  function ligarBotoes() {
    const btMotor = $('bt-motor');
    if (btMotor) {
      btMotor.addEventListener('click', function () {
        const estado = Telemetria.alternarMotor();
        const parado = estado === 'parado';
        btMotor.textContent = parado ? '▶ Ligar motor' : '■ Parar motor';
        btMotor.classList.toggle('ativo', !parado);
        registrarEvento(parado ? 'Comando: motor desligado'
                               : 'Comando: partida do motor', 'normal');
      });
    }

    const btFalha = $('bt-falha');
    if (btFalha) {
      btFalha.addEventListener('click', function () {
        const ativa = Telemetria.alternarFalha();
        btFalha.classList.toggle('ativo', ativa);
        registrarEvento(ativa ? 'Simulação: falha de rolamento injetada'
                              : 'Simulação: falha removida',
                        ativa ? 'atencao' : 'normal');
      });
    }

    const btExplodir = $('bt-explodir');
    if (btExplodir) {
      btExplodir.addEventListener('click', function () {
        if (typeof Motor3D === 'undefined') return;
        const aberta = Motor3D.alternarExplodida();
        btExplodir.classList.toggle('ativo', aberta);
      });
    }

    const btReset = $('bt-reset');
    if (btReset) {
      btReset.addEventListener('click', function () {
        if (typeof Motor3D !== 'undefined') Motor3D.resetar();
        fecharFicha();
        const btEx = $('bt-explodir');
        if (btEx) btEx.classList.remove('ativo');
      });
    }

    // O botão de fechar inicial do HTML; depois ele é recriado em abrirFicha().
    const btFechar = $('bt-fechar-ficha');
    if (btFechar) {
      btFechar.addEventListener('click', function () {
        if (typeof Motor3D !== 'undefined') Motor3D.limparSelecao();
        else fecharFicha();
      });
    }
  }

  /* === API pública ===================================================== */
  return {

    /** Ponto de entrada. Chamado uma vez, com o DOM pronto. */
    iniciar: function () {
      // Esta página pode não ter HUD (index.html, sobre.html).
      if (!$('painel-sensores')) return;

      ligarBotoes();

      // Ponte 3D → interface.
      document.addEventListener('peca:selecionada', function (e) {
        abrirFicha(e.detail.chave);
      });
      document.addEventListener('peca:limpa', fecharFicha);

      // Redimensionar a janela muda o tamanho útil do canvas.
      window.addEventListener('resize', function () {
        for (const chave in elementosCard) prepararCanvas(elementosCard[chave].canvas);
      });

      Telemetria.assinar(aoReceberDados);
      Telemetria.iniciar();

      registrarEvento('Sistema de monitoramento iniciado', 'normal');
    },

    // Expostas para o modo 3D do Adriel reaproveitar.
    abrirFicha: abrirFicha,
    fecharFicha: fecharFicha,
    registrarEvento: registrarEvento
  };
})();

document.addEventListener('DOMContentLoaded', function () {
  Interface.iniciar();
});
