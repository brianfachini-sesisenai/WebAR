# Parte de André Matteussi

**Responsabilidade:** Base de dados técnica do ativo e referências normativas

## Arquivos que eu desenvolvi

- `js/fichas.js` — Base de dados técnica centralizada (`MOTOR`), contendo os dados de placa (nameplate) do motor `MOT-TR-1042` e as fichas técnicas completas dos 10 componentes clicáveis no modelo 3D.
- `sobre.html` — Página institucional e técnica do projeto com identificação da disciplina/turma, tabela de divisão da equipe, resumo dinâmico do ativo (consumido de `js/fichas.js`), referências normativas oficiais e créditos das bibliotecas de terceiros.

## O que eu implementei

Construí a camada de conteúdo técnico do gêmeo digital em `js/fichas.js`, seguindo integralmente o contrato definido em `docs/contratos.md`. Em `MOTOR.identificacao`, cadastrei os dados de placa de um motor de indução trifásico de 15 kW (20 cv), carcaça IEC 160M, 4 polos, 60 Hz, 380/660 V, 28,8 A nominais e 1765 rpm — valores alinhados exatamente com os parâmetros físicos simulados em `js/telemetria.js` e com a geometria de carcaça IEC 160M de `js/motor3d.js`.

Em `MOTOR.pecas`, elaborei as fichas das 10 peças clicáveis (`carcaca`, `estator`, `rotor`, `eixo`, `rolamentoDianteiro`, `rolamentoTraseiro`, `ventoinha`, `caixaLigacao`, `base` e `placa`), contendo nome, função operacional, dados técnicos estruturados, orientações de manutenção preventiva/preditiva e alertas de segurança vinculados às normas aplicáveis.

Em `sobre.html`, estruturei a página de créditos e embasamento normativo com HTML semântico compatível com `css/base.css` e `css/home.css`, incluindo um pequeno script que lê `MOTOR.identificacao` diretamente de `js/fichas.js` para exibir os dados do ativo sem duplicar informação técnica no HTML.

## Decisões técnicas

- **Alinhamento rigoroso entre ficha técnica e telemetria:** antes de definir os dados de placa, consultei os limiares e grandezas nominais de `js/telemetria.js` (1765 rpm, 28,8 A, 380 V, `Ip/In = 7,8`, alarme/trip de temperatura em 80 °C / 95 °C e vibração em 4,5 / 7,1 mm/s) e a carcaça `IEC 160M` de `js/motor3d.js`, garantindo coerência de engenharia entre o que aparece no HUD e o que consta nas fichas.
- **Zero duplicação de texto técnico no HTML:** em vez de escrever os dados do motor manualmente em `sobre.html`, a página carrega `js/fichas.js` e renderiza a tabela de especificações dinamicamente, mantendo uma única fonte da verdade.
- **Compatibilidade com o CSS compartilhado:** evitei estilos inline e cores em hexadecimal em `sobre.html`, utilizando apenas classes semânticas previstas no contrato visual (`.tela-home`, `.hero`, `.secao`, `.cartao`, `.bt`, `.rodape`) para que a identidade visual definida pelo Bruno seja aplicada automaticamente.
- **Respeito estrito às chaves de `MOTOR.pecas`:** mantive as 10 chaves idênticas aos atributos `data-peca` do modelo 3D para evitar que cliques em peças deixassem de abrir a ficha correspondente na interface do Augusto.

## Dificuldades e como resolvi

- **Sincronização inicial do repositório Git:** ao executar `git pull`, ocorreu o erro `fatal: refusing to merge unrelated histories` devido a um `Initial commit` local separado do histórico do repositório remoto. Resolvi alinhando a branch local ao `origin/main` antes de iniciar o desenvolvimento.
- **Precisão normativa e consistência de parâmetros:** definir dados realistas para todas as 10 peças (como designação de rolamentos 6309-2Z-C3 e 6209-2Z-C3, folga C3, forma construtiva B3D, grau IP55, classe de isolamento F/B e enquadramento no Grupo 2 em base rígida da ISO 10816-3) exigiu cruzar catálogos de motores IEC 160M de 15 kW com os limiares do simulador e os títulos oficiais das normas (observando também a sucessão da ISO 10816-3 pela ISO 20816-3).

## Referências que usei

- **NR-10** — Norma Regulamentadora nº 10: *Segurança em Instalações e Serviços em Eletricidade* (Ministério do Trabalho e Emprego — MTE).
- **NR-12** — Norma Regulamentadora nº 12: *Segurança no Trabalho em Máquinas e Equipamentos* (Ministério do Trabalho e Emprego — MTE).
- **ISO 10816-3** — *Mechanical vibration — Evaluation of machine vibration by measurements on non-rotating parts — Part 3: Industrial machines with nominal power above 15 kW and nominal speeds between 120 r/min and 15 000 r/min when measured in situ*.
- **ABNT NBR 17094-1** — *Máquinas elétricas girantes — Parte 1: Motores de indução trifásicos — Requisitos* (ABNT).
- Documentação interna do projeto: `docs/contratos.md` e `docs/divisao-de-tarefas.md`.
- Documentação das bibliotecas: [A-Frame](https://aframe.io/) (MIT) e [AR.js](https://ar-js-org.github.io/AR.js-Docs/) (MIT).
