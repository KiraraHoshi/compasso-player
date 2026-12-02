# Modos Edit: efeitos na capa, em qualquer mostrador (1.28, depois do teste no celular)

## Por quê
O Jo-ah testou a 1.28 no celular (02/12/2026). O som dos três modos está aprovado. Já a tela não agradou:
- o modo prendia o Tocando na capa quadrada e não deixava escolher outro mostrador;
- o flash branco do Phonk e do Nightcore era brusco, com risco para quem é sensível a luz piscando;
- a separação de cores atrás da capa quase não aparecia.

Num protótipo (`Projetos/Orolon Player/prototipos/modos-edit-visualizadores.html`, fora do Git), ele aprovou:
- o flash suave ("no PC tão bem menos agressivos");
- o Slowed com a fita voltando na calma ("gostei muito da interação do slowed no segundo drop");
- a mancha de tinta em preto e branco (ideia dele);
- o brilho discreto do Nightcore;
- a separação de cores do Phonk na própria capa.

A detecção de drop "mais esperta" ficou menos certeira para ele. Ele pediu para voltar à simples: 2 s sem bumbo é a calma, e o bumbo seguinte é o drop.

Pedido final (02/12/2026): "manda assim mesmo como efeitos novos e faz eles funcionarem em todos os outros efeitos e aura … caso mude o player as manchas de tinta acompanhem a capa e etc efeito de reverse".

## O que muda
1. **O modo não assume mais o mostrador.**
   - A pessoa usa qualquer mostrador (Aura, Relógio, Vinil…) com o som do modo.
   - `data-visual` volta a ser sempre o de `cfg.visual`.
   - Sai a tela "modo" (capa quadrada sozinha).
2. **Os efeitos do modo moram na capa (`#disc`)** e a acompanham em todo mostrador que a mostra:
   - Relógio, Vinil, Aura, Espectro, Anel, Galáxia e Túnel;
   - no Vinil, giram junto com o disco;
   - onde a capa não aparece (Neon, Osciloscópio, Barras, LED), só valem as camadas de tela.
   - **Slowed:**
     - *Rebobinar*: a capa gira para trás durante a calma, cada vez mais rápido, e volta ao lugar no drop.
     - *Tinta P&B*: no bumbo forte (com folga de 2,2 s), uma mancha de tinta com respingos abre a capa em preto e branco e some. No drop, uma mancha grande cobre quase tudo e recua.
     - Continuam a respiração macia, o grão e a vinheta quente.
   - **Nightcore:**
     - pulo seco da capa no bumbo;
     - poucos brilhos pequenos nas laterais na caixa, que sobem devagar (camada de tela);
     - flash suave só no drop.
   - **Phonk:**
     - tranco para o lado no bumbo;
     - separação vermelho e ciano **na própria capa** (desenhada num canvas dentro da capa, no lugar do `drop-shadow`);
     - linhas de velocidade no bumbo (camada de tela);
     - vinheta;
     - flash suave no bumbo forte.
3. **Flash suave** em todos os modos:
   - não é mais branco: usa a cor da capa (`--g1`), num gradiente do centro;
   - no máximo 15% de força (8% no modo leve);
   - acende em ~80 ms;
   - no máximo 1 por segundo.
4. **Opção "Sem piscadas"** em Ajustes › Aparência › Efeitos:
   - tira o flash dos modos e o clarão da capa dos estilos da Aura;
   - entra no backup.
5. **Drop:** o `criarDrop` também arma depois de `calma` ms sem bumbo forte (a regra simples que o Jo-ah aprovou). Ele passa a dizer se está em calma, que é o que move o Rebobinar.

## O que não muda
- O som dos modos.
- Os controles: chips no Personalizar e o selo.
- O backup do modo.
- O apoio escondido.
- O laço único `quadro()`.
- "Reduzir movimento" (nada mexe nem pisca).
- A letra aberta (o modo não escreve).
- O modo leve:
  - fica só o zoom e o giro, que são transform;
  - saem tinta, separação de cores, brilhos e linhas.
- O aparelho lento (`data-semfx`) também tira tinta, cores, brilhos e linhas.

## Custo no celular (decisões minhas)
- **Canvas da capa:**
  - 256×256, esticado pelo CSS;
  - a capa em preto e branco é feita uma vez por capa (pixel a pixel, sem `filter` por quadro);
  - só desenha quando há mancha ou cor separada, e limpa uma vez quando acaba.
- **Canvas de tela:** brilhos e linhas, na resolução 1×; só desenha quando há algo vivo.
- **Ritmo:** tudo no ritmo dos desenhos (`svgOk`, ~60 por segundo).
- **Aviso:** a prova final é o celular.

## Fica para depois
- Os mostradores próprios de cada modo (Eco, Brilho, Drift) do protótipo: os efeitos vão para a capa em vez de virar mostrador.
- Os efeitos "Rastro" e "Memória" do protótipo.
- A detecção de drop por partes da música, que ficou menos certeira.

## Revisão independente (02/12/2026)
- **Crítico, corrigido:** a capa desenhada no canvas não acompanhava a troca de música; no Phonk a capa velha ia por cima da nova a cada bumbo.
- **Importantes, corrigidos (com teste que falhava antes):**
  - o giro do Rebobinar acumulava voltas e desenrolava num borrão; agora para depois de 8 s de calma e volta pelo caminho curto;
  - a camada de brilhos lia o tamanho da tela a cada quadro;
  - o `saturate` ficava sobre a capa com o canvas animado; foi para o `.selo`;
  - "Sem piscadas" ainda deixava as cores do Phonk clarearem e a vinheta pulsar.
- **Pequenos, corrigidos:**
  - vigiar o aparelho lento conta uma vez por quadro (`nQuadro`);
  - "reduzir movimento" no CSS também com o modo;
  - o backup aceita só `semPisca === true`;
  - o drop é recriado só ao pausar ou trocar de música.
- **Adiados:**
  - num celular de tela 3×, a capa do Phonk fica um pouco borrada durante o golpe (o canvas é 256 px);
  - no Vinil o canvas cobre o furo do rótulo;
  - a camada `#fx-cv` fica montada mesmo no Slowed, que não a usa;
  - sem imagem de capa, as cores do tema substituem o gradiente da faixa;
  - conferir no aparelho se o selo do modo cobre o 12 do Relógio.
