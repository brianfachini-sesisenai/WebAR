# Parte de Adriel Soares

**Responsabilidade:** Modo 3D sem câmera, controle de câmera orbital e módulo integrado de visualização 3D + WebAR (branch `feat/Modo-3D-e-controle-de-câmera-orbital`)

## Arquivos que eu desenvolvi

- `visualizador.html` — Página principal do módulo de visualização, contendo sidebar lateral (adaptável para gaveta e barra inferior em dispositivos móveis), alternância sem recarregamento entre Modo 3D e Realidade Aumentada (WebAR), controles flutuantes, indicadores de carregamento/erro e modal do marcador Hiro.
- `css/visualizacao.css` — Estilização responsiva do visualizador e da sidebar, utilizando as variáveis de tema definidas em `css/base.css`.
- `js/model-loader.js` — Catálogo de modelos GLB, carregamento via `GLTFLoader` com barra de progresso e cache em memória, correção automática de normais ausentes, ajuste de materiais PBR metálicos, centralização/normalização de escala e descarte de recursos WebGL (`disposeObject`).
- `js/orbita.js` — Controle de câmera orbital baseado no `OrbitControls` do Three.js, com damping suave, gestos de toque (rotação com 1 dedo, pinça para zoom e 2 dedos para pan), limites verticais e de distância, enquadramento automático pelo bounding sphere e reset animado (botão ou duplo clique/toque).
- `js/viewer3d.js` — Gerenciamento da cena Three.js (câmera de perspectiva, iluminação de estúdio com sombras suaves, ambiente PBR via `RoomEnvironment`, piso de referência em grade, `ResizeObserver` e renderização sob demanda).
- `js/ar-viewer.js` — Módulo de Realidade Aumentada (WebAR) com `@ar-js-org/ar.js` (ESM) e Three.js: validação de HTTPS e API de câmera, rastreamento do marcador Hiro (`markers/patt.hiro` + `markers/camera_para.dat`), suavização de pose (`ArSmoothedControls`), feedback de perda/ganho de rastreamento e encerramento completo das trilhas de vídeo (`MediaStreamTrack.stop()`) ao sair do modo AR.
- `js/main.js` — Orquestração da interface, troca exclusiva entre Modo 3D e WebAR (impedindo duas sessões de renderização ou câmera simultâneas) e leitura dos metadados técnicos de `js/fichas.js`.
- `3D/ImageToStl.com_132S_LEFT.glb` — Modelo 3D industrial do motor IEC 132S convertido para o formato GLB.
- `markers/camera_para.dat` e `markers/patt.hiro` — Arquivos locais de calibração da câmera e padrão Hiro utilizados pelo AR.js.

## O que eu implementei

Construí o módulo completo de visualização interativa para componentes industriais em `.glb`, integrado ao repositório compartilhado sem sobrescrever os arquivos desenvolvidos pelos demais integrantes.

No **Modo 3D**, o modelo `3D/ImageToStl.com_132S_LEFT.glb` é carregado via `GLTFLoader`, centralizado sobre um piso de referência e iluminado com ambiente PBR procedural (`RoomEnvironment`) e iluminação de três pontos. O usuário pode rotacionar em torno do objeto, aplicar zoom, deslocar o enquadramento (pan), ativar rotação automática, alternar modo malha (wireframe), ocultar o piso e restaurar a câmera inicial por botão ou duplo clique/toque.

No **Modo Realidade Aumentada (WebAR)**, o visualizador 3D é pausado e ocultado, a câmera do dispositivo é inicializada pelo AR.js e o mesmo modelo GLB é ancorado sobre o marcador físico Hiro com suavização de pose (`ArSmoothedControls`). A perspectiva é controlada exclusivamente pela movimentação física do dispositivo ao redor do marcador, sem conflito com `OrbitControls`. Ao retornar ao Modo 3D ou fechar a página, todas as trilhas da câmera e o contexto WebGL AR são encerrados imediatamente.

## Decisões técnicas

- **Three.js 0.164.0 + `@ar-js-org/ar.js@3.4.7` via ES Modules (`importmap`):** permitiu manter um único pipeline Three.js compartilhado entre o Modo 3D e o WebAR, com carregamento sob demanda (*lazy import*) do módulo AR apenas quando o usuário entra no modo Realidade Aumentada.
- **Arquivos `camera_para.dat` e `patt.hiro` hospedados localmente em `markers/`:** elimina falhas de CORS e reduz a latência de inicialização do ARToolKit em redes móveis.
- **Renderização sob demanda no Modo 3D:** o loop `requestAnimationFrame` roda apenas durante interação, inércia (damping), animação de reset ou auto-rotação, reduzindo consumo de bateria e aquecimento em dispositivos móveis.
- **Preservação das variáveis de `css/base.css` e leitura de `js/fichas.js`:** garante identidade visual unificada com o restante do site sem editar arquivos de outros integrantes.

## Dificuldades e como resolvi

1. **Ausência de normais e material fosco no arquivo GLB convertido de STL:** ao inspecionar o cabeçalho glTF de `ImageToStl.com_132S_LEFT.glb`, identifiquei que as malhas possuíam apenas o atributo `POSITION` (sem `NORMAL`) e material totalmente fosco (`metalness: 0, roughness: 1`). Resolvi no `js/model-loader.js` chamando `geometry.computeVertexNormals()` automaticamente quando ausentes e aplicando materiais `MeshStandardMaterial` metálicos com iluminação `RoomEnvironment`.
2. **Alinhamento óptico entre o vídeo da câmera e o canvas WebGL dentro de um layout com sidebar:** o `ArToolkitSource` padrão posiciona o vídeo relativo à janela inteira (`document.body`). Resolvi encapsulando o `<video>` e o `<canvas>` dentro do contêiner `#ar-stage` e aplicando a mesma dimensão proporcional *cover* a ambos, preservando a projeção exata do marcador em telas desktop, tablet e celular.
3. **Prevenção de sessões simultâneas de câmera e vazamento de memória WebGL:** criei trava de transição no `js/main.js`, liberação recursiva de geometrias/materiais (`disposeObject`) e encerramento explícito de todos os `MediaStreamTrack` ao sair do modo AR ou fechar a aba (`pagehide`).

## Referências que usei

- Documentação oficial do Three.js — https://threejs.org/docs/
- Three.js OrbitControls — https://threejs.org/docs/#examples/en/controls/OrbitControls
- Three.js GLTFLoader — https://threejs.org/docs/#examples/en/loaders/GLTFLoader
- Documentação oficial do AR.js — https://ar-js-org.github.io/AR.js-Docs/
- MDN Web Docs (MediaDevices.getUserMedia & WebGL) — https://developer.mozilla.org/
