# Orolon 1.28: Modos Edit, Lote 1 — desenho

Data: 01/12/2026. Base: rascunho do Jo-ah (`Projetos/Orolon Player/rascunho-modos-edit.md`, fora do Git), decisões tomadas com ele na sessão de 01/12/2026 e leitura do código.

## 1. O que é e por quê

O Jo-ah quer que o Orolon toque músicas **como as edits do TikTok/YouTube** (slowed + reverb, nightcore, phonk edit), em que **som e imagem mudam juntos**: zoom e luz na batida, imagem quase parada entre as batidas e um golpe maior no drop. O estilo Phonk grátis da Aura (1.26) ficou "sem impacto perto das edits"; este desenho existe para acertar o impacto.

O que se vende é **comodidade**: o efeito pronto, som e visual sincronizados, num toque (palavras do Jo-ah: "o que a gente tá vendendo aqui é comodidade de ter com um botão"). É conteúdo do **apoio** (mensal ou vitalício), que ainda não tem cobrança.

## 2. Decisões do Jo-ah (01/12/2026)

- **Lote 1:** Slowed + Reverb, Nightcore, Phonk Edit e detecção do drop. Lote 2 (letra na batida, congelar e piscar) e vídeo/fotos ficam para depois.
- **Só a capa da música** faz o papel do vídeo.
- **Tudo dos modos é do apoio, inclusive a mudança de tom.** A velocidade grátis continua mantendo o tom; o tom descendo/subindo junto só existe nos modos. Exceção combinada à regra "função nunca é paga": o que já é grátis em Som (reverb, velocidade, amplificador, 3D, equalizador, aprimorador) continua grátis e não muda.
- **O modo assume a tela do Tocando agora** (opção A): com um modo ligado, o mostrador escolhido dá lugar à capa no centro com os efeitos do modo. Motivo: o impacto vem do contraste entre a imagem parada e o golpe; mostradores que se mexem o tempo todo (Espectro, Galáxia) apagariam esse contraste.
- **Escondido atrás de `apoioAtivo()`** (`js/recap.js`), que hoje só liga pela opção secreta (7 toques + frase). Sem apoio, nada dos modos aparece nem vale.
- **Lançamento:** os modos **não** vão junto com a ida à produção da Play (por volta de 03/12/2026); chegam numa atualização depois, testados no celular.

## 3. Objetivos, não objetivos e anti-objetivos

**Objetivos**
- Três modos que, ligados, mudam o som (velocidade + tom + efeitos) e o visual (capa com envelopes na batida) de uma vez, e voltam tudo como estava ao desligar.
- Golpe visível: ataque em 1–2 quadros, volta exponencial; capa quase parada entre as batidas.
- Drop detectado e destacado (golpe maior por 1–2 batidas).

**Não objetivos (Lote 1)**
- Letra na batida, congelar e piscar, vídeo da galeria, sequência de fotos.
- Novos mostradores ou mudança nos estilos grátis da Aura (o Phonk grátis fica como está).
- Cobrança de verdade.

**Anti-objetivos (seria fracasso mesmo funcionando)**
- Mexer nos ajustes de Som da pessoa: ao desligar o modo, `cfg.vel`, `cfg.reverb`, `cfg.apGraves` etc. continuam exatamente como estavam (o modo **nunca grava** em `cfg` os valores dele).
- Visual que se mexe o tempo todo (vira borrão, a batida some).
- Flash que incomode quem é sensível a luz piscando.
- Esquentar o celular: nada que repinte a tela inteira a cada quadro.
- Atraso no som: o caminho até o alto-falante não ganha atraso (regra do projeto).

## 4. Os modos (pontos de partida; números finais se ajustam ouvindo e vendo no celular)

| | Slowed + Reverb | Nightcore | Phonk Edit |
|---|---|---|---|
| Velocidade / tom | ~0,80×, tom desce junto | ~1,25×, tom sobe junto | 1,0× (testar 0,9× com tom descendo) |
| Reverb | salão grande, mistura alta | nenhum | nenhum ou curto |
| Outros | corte leve de agudos ("abafado") | — | graves reforçados e levemente saturados, sempre sob o limitador |
| Golpe no bumbo | pulso suave: ataque ~80 ms, volta ~600 ms, zoom ~3% | zoom seco: ataque 1 quadro, volta ~150 ms, ~5% | zoom forte 8–12%, ataque 1 quadro, volta ~250 ms, tremida curta para um lado |
| Caixa / prato | — | flash claro curto na caixa e no prato | separação de cores (vermelho/ciano) na caixa |
| Ambiente | brilho quente enevoado, grão leve, vinheta | cores mais saturadas e brilhantes | vinheta escura que fecha no golpe, flash branco no bumbo forte |
| Entre batidas | zoom lento que respira com o grave contínuo | quase parado | **quase congelado** (speed ramp) |

### Drop (os três modos)
Acompanhar a energia média de alguns segundos. Quando a música passa **≥ 2 s** com a energia abaixo de **~50% da média** e o bumbo volta forte, é um drop. Nas 1–2 batidas seguintes, o golpe do modo sai **dobrado**, com um clarão de tela. Intervalo mínimo entre drops de **~8 s**.

## 5. Como é feito (abordagens e escolha)

**Som — escolhida: camada "efetiva" por cima dos ajustes.** Funções que devolvem o valor em vigor (`velEfetiva()`, reverb/aprimorador/corte efetivos) e são usadas por `aplicarVel()`, `montarEfeitos()`/`assinaturaEfeitos()` e pelo `setPositionState` da sessão de mídia. Com modo ligado elas devolvem a receita do modo; sem modo, `cfg`. Descartada: gravar a receita em `cfg` e guardar uma cópia para restaurar (risco de perder os ajustes da pessoa se o app fechar no meio).
- Tom: `preservesPitch = false` (com `webkitPreservesPitch`/`mozPreservesPitch`) em **todos** os elementos de áudio (`els`, inclusive o da troca sem pausa e do crossfade) só enquanto o modo estiver ligado; ao desligar, volta a `true`.
- Reverb do modo pode ser uma entrada nova em `REVERBS` (ex. `salao`) **não listada** nos chips de Som. O corte de agudos é um bloco novo na mesma cadeia de efeitos (antes de `saidaEra`), que só entra com modo.
- Músicas de exemplo (`x.demo`) continuam em 1× (regra atual); o visual do modo vale para elas.

**Visual — escolhida: camada própria leve sobre a capa**, feita com peças que já existem (variáveis de estilo como o `--zk` de `pintarTranco`, a camada `#fx-aura` para vinheta/grão, `fxCapa`), mexendo só em `transform`, `opacity` e `filter` barato; uma camada de flash (div com opacidade). Os envelopes (ataque/volta por modo) rodam dentro do laço único `quadro()`, a partir dos sinais da escuta (`golpesQ.bumbo/caixa/prato`, energia do grave). Descartada: reaproveitar a Aura com estilos novos (a forma da Aura se mexe o tempo todo e mata o contraste); descartada: desenhar em canvas de tela cheia (custo no celular).

**Onde fica (decisão minha, a confirmar no teste):** uma linha **"Modo Edit"** no topo da folha Personalizar (pincel do Tocando agora), com chips Desligado / Slowed + Reverb / Nightcore / Phonk Edit e a nota "muda o som e o visual". Só aparece com `apoioAtivo()`. Ligado, o Tocando agora mostra um selo discreto com o nome do modo (toque desliga ou abre a folha). Guardado em `cfg.modoEdit` (entra no backup; sem apoio é ignorado).

## 6. Regras que valem

- **"Reduzir movimento" (`calmo`):** nada se mexe nem pisca; o som do modo continua (é escolha de som).
- **Modo leve:** sem grão, vinheta, separação de cores e clarão; só o zoom e o flash mínimo.
- **"Reagir à batida" desligado:** a capa não reage; o som do modo continua. **"Força da batida" (`cfg.batF`)** escala os golpes.
- **Flash seguro:** no máximo **3 por segundo** e opacidade máxima ~0,5, mesmo no drop.
- **Um laço só** (`quadro()`), variáveis de estilo só mudam quando o valor muda, nada de laço novo nem `requestAnimationFrame` próprio.
- 100% offline, sem biblioteca, sem permissão nova no Android; todo texto novo por `T()` com tradução no `EN`.
- Versão 1.28.0: `VERSAO`, `CACHE` do `sw.js`, `CHANGELOG.md` (sem citar o apoio enquanto ele estiver escondido), `ROADMAP.md`.

## 7. Como saber que deu certo

- Testes automáticos: envelopes (ataque, volta, sem golpe = parado), detecção do drop com energia sintética (dispara depois de calma ≥ 2 s + bumbo forte; não dispara com música constante; respeita o intervalo mínimo), limite de flashes, `preservesPitch` ligado/desligado em todos os `els`, `cfg` intacto depois de ligar e desligar um modo, sessão de mídia com a velocidade efetiva, sem apoio nada aparece, `calmo`/leve/`reage` respeitados, um laço só.
- No celular (Jo-ah): os três modos lado a lado com uma edit de referência; calor e fluidez; troca de música e crossfade com modo ligado; tom correto ao desligar.

## 8. Decisões tomadas por quem desenhou (depois da leitura de um revisor; o Jo-ah confere)

1. **Ajustes de Som com modo ligado:** o modo **substitui** velocidade/tom, reverb e aprimorador (a receita dele vale no lugar dos da pessoa) e **acrescenta** o corte de agudos. Equalizador, nivelar volume, volume/amplificador e 3D continuam como a pessoa deixou. A **Época** fica sem efeito enquanto o modo está ligado (ela também mexe no som e no mostrador). O botão de velocidade mostra a velocidade do modo; tocar nele avisa "A velocidade segue o modo Edit" com o botão "Desligar modo".
2. **Speed ramp do Phonk é só na imagem** (capa quase parada entre as batidas e disparando no bumbo), como no rascunho. O som não acelera nem freia ao longo da música.
3. **Entrega:** a branch `1.28-modos-edit` só vai para a `main` com o aval do Jo-ah e **depois** da 1.27.2 estar em produção na Play; aí sai como 1.28.0 com os modos escondidos atrás de `apoioAtivo()`, e o `CHANGELOG` fala só do que quem não apoia vê.
4. **Convivência no Tocando agora:** a **letra aberta vence** (o visual do modo pausa; o som segue). A Aura e o estilo dela ficam guardados e voltam ao desligar o modo; o modo usa **variáveis e camada próprias**, sem disputar o `--zk`/`#fx-aura` do Phonk grátis.
5. **Ao reabrir o app o modo continua ligado**, como a velocidade de hoje. Se o apoio deixar de valer, `cfg.modoEdit` fica guardado e sem efeito; `apoioAtivo()` é conferido a cada aplicação (som e visual), não só ao abrir.
6. **Tocar no selo abre a folha** (não desliga direto, para não trocar o tom sem querer).
7. **O drop só é procurado quando a capa reage** (mesmas condições da escuta de hoje: tocando, `reage`, sem `calmo`, na tela). Nenhuma análise nova fora disso.
8. **A escuta ouve antes do reverb do modo**, para a cauda do salão não apagar o bumbo no Slowed: um ramo de análise a mais, sem atraso nem mudança no caminho do som até o alto-falante.

## 9. Fica a cargo de quem implementar

- Números exatos de velocidade, tempos e tamanhos (ajustar no celular).
- Estrutura interna da receita de cada modo e nomes das funções.
- Como a camada visual se encaixa no DOM do mostrador (desde que só use `transform`/`opacity`/`filter` barato e respeite as regras da seção 6).
- O texto do selo e das notas.
