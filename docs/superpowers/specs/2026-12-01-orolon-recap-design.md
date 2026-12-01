# Orolon Player: Recap novo (sequência de stories, cartão final e playlist do ano)

Desenho combinado com o Jo-ah em 01/12/2026 (brainstorming com esboços no navegador). Ainda não implementado.

## Por que
- É dezembro, época dos "Wrapped" e "Recap". As pessoas postam o resumo do ano, e o Orolon pode estar nos stories delas.
- O Recap de hoje é uma folha com números e um botão que gera **uma imagem** (`abrirRecap`, `dadosRecap`, `desenharRecap` em `js/app.js`). O Jo-ah quer a experiência dos concorrentes (Spotify Wrapped, YouTube Recap): uma sequência que passa sozinha e um cartão bonito para postar.
- As versões mais elaboradas são um motivo para apoiar o app (apoio híbrido, mensal ou vitalício, só cosmético; regra de 01/12/2026).

## Metas
1. **Sequência de stories** dentro do app, com as telas do ano.
2. **Cartão final** para compartilhar, com a cara do Orolon.
3. **"Criar playlist do ano"** com as mais tocadas.
4. **Estilos de apoio** para o cartão, com fundo personalizado.

## Não metas
- Vídeo animado do Recap (pesado no celular; fica para depois, se um dia fizer sentido).
- Dado que o app não tem: países, comparação com outras pessoas, "top 1% de fãs", gênero musical (as etiquetas de gênero não são confiáveis; fica de fora).
- Qualquer coisa online. Tudo é calculado e desenhado no aparelho.

## Antimetas
- **Parecer cópia do Spotify ou do YouTube.** Pega a estrutura (capa grande, top 5, número em destaque, sequência de telas), nunca o visual deles (listras e xadrez preto e branco, o "2025" gigante do Spotify, as marcas). A identidade é a do Orolon: Cinzel, vidro, clarão do tema, cores da capa, mostrador de relógio.
- **Travar o Recap de quem não apoia.** A sequência completa e um cartão bonito são grátis, para sempre.
- **Pesar ou esquentar o celular.** Respeitar "reduzir movimento", o modo leve e o limite de quadros do app.

## O que foi decidido (pelo Jo-ah)
- **As duas coisas:** sequência de stories **e** cartão final.
- **Grátis:** a sequência inteira e o cartão **A · Noite Orologia** (fundo do tema com clarão, capa grande, top 5 de artistas e de músicas em vidro, tempo ouvido, mês mais musical). Segue o tema escolhido.
- **Apoio:** os cartões **B · Capa viva** (manchas de luz com as cores da capa da música do ano, ano vazado grande em Cinzel, capa redonda) e **C · Relógio** (mostrador do Relógio em volta da capa redonda, um número em destaque, por exemplo "o ponteiro deu N voltas"). Mais estilos podem entrar depois.
- **Fundo com imagem: só no apoio.** Por padrão usa a imagem de fundo do app (`compasso.fundo`, com o desfoque `cfg.fundoBlur`); há uma opção para escolher outra imagem só para o Recap.
- **Cor do cartão (apoio), três opções:** cor da música do ano (capa mais ouvida), cor da própria imagem, ou **harmonizar** (a foto em tons de cinza pintada com as duas cores da capa, como um filtro de duas cores).
- **Playlist do ano:** botão no fim da sequência e no painel do cartão.
- **Enquanto a cobrança não existe (opção B, escolhida pelo Jo-ah):** o app ainda não tem compra nenhuma. Os estilos de apoio (Capa viva, Relógio, fundo com imagem e as opções de cor) ficam **prontos no código, mas escondidos**. O Recap sai com a sequência e o cartão Noite Orologia, e nenhuma menção a apoio aparece na tela. Quando a cobrança chegar, eles aparecem junto com ela.
- **Opção secreta de teste (pedido do Jo-ah):** um jeito escondido de ligar os estilos de apoio no próprio aparelho, para ele testar. Proposta: tocar 7 vezes no número da versão em Ajustes › Sobre liga ou desliga o "modo de teste do apoio" (aviso curto na tela). Fica só no aparelho (`localStorage`), **fora do backup**, e o código passa por uma função só (`apoioAtivo()`), que depois vai responder pela compra de verdade.
- Esboços aprovados: `.superpowers/brainstorm/…/content/recap-cartao-v2.html`, `recap-fundo.html`, `recap-apoio.html` (só no PC do Jo-ah, fora do Git).

## Abordagens consideradas
1. **Escolhida:** cartão desenhado num canvas de 1080×1920 (como o `desenharRecap` de hoje), gerado como imagem PNG e compartilhado; a sequência é uma tela do próprio app em HTML/CSS. O cartão sai igual em qualquer celular; a sequência anima leve e respeita "reduzir movimento".
2. Montar o cartão em HTML e "fotografar" a tela: depende de recurso que o WebView do Android não tem sem biblioteca externa (o app não usa bibliotecas). Descartada.
3. Gerar um vídeo dos stories: caro no celular e complicado offline. Descartada (ver não metas).

## Como funciona

### A sequência
- Abre pelo botão do Recap (aba Você), em tela cheia, por cima do app. Fecha com o X e com o voltar do Android (um passo).
- Barrinhas de progresso no topo; cada tela fica uns 5 s e passa sozinha. Tocar na metade direita avança, na esquerda volta, segurar pausa.
- Telas, na ordem (só aparecem as que têm dado):
  1. Abertura: "{ano} em música" (e "O ano de {nome}" se houver nome no perfil).
  2. Música do ano: "Uma música marcou o seu ano…" com a capa e o título.
  3. Artista do ano.
  4. Tempo ouvido e em quantos dias.
  5. Mês mais musical e o dia mais musical.
  6. Top 5 músicas, com o botão "Criar playlist do ano".
  7. O cartão final (prévia), com "Compartilhar" e o painel de escolhas.
- Com "reduzir movimento": as telas trocam sem animação; o avanço automático continua (não é movimento), mas a pessoa pode pausar.
- Fundo das telas: o do tema, com o clarão (igual ao cartão A). Música não toca sozinha.
- Mínimo de dados: o mesmo de hoje (`totalAno < 60` mostra o aviso de "ouça mais um pouco").
- **Qual ano (decisão minha, a conferir):** até 31 de janeiro o Recap abre no ano que passou; depois, no ano corrente. Se houver dados de mais de um ano, um seletor simples de ano no topo. O título, a playlist "Meu {ano}" e o cartão seguem o ano escolhido.

### O cartão
- Painel "Seu cartão" antes de compartilhar: **Estilo** (Noite Orologia · Capa viva · Relógio), **Fundo** (Tema · Imagem do app · Escolher outra…), **Cor** (Música do ano · Da imagem · Harmonizar), **Desfoque** (deslizante).
- Fundo e Cor só aparecem ativos nos estilos de apoio. Quem não apoia vê os estilos de apoio com a marca "apoio" e uma prévia, mas compartilha só o Noite Orologia.
- Cores da capa: usar `paletaDaCapa` (já existe para "cores da capa no app"). Texto sempre legível (contraste mínimo como no resto do app).
- **Sem capa ou capa em preto e branco (decisão minha):** usa as cores do tema (destaque e secundária) e, no lugar da capa redonda, um disco com o ícone de nota. O estilo continua disponível.
- **Cor "Da imagem" e "Harmonizar" sem foto (decisão minha):** com Fundo = Tema essas duas ficam desligadas (só "Música do ano" vale).
- A imagem escolhida "só para o Recap" fica no aparelho (como a do fundo do app) e nunca sai dele, a não ser no cartão que a pessoa compartilha.
- Compartilhar e salvar como hoje (`imagemRecap`: compartilhar do aparelho ou baixar).

### Playlist do ano
- Cria a playlist "Meu {ano}" com as mais tocadas do ano por tempo ouvido (`rankFaixas("s", ano)`), até 50 músicas, na ordem do ranking (`novaPlaylist`).
- **Se já existir uma playlist chamada "Meu {ano}" (decisão minha):** pergunta se quer atualizar; atualizar troca as músicas pelas do ranking de agora. Reconhece só pelo nome (sem campo novo, o formato do backup não muda); se a pessoa renomeou, cria outra.

## Restrições
- 100% offline, sem biblioteca, sem permissão nova no Android.
- Todo texto novo com `T("…")` e tradução no `EN` (o teste de traduções sem uso e sem tradução vale).
- Fonte Cinzel e Figtree embutidas (já estão no app).
- Testar em 320 px, celular comum e PC (a sequência também no PC, centralizada e com proporção de celular).

## Pontos a confirmar no desenho técnico
- **Desfoque dentro do canvas** (`ctx.filter = "blur()"`) pode não funcionar em WebView antigo: ter a reserva de reduzir e ampliar a imagem (desfoque por escala).
- **"Harmonizar"**: converter a foto em tons de cinza e mapear para as duas cores da capa no canvas (por pixel, numa versão reduzida da imagem, por custo).

## Fica para quem construir
- Tempos exatos das telas e das animações de entrada (dentro do que o app já faz).
- Layout fino de cada tela e de cada cartão a partir dos esboços.
- Onde guardar a imagem escolhida só para o Recap e as escolhas do painel.
