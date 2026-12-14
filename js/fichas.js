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
 *    [x] Preencher MOTOR.identificacao com os dados de placa (nameplate)
 *    [x] Preencher as 10 peças de MOTOR.pecas (estrutura abaixo)
 *    [x] Citar as normas aplicáveis em cada peça onde fizer sentido:
 *          NR-10 .............. risco elétrico, bloqueio e etiquetagem (LOTO)
 *          NR-12 .............. máquinas e partes móveis
 *          ISO 10816-3 ........ limiares de vibração (grupo 2, base rígida)
 *          ABNT NBR 17094-1 ... motores de indução
 *    [x] Montar a página sobre.html com a equipe e as referências
 *
 *  ⚠️ NÃO MUDE AS CHAVES de MOTOR.pecas. Elas são iguais aos atributos
 *     data-peca do modelo 3D — se mudar, clicar na peça não abre ficha nenhuma.
 *     Ver docs/contratos.md, seção 2.
 * ========================================================================== */

'use strict';

const MOTOR = {

  /* Dados de placa do ativo (coerentes com js/telemetria.js e carcaça IEC 160M). */
  identificacao: {
    tag: 'MOT-TR-1042',
    descricao: 'Motor de indução trifásico com rotor gaiola de esquilo — acionamento de bomba centrífuga de processo',
    local: 'Casa de Bombas — Linha de Utilidades 02 (Sistema de Refrigeração Industrial)',
    especificacoes: [
      { rotulo: 'Norma construtiva',    valor: 'ABNT NBR 17094-1 (IR3 Premium)' },
      { rotulo: 'Potência nominal',     valor: '15 kW (20 cv)' },
      { rotulo: 'Carcaça',              valor: 'IEC 160M (forma construtiva B3D)' },
      { rotulo: 'Polos / Frequência',   valor: '4 polos · 60 Hz' },
      { rotulo: 'Rotação nominal',      valor: '1765 rpm' },
      { rotulo: 'Tensão nominal',       valor: '380 V (Δ) / 660 V (Y) — Trifásico' },
      { rotulo: 'Corrente nominal (In)', valor: '28,8 A em 380 V (Ip/In = 7,8)' },
      { rotulo: 'Rendimento nominal',   valor: '93,0 % (100 % carga)' },
      { rotulo: 'Fator de potência',    valor: '0,85 (cos φ)' },
      { rotulo: 'Regime / Fator serv.', valor: 'S1 (contínuo) · FS 1,15' },
      { rotulo: 'Grau de proteção',     valor: 'IP55' },
      { rotulo: 'Classe de isolamento', valor: 'F (155 °C) · elevação B (ΔT 80 K)' },
      { rotulo: 'Refrigeração',         valor: 'IC411 (TEFC — ventilação externa)' },
      { rotulo: 'Rolamentos (LA / LNA)', valor: '6309-2Z-C3 / 6209-2Z-C3' },
      { rotulo: 'Limiares térmicos LA', valor: 'Alarme 80 °C · Trip 95 °C (PT100)' },
      { rotulo: 'Limiares de vibração', valor: 'Alarme 4,5 mm/s · Trip 7,1 mm/s RMS (ISO 10816-3)' },
      { rotulo: 'Massa aproximada',     valor: '112 kg' }
    ]
  },

  /* ---------------------------------------------------------------------
   * Ficha técnica de cada um dos 10 componentes clicáveis na cena 3D.
   * Chaves vinculadas ao atributo data-peca de js/motor3d.js.
   * ------------------------------------------------------------------- */
  pecas: {

    carcaca: {
      nome: 'Carcaça e aletas de refrigeração',
      funcao: 'Estrutura mecânica externa que protege o estator contra agentes ambientais (poeira e umidade), suporta os mancais e dissipa o calor gerado pelas perdas elétricas e magnéticas por meio das aletas longitudinais.',
      dados: [
        { rotulo: 'Padrão dimensional', valor: 'Carcaça IEC 160M (ABNT NBR 17094-1)' },
        { rotulo: 'Material',           valor: 'Ferro fundido cinzento FC-200' },
        { rotulo: 'Grau de proteção',   valor: 'IP55 (protegido contra poeira e jatos d’água)' },
        { rotulo: 'Método de resfriamento', valor: 'IC411 — superfície aletada com ventilação externa' },
        { rotulo: 'Acabamento',         valor: 'Pintura epóxi industrial anticorrosiva' }
      ],
      manutencao: 'Manter as aletas limpas e livres de poeira, óleo ou fibras que reduzam a troca térmica. Realizar inspeção termográfica periódica para identificar pontos quentes anômalos na carcaça.',
      risco: 'NR-12 — Superfície quente em regime contínuo (pode ultrapassar 70 °C); aguardar resfriamento ou utilizar EPI térmico adequado antes do contato direto.'
    },

    estator: {
      nome: 'Estator e enrolamento',
      funcao: 'Parte fixa eletromagnética do motor. Quando alimentado por tensão trifásica de 380 V / 60 Hz, produz o campo magnético girante a 1800 rpm síncronos que induz corrente no rotor e gera o conjugado mecânico.',
      dados: [
        { rotulo: 'Núcleo magnético',   valor: 'Chapas de aço silício laminado de baixas perdas' },
        { rotulo: 'Enrolamento',        valor: 'Cobre eletrolítico esmaltado impregnado a vácuo' },
        { rotulo: 'Classe de isolamento', valor: 'Classe F (limite 155 °C · ΔT 80 K)' },
        { rotulo: 'Alimentação',        valor: '380 V (Δ) / 660 V (Y) · 60 Hz · 4 polos' },
        { rotulo: 'Corrente nominal',   valor: '28,8 A em 380 V (Ip/In = 7,8 na partida direta)' },
        { rotulo: 'Norma aplicável',    valor: 'ABNT NBR 17094-1 (requisitos de desempenho e ensaios)' }
      ],
      manutencao: 'Medir resistência de isolamento (megôhmetro) e índice de polarização semestralmente, além de verificar equilíbrio de correntes entre fases e resistência ôhmica dos enrolamentos.',
      risco: 'NR-10 — Circuito energizado em 380 V trifásico. Qualquer intervenção exige desenergização completa, bloqueio e etiquetagem (LOTO), constatação de ausência de tensão e profissional autorizado.'
    },

    rotor: {
      nome: 'Rotor gaiola de esquilo',
      funcao: 'Parte girante interna do motor. As correntes induzidas pelo campo girante do estator interagem com o fluxo magnético, produzindo torque no eixo a 1765 rpm nominais (escorregamento aproximado de 1,9 %).',
      dados: [
        { rotulo: 'Tipo construtivo',   valor: 'Gaiola de esquilo em alumínio injetado sob pressão' },
        { rotulo: 'Núcleo',             valor: 'Pacote de chapas de aço silício empilhadas no eixo' },
        { rotulo: 'Rotação nominal',    valor: '1765 rpm (síncrona: 1800 rpm · 4 polos)' },
        { rotulo: 'Balanceamento',      valor: 'Dinâmico em dois planos (grau G 2,5)' },
        { rotulo: 'Norma de vibração',  valor: 'ISO 10816-3 (Grupo 2 — máquinas 15 a 300 kW)' }
      ],
      manutencao: 'Monitorar assinatura de corrente (MCSA) e espectro de vibração para detectar precocemente barras quebradas, excentricidade de entreferro ou desbalanceamento dinâmico.',
      risco: 'NR-12 — Conjunto rotativo de alta inércia. Nunca abrir o motor ou tentar frear o rotor manualmente antes da parada total e bloqueio elétrico (LOTO).'
    },

    eixo: {
      nome: 'Eixo de acionamento',
      funcao: 'Transmite a potência mecânica de 15 kW e o torque nominal (~81 N·m) do rotor até o acoplamento da bomba centrífuga, suportando esforços torsionais e radiais.',
      dados: [
        { rotulo: 'Material',           valor: 'Aço carbono beneficiado SAE 1045 / 4140' },
        { rotulo: 'Diâmetro da ponta',  valor: '42 mm (padrão IEC 160M, tolerância k6)' },
        { rotulo: 'Chaveta',            valor: '12 × 8 mm (DIN 6885)' },
        { rotulo: 'Torque nominal',     valor: '81,2 N·m a 1765 rpm' },
        { rotulo: 'Alinhamento',        valor: 'Laser recomendado (desalinhamento ≤ 0,05 mm)' }
      ],
      manutencao: 'Inspecionar batimento radial (run-out), estado da chaveta, desgaste no acoplamento elástico e realizar alinhamento a laser sempre após desmontagem ou troca de rolamentos.',
      risco: 'NR-12 — Risco grave de aprisionamento e esmagamento em eixo e acoplamento expostos. Operar o motor exclusivamente com proteção mecânica fixa e intertravada instalada.'
    },

    rolamentoDianteiro: {
      nome: 'Rolamento dianteiro (lado acionado — LA)',
      funcao: 'Sustenta a extremidade do eixo junto à carga (lado acionado), absorvendo os principais esforços radiais do acoplamento e mantendo a concentricidade do rotor no entreferro.',
      dados: [
        { rotulo: 'Designação',         valor: '6309-2Z-C3 (esferas, folga interna C3)' },
        { rotulo: 'Sensor de temperatura', valor: 'Termorresistência PT100 instalada no alojamento' },
        { rotulo: 'Limiares térmicos',  valor: 'Alarme: 80 °C · Trip (desarme): 95 °C' },
        { rotulo: 'Limiares de vibração', valor: 'Alarme: 4,5 mm/s · Trip: 7,1 mm/s RMS (ISO 10816-3)' },
        { rotulo: 'Lubrificação',       valor: 'Graxa à base de poliureia (NLGI 2)' }
      ],
      manutencao: 'Acompanhar tendência de temperatura (PT100) e vibração RMS radial em tempo real. Respeitar o intervalo de relubrificação ou substituição preventiva; aumento simultâneo de vibração e temperatura indica fadiga de pista ou falha de lubrificação.',
      risco: 'NR-12 / ISO 10816-3 — Operar acima de 7,1 mm/s RMS ou 95 °C pode causar travamento súbito do mancal, rompimento do acoplamento e danos severos ao conjunto. Acionar parada imediata.'
    },

    rolamentoTraseiro: {
      nome: 'Rolamento traseiro (lado não acionado — LNA)',
      funcao: 'Sustenta a extremidade oposta do eixo (lado da ventoinha) e permite a dilatação térmica axial livre do conjunto girante sem gerar pré-carga excessiva nos mancais.',
      dados: [
        { rotulo: 'Designação',         valor: '6209-2Z-C3 (esferas, folga interna C3)' },
        { rotulo: 'Função axial',       valor: 'Mancal livre com arruela de pré-carga ondulada' },
        { rotulo: 'Limiares de vibração', valor: 'Alarme: 4,5 mm/s · Trip: 7,1 mm/s RMS (ISO 10816-3)' },
        { rotulo: 'Lubrificação',       valor: 'Graxa à base de poliureia (NLGI 2)' }
      ],
      manutencao: 'Realizar auscultação acústica/ultrassônica e medições periódicas de vibração radial e axial. Na substituição do rolamento LA, recomenda-se trocar o conjunto LA + LNA simultaneamente.',
      risco: 'NR-12 — Acesso próximo à ventoinha traseira; executar inspeção com contato somente com o equipamento parado, desenergizado e bloqueado (LOTO).'
    },

    ventoinha: {
      nome: 'Ventoinha e defletor de ar',
      funcao: 'Acoplada diretamente à ponta traseira do eixo, força o fluxo contínuo de ar sobre as aletas da carcaça para remover o calor interno do motor em regime S1.',
      dados: [
        { rotulo: 'Sistema',            valor: 'IC411 — autoventilação externa bidirecional' },
        { rotulo: 'Material das pás',   valor: 'Polipropileno reforçado com fibra de vidro' },
        { rotulo: 'Tampa defletora',    valor: 'Chapa de aço estampada com grade de proteção' },
        { rotulo: 'Rotação',            valor: 'Solidária ao eixo (1765 rpm nominais)' }
      ],
      manutencao: 'Limpar periodicamente a tela de admissão da tampa defletora e verificar integridade das pás contra trincas ou folga no cubo, que causam vibração e perda de eficiência térmica.',
      risco: 'NR-12 — Partes girantes cortantes sob a tampa defletora. Nunca operar o motor sem a tampa defletora fixada nem introduzir ferramentas pela grade de ventilação.'
    },

    caixaLigacao: {
      nome: 'Caixa de ligação',
      funcao: 'Abriga o bloco de terminais de potência (6 bornes para fechamento Δ/Y), o terminal de aterramento e as conexões auxiliares dos sensores (PT100), com vedação contra poeira e umidade.',
      dados: [
        { rotulo: 'Configuração',       valor: '6 terminais — fechamento Δ (380 V) ou Y (660 V)' },
        { rotulo: 'Grau de proteção',   valor: 'IP55 com junta de vedação em elastômero' },
        { rotulo: 'Entrada de cabos',   valor: 'Prensa-cabo métrico M32 (potência) e M20 (PT100)' },
        { rotulo: 'Aterramento',        valor: 'Borne interno e externo de proteção (PE)' }
      ],
      manutencao: 'Reapertar conexões dos bornes conforme torque especificado, inspecionar sinais de aquecimento nos terminais, verificar integridade da junta de vedação e continuidade do aterramento.',
      risco: 'NR-10 — Risco elevado de choque elétrico e arco elétrico (380 V trifásico). Abertura permitida apenas após seccionamento, bloqueio e etiquetagem (LOTO), teste de ausência de tensão e uso de EPI classe adequada.'
    },

    base: {
      nome: 'Base e pés de fixação',
      funcao: 'Garante a ancoragem rígida do motor sobre o skid metálico, mantendo o alinhamento com a bomba acionada e reduzindo a transmissão de vibrações estruturais.',
      dados: [
        { rotulo: 'Forma construtiva',  valor: 'B3D (pés fundidos integrados à carcaça IEC 160M)' },
        { rotulo: 'Classificação de base', valor: 'Base rígida (ISO 10816-3 — Grupo 2)' },
        { rotulo: 'Fixação',            valor: '4 parafusos M12 classe 8.8 com calços calibrados' },
        { rotulo: 'Aterramento de massa', valor: 'Cordoalha de cobre conectada à malha de terra' }
      ],
      manutencao: 'Conferir torque dos chumbadores/parafusos de fixação e realizar teste de pé manco (soft foot ≤ 0,05 mm) para evitar empenamento da carcaça e aumento de vibração nos mancais.',
      risco: 'NR-12 — Soltura dos parafusos de base pode provocar desalinhamento severo e projeção de componentes do acoplamento. Parafusos frouxos exigem parada programada imediata.'
    },

    placa: {
      nome: 'Placa de identificação',
      funcao: 'Reúne permanentemente os dados nominais, elétricos, mecânicos e normativos do motor exigidos para operação segura, parametrização de relés de proteção e reposição de peças.',
      dados: [
        { rotulo: 'Material',           valor: 'Aço inoxidável AISI 304 gravado a laser' },
        { rotulo: 'Norma de marcação',  valor: 'ABNT NBR 17094-1' },
        { rotulo: 'Tag do ativo',       valor: 'MOT-TR-1042' },
        { rotulo: 'Dados principais',   valor: '15 kW · 380/660 V · 28,8 A · 1765 rpm · IP55 · IR3' },
        { rotulo: 'Rolamentos indicados', valor: 'LA 6309-2Z-C3 · LNA 6209-2Z-C3' }
      ],
      manutencao: 'Manter a placa sempre limpa, íntegra e legível; nunca pintar sobre a gravação durante serviços de manutenção na carcaça.',
      risco: null
    }
  }
};
