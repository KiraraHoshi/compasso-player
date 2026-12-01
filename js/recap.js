/* Orolon: Recap do ano (1.27). Sequência no estilo stories, cartão para compartilhar, playlist do ano e os estilos de apoio.
   Carregado depois do app.js e usa os globais dele (stats, rankFaixas, rankArtistas, paletaDaCapa, novaPlaylist, abrirFolha, toast, T…).
   Tudo é calculado e desenhado no aparelho. */
"use strict";

/* ===================== Dados e ano ===================== */
const RECAP_MIN = 60; // segundos de escuta no ano para o Recap ter o que mostrar
const segundosDoAno = (ano) => Object.entries(stats.dias).reduce((s, [d, v]) => (d.startsWith(ano + "-") ? s + v : s), 0);
/* anos com escuta, do mais recente para o mais antigo */
function anosRecap() {
  const anos = new Set(Object.keys(stats.dias).map((d) => +d.slice(0, 4)).filter((a) => a > 2000));
  return [...anos].filter((a) => segundosDoAno(a) >= RECAP_MIN).sort((a, b) => b - a);
}
/* até o fim de janeiro o Recap abre no ano que passou (se ele tiver o que mostrar); depois, no ano corrente */
function anoRecapPadrao(hoje = new Date()) {
  const ano = hoje.getFullYear();
  return hoje.getMonth() === 0 && segundosDoAno(ano - 1) >= RECAP_MIN ? ano - 1 : ano;
}
function dadosRecap(ano = anoRecapPadrao()) {
  const pre = ano + "-";
  const diasAno = Object.entries(stats.dias).filter(([d]) => d.startsWith(pre));
  const totalAno = diasAno.reduce((s, [, v]) => s + v, 0);
  const meses = {}; diasAno.forEach(([d, v]) => { const m = +d.slice(5, 7); meses[m] = (meses[m] || 0) + v; });
  const mesTop = Object.entries(meses).sort((a, b) => b[1] - a[1])[0];
  const diaTop = diasAno.slice().sort((a, b) => b[1] - a[1])[0];
  const nomeMes = (m) => new Date(ano, m - 1, 1).toLocaleDateString(LOCALE(), { month: "long" });
  return { ano, diasAno, totalAno, mesTop, diaTop, nomeMes, fx: rankFaixas("s", ano), art: rankArtistas(ano) };
}

/* ===================== Apoio ===================== */
/* Um lugar só responde "esta pessoa apoia?". Enquanto a cobrança não existe, só a opção secreta de teste liga
   (7 toques no número da versão em Ajustes › Sobre). Fica só neste aparelho e fora do backup. */
const CHAVE_APOIO_TESTE = "compasso.apoioTeste";
function apoioAtivo() { try { return localStorage.getItem(CHAVE_APOIO_TESTE) === "1"; } catch (e) { return false; } }
let toquesVersao = 0, ultToqueVersao = 0;
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-versao]")) return;
  const agora = performance.now();
  if (agora - ultToqueVersao > 1500) toquesVersao = 0; // pausa longa recomeça a contagem
  ultToqueVersao = agora;
  if (++toquesVersao < 7) return;
  toquesVersao = 0;
  const liga = !apoioAtivo();
  try { if (liga) localStorage.setItem(CHAVE_APOIO_TESTE, "1"); else localStorage.removeItem(CHAVE_APOIO_TESTE); } catch (err) { /* sem armazenamento */ }
  toast(liga ? T("Modo de teste do apoio ligado") : T("Modo de teste do apoio desligado"));
});

/* ===================== Sequência (stories) ===================== */
/* Telas que passam sozinhas (RECAP.tempo cada), barrinhas no topo, toque à direita avança e à esquerda volta, segurar pausa.
   Fecha com o X, o voltar do Android e o Esc. A última tela é o cartão, que não passa sozinha. */
const RECAP = { tempo: 5000 };
const RS = { ano: 0, i: 0, telas: [], R: null, timer: null, pausa: false, segurou: false, seg: null, ir: (i) => irTela(i) };
const emRecap = () => { const e = $("recap-st"); return !!e && !e.hidden; };
const dataLonga = (d) => new Date(d + "T12:00").toLocaleDateString(LOCALE(), { day: "numeric", month: "long" });
function recapTelas(R) {
  const telas = [], t = (id, html) => telas.push({ id, html });
  const nome = perfil && perfil.nome;
  t("abertura", `<p class="rs-sobre">Orolon · Recap</p><h2 class="rs-ano">${R.ano}</h2><p class="rs-grande">${T("em música")}</p>${nome ? `<p class="rs-fino">${T("O ano de {0}", esc(nome))}</p>` : ""}`);
  const m = R.fx[0];
  if (m) t("musica", `<p class="rs-fino">${T("Uma música marcou o seu ano…")}</p>${capa(m.x, "rs-capa")}<h2 class="rs-titulo">${esc(m.x.t)}</h2><p class="rs-fino">${esc(m.x.a)} · ${fmtTempo(m.s)}</p>`);
  const a = R.art[0];
  if (a) t("artista", `<p class="rs-fino">${T("Seu artista do ano")}</p>${a.capa ? capa(a.capa, "rs-capa rs-redonda") : ""}<h2 class="rs-titulo">${esc(a.n)}</h2><p class="rs-fino">${fmtTempo(a.s)}</p>`);
  t("tempo", `<p class="rs-fino">${T("Você ouviu")}</p><h2 class="rs-numero">${fmtTempo(R.totalAno)}</h2><p class="rs-fino">${T("em {0}", plural(R.diasAno.length, "dia", "dias"))}</p>`);
  if (R.mesTop) t("mes", `<p class="rs-fino">${T("Seu mês mais musical")}</p><h2 class="rs-titulo">${R.nomeMes(+R.mesTop[0])}</h2><p class="rs-fino">${fmtTempo(R.mesTop[1])}</p>${R.diaTop ? `<p class="rs-fino rs-espaco">${T("E o dia mais musical: {0}, {1}", dataLonga(R.diaTop[0]), fmtTempo(R.diaTop[1]))}</p>` : ""}`);
  if (R.fx.length) t("top", `<p class="rs-fino">${T("Seu top 5")}</p><ol class="rs-top">${R.fx.slice(0, 5).map((r) => `<li>${capa(r.x)}<span class="grow"><span class="t clip">${esc(r.x.t)}</span><span class="sub clip">${esc(r.x.a)}</span></span></li>`).join("")}</ol><button class="btn ghost" data-rplaylist>${ico("plus", 18)}${T("Criar playlist do ano")}</button>`);
  t("cartao", painelCartao(R));
  return telas;
}
function abrirRecap(ano = anoRecapPadrao()) {
  ano = +ano;
  const R = dadosRecap(ano);
  if (R.totalAno < RECAP_MIN) {
    if (emRecap()) fecharRecap();
    return abrirFolha({ titulo: T("Seu {0} em música", ano), html: vazio(T("Ainda não tem música suficiente para o Recap deste ano. Ouça mais um pouco e volte aqui.")) });
  }
  if (folha) fecharFolha();
  let el = $("recap-st");
  if (!el) {
    el = document.createElement("div"); el.id = "recap-st"; el.className = "rs"; el.hidden = true;
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    document.body.appendChild(el);
    ligarSequencia(el);
  }
  if (!emRecap()) RS.foco = document.activeElement;
  document.body.dataset.recap = "1";
  RS.ano = ano; RS.R = R; RS.telas = recapTelas(R); RS.pausa = false; RS.segurou = false;
  const anos = anosRecap();
  el.setAttribute("aria-label", T("Seu {0} em música", ano));
  el.innerHTML = `<div class="rs-caixa"${calmo ? ' data-calmo="1"' : ""}>
    <div class="rs-topo"><div class="rs-barras">${RS.telas.map(() => "<i><b></b></i>").join("")}</div>
      <div class="rs-linha">${anos.length > 1 ? `<select id="rs-ano" class="rs-sel" aria-label="${T("Ano do Recap")}">${anos.map((a) => `<option value="${a}"${a === ano ? " selected" : ""}>${a}</option>`).join("")}</select>` : "<span></span>"}
      <button class="rs-x" type="button" aria-label="${T("Fechar")}">${ico("x", 22)}</button></div></div>
    <button class="rs-toque-e" type="button" aria-label="${T("Tela anterior")}"></button><button class="rs-toque-d" type="button" aria-label="${T("Próxima tela")}"></button>
    <div class="rs-telas">${RS.telas.map((t, i) => `<section class="rs-tela" data-tela="${t.id}"${i ? " hidden" : ""}>${t.html}</section>`).join("")}</div>
  </div>`;
  el.hidden = false;
  irTela(0);
  setTimeout(() => { const x = el.querySelector(".rs-x"); if (x && emRecap()) x.focus(); }, 60);
}
function fecharRecap() {
  const el = $("recap-st"); if (!el) return;
  clearTimeout(RS.timer); clearTimeout(RS.seg); RS.timer = null; RS.seg = null; RS.pausa = false;
  el.hidden = true; el.innerHTML = ""; delete document.body.dataset.recap;
  if (RS.foco && RS.foco.isConnected) RS.foco.focus();
}
function agendarTela() {
  clearTimeout(RS.timer); RS.timer = null;
  if (!emRecap() || RS.pausa || document.hidden || RS.i >= RS.telas.length - 1) return;
  RS.timer = setTimeout(() => { RS.timer = null; irTela(RS.i + 1); }, RECAP.tempo);
}
function irTela(i) {
  const el = $("recap-st"); if (!el || !RS.telas.length) return;
  RS.i = Math.max(0, Math.min(RS.telas.length - 1, i));
  el.querySelectorAll(".rs-tela").forEach((s, k) => { s.hidden = k !== RS.i; });
  el.querySelectorAll(".rs-barras i").forEach((b, k) => { b.className = k < RS.i ? "feita" : k === RS.i ? "agora" : ""; });
  el.querySelector(".rs-caixa").style.setProperty("--rs-tempo", RECAP.tempo + "ms");
  el.querySelector(".rs-caixa").dataset.ultima = RS.i === RS.telas.length - 1 ? "1" : "";
  const tela = RS.telas[RS.i];
  if (tela.id === "cartao") prepararCartao(el.querySelector('[data-tela="cartao"]'));
  agendarTela();
}
function ligarSequencia(el) {
  el.addEventListener("click", (e) => {
    if (e.target.closest(".rs-x")) return fecharRecap();
    if (e.target.closest("[data-rplaylist]")) return criarPlaylistDoAno(RS.ano);
    const lado = e.target.closest(".rs-toque-d") ? 1 : e.target.closest(".rs-toque-e") ? -1 : 0;
    if (!lado) return cliqueCartao(e);
    if (RS.segurou) { RS.segurou = false; return; } // soltou depois de segurar: só continua
    irTela(RS.i + lado);
  });
  el.addEventListener("change", (e) => { if (e.target.id === "rs-ano") return abrirRecap(e.target.value); mudancaCartao(e); });
  el.addEventListener("input", (e) => mudancaCartao(e));
  const ehToque = (e) => !!e.target.closest(".rs-toque-d, .rs-toque-e");
  el.addEventListener("pointerdown", (e) => {
    if (!ehToque(e)) return;
    RS.segurou = false; clearTimeout(RS.seg);
    RS.seg = setTimeout(() => { RS.pausa = true; RS.segurou = true; clearTimeout(RS.timer); RS.timer = null; el.querySelector(".rs-caixa").dataset.pausa = "1"; }, 250);
  });
  const solta = (e) => {
    if (!ehToque(e)) return;
    clearTimeout(RS.seg); RS.seg = null;
    if (RS.pausa) { RS.pausa = false; el.querySelector(".rs-caixa").dataset.pausa = ""; irTela(RS.i); } // recomeça a tela
  };
  el.addEventListener("pointerup", solta);
  el.addEventListener("pointercancel", solta);
}
document.addEventListener("keydown", (e) => {
  if (!emRecap() || e.target.closest("select, input")) return;
  if (e.key === "ArrowRight") { e.preventDefault(); irTela(RS.i + 1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); irTela(RS.i - 1); }
});
document.addEventListener("visibilitychange", () => { if (emRecap()) agendarTela(); }); // app escondido: o relógio para; volta: recomeça

/* ===================== Cartão (painel) ===================== */
function painelCartao(R) {
  return `<p class="rs-fino">${T("Seu cartão de {0}", R.ano)}</p><img class="rs-previa" alt="${T("Imagem do seu Recap {0}", R.ano)}"><div class="btns rs-botoes"><button class="btn" data-rshare>${T("Compartilhar")}</button><button class="btn ghost" data-rbaixar>${T("Baixar imagem")}</button></div>`;
}
let cartaoAtual = null;
async function prepararCartao(sec) {
  if (!sec) return;
  const ano = RS.ano, { blob } = await desenharRecap({ ano });
  if (!blob || !emRecap() || RS.ano !== ano) return;
  if (cartaoAtual) URL.revokeObjectURL(cartaoAtual.url);
  cartaoAtual = { blob, ano, url: URL.createObjectURL(blob) };
  const img = sec.querySelector(".rs-previa"); if (img) img.src = cartaoAtual.url;
}
async function cliqueCartao(e) {
  if (!cartaoAtual) return;
  const nome = `recap-${cartaoAtual.ano}.png`;
  if (e.target.closest("[data-rshare]")) {
    const arquivo = new File([cartaoAtual.blob], nome, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) { try { await navigator.share({ files: [arquivo], title: T("Meu {0} em música", cartaoAtual.ano) }); } catch (err) { /* cancelado */ } }
    else baixar(cartaoAtual.blob, nome);
  }
  if (e.target.closest("[data-rbaixar]")) baixar(cartaoAtual.blob, nome);
}
function mudancaCartao() { /* Task 5 */ }

/* ===================== Playlist do ano ===================== */
/* "Meu {ano}": as mais ouvidas do ano por tempo, até 50, na ordem do ranking. Se já existe uma com esse nome, pergunta e troca as músicas.
   Reconhece só pelo nome (sem campo novo, o backup não muda); se a pessoa renomeou, cria outra. */
const RECAP_PLAYLIST_MAX = 50;
function criarPlaylistDoAno(ano = anoRecapPadrao()) {
  const ids = rankFaixas("s", ano).slice(0, RECAP_PLAYLIST_MAX).map((r) => r.x.id);
  if (!ids.length) return toast(T("Ainda não tem música deste ano para a playlist"));
  clearTimeout(RS.timer); RS.timer = null; // a sequência espera a pessoa
  const nome = T("Meu {0}", ano), ja = pls.find((p) => !p.auto && p.nome === nome);
  if (!ja) { novaPlaylist(nome, ids); return toast(T("Playlist \"{0}\" criada com {1}", nome, plural(ids.length, "música", "músicas"))); }
  confirmar(T("Atualizar \"{0}\"?", nome), T("A playlist já existe. As músicas dela serão trocadas pelas mais ouvidas do ano até agora."), T("Atualizar"), () => {
    ja.ids = ids; salvarPl(ja); renderPl(); toast(T("Playlist \"{0}\" atualizada", nome));
  });
}
