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
  if (hoje.getMonth() === 0 && segundosDoAno(ano - 1) >= RECAP_MIN) return ano - 1;
  if (segundosDoAno(ano) >= RECAP_MIN) return ano;
  return anosRecap().find((a) => a < ano) || ano; // ano corrente sem o que mostrar: o último ano que tem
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
  if (apoioAtivo()) { try { localStorage.removeItem(CHAVE_APOIO_TESTE); } catch (err) { /* sem armazenamento */ } toast(T("Modo de teste do apoio desligado")); if (typeof fecharPrevia === "function") fecharPrevia(false, false); if (typeof reaplicarModo === "function") reaplicarModo(); return; } // 1.28: um modo Edit ligado deixa de valer na hora
  perguntar(T("Modo de teste"), T("Frase"), "", T("Ligar"), async (frase) => {
    if (!(await confereFrase(frase))) { toast(T("Frase incorreta")); return; }
    try { localStorage.setItem(CHAVE_APOIO_TESTE, "1"); } catch (err) { /* sem armazenamento */ }
    toast(T("Modo de teste do apoio ligado")); if (typeof fecharPrevia === "function") fecharPrevia(false, false); if (typeof reaplicarModo === "function") reaplicarModo();
  });
});
/* 1.27.2: o código é público, então os 7 toques sozinhos não ligam: pedem uma frase que só o autor sabe.
   Aqui fica só a impressão SHA-256 da frase (em minúsculas, sem espaços nas pontas), nunca a frase. */
const APOIO = { hash: "e13e866bc665a54a6dde3ac9b1c01e4c99faf370303d210b1646d810a0d99fa4" };
async function confereFrase(frase) {
  try {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(frase).trim().toLowerCase()));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("") === APOIO.hash;
  } catch (e) { return false; } // sem crypto.subtle (página fora de https): não liga
}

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
  if (!emRecap()) { RS.foco = document.activeElement; iniciarEscolhas(); } // trocar de ano mantém as escolhas do cartão
  document.body.dataset.recap = "1";
  RS.ano = ano; RS.R = R; RS.telas = recapTelas(R); RS.pausa = false; RS.segurou = false; RS.i_mostrado = -1; esquecerCartao();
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
  el.hidden = true; el.innerHTML = ""; delete document.body.dataset.recap; RS.i_mostrado = -1; esquecerCartao();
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
  const antes = RS.i_mostrado;
  el.querySelectorAll(".rs-barras i").forEach((b, k) => { b.className = k < RS.i ? "feita" : ""; });
  const barra = el.querySelectorAll(".rs-barras i")[RS.i]; if (barra) { void barra.offsetWidth; barra.className = "agora"; } // repor a classe recomeça a animação da barra
  RS.i_mostrado = RS.i;
  el.querySelector(".rs-caixa").style.setProperty("--rs-tempo", RECAP.tempo + "ms");
  el.querySelector(".rs-caixa").dataset.ultima = RS.i === RS.telas.length - 1 ? "1" : "";
  const tela = RS.telas[RS.i];
  if (tela.id === "cartao" && antes !== RS.i) prepararCartao(el.querySelector('[data-tela="cartao"]'));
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
    try { e.target.setPointerCapture(e.pointerId); } catch (err) { /* evento sintético */ }
    RS.seg = setTimeout(() => { RS.segurou = true; pausarRecap(true); }, 250);
  });
  const solta = (e) => {
    if (!ehToque(e)) return;
    clearTimeout(RS.seg); RS.seg = null;
    if (RS.pausa) pausarRecap(false); // recomeça a tela
  };
  el.addEventListener("pointerup", solta);
  el.addEventListener("pointercancel", solta);
}
document.addEventListener("keydown", (e) => {
  if (!emRecap() || e.target.closest("select, input")) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const i = RS.i + (e.key === "ArrowRight" ? 1 : -1); if (i >= 0 && i < RS.telas.length && i !== RS.i) irTela(i); }
  if (e.key === " " && !e.target.closest("button")) { e.preventDefault(); pausarRecap(!RS.pausa); }
});
/* pausa pelo teclado (espaço) ou ao segurar; continuar recomeça a tela atual */
function pausarRecap(sim) {
  const cx = $("recap-st") && $("recap-st").querySelector(".rs-caixa"); if (!cx) return;
  RS.pausa = sim; cx.dataset.pausa = sim ? "1" : "";
  if (sim) { clearTimeout(RS.timer); RS.timer = null; } else irTela(RS.i);
}
document.addEventListener("visibilitychange", () => { if (emRecap()) agendarTela(); }); // app escondido: o relógio para; volta: recomeça

/* ===================== Cartão ===================== */
/* Imagem de 1080×1920, sempre escura (fica bonita em qualquer rede social). Grátis: Noite Orologia, fundo do tema.
   Apoio: Capa viva e Relógio, fundo com foto (a do app ou uma só do Recap) e a cor da música, da foto ou harmonizada. */
const CHAVE_RECAP_FUNDO = "compasso.recapFundo";
const RO = { estilo: "noite", fundo: "tema", cor: "musica", desfoque: 6 }; // escolhas do cartão nesta abertura do Recap
const lerLocal = (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
const temFundoRecap = () => !!lerLocal(CHAVE_RECAP_FUNDO);
const carregarImg = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
async function capaBitmap(x) { const b = blobCapa(x); if (!b) return null; try { return await createImageBitmap(b); } catch (e) { return null; } }
/* recorte "cobrir" (como background-size:cover) */
const recorte = (img, w, h) => { const iw = img.width, ih = img.height, k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k; return [(iw - sw) / 2, (ih - sh) / 2, sw, sh]; };
/* desfoque: ctx.filter quando o aparelho tem; senão reduz e amplia (WebView antigo) */
function desenharDesfocado(c, img, w, h, px) {
  const [sx, sy, sw, sh] = recorte(img, w, h);
  if (px <= 0) return c.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const k = Math.max(4, px), tmp = document.createElement("canvas"); // sempre numa cópia pequena: barato no celular
  if ("filter" in c) { // com filtro: desfoca a cópia pequena e amplia
    tmp.width = Math.max(2, Math.round(w / 4)); tmp.height = Math.max(2, Math.round(h / 4));
    const g = tmp.getContext("2d"); g.filter = `blur(${Math.max(1, px / 4)}px)`; g.drawImage(img, sx, sy, sw, sh, -px / 2, -px / 2, tmp.width + px, tmp.height + px);
    c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(tmp, 0, 0, w, h); c.restore(); return;
  }
  tmp.width = Math.max(2, Math.round(w / k)); tmp.height = Math.max(2, Math.round(h / k));
  tmp.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, tmp.width, tmp.height);
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(tmp, 0, 0, w, h); c.restore();
}
/* "Harmonizar": a foto em tons de cinza pintada entre as duas cores da música (escura nas sombras, clara nas luzes). Feito numa cópia pequena, por custo. */
function harmonizar(img, claro, escuroCor) {
  const cv = document.createElement("canvas"); cv.width = 270; cv.height = 480;
  const g = cv.getContext("2d"), [sx, sy, sw, sh] = recorte(img, 270, 480);
  g.drawImage(img, sx, sy, sw, sh, 0, 0, 270, 480);
  const a = paraRgb(misturar(escuroCor, "#000000", 0.55)) || [20, 20, 30], b = paraRgb(claro) || [220, 220, 230];
  const im = g.getImageData(0, 0, 270, 480), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    d[i] = a[0] + (b[0] - a[0]) * l; d[i + 1] = a[1] + (b[1] - a[1]) * l; d[i + 2] = a[2] + (b[2] - a[2]) * l;
  }
  g.putImageData(im, 0, 0);
  return cv;
}
/* duas cores da foto (clara e escura), pelo tom mais forte dela; foto sem cor dá prata */
function corDaImagem(img) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 32;
  const g = cv.getContext("2d"); g.drawImage(img, 0, 0, 32, 32);
  const d = g.getImageData(0, 0, 32, 32).data, baldes = Array.from({ length: 12 }, () => ({ p: 0, h: 0, s: 0, n: 0 }));
  for (let i = 0; i < d.length; i += 4) {
    const [h, s, l] = rgbHsl([d[i], d[i + 1], d[i + 2]]); if (s < 0.2 || l < 0.1 || l > 0.94) continue;
    const bk = baldes[Math.floor(h * 12) % 12]; bk.p += s; bk.h += h; bk.s += s; bk.n++;
  }
  const top = baldes.filter((q) => q.n).sort((x, y) => y.p - x.p)[0];
  if (!top) return ["#E4E4EA", "#8E8E9A"];
  const h = top.h / top.n, s = Math.max(0.45, top.s / top.n);
  return [hex(hslRgb(h, s, 0.7)), hex(hslRgb(h, s, 0.32))];
}
/* duas cores da capa da música do ano, ajustadas para fundo escuro; sem capa, as do tema */
async function coresDaMusica(x, tEsc) {
  if (!x) return [tEsc.destaque, tEsc.secundaria];
  const p = await paletaDaCapa(x, tEsc);
  if (!p || p.neutro) return blobCapa(x) ? NEUTRO(tEsc) : [ajustarL(rgbHsl(paraRgb(tEsc.destaque) || [156, 155, 245]), tEsc), ajustarL(rgbHsl(paraRgb(tEsc.secundaria) || [227, 201, 138]), tEsc, 0.4)];
  return [ajustarL(p.h1, tEsc), ajustarL(p.h2, tEsc, 0.4)];
}
async function desenharRecap(op = {}) {
  const R = dadosRecap(op.ano), apoio = apoioAtivo(), W = 1080, H = 1920;
  const estilo = apoio && (op.estilo === "capa" || op.estilo === "relogio") ? op.estilo : "noite";
  let fundo = apoio && (op.fundo === "app" || op.fundo === "proprio") ? op.fundo : "tema";
  const foto = fundo === "app" ? await carregarImg(lerLocal("compasso.fundo")) : fundo === "proprio" ? await carregarImg(lerLocal(CHAVE_RECAP_FUNDO) || lerLocal("compasso.fundo")) : null;
  if (!foto) fundo = "tema";
  const cor = fundo === "tema" ? "musica" : op.cor === "imagem" || op.cor === "harmonizar" ? op.cor : "musica";
  const desf = Math.max(0, Math.min(24, Number.isFinite(+op.desfoque) ? +op.desfoque : cfg.fundoBlur || 6));
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"), css = getComputedStyle(document.documentElement), v = (k) => css.getPropertyValue(k).trim();
  const display = v("--display") || "system-ui, sans-serif", corpo = v("--body") || "system-ui, sans-serif";
  /* sempre escuro: nos temas claros o fundo é escurecido com a cor do texto do tema e o destaque clareado */
  const t = temaAtual(), tEsc = { ...t, fundo: escuro(t) ? t.fundo : "#110E18" }, corCss = (k, r) => { const x = paraRgb(v(k)); return x ? hex(x) : r; };
  const base = escuro(t) ? t.fundo : misturar(t.texto, "#000000", 0.35), acc0 = corCss("--accent", t.destaque), acc = escuro(t) ? acc0 : misturar(acc0, "#FFFFFF", 0.45);
  const acc2 = corCss("--accent2", t.secundaria), bri = corCss("--brilho", brilhoDe(t));
  const top = R.fx[0] && R.fx[0].x, capaImg = top ? await capaBitmap(top) : null;
  const [m1, m2] = await coresDaMusica(top, tEsc), [c1, c2] = foto && cor === "imagem" ? corDaImagem(foto) : [m1, m2];
  const clarao = (x, y, r, k, a) => { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, k); gr.addColorStop(1, "transparent"); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(0, 0, W, H); c.globalAlpha = 1; };
  const degrade = (k1, k2) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, k1); gr.addColorStop(1, k2); c.fillStyle = gr; c.fillRect(0, 0, W, H); };
  // ---- fundo ----
  c.fillStyle = estilo === "relogio" && fundo === "tema" ? misturar(base, "#000000", 0.25) : base; c.fillRect(0, 0, W, H);
  if (fundo !== "tema") {
    desenharDesfocado(c, cor === "harmonizar" ? harmonizar(foto, m1, m2) : foto, W, H, desf * 3); // o desfoque do app é em pixels de tela; a imagem é ~3× maior
    if (cor === "musica") { c.globalAlpha = 0.62; degrade(misturar(m2, "#000000", 0.35), misturar(m2, "#000000", 0.8)); c.globalAlpha = 1; clarao(160, -120, 1000, m1, 0.5); }
    else if (cor === "imagem") { c.globalAlpha = 0.5; degrade("#000000", "#000000"); c.globalAlpha = 1; clarao(160, -120, 1000, c1, 0.35); }
    c.globalAlpha = 0.7; degrade("rgba(0,0,0,0)", "rgba(0,0,0,.85)"); c.globalAlpha = 1; // o pé escuro deixa o texto sempre legível
  } else if (estilo === "capa") {
    clarao(200, 160, 900, m1, 0.75); clarao(W - 40, 640, 760, acc2, 0.45); clarao(300, H - 200, 900, m2, 0.6);
  } else if (estilo === "relogio") clarao(W / 2, 880, 900, m1, 0.22);
  else { clarao(160, -120, 1100, bri, 0.85); clarao(W + 80, 420, 760, acc2, 0.22); clarao(W * 0.5, H + 200, 900, acc, 0.28); }
  const destaque = fundo === "tema" && estilo === "noite" ? acc : fundo === "tema" ? c1 : misturar(c1, "#FFFFFF", 0.35); // sobre foto, clareado para não sumir
  // ---- ajudantes de texto ----
  const corta = (txt, fonte, max) => { c.font = fonte; let s = String(txt); if (c.measureText(s).width <= max) return s; while (s.length > 1 && c.measureText(s + "…").width > max) s = s.slice(0, -1); return s + "…"; };
  const texto = (txt, x, y, fonte, k = "#fff", max = W - 160, alin = "left") => { c.font = fonte; c.fillStyle = k; c.textAlign = alin; c.fillText(corta(txt, fonte, max), x, y); c.textAlign = "left"; };
  const vidro = (x, y, w, h) => { c.save(); c.fillStyle = fundo === "tema" ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.38)"; /* sobre foto, vidro escuro: o texto não some num ponto claro */ c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, 36) : c.rect(x, y, w, h); c.fill(); c.stroke(); c.restore(); };
  const capaRedonda = (cx, cy, r) => {
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.closePath();
    if (capaImg) { c.clip(); const [sx, sy, sw, sh] = recorte(capaImg, 2 * r, 2 * r); c.drawImage(capaImg, sx, sy, sw, sh, cx - r, cy - r, 2 * r, 2 * r); }
    else { c.fillStyle = misturar(c2, "#000000", 0.2); c.fill(); texto("♪", cx, cy + r * 0.28, `700 ${Math.round(r * 0.8)}px ${display}`, "rgba(255,255,255,.85)", 2 * r, "center"); }
    c.restore();
  };
  const titulo = perfil.nome ? T("O ano de {0}", perfil.nome) : T("Meu ano em música");
  const X = 80;
  const dias = plural(R.diasAno.length, "dia", "dias");
  /* parte de baixo da Capa viva e do Relógio (1.27.1): artista e mês lado a lado, depois o top 5, como no Noite */
  const resto = (y0) => {
    const lw = (W - 2 * X - 24) / 2;
    const tile = (x, rot, val, sub) => {
      vidro(x, y0, lw, 160);
      texto(rot.toUpperCase(), x + 32, y0 + 50, `700 26px ${corpo}`, destaque, lw - 64);
      texto(val, x + 32, y0 + 104, `700 46px ${display}`, "#fff", lw - 64);
      if (sub) texto(sub, x + 32, y0 + 140, `500 28px ${corpo}`, "rgba(255,255,255,.8)", lw - 64);
    };
    if (R.art[0]) tile(X, T("Artista do ano"), R.art[0].n, fmtTempo(R.art[0].s));
    if (R.mesTop) tile(X + lw + 24, T("Mês mais musical"), R.nomeMes(+R.mesTop[0]), fmtTempo(R.mesTop[1]));
    if (R.fx.length > 1) {
      let y = y0 + 225; texto("TOP 5", X, y, `700 28px ${corpo}`, "rgba(255,255,255,.7)");
      R.fx.slice(0, 5).forEach((r, i) => { y += 52; texto(`${i + 1}`, X, y, `800 38px ${display}`, "rgba(255,255,255,.65)"); texto(`${r.x.t} · ${r.x.a}`, X + 60, y, `600 36px ${corpo}`, "#fff", W - 2 * X - 60); });
    }
  };
  /* faixa de vidro com a música do ano (Relógio) */
  const musicaDoAno = (y0) => {
    if (!top) return;
    vidro(X, y0, W - 2 * X, 120);
    texto(T("Música do ano").toUpperCase(), X + 32, y0 + 45, `700 26px ${corpo}`, destaque, W - 2 * X - 64);
    texto(`${top.t} · ${top.a}`, X + 32, y0 + 96, `700 40px ${display}`, "#fff", W - 2 * X - 64);
  };
  if (estilo === "noite") {
    let y = 150;
    texto(`OROLON · RECAP ${R.ano}`, X, y, `700 34px ${corpo}`, destaque, W - 2 * X - 270);
    y += 90; texto(titulo, X, y, `700 64px ${display}`, "#fff", W - 2 * X - 270);
    if (top) { // capa da música do ano no canto, onde antes ficava o mostrador
      c.save(); c.beginPath(); c.roundRect ? c.roundRect(W - X - 240, 70, 240, 240, 32) : c.rect(W - X - 240, 70, 240, 240); c.closePath(); c.clip();
      if (capaImg) { const [sx, sy, sw, sh] = recorte(capaImg, 240, 240); c.drawImage(capaImg, sx, sy, sw, sh, W - X - 240, 70, 240, 240); }
      else { c.fillStyle = misturar(c2, "#000000", 0.2); c.fillRect(W - X - 240, 70, 240, 240); texto("♪", W - X - 150, 290, `700 200px ${display}`, "rgba(255,255,255,.85)", 300, "center"); }
      c.restore();
    }
    y += 230; texto(fmtTempo(R.totalAno), X, y, `800 190px ${display}`);
    y += 70; texto(T("de música em {0}", plural(R.diasAno.length, "dia", "dias")), X, y, `500 44px ${corpo}`, "rgba(255,255,255,.88)");
    const bloco = (rot, val, sub) => {
      vidro(X - 36, y + 50, W - 2 * X + 72, sub ? 232 : 180);
      y += 120; texto(rot.toUpperCase(), X, y, `700 30px ${corpo}`, destaque);
      y += 70; texto(val, X, y, `700 62px ${display}`);
      if (sub) { y += 52; texto(sub, X, y, `500 38px ${corpo}`, "rgba(255,255,255,.85)"); }
    };
    if (R.fx[0]) bloco(T("Música do ano"), R.fx[0].x.t, R.fx[0].x.a);
    if (R.art[0]) bloco(T("Artista do ano"), R.art[0].n, fmtTempo(R.art[0].s));
    if (R.mesTop) bloco(T("Mês mais musical"), R.nomeMes(+R.mesTop[0]), fmtTempo(R.mesTop[1]));
    if (R.fx.length > 1) {
      y += 120; texto("TOP 5", X, y, `700 30px ${corpo}`, "rgba(255,255,255,.7)");
      R.fx.slice(0, 5).forEach((r, i) => { y += 66; texto(`${i + 1}`, X, y, `800 44px ${display}`, "rgba(255,255,255,.65)"); texto(`${r.x.t} · ${r.x.a}`, X + 70, y, `600 42px ${corpo}`, "#fff", W - 230); });
    }
  } else if (estilo === "capa") {
    // o ano grande, vazado, atrás de tudo
    let tam = 360; c.font = `700 ${tam}px ${display}`; const larg = c.measureText(String(R.ano)).width; if (larg > W - 40) { tam = Math.floor(tam * (W - 40) / larg); }
    c.font = `700 ${tam}px ${display}`; c.lineWidth = 7; c.strokeStyle = "rgba(255,255,255,.85)"; c.textAlign = "center"; c.strokeText(String(R.ano), W / 2, 60 + tam * 0.8); c.textAlign = "left";
    c.save(); c.beginPath(); c.arc(W / 2, 640, 262, 0, Math.PI * 2); c.lineWidth = 22; c.strokeStyle = "rgba(255,255,255,.35)"; c.stroke(); c.restore();
    capaRedonda(W / 2, 640, 250);
    if (top) texto(T("Música do ano"), W / 2, 965, `700 30px ${corpo}`, "rgba(255,255,255,.85)", W - 160, "center");
    if (top) { texto(top.t, W / 2, 1035, `700 62px ${display}`, "#fff", W - 160, "center"); texto(top.a, W / 2, 1088, `500 38px ${corpo}`, "rgba(255,255,255,.85)", W - 160, "center"); }
    texto(fmtTempo(R.totalAno), W * 0.3, 1185, `800 80px ${display}`, "#fff", W * 0.4, "center");
    texto(T("ouvidas"), W * 0.3, 1232, `600 30px ${corpo}`, "rgba(255,255,255,.75)", W * 0.4, "center");
    texto(dias, W * 0.7, 1185, `800 80px ${display}`, "#fff", W * 0.4, "center");
    texto(T("de música"), W * 0.7, 1232, `600 30px ${corpo}`, "rgba(255,255,255,.75)", W * 0.4, "center");
    resto(1270);
  } else {
    texto(`RECAP ${R.ano}`, W / 2, 150, `700 34px ${corpo}`, destaque, W - 160, "center");
    texto(titulo, W / 2, 235, `700 62px ${display}`, "#fff", W - 160, "center");
    const cx = W / 2, cy = 598, horas = Math.floor(R.totalAno / 3600);
    c.save(); c.translate(cx, cy); c.lineCap = "round";
    for (let i = 0; i < 60; i++) { c.strokeStyle = i % 5 ? "rgba(255,255,255,.4)" : "rgba(255,255,255,.85)"; c.lineWidth = i % 5 ? 4 : 9; c.beginPath(); c.moveTo(0, -(i % 5 ? 312 : 298)); c.lineTo(0, -338); c.stroke(); c.rotate(Math.PI / 30); }
    c.rotate(((horas % 12) / 12) * Math.PI * 2 + 0.7); c.strokeStyle = destaque; c.lineWidth = 14; c.beginPath(); c.moveTo(0, -262); c.lineTo(0, -350); c.stroke();
    c.restore();
    capaRedonda(cx, cy, 250);
    texto(fmtTempo(R.totalAno), W / 2, 1040, `800 120px ${display}`, destaque, W - 160, "center");
    texto(horas >= 1 ? `${T("o ponteiro deu {0}", plural(horas, "volta", "voltas"))} · ${dias}` : T("de música em {0}", dias), W / 2, 1095, `600 34px ${corpo}`, "rgba(255,255,255,.8)", W - 160, "center");
    musicaDoAno(1130);
    resto(1275);
  }
  texto("Orolon Player", X, H - 90, `700 34px ${display}`, "rgba(255,255,255,.8)", W / 2);
  if (estilo !== "noite") texto(`Recap ${R.ano}`, W - X, H - 90, `600 30px ${corpo}`, "rgba(255,255,255,.7)", W / 2, "right");
  if (capaImg && capaImg.close) capaImg.close();
  return new Promise((ok) => cv.toBlob((b) => ok({ blob: b, ano: R.ano }), "image/png"));
}

/* ---- o painel do cartão (última tela da sequência) ---- */
function iniciarEscolhas() { RO.estilo = "noite"; RO.fundo = apoioAtivo() && temFundo() ? "app" : "tema"; RO.cor = "musica"; RO.desfoque = Number.isFinite(cfg.fundoBlur) ? cfg.fundoBlur : 6; }
function opcoesCartao() {
  if (!apoioAtivo()) return "";
  const comFoto = RO.fundo !== "tema";
  const fundos = [["tema", T("Tema")]].concat(temFundo() ? [["app", T("Imagem do app")]] : []).concat([["proprio", temFundoRecap() ? T("Imagem do Recap") : T("Escolher outra…")]]);
  const cores = [["musica", T("Música do ano")], ["imagem", T("Da imagem")], ["harmonizar", T("Harmonizar")]];
  return `<div class="rs-opcoes">
    <p class="rs-rot">${T("Estilo")}</p>${chipsDe([["noite", "Noite Orologia"], ["capa", T("Capa viva")], ["relogio", T("Relógio")]], RO.estilo, "data-rest")}
    <p class="rs-rot">${T("Fundo")}</p>${chipsDe(fundos, RO.fundo, "data-rfundo")}
    ${RO.fundo === "proprio" ? `<button class="btn ghost sm" data-rtrocar>${T("Trocar imagem")}</button>` : ""}
    <p class="rs-rot">${T("Cor")}</p><div class="chips" role="group">${cores.map(([k, n]) => `<button data-rcor="${k}" aria-pressed="${RO.cor === k}" class="${RO.cor === k ? "on" : ""}"${!comFoto && k !== "musica" ? " disabled" : ""}>${n}</button>`).join("")}</div>
    ${comFoto ? `<label class="rs-rot" for="rs-desf">${T("Desfoque")}</label><input type="range" id="rs-desf" min="0" max="24" step="1" value="${RO.desfoque}">` : ""}
  </div>`;
}
function painelCartao(R) {
  return `<p class="rs-fino">${T("Seu cartão de {0}", R.ano)}</p><img class="rs-previa" alt="${T("Imagem do seu Recap {0}", R.ano)}">${opcoesCartao()}
    <div class="btns rs-botoes"><button class="btn" data-rshare>${T("Compartilhar")}</button><button class="btn ghost" data-rbaixar>${T("Baixar imagem")}</button></div>
    <button class="btn ghost" data-rplaylist>${ico("plus", 18)}${T("Criar playlist do ano")}</button>
    <p class="rs-fino rs-nota">${T("A imagem é criada aqui no aparelho. Ela só sai dele se você compartilhar.")}</p>`;
}
let cartaoAtual = null, cartaoVez = 0, cartaoEspera = null;
function esquecerCartao() { if (cartaoAtual) URL.revokeObjectURL(cartaoAtual.url); cartaoAtual = null; cartaoVez++; }
async function prepararCartao(sec) {
  sec = sec || ($("recap-st") && $("recap-st").querySelector('[data-tela="cartao"]'));
  if (!sec) return;
  esquecerCartao(); // enquanto desenha, compartilhar não manda a imagem anterior
  const vez = cartaoVez, ano = RS.ano, op = { ...RO };
  let blob = null; try { blob = (await desenharRecap({ ano, ...op })).blob; } catch (e) { blob = null; }
  if (vez !== cartaoVez || !emRecap() || RS.ano !== ano) return; // uma escolha mais nova já está desenhando
  if (!blob) return toast(T("Não deu para criar a imagem"));
  cartaoAtual = { blob, ano, op, url: URL.createObjectURL(blob) };
  const img = sec.querySelector(".rs-previa"); if (img) img.src = cartaoAtual.url;
}
function redesenharOpcoes() {
  const sec = $("recap-st") && $("recap-st").querySelector('[data-tela="cartao"]'), o = sec && sec.querySelector(".rs-opcoes");
  if (o) o.outerHTML = opcoesCartao();
  prepararCartao(sec);
}
async function cliqueCartao(e) {
  const est = e.target.closest("[data-rest]"), fun = e.target.closest("[data-rfundo]"), cor = e.target.closest("[data-rcor]");
  if (est) { RO.estilo = est.dataset.rest; return redesenharOpcoes(); }
  if (fun) {
    if (fun.dataset.rfundo === "proprio" && !temFundoRecap()) return escolherFundoRecap();
    RO.fundo = fun.dataset.rfundo; if (RO.fundo === "tema") RO.cor = "musica"; return redesenharOpcoes();
  }
  if (e.target.closest("[data-rtrocar]")) return escolherFundoRecap();
  if (cor && !cor.disabled) { RO.cor = cor.dataset.rcor; return redesenharOpcoes(); }
  if (!cartaoAtual) { if (e.target.closest("[data-rshare], [data-rbaixar]")) toast(T("Criando a imagem…")); return; }
  const nome = `recap-${cartaoAtual.ano}.png`;
  if (e.target.closest("[data-rshare]")) {
    const arquivo = new File([cartaoAtual.blob], nome, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) { try { await navigator.share({ files: [arquivo], title: T("Meu {0} em música", cartaoAtual.ano) }); } catch (err) { /* cancelado */ } }
    else baixar(cartaoAtual.blob, nome);
  }
  if (e.target.closest("[data-rbaixar]")) baixar(cartaoAtual.blob, nome);
}
function mudancaCartao(e) {
  if (e.target.id !== "rs-desf") return;
  RO.desfoque = +e.target.value;
  clearTimeout(cartaoEspera); cartaoEspera = setTimeout(() => prepararCartao(), 250); // arrastando: desenha quando para
}
/* Imagem só do Recap (apoio): reduzida (lado maior até 1080, JPEG) e guardada só neste aparelho, fora do backup, como a do fundo do app.
   Se o armazenamento estiver cheio, avisa e o cartão continua com a imagem do app. */
async function guardarFundoRecap(file) {
  let bm = null; try { bm = await createImageBitmap(file); } catch (e) { toast(T("Não deu para abrir essa imagem")); return false; }
  const k = Math.min(1, 1080 / Math.max(bm.width, bm.height)), cv = document.createElement("canvas");
  cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k);
  cv.getContext("2d").drawImage(bm, 0, 0, cv.width, cv.height); if (bm.close) bm.close();
  try { localStorage.setItem(CHAVE_RECAP_FUNDO, cv.toDataURL("image/jpeg", 0.82)); }
  catch (e) { toast(T("Não deu para guardar a imagem: o espaço do app está cheio")); return false; }
  RO.fundo = "proprio"; redesenharOpcoes();
  return true;
}
function escolherFundoRecap() {
  let inp = $("recap-file");
  if (!inp) { inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.id = "recap-file"; inp.hidden = true; document.body.appendChild(inp); }
  inp.onchange = () => { const file = inp.files[0]; inp.value = ""; if (file) guardarFundoRecap(file); };
  inp.click();
}

/* ===================== Playlist do ano ===================== */
/* "Meu {ano}": as mais ouvidas do ano por tempo, até 50, na ordem do ranking. Se já existe uma com esse nome, pergunta e troca as músicas.
   Reconhece só pelo nome (sem campo novo, o backup não muda); se a pessoa renomeou, cria outra. */
const RECAP_PLAYLIST_MAX = 50;
function criarPlaylistDoAno(ano = anoRecapPadrao()) {
  const ids = rankFaixas("s", ano).slice(0, RECAP_PLAYLIST_MAX).map((r) => r.x.id);
  if (!ids.length) return toast(T("Ainda não tem música deste ano para a playlist"));
  clearTimeout(RS.timer); RS.timer = null; // a sequência espera a pessoa
  const nome = T("Meu {0}", ano), ja = pls.find((p) => !p.auto && p.nome === nome);
  const criar = (n) => { novaPlaylist(n, ids); toast(T("Playlist \"{0}\" criada com {1}", n, plural(ids.length, "música", "músicas"))); agendarTela(); };
  if (!ja) return criar(nome);
  abrirFolha({
    titulo: T("Já existe \"{0}\"", nome),
    html: `<p style="padding:0 6px">${T("Você pode trocar as músicas dela pelas mais ouvidas do ano até agora ou criar outra playlist.")}</p><div class="btns"><button class="btn" data-sim>${T("Atualizar a existente")}</button><button class="btn ghost" data-outra autofocus>${T("Criar outra")}</button><button class="btn ghost" data-nao>${T("Cancelar")}</button></div>`,
    clique(e) {
      if (e.target.closest("[data-sim]")) {
        const antigas = ja.ids.slice(); fecharFolha(); ja.ids = ids; salvarPl(ja); renderPl(); agendarTela();
        toast(T("Playlist \"{0}\" atualizada", nome), [T("Desfazer"), () => { ja.ids = antigas; salvarPl(ja); renderPl(); }]);
      } else if (e.target.closest("[data-outra]")) {
        let n = 2; while (pls.some((p) => p.nome === `${nome} (${n})`)) n++;
        fecharFolha(); criar(`${nome} (${n})`);
      } else if (e.target.closest("[data-nao]")) { fecharFolha(); agendarTela(); }
    },
  });
}
