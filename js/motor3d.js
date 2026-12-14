/* =============================================================================
 *  motor3d.js — Modelo 3D do motor (componente A-Frame)
 * -----------------------------------------------------------------------------
 *  RESPONSÁVEL: Brian Fachini
 *  MODELO 3D (arquivo .glb): Adriel Soares
 *
 *  O QUE FAZ
 *  Carrega o modelo 3D do motor, identifica cada uma das 10 peças dentro dele e
 *  expõe a API que a interface usa: selecionar peça, vista explodida, rotação
 *  conforme o RPM e cor térmica conforme a temperatura do mancal.
 *
 *  ============================================================================
 *  COMO ESTE COMPONENTE LIDA COM O MODELO IMPORTADO
 *  ============================================================================
 *  Um .glb baixado da internet vem com os nós nomeados pelo autor original —
 *  coisas como "Cylinder.001" ou "Part_12". Nossa aplicação precisa falar em
 *  "carcaca", "eixo", "rolamentoDianteiro", porque é assim que a ficha técnica
 *  do fichas.js e o painel do interface.js se entendem.
 *
 *  A ponte entre os dois mundos é o MAPA_NOS abaixo: nome do nó no arquivo →
 *  chave do contrato. É a ÚNICA coisa que precisa ser ajustada quando o modelo
 *  definitivo chegar.
 *
 *  Se o modelo ainda não existir, ou se nenhum nó for reconhecido, o componente
 *  monta um motor de reserva com primitivas geométricas. Isso garante que o
 *  Augusto e o Adriel consigam trabalhar sem esperar a conversão ficar pronta,
 *  e que a apresentação não dependa de um arquivo único.
 *
 *  USO NA CENA
 *    <a-entity motor-industrial="src: #modeloMotor"></a-entity>   com modelo
 *    <a-entity motor-industrial></a-entity>                        sem modelo
 *
 *  ⚠️ A API pública Motor3D e os eventos disparados são contrato com o
 *     interface.js (Augusto) e com o visualizador.html (Adriel).
 *     Ver docs/contratos.md, seção 3.
 * ========================================================================== */

'use strict';

/* ---------------------------------------------------------------------------
 * As 10 peças do contrato. A ordem aqui é a ordem da lista lateral.
 * Precisa bater com as chaves de MOTOR.pecas em fichas.js.
 * ------------------------------------------------------------------------ */
const PECAS_CONTRATO = [
  'carcaca', 'estator', 'rotor', 'eixo', 'rolamentoDianteiro',
  'rolamentoTraseiro', 'ventoinha', 'caixaLigacao', 'base', 'placa'
];

/* ---------------------------------------------------------------------------
 * MAPA_NOS — tradução dos nomes do arquivo .glb para as chaves do contrato.
 *
 * ⚠️ É AQUI QUE SE AJUSTA O MODELO NOVO. Para descobrir os nomes reais, abra
 *    a página com o modelo carregado e rode no console do navegador:
 *
 *        Motor3D.listarNosDoModelo()
 *
 *    Ele imprime todos os nós encontrados. Copie os nomes para cá.
 *
 * As comparações ignoram maiúsculas, acentos e separadores, então "Caixa de
 * Ligação", "caixa_ligacao" e "CAIXA-LIGACAO" caem todos na mesma chave sem
 * precisar de linha extra.
 * ------------------------------------------------------------------------ */
const MAPA_NOS = {
  // nome no arquivo            chave do contrato
  'housing':                    'carcaca',
  'frame':                      'carcaca',
  'body':                       'carcaca',
  'stator':                     'estator',
  'winding':                    'estator',
  'rotor':                      'rotor',
  'shaft':                      'eixo',
  'axle':                       'eixo',
  'bearingfront':               'rolamentoDianteiro',
  'frontbearing':               'rolamentoDianteiro',
  'bearingrear':                'rolamentoTraseiro',
  'rearbearing':                'rolamentoTraseiro',
  'fan':                        'ventoinha',
  'cooler':                     'ventoinha',
  'terminalbox':                'caixaLigacao',
  'junctionbox':                'caixaLigacao',
  'base':                       'base',
  'foot':                       'base',
  'feet':                       'base',
  'nameplate':                  'placa',
  'plate':                      'placa',
  'label':                      'placa'
};

/* Peças que acompanham a rotação do eixo. */
const PECAS_GIRANTES = ['rotor', 'eixo', 'ventoinha'];

/* Peças que mudam de cor conforme a temperatura do mancal. */
const PECAS_TERMICAS = ['carcaca', 'rolamentoDianteiro'];

/* ---------------------------------------------------------------------------
 * Direção em que cada peça se afasta na vista explodida.
 *
 * Um diagrama de montagem de motor separa as peças ao longo do eixo (as
 * internas) e para cima ou para baixo (as externas). Calcular a direção
 * automaticamente, a partir do centro de cada peça, produz um resultado
 * confuso: peças centradas no eixo não têm direção radial definida.
 *
 * Estas direções valem para o modelo de reserva, cuja geometria conhecemos.
 * Para um modelo importado, a direção é calculada a partir da posição real
 * de cada peça — ver guardarPosicoes().
 * ------------------------------------------------------------------------ */
const DESLOCAMENTO_EXPLOSAO = {
  // A carcaça é a referência: fica parada e todas as outras saem de dentro
  // ou de cima dela.
  carcaca:            { x:  0.00, y:  0.00, z:  0.00 },

  // Eixo vertical: o que se monta por cima e por baixo.
  caixaLigacao:       { x:  0.00, y:  0.36, z:  0.00 },
  base:               { x:  0.00, y: -0.32, z:  0.00 },

  // Profundidade: a plaqueta sai da lateral, o estator sai pelo fundo.
  placa:              { x:  0.00, y:  0.14, z:  0.34 },
  estator:            { x:  0.00, y: -0.02, z: -0.54 },

  // Lado não acionado (traseira): rolamento e ventoinha.
  rolamentoTraseiro:  { x: -0.40, y:  0.20, z:  0.00 },
  ventoinha:          { x: -0.52, y: -0.20, z:  0.00 },

  // Lado acionado (dianteira): conjunto girante e rolamento.
  rotor:              { x:  0.40, y:  0.24, z:  0.00 },
  eixo:               { x:  0.60, y: -0.02, z:  0.00 },
  rolamentoDianteiro: { x:  0.42, y: -0.28, z:  0.00 }
};

/* Distância usada quando a peça não tem deslocamento previsto — caso de um
 * modelo importado cujas peças foram reconhecidas. Aí a direção é calculada
 * a partir da posição real da peça. */
const DISTANCIA_EXPLOSAO_PADRAO = 0.22;

/* ---------------------------------------------------------------------------
 * Cores do modelo didático.
 *
 * Cada peça tem uma cor própria, de propósito. Este modelo não compete em
 * realismo com o do fabricante — ele existe para a pessoa ENXERGAR onde uma
 * peça termina e a outra começa. Com tudo cinza, o motor lê como um bloco só
 * e a lista de dez componentes não faz sentido visual.
 *
 * As cores seguem a convenção que já existe nos desenhos de manutenção:
 * cobre para enrolamento, bronze para rolamento, aço claro para o eixo.
 * ------------------------------------------------------------------------ */
const CORES_RESERVA = {
  carcaca:            '#44606f',   // azul-aço, corpo principal
  estator:            '#b87333',   // cobre do enrolamento
  rotor:              '#8d9aa6',   // aço escuro
  eixo:               '#dde4e9',   // aço polido
  rolamentoDianteiro: '#d9a05b',   // bronze
  rolamentoTraseiro:  '#d9a05b',   // bronze
  ventoinha:          '#2f7d95',   // azul-petróleo
  caixaLigacao:       '#5a7585',   // azul-aço mais claro
  base:               '#2b3a44',   // grafite
  placa:              '#e3e9ed'    // alumínio
};

/* ---------------------------------------------------------------------------
 * Normaliza um nome para comparação: minúsculas, sem acento, sem separador e
 * sem o sufixo numérico que o Blender adiciona ("Cylinder.001" → "cylinder").
 * ------------------------------------------------------------------------ */
function normalizarNome(nome) {
  return String(nome || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')  // remove acentos
    .toLowerCase()
    .replace(/\.\d+$/, '')                             // remove ".001"
    .replace(/[^a-z0-9]/g, '');                        // remove _ - espaço
}

/* Índice auxiliar: chave do contrato normalizada → chave original. */
const PECAS_NORMALIZADAS = {};
PECAS_CONTRATO.forEach(function (chave) {
  PECAS_NORMALIZADAS[normalizarNome(chave)] = chave;
});

/* Índice auxiliar: nomes do MAPA_NOS já normalizados. */
const MAPA_NORMALIZADO = {};
Object.keys(MAPA_NOS).forEach(function (nome) {
  MAPA_NORMALIZADO[normalizarNome(nome)] = MAPA_NOS[nome];
});

/* ---------------------------------------------------------------------------
 * Descobre a que peça do contrato um nó do modelo pertence.
 * Tenta, nesta ordem: nome igual à chave → MAPA_NOS → nome que contém a chave.
 * Devolve null se não reconhecer.
 * ------------------------------------------------------------------------ */
function identificarPeca(nomeDoNo) {
  const n = normalizarNome(nomeDoNo);
  if (!n) return null;

  if (PECAS_NORMALIZADAS[n]) return PECAS_NORMALIZADAS[n];
  if (MAPA_NORMALIZADO[n])   return MAPA_NORMALIZADO[n];

  // Última tentativa: o nome contém alguma das chaves conhecidas.
  for (const chaveNorm in PECAS_NORMALIZADAS) {
    if (n.indexOf(chaveNorm) !== -1) return PECAS_NORMALIZADAS[chaveNorm];
  }
  for (const nomeNorm in MAPA_NORMALIZADO) {
    if (n.indexOf(nomeNorm) !== -1) return MAPA_NORMALIZADO[nomeNorm];
  }

  return null;
}

/* ===========================================================================
 *  COMPONENTE A-FRAME
 * ======================================================================== */
AFRAME.registerComponent('motor-industrial', {

  schema: {
    src:         { type: 'string',  default: '' },    // seletor do <a-asset-item>
    comprimento: { type: 'number',  default: 0.62 },  // tamanho final em metros
    girar:       { type: 'boolean', default: true },
    clicavel:    { type: 'boolean', default: true },
    // Correção de eixos do modelo importado (CAD costuma usar Z para cima).
    rotacaoModelo: { type: 'vec3',  default: { x: -90, y: 0, z: 0 } },
    // Cor aplicada ao modelo importado quando ele não traz textura própria.
    corModelo:   { type: 'color',   default: '#5b7d8c' }
  },

  init: function () {
    this.pecas       = {};      // chave → { objetos, posicaoBase, direcao }
    this.nosDoModelo = [];      // nomes crus, para diagnóstico
    this.explodida   = false;
    this.selecionada = null;
    this.anguloEixo  = 0;
    this.usandoReserva = false;
    this.modoAtual   = null;          // 'fabricante' | 'didatico'

    window.__motorInstancia = this;

    this.trocarPara(this.data.src ? 'fabricante' : 'didatico');
  },

  /* -------------------------------------------------------------------
   * Troca o modelo exibido sem recarregar a página.
   *
   *   'fabricante' → o .glb convertido do CAD: realista, mas com as malhas
   *                  agrupadas em blocos, sem peças identificáveis
   *   'didatico'   → o modelo gerado por código: menos bonito, porém com as
   *                  10 peças separadas, clicáveis, coloridas, com vista
   *                  explodida e cor térmica
   *
   * São complementares, e é por isso que a aplicação oferece os dois: um
   * mostra como o equipamento é, o outro mostra do que ele é feito.
   * ----------------------------------------------------------------- */
  trocarPara: function (tipo) {
    if (tipo === this.modoAtual) return this.modoAtual;

    // Sem arquivo .glb configurado, só existe o didático.
    if (tipo === 'fabricante' && !this.data.src) {
      console.warn('[motor3d] nenhum .glb configurado; mantendo o modelo didático.');
      tipo = 'didatico';
    }

    this.limparCena();
    this.modoAtual = tipo;

    if (tipo === 'fabricante') this.carregarModelo();
    else                       this.montarReserva();

    return this.modoAtual;
  },

  /** Desmonta o modelo atual, deixando a entidade pronta para receber outro. */
  limparCena: function () {
    this.limparSelecao();

    this.el.removeAttribute('gltf-model');
    this.el.removeObject3D('mesh');
    while (this.el.firstChild) this.el.removeChild(this.el.firstChild);

    this.pecas       = {};
    this.nosDoModelo = [];
    this.explodida   = false;
    this.anguloEixo  = 0;
  },

  /* -------------------------------------------------------------------
   * Carrega o .glb e, quando pronto, mapeia os nós para as 10 peças.
   * ----------------------------------------------------------------- */
  carregarModelo: function () {
    const self = this;
    this.usandoReserva = false;

    this.el.setAttribute('gltf-model', this.data.src);

    this.el.addEventListener('model-loaded', function () {
      self.mapearModelo();
      self.ajustarEscala();

      /* Nenhum nó reconhecido não é motivo para descartar o modelo.
       *
       * O .glb do fabricante veio de uma conversão de CAD, que agrupou tudo
       * em poucas malhas sem nome. Ele continua valendo como representação
       * realista do equipamento — só não oferece clique por peça nem vista
       * explodida. Quem precisa disso troca para o modelo didático.
       *
       * Antes, o código caía no didático aqui e o modelo do fabricante nunca
       * chegava a aparecer. */
      if (Object.keys(self.pecas).length === 0) {
        console.info(
          '[motor3d] Modelo do fabricante exibido sem peças identificadas. ' +
          'Para ter ficha técnica por componente, use o modelo didático. ' +
          '(Rode Motor3D.listarNosDoModelo() para ver os nós do arquivo.)'
        );
      }

      self.finalizar();
    });

    this.el.addEventListener('model-error', function () {
      console.warn('[motor3d] Não foi possível carregar o modelo. Usando a reserva.');
      self.montarReserva();
    });
  },

  /* -------------------------------------------------------------------
   * Percorre a árvore do modelo e agrupa os nós por peça do contrato.
   *
   * Clonamos o material de cada malha porque modelos glTF costumam
   * compartilhar o mesmo material entre várias peças — sem clonar,
   * destacar o eixo pintaria também a carcaça.
   * ----------------------------------------------------------------- */
  mapearModelo: function () {
    const self = this;
    const raiz = this.el.getObject3D('mesh');
    if (!raiz) return;

    raiz.traverse(function (no) {
      if (!no.isMesh) return;

      self.nosDoModelo.push(no.name);

      // Procura a peça pelo nome do nó ou, se não achar, pelo nome do pai.
      const chave = identificarPeca(no.name) ||
                    identificarPeca(no.parent && no.parent.name);
      if (!chave) return;

      if (Array.isArray(no.material)) {
        no.material = no.material.map(function (m) { return m.clone(); });
      } else if (no.material) {
        no.material = no.material.clone();
      }

      if (!self.pecas[chave]) {
        self.pecas[chave] = { objetos: [], corOriginal: null };
      }
      self.pecas[chave].objetos.push(no);

      if (self.pecas[chave].corOriginal === null && no.material && no.material.color) {
        self.pecas[chave].corOriginal = no.material.color.clone();
      }
    });

    this.guardarPosicoes();
  },

  /* -------------------------------------------------------------------
   * Normaliza o tamanho e centraliza o modelo.
   * Modelos baixados vêm em unidades arbitrárias (milímetros, polegadas,
   * ou nada). Reescalamos para o comprimento real do motor e deixamos o
   * centro na origem, para ele assentar certo sobre o marcador.
   * ----------------------------------------------------------------- */
  ajustarEscala: function () {
    const objeto = this.el.getObject3D('mesh');
    if (!objeto) return;

    /* 1. Orientação.
     * Programas de CAD costumam trabalhar com Z para cima, enquanto o glTF e
     * o A-Frame usam Y. Sem corrigir, o motor aparece em pé, apoiado na
     * tampa, em vez de deitado sobre os pés. */
    const r = this.data.rotacaoModelo;
    objeto.rotation.set(
      THREE.MathUtils.degToRad(r.x),
      THREE.MathUtils.degToRad(r.y),
      THREE.MathUtils.degToRad(r.z)
    );

    /* 2. Escala.
     * Modelos baixados vêm em unidades arbitrárias — este veio em milímetros.
     * Normalizamos pelo maior lado, para o motor ter o tamanho real na cena. */
    const caixa = new THREE.Box3().setFromObject(objeto);
    const tamanho = caixa.getSize(new THREE.Vector3());
    const maior = Math.max(tamanho.x, tamanho.y, tamanho.z);
    if (maior && isFinite(maior)) {
      objeto.scale.multiplyScalar(this.data.comprimento / maior);
    }

    /* 3. Centralização, para o modelo assentar sobre o marcador. */
    const caixa2 = new THREE.Box3().setFromObject(objeto);
    objeto.position.sub(caixa2.getCenter(new THREE.Vector3()));

    this.aplicarAcabamento(objeto);
  },

  /* -------------------------------------------------------------------
   * Acabamento do modelo importado.
   *
   * O .glb veio de um conversor de CAD e chegou com um material único,
   * branco fosco e sem textura — na cena ele parecia uma peça de gesso.
   * Damos a ele um acabamento de aço pintado, que é como o equipamento
   * realmente se apresenta.
   *
   * Só mexemos em materiais SEM textura: se o modelo for trocado por outro
   * que traga suas próprias texturas, elas são preservadas.
   * ----------------------------------------------------------------- */
  aplicarAcabamento: function (objeto) {
    const cor = this.data.corModelo;

    objeto.traverse(function (no) {
      if (!no.isMesh || !no.material || no.material.map) return;

      const materiais = Array.isArray(no.material) ? no.material : [no.material];
      materiais.forEach(function (m) {
        if (m.color) m.color.set(cor);
        if ('metalness' in m) m.metalness = 0.45;
        if ('roughness' in m) m.roughness = 0.5;
      });
    });
  },

  /* -------------------------------------------------------------------
   * Guarda a posição original de cada peça e calcula a direção em que ela
   * se afasta na vista explodida: do centro do motor para fora.
   * ----------------------------------------------------------------- */
  guardarPosicoes: function () {
    const self = this;

    for (const chave in this.pecas) {
      const peca = this.pecas[chave];

      /* No modelo didático cada peça é um grupo de entidades, e é o GRUPO
       * que movemos na vista explodida — nunca as malhas por dentro dele.
       * Mexer na malha significava disputar a mesma propriedade com o
       * A-Frame, e animações sobrepostas deixavam as peças em posições
       * erradas mesmo depois de fechar a vista.
       * Num modelo importado não há grupo, então aí sim movemos os objetos. */
      if (peca.grupo) {
        peca.posicaoBase = peca.grupo.position.clone();
      } else {
        peca.posicoesBase = peca.objetos.map(function (o) {
          return o.position.clone();
        });
      }

      // Deslocamento previsto para esta peça, em metros.
      const previsto = DESLOCAMENTO_EXPLOSAO[chave];

      if (previsto) {
        peca.deslocamento = new THREE.Vector3(previsto.x, previsto.y, previsto.z);
      } else {
        // Modelo importado cujas peças foram reconhecidas: não há arranjo
        // previsto, então afastamos radialmente a partir do centro do motor.
        const caixa = new THREE.Box3();
        peca.objetos.forEach(function (o) { caixa.expandByObject(o); });
        const centro = caixa.getCenter(new THREE.Vector3());

        const dir = centro.clone();
        if (dir.length() < 1e-4) dir.set(0, 1, 0);   // peça no centro: sobe
        peca.deslocamento = dir.normalize()
                               .multiplyScalar(DISTANCIA_EXPLOSAO_PADRAO);
      }

      self.pecas[chave] = peca;
    }
  },

  /* -------------------------------------------------------------------
   * MODELO DE RESERVA — montado com primitivas, usado quando o .glb não
   * está disponível ou não pôde ser mapeado.
   *
   * Não é bonito, e não precisa ser: ele existe para a equipe não ficar
   * bloqueada e para a apresentação não depender de um arquivo único.
   * As dimensões seguem uma carcaça IEC 160M, com o eixo ao longo de X.
   * ----------------------------------------------------------------- */
  montarReserva: function () {
    const self = this;
    this.usandoReserva = true;

    /* chave → lista de primitivas { geometria, posicao, rotacao } */
    const FORMAS = {
      base: [
        { geometry: 'primitive: box; width: 0.09; height: 0.025; depth: 0.30', position: '-0.13 -0.158 0' },
        { geometry: 'primitive: box; width: 0.09; height: 0.025; depth: 0.30', position: ' 0.13 -0.158 0' }
      ],
      carcaca: [
        { geometry: 'primitive: cylinder; radius: 0.135; height: 0.42', position: '0 0 0', rotation: '0 0 90' },
        { geometry: 'primitive: cylinder; radius: 0.138; height: 0.03', position: ' 0.215 0 0', rotation: '0 0 90' },
        { geometry: 'primitive: cylinder; radius: 0.138; height: 0.03', position: '-0.215 0 0', rotation: '0 0 90' }
      ],
      estator: [
        { geometry: 'primitive: cylinder; radius: 0.112; height: 0.40', position: '0 0 0', rotation: '0 0 90' }
      ],
      rotor: [
        { geometry: 'primitive: cylinder; radius: 0.070; height: 0.30', position: '0 0 0', rotation: '0 0 90' }
      ],
      eixo: [
        { geometry: 'primitive: cylinder; radius: 0.021; height: 0.72', position: '0.05 0 0', rotation: '0 0 90' }
      ],
      rolamentoDianteiro: [
        { geometry: 'primitive: torus; radius: 0.045; radiusTubular: 0.014', position: '0.235 0 0', rotation: '0 90 0' }
      ],
      rolamentoTraseiro: [
        { geometry: 'primitive: torus; radius: 0.034; radiusTubular: 0.011', position: '-0.235 0 0', rotation: '0 90 0' }
      ],
      ventoinha: [
        // Cubo da ventoinha.
        { geometry: 'primitive: cylinder; radius: 0.030; height: 0.045', position: '-0.285 0 0', rotation: '0 0 90' },
        // Tampa defletora: cilindro aberto que envolve as pás e direciona o ar
        // sobre as aletas. Sem ela o motor parecia ter a ventoinha exposta,
        // o que além de feio contraria a NR-12.
        { geometry: 'primitive: cylinder; radius: 0.145; height: 0.10; openEnded: true',
          position: '-0.295 0 0', rotation: '0 0 90', cor: '#24606f' },
        // Grade traseira do defletor.
        { geometry: 'primitive: circle; radius: 0.145', position: '-0.346 0 0',
          rotation: '0 -90 0', cor: '#1d4f5c' }
      ],
      caixaLigacao: [
        { geometry: 'primitive: box; width: 0.16; height: 0.085; depth: 0.13', position: '0 0.175 0' },
        { geometry: 'primitive: box; width: 0.168; height: 0.014; depth: 0.138', position: '0 0.224 0', cor: '#425c6b' },
        // Prensa-cabos, por onde entra a alimentação.
        { geometry: 'primitive: cylinder; radius: 0.013; height: 0.035', position: '-0.04 0.168 -0.077', rotation: '90 0 0', cor: '#2b3a44' },
        { geometry: 'primitive: cylinder; radius: 0.013; height: 0.035', position: ' 0.04 0.168 -0.077', rotation: '90 0 0', cor: '#2b3a44' }
      ],
      placa: [
        // Base rebaixada da plaqueta, para ela não parecer flutuando.
        { geometry: 'primitive: box; width: 0.105; height: 0.060; depth: 0.006',
          position: '0 0.035 0.152', cor: '#8fa3ae' },
        { geometry: 'primitive: plane; width: 0.092; height: 0.048', position: '0 0.035 0.156' }
      ]
    };

    /* Aletas de refrigeração: 20 barras radiais em volta da carcaça, num tom
     * mais claro que o corpo para que a superfície aletada se leia de longe.
     * O trecho de cima é pulado, porque ali fica a caixa de ligação. */
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * 360;
      if (ang > 66 && ang < 114) continue;              // vão da caixa
      FORMAS.carcaca.push({
        geometry: 'primitive: box; width: 0.40; height: 0.020; depth: 0.012',
        position: '0 ' + (0.144 * Math.cos(ang * Math.PI / 180)).toFixed(4) +
                  ' ' + (0.144 * Math.sin(ang * Math.PI / 180)).toFixed(4),
        rotation: (-ang).toFixed(2) + ' 0 0',
        cor: '#54737f'
      });
    }

    /* Pás da ventoinha: 8 lâminas em volta do cubo. */
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * 360;
      FORMAS.ventoinha.push({
        geometry: 'primitive: box; width: 0.030; height: 0.075; depth: 0.008',
        position: '-0.285 ' + (0.062 * Math.cos(ang * Math.PI / 180)).toFixed(4) +
                  ' ' + (0.062 * Math.sin(ang * Math.PI / 180)).toFixed(4),
        rotation: (-ang).toFixed(2) + ' 0 20',
        cor: '#3a93ad'
      });
    }

    /* Cria uma entidade por primitiva, agrupada pela peça a que pertence. */
    PECAS_CONTRATO.forEach(function (chave) {
      const formas = FORMAS[chave];
      if (!formas) return;

      const grupo = document.createElement('a-entity');
      grupo.setAttribute('data-peca', chave);

      formas.forEach(function (forma) {
        const parte = document.createElement('a-entity');
        parte.setAttribute('geometry', forma.geometry);
        parte.setAttribute('material', {
          // Uma forma pode ter cor própria (aletas, tampa, prensa-cabo);
          // sem isso, herda a cor da peça.
          color: forma.cor || CORES_RESERVA[chave],
          metalness: 0.55,
          roughness: 0.45,
          side: forma.geometry.indexOf('plane') !== -1 ? 'double' : 'front'
        });
        parte.setAttribute('position', forma.position);
        if (forma.rotation) parte.setAttribute('rotation', forma.rotation);
        parte.classList.add('clicavel');
        grupo.appendChild(parte);
      });

      self.el.appendChild(grupo);

      // Registra a peça no mesmo formato usado pelo modelo importado,
      // para que o resto do componente não precise saber a diferença.
      grupo.addEventListener('loaded', function () {
        const objetos = [];
        grupo.object3D.traverse(function (o) { if (o.isMesh) objetos.push(o); });

        self.pecas[chave] = {
          objetos: objetos,
          corOriginal: new THREE.Color(CORES_RESERVA[chave]),
          grupo: grupo.object3D
        };

        if (Object.keys(self.pecas).length === PECAS_CONTRATO.length) {
          self.guardarPosicoes();
          self.finalizar();
        }
      });
    });
  },

  /* -------------------------------------------------------------------
   * Liga a interação e avisa que o modelo está pronto.
   * ----------------------------------------------------------------- */
  finalizar: function () {
    if (this.data.clicavel) this.ligarCliques();

    const total = Object.keys(this.pecas).length;

    console.log('[motor3d] pronto —', total, 'peças identificadas',
      '(modelo ' + this.modoAtual + ')');

    // O detalhe permite à interface saber se há peças clicáveis neste modelo.
    document.dispatchEvent(new CustomEvent('motor:pronto', {
      detail: { modo: this.modoAtual, pecas: total }
    }));
  },

  /* -------------------------------------------------------------------
   * Clique nas peças.
   *
   * Num modelo importado o raycaster acerta a malha interna, e não a
   * entidade. Por isso lemos evt.detail.intersection.object e subimos a
   * árvore até achar um nó que pertença a alguma peça mapeada.
   * ----------------------------------------------------------------- */
  ligarCliques: function () {
    const self = this;

    // A entidade inteira precisa ser alvo do raycaster.
    this.el.classList.add('clicavel');

    this.el.addEventListener('click', function (evt) {
      const alvo = evt.detail && evt.detail.intersection
        ? evt.detail.intersection.object
        : null;
      if (!alvo) return;

      const chave = self.pecaDoObjeto(alvo);
      if (chave) self.selecionar(chave);
    });
  },

  /** Descobre a que peça um objeto 3D pertence, subindo pela hierarquia. */
  pecaDoObjeto: function (objeto) {
    let no = objeto;
    while (no) {
      for (const chave in this.pecas) {
        if (this.pecas[chave].objetos.indexOf(no) !== -1) return chave;
      }
      no = no.parent;
    }
    return null;
  },

  /* -------------------------------------------------------------------
   * Gira as peças solidárias ao eixo, na velocidade lida da telemetria.
   * Chamado pelo A-Frame a cada quadro; dt vem em milissegundos.
   * ----------------------------------------------------------------- */
  tick: function (tempo, dt) {
    if (!this.data.girar || typeof Telemetria === 'undefined') return;

    const rpm = Telemetria.leitura('rotacao') || 0;

    // Atualiza a cor térmica mesmo com o motor parado (ele esfria devagar).
    this.atualizarCorTermica();

    if (rpm < 1) return;

    // rpm → radianos por milissegundo
    this.anguloEixo += (rpm * 2 * Math.PI) / 60 / 1000 * dt;

    const self = this;
    PECAS_GIRANTES.forEach(function (chave) {
      const peca = self.pecas[chave];
      if (!peca) return;

      // No modelo de reserva o eixo do motor é X; num modelo importado,
      // usamos o eixo mais longo da peça como eixo de rotação.
      if (peca.grupo) {
        peca.grupo.rotation.x = self.anguloEixo;
      } else {
        peca.objetos.forEach(function (o) { o.rotation.x = self.anguloEixo; });
      }
    });
  },

  /* -------------------------------------------------------------------
   * Cor térmica: carcaça e rolamento dianteiro esquentam visualmente.
   *   até 62 °C  → cor original
   *   62 a 80 °C → interpola para laranja
   *   acima de 80 → interpola para vermelho
   * ----------------------------------------------------------------- */
  atualizarCorTermica: function () {
    if (typeof Telemetria === 'undefined') return;

    const t = Telemetria.leitura('temperatura') || 0;
    const self = this;

    const LARANJA  = new THREE.Color('#ff7a1a');
    const VERMELHO = new THREE.Color('#f85149');

    PECAS_TERMICAS.forEach(function (chave) {
      const peca = self.pecas[chave];
      if (!peca || !peca.corOriginal) return;

      let cor;
      if (t <= 62) {
        cor = peca.corOriginal;
      } else if (t <= 80) {
        cor = peca.corOriginal.clone().lerp(LARANJA, (t - 62) / 18);
      } else {
        cor = LARANJA.clone().lerp(VERMELHO, Math.min((t - 80) / 15, 1));
      }

      peca.objetos.forEach(function (o) {
        if (o.material && o.material.color) o.material.color.copy(cor);
      });
    });
  },

  /* -------------------------------------------------------------------
   * Seleção: destaca a peça e avisa a interface.
   * ----------------------------------------------------------------- */
  selecionar: function (chave) {
    if (!this.pecas[chave]) {
      console.warn('[motor3d] peça não encontrada no modelo:', chave);
      return;
    }

    this.limparSelecao();
    this.selecionada = chave;

    this.pecas[chave].objetos.forEach(function (o) {
      if (!o.material) return;
      if (o.material.emissive) {
        o.material.emissive.set('#ff7a1a');
        o.material.emissiveIntensity = 0.55;
      }
    });

    document.dispatchEvent(new CustomEvent('peca:selecionada', {
      detail: { chave: chave }
    }));
  },

  /** Remove o destaque da peça atualmente selecionada. */
  limparSelecao: function () {
    if (!this.selecionada) return;

    const peca = this.pecas[this.selecionada];
    if (peca) {
      peca.objetos.forEach(function (o) {
        if (o.material && o.material.emissive) {
          o.material.emissive.set('#000000');
          o.material.emissiveIntensity = 0;
        }
      });
    }

    this.selecionada = null;
    document.dispatchEvent(new CustomEvent('peca:limpa'));
  },

  /* -------------------------------------------------------------------
   * Vista explodida.
   *
   * Cada peça vai para o lugar definido em DESLOCAMENTO_EXPLOSAO, montando
   * um arranjo em estrela em torno da carcaça: o que é de cima sobe, o que é
   * de baixo desce, o conjunto girante sai pela dianteira e a ventoinha pela
   * traseira. A carcaça fica parada, servindo de referência.
   *
   * A versão anterior calculava a direção a partir do centro de cada peça e
   * multiplicava por uma distância única. Como quase todas as peças de um
   * motor são concêntricas, as direções saíam quase iguais e as peças se
   * empilhavam uma sobre a outra, o que deixava a vista ilegível.
   * ----------------------------------------------------------------- */
  alternarExplodida: function () {
    this.explodida = !this.explodida;

    const aberta = this.explodida;
    const self = this;

    for (const chave in this.pecas) {
      const peca = this.pecas[chave];
      if (!peca.deslocamento) continue;

      // Caminho normal: move o grupo inteiro da peça.
      if (peca.grupo && peca.posicaoBase) {
        const destino = aberta
          ? peca.posicaoBase.clone().add(peca.deslocamento)
          : peca.posicaoBase.clone();

        self.animarPosicao(peca.grupo, destino, 420);
        continue;
      }

      // Modelo importado: não há grupo, então movemos cada objeto.
      if (!peca.posicoesBase) continue;

      peca.objetos.forEach(function (o, i) {
        const base = peca.posicoesBase[i];
        if (!base) return;

        self.animarPosicao(o, aberta ? base.clone().add(peca.deslocamento)
                                     : base.clone(), 420);
      });
    }

    return this.explodida;
  },

  /* -------------------------------------------------------------------
   * Interpola a posição de um objeto 3D até o destino, em milissegundos.
   *
   * Cada objeto guarda o identificador da animação em curso. Ao começar uma
   * nova, a anterior é invalidada — sem isso, tocar duas vezes seguidas no
   * botão deixava duas animações escrevendo na mesma posição ao mesmo tempo,
   * e a peça parava num lugar que não era nem o montado nem o explodido.
   * ----------------------------------------------------------------- */
  animarPosicao: function (objeto, destino, duracao) {
    const ticket = (objeto.__animacao || 0) + 1;
    objeto.__animacao = ticket;

    const inicio = objeto.position.clone();
    const t0 = performance.now();

    function passo(agora) {
      if (objeto.__animacao !== ticket) return;      // foi substituída

      const k = Math.min((agora - t0) / duracao, 1);
      const e = 1 - (1 - k) * (1 - k);               // easeOutQuad
      objeto.position.lerpVectors(inicio, destino, e);

      if (k < 1) requestAnimationFrame(passo);
      else objeto.position.copy(destino);            // encerra exato
    }

    requestAnimationFrame(passo);
  },

  /** Volta ao estado inicial: montado e sem seleção. */
  resetar: function () {
    this.limparSelecao();
    if (this.explodida) this.alternarExplodida();
  }
});

/* ===========================================================================
 *  API PÚBLICA — objeto global Motor3D
 *  Consumida pelo interface.js (Augusto) e pelo visualizador.html (Adriel).
 *  Ver docs/contratos.md, seção 3.
 * ======================================================================== */
const Motor3D = {

  /** Destaca a peça e dispara 'peca:selecionada'. */
  selecionarPeca: function (chave) {
    if (window.__motorInstancia) window.__motorInstancia.selecionar(chave);
  },

  /** Remove o destaque atual e dispara 'peca:limpa'. */
  limparSelecao: function () {
    if (window.__motorInstancia) window.__motorInstancia.limparSelecao();
  },

  /** Liga/desliga a vista explodida. Retorna o novo estado. */
  alternarExplodida: function () {
    return window.__motorInstancia
      ? window.__motorInstancia.alternarExplodida()
      : false;
  },

  /** Volta à vista montada, sem seleção. */
  resetar: function () {
    if (window.__motorInstancia) window.__motorInstancia.resetar();
  },

  /** Chaves das peças efetivamente presentes no modelo carregado. */
  listarPecas: function () {
    if (!window.__motorInstancia) return [];
    // Devolve na ordem do contrato, e não na ordem em que foram achadas.
    return PECAS_CONTRATO.filter(function (chave) {
      return !!window.__motorInstancia.pecas[chave];
    });
  },

  /** true quando o modelo já foi construído na cena. */
  pronto: function () {
    return !!(window.__motorInstancia &&
              Object.keys(window.__motorInstancia.pecas).length > 0);
  },

  /** true se está usando o modelo didático em vez do .glb. */
  usandoReserva: function () {
    return !!(window.__motorInstancia && window.__motorInstancia.usandoReserva);
  },

  /**
   * Troca o modelo exibido: 'fabricante' (o .glb) ou 'didatico' (por código).
   * Retorna o modo que ficou ativo.
   */
  trocarModelo: function (tipo) {
    return window.__motorInstancia
      ? window.__motorInstancia.trocarPara(tipo)
      : null;
  },

  /** Alterna entre os dois modelos. Retorna o modo que ficou ativo. */
  alternarModelo: function () {
    const inst = window.__motorInstancia;
    if (!inst) return null;
    return inst.trocarPara(inst.modoAtual === 'didatico' ? 'fabricante' : 'didatico');
  },

  /** 'fabricante' | 'didatico' */
  modeloAtual: function () {
    return window.__motorInstancia ? window.__motorInstancia.modoAtual : null;
  },

  /* -------------------------------------------------------------------
   * FERRAMENTA DE DIAGNÓSTICO — use ao integrar um modelo novo.
   * Imprime todos os nós do .glb e diz quais foram reconhecidos.
   * Rode no console do navegador: Motor3D.listarNosDoModelo()
   * ----------------------------------------------------------------- */
  listarNosDoModelo: function () {
    const inst = window.__motorInstancia;
    if (!inst) {
      console.log('O modelo ainda não foi carregado.');
      return [];
    }

    console.log('--- Nós encontrados no modelo ---');
    inst.nosDoModelo.forEach(function (nome) {
      const chave = identificarPeca(nome);
      console.log((chave ? '✅ ' : '❌ ') + nome + (chave ? '  →  ' + chave : '  (não reconhecido)'));
    });

    const faltando = PECAS_CONTRATO.filter(function (c) { return !inst.pecas[c]; });
    if (faltando.length) {
      console.log('--- Peças do contrato sem correspondência ---');
      console.log(faltando.join(', '));
      console.log('Acrescente os nomes certos no MAPA_NOS, em js/motor3d.js.');
    }

    return inst.nosDoModelo;
  }
};
