/* Orolon: Modos Edit (1.28). Slowed + Reverb, Nightcore e Phonk Edit: som e visual mudam juntos, como nas edits.
   O que se vende é a comodidade do efeito pronto num toque; as peças soltas de Som continuam grátis (exceto o tom mudando, que só existe aqui).
   Só vale com o apoio (apoioAtivo, em js/recap.js). O modo NUNCA grava em cfg os valores dele: ao desligar, tudo volta como a pessoa deixou.
   O modo não prende o mostrador: os efeitos visuais moram na capa (#disc) e a acompanham em qualquer mostrador que a mostre;
   brilhos, linhas, vinheta e flash ficam em camadas da tela.
   Desenhos: docs/superpowers/specs/2026-12-01-orolon-modos-edit-lote1-design.md e 2026-12-02-orolon-modos-edit-capa-design.md */

/* ===================== Receitas ===================== */
/* Pontos de partida (ajustar ouvindo e vendo no celular).
   vel: velocidade com o tom mudando junto; reverb: chave de REVERBS; ap*: aprimorador (graves/agudos em dB, intensidade 0..1);
   corte: frequência do corte de agudos (0 = sem corte); golpe: envelope do bumbo (ms) e zoom máximo (fração);
   respira: zoom lento que segue o grave contínuo; tremida: px do tranco para o lado; vinheta: força da vinheta; grao: grão de filme;
   satura: cor mais viva da capa; tinta: manchas em preto e branco na capa; rebobinar: a capa gira para trás na calma;
   croma: cores separadas na própria capa; brilhos/linhas: camadas da tela; flashBumbo/flashDrop: força do flash suave (teto 0,15). */
const MODOS = {
  slowed: { nome: "Slowed + Reverb", vel: 0.8, reverb: "salao", apGraves: 2, apAgudos: -2, apInt: 0, corte: 5200,
    golpe: { ataque: 80, volta: 600, zoom: 0.03 }, respira: 0.02, tremida: 0, vinheta: 0.45, grao: true, satura: 0.9,
    tinta: true, rebobinar: true, croma: 0, brilhos: false, linhas: false, flashBumbo: 0, flashDrop: 0 },
  nightcore: { nome: "Nightcore", vel: 1.25, reverb: "nenhum", apGraves: 0, apAgudos: 2, apInt: 0.2, corte: 0,
    golpe: { ataque: 16, volta: 150, zoom: 0.05 }, respira: 0, tremida: 0, vinheta: 0, grao: false, satura: 1.35,
    tinta: false, rebobinar: false, croma: 0, brilhos: true, linhas: false, flashBumbo: 0, flashDrop: 0.12 },
  phonk: { nome: "Phonk Edit", vel: 1, reverb: "nenhum", apGraves: 7, apAgudos: 1, apInt: 0.7, corte: 0,
    golpe: { ataque: 16, volta: 250, zoom: 0.1 }, respira: 0, tremida: 10, vinheta: 0.7, grao: false, satura: 1.15,
    tinta: false, rebobinar: false, croma: 1, brilhos: false, linhas: true, flashBumbo: 0.1, flashDrop: 0.15 },
};
const modoValido = (k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(MODOS, k);
/* ===================== Prévia (1.28) ===================== */
/* Quem não apoia experimenta um modo por PREVIA.dur; depois ele desliga e só abre outra prévia passada PREVIA.espera.
   A hora da próxima fica só neste aparelho (fora do backup) e é marcada já no começo: fechar e abrir o app não dá prévia nova.
   A prévia nunca grava em cfg.modoEdit. Escondida: "liberada" só vira true no APK de teste (scripts/preparar-www.mjs, OROLON_TESTE=1). */
const PREVIA = { liberada: false, dur: 30000, espera: 15 * 60000 }; // espera de 15 min: a confirmar com o Jo-ah (1 h? uma por dia?)
const CHAVE_PREVIA = "compasso.previaModo";
const PV = { k: "", fim: 0, prox: 0 }; // prox: a espera também na memória (localStorage cheio ou bloqueado não dá prévias sem limite)
const temApoio = () => typeof apoioAtivo === "function" && apoioAtivo();
const emPrevia = () => !!PV.k && Date.now() < PV.fim;
function proximaPrevia() { // hora (Date.now) em que a próxima prévia libera; 0 = livre
  let v = 0; try { v = Number(localStorage.getItem(CHAVE_PREVIA)); } catch (e) { /* sem armazenamento */ }
  if (!Number.isFinite(v) || v < 0) v = 0;
  v = Math.max(v, PV.prox);
  if (!v) return 0;
  return Math.min(v, Date.now() + PREVIA.dur + PREVIA.espera); // relógio voltado ou dado mexido: nunca mais que uma prévia inteira e a espera
}
const relogioPrevia = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m}:${String(ss).padStart(2, "0")}`; };
function abrirPrevia(k) {
  const agora = Date.now(), prox = proximaPrevia();
  if (prox > agora) { toast(T("Faz parte do apoio · nova prévia em {0}", relogioPrevia(prox - agora))); return false; }
  PV.k = k; PV.fim = agora + PREVIA.dur; PV.prox = PV.fim + PREVIA.espera;
  try { localStorage.setItem(CHAVE_PREVIA, String(PV.prox)); } catch (e) { /* sem armazenamento */ }
  return true;
}
function fecharPrevia(avisar, reaplicar = true) {
  const tinha = !!PV.k; PV.k = ""; PV.fim = 0;
  if (!tinha) return;
  if (reaplicar) reaplicarModo(); // o som e a tela voltam como a pessoa deixou
  if (avisar && !temApoio()) toast(T("A prévia acabou. Os Modos Edit fazem parte do apoio."));
  atualizarNotaPrevia();
  for (const b of document.querySelectorAll("#sheet-b [data-modo-edit]")) { const on = b.dataset.modoEdit === modoAtual(); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); } // folha aberta: o chip apaga junto
}
/* Sem relógio próprio (regra do laço único): o relógio de 1 s do app.js e o timeupdate dos tocadores, que rodam mesmo com a tela apagada, chamam estes dois. */
function vigiarPrevia() { if (PV.k && !emPrevia()) fecharPrevia(true); }
function passoRelogioPrevia() {
  vigiarPrevia();
  if (PV.k) textoSeloModo();
  atualizarNotaPrevia(); // só existe com a folha aberta
}
function notaPrevia() {
  const agora = Date.now(), prox = proximaPrevia();
  if (emPrevia()) return T("Prévia: {0} restantes. Faz parte do apoio.", relogioPrevia(PV.fim - agora));
  if (prox > agora) return T("Faz parte do apoio · nova prévia em {0}", relogioPrevia(prox - agora));
  return T("Experimente por {0} s. Faz parte do apoio.", Math.round(PREVIA.dur / 1000));
}
function atualizarNotaPrevia() { const n = document.getElementById("previa-nota"); if (n) { const t = notaPrevia(); if (n.textContent !== t) n.textContent = t; } }

function modoAtual() {
  if (temApoio()) return modoValido(cfg.modoEdit) ? cfg.modoEdit : "";
  return PREVIA.liberada && emPrevia() && modoValido(PV.k) ? PV.k : ""; // sem apoio: só a prévia
}
function receitaModo() { const k = modoAtual(); return k ? MODOS[k] : null; }

/* Liga ou desliga (k = "" desliga). Reaplica o som (velocidade, tom e efeitos) e a tela. */
function escolherModo(k) {
  if (!temApoio() && PREVIA.liberada) { // prévia: nada vai para cfg
    if (PV.k && !emPrevia()) fecharPrevia(true);
    if (!modoValido(k)) fecharPrevia(false); // "Desligado" encerra; a espera continua valendo
    else if (emPrevia()) { PV.k = k; reaplicarModo(); } // trocar dentro da prévia não gasta outra
    else if (abrirPrevia(k)) reaplicarModo();
    return;
  }
  cfg.modoEdit = modoValido(k) ? k : "";
  salvarCfg();
  reaplicarModo();
}
function reaplicarModo() {
  if (typeof aplicarVel === "function") aplicarVel();
  if (typeof trocarEfeitos === "function" && typeof ctx !== "undefined" && ctx) trocarEfeitos(); // remonta efeitos e Época (montarFiltros → montarEra) depois de baixar o volume: sem estalo
  if (typeof aplicarVisual === "function") aplicarVisual(); // a Época e as camadas do modo (aplicarModoVisual)
}

/* ===================== Golpe, drop e flash (funções puras, testadas em testes/modos.teste.mjs) ===================== */
/* Envelope de um efeito: sobe até o golpe em `ataque` ms (ataque de até 17 ms = na hora, num quadro) e volta sozinho,
   caindo exponencialmente (em `volta` ms fica perto de 5%). Sem golpe, assenta exatamente em 0: a capa fica parada. */
function criarEnvelope({ ataque, volta }) {
  let v = 0, alvo = 0;
  return { passo(golpe, dt) {
    if (golpe > v && golpe > alvo) alvo = golpe;
    if (alvo > v) { v = ataque <= 17 ? alvo : Math.min(alvo, v + alvo * dt / ataque); if (v >= alvo) alvo = 0; }
    else { alvo = 0; v *= Math.exp(-dt / (volta / 3)); if (v < 0.002) v = 0; }
    return v;
  } };
}
/* Drop: a música fica calma por `calma` ms e o bumbo volta forte. Calma é a energia bem abaixo da média (limiar × média de uns 4 s)
   OU nenhum bumbo de verdade nesse tempo — a regra simples que o Jo-ah aprovou no protótipo (02/12/2026). "De verdade" é como no protótipo:
   comparado com a música inteira (o pico do grave, que cai devagar), não só com os últimos segundos; senão a escuta acha "bumbos" na parte calma
   e a calma nunca chega (visto no celular em 02/12/2026: o Rebobinar não acontecia).
   Depois de um drop, nada por `intervalo` ms. emCalma(agora) diz se a música está na calma agora (move o Rebobinar do Slowed). */
function criarDrop({ calma = 2000, limiar = 0.5, intervalo = 8000 } = {}) {
  let media = -1, ultT = 0, calmaDesde = -1, armadoAte = -1, ultimo = -Infinity, ultBumbo = -1, pico = 0;
  const emCalma = (agora) => (calmaDesde >= 0 && agora - calmaDesde >= calma) || (ultBumbo >= 0 && agora - ultBumbo >= calma);
  return { emCalma, passo(energia, bumbo, agora) {
    const dt = ultT ? Math.max(0, agora - ultT) : 0; ultT = agora;
    if (ultBumbo < 0) ultBumbo = agora; // começa a contar do primeiro passo
    if (media < 0) media = energia; else media += (energia - media) * (1 - Math.exp(-dt / 4000));
    pico = Math.max(energia, pico * Math.exp(-dt / 30000)); // o grave mais forte da música (esquece devagar)
    const forte = energia >= 0.6 * pico; // bumbo que conta: com o grave perto do da música inteira
    if (energia < limiar * media) { if (calmaDesde < 0) calmaDesde = agora; }
    else if (calmaDesde >= 0) { if (agora - calmaDesde >= calma) armadoAte = agora + 600; calmaDesde = -1; } // a energia voltou: espera o bumbo por um instante
    const pronto = emCalma(agora) || agora <= armadoAte;
    if (bumbo >= 0.5 && forte) ultBumbo = agora;
    if (pronto && bumbo >= 0.75 && forte && agora - ultimo >= intervalo) { ultimo = agora; armadoAte = -1; calmaDesde = -1; return true; }
    return false;
  } };
}
/* Segurança de quem é sensível a luz piscando: no máximo `porSegundo` flashes em qualquer janela de 1 s. */
function criarLimiteFlash(porSegundo = 3) {
  const vezes = [];
  return { pode(agora) {
    while (vezes.length && agora - vezes[0] >= 1000) vezes.shift();
    if (vezes.length >= porSegundo) return false;
    vezes.push(agora); return true;
  } };
}

/* ===================== Capa: imagem, preto e branco e cópias coloridas (feitas uma vez por capa) ===================== */
const LADO_FX = 256, VIDA_TINTA = 2000, VIDA_BRILHO = 2000, VIDA_LINHA = 420;
const SEM_CAPA = new Set(["neon", "osc", "barras", "led", "cassete", "radio"]); // mostradores em que a capa não aparece
function canvasModo(t = LADO_FX) { const c = document.createElement("canvas"); c.width = c.height = t; return c; }
function gradienteModo(g, t) {
  const st = getComputedStyle(document.documentElement), gr = g.createLinearGradient(0, 0, t, t);
  gr.addColorStop(0, st.getPropertyValue("--g1").trim() || "#6A4BD8"); gr.addColorStop(1, st.getPropertyValue("--g2").trim() || "#A8743A");
  g.fillStyle = gr; g.fillRect(0, 0, t, t);
}
function pbModo(base) { // preto e branco de alto contraste, pixel a pixel (nada de filter a cada quadro)
  const c = canvasModo(), g = c.getContext("2d"); g.drawImage(base, 0, 0);
  try { const d = g.getImageData(0, 0, LADO_FX, LADO_FX), p = d.data;
    for (let i = 0; i < p.length; i += 4) { let v = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255; v = Math.max(0, Math.min(1, (v - 0.5) * 1.9 + 0.5)); v = v * v * (3 - 2 * v); p[i] = p[i + 1] = p[i + 2] = v * 255; }
    g.putImageData(d, 0, 0);
  } catch (e) { g.globalCompositeOperation = "saturation"; g.fillStyle = "#808080"; g.fillRect(0, 0, LADO_FX, LADO_FX); } // capa de outra origem: o navegador não deixa ler os pixels
  return c;
}
function tingirModo(base, cor) { const c = canvasModo(), g = c.getContext("2d"); g.drawImage(base, 0, 0); g.globalCompositeOperation = "multiply"; g.fillStyle = cor; g.fillRect(0, 0, LADO_FX, LADO_FX); g.globalCompositeOperation = "destination-in"; g.drawImage(base, 0, 0); return c; }
/* A capa vem do fundo do #selo (url da imagem ou, sem imagem, as cores do tema). Prepara só quando muda. */
function prepararCapaModo() {
  const s = document.getElementById("selo"), ch = s ? s.style.background || "" : "", C = MV.capa;
  if (C.chave === ch || C.carregando === ch) return;
  C.carregando = ch;
  const pronto = (pintar) => { if (C.carregando !== ch) return; const base = canvasModo(); pintar(base.getContext("2d"), LADO_FX);
    C.img = base; C.pb = pbModo(base); C.verm = tingirModo(base, "#ff2030"); C.ciano = tingirModo(base, "#20e0ff"); C.chave = ch; C.carregando = ""; };
  const u = /url\(["']?([^"')]+)["']?\)/.exec(ch);
  if (!u) return pronto(gradienteModo);
  const im = new Image();
  im.onload = () => pronto((g, t) => { const l = Math.min(im.width, im.height) || 1; g.drawImage(im, (im.width - l) / 2, (im.height - l) / 2, l, l, 0, 0, t, t); });
  im.onerror = () => pronto(gradienteModo);
  im.src = u[1];
}

/* ===================== Estado da tela ===================== */
/* Uma vez por quadro, de dentro do quadro() do app (nada de laço próprio). `ativo` já diz: tocando, "reagir à batida" ligado,
   sem "reduzir movimento" e na tela. Sem golpe tudo assenta em zero e as variáveis somem; cada uma só é escrita quando muda. */
const MV = { env: null, cro: null, drop: null, lado: 1, dropRest: 0, giro: 0, calmaT: 0, manchas: [], ultTinta: -1e9, brilhos: [], linhas: [], nDrops: 0,
  fl: { v: 0, alvo: 0, ult: -1e9 }, capa: { chave: null, carregando: "", img: null, pb: null, verm: null, ciano: null }, fxCapa: "", fxTela: "", rect: null, rectT: -1e9,
  ult: { z: "", x: "", fl: "", vin: "", giro: "" } };
function zerarModoVisual() {
  const m = receitaModo();
  MV.env = m ? criarEnvelope(m.golpe) : null; MV.cro = criarEnvelope({ ataque: 17, volta: 220 });
  MV.drop = criarDrop(); MV.dropRest = 0; MV.giro = 0; MV.calmaT = 0; MV.manchas = []; MV.brilhos = []; MV.linhas = []; MV.ultTinta = -1e9; MV.nDrops = 0;
  MV.fl = { v: 0, alvo: 0, ult: -1e9 }; MV.rectT = -1e9;
  escreverModo("", "", "", "", ""); desenharCapaModo(0, 0); desenharTelaModo(0);
}
function escreverModo(z, x, fl, vin, giro) {
  const u = MV.ult, fla = document.getElementById("fx-flash"), cam = document.getElementById("fx-modo");
  if (z !== u.z) { u.z = z; if (z) DIAL.style.setProperty("--me-z", z); else DIAL.style.removeProperty("--me-z"); }
  if (x !== u.x) { u.x = x; if (x) DIAL.style.setProperty("--me-x", x); else DIAL.style.removeProperty("--me-x"); }
  if (giro !== u.giro) { u.giro = giro; if (giro) DIAL.style.setProperty("--me-giro", giro); else DIAL.style.removeProperty("--me-giro"); }
  if (fl !== u.fl && fla) { u.fl = fl; fla.style.opacity = fl; }
  if (vin !== u.vin && cam) { u.vin = vin; cam.style.opacity = vin; }
}

/* ===================== Tinta (Slowed), cores separadas (Phonk): canvas dentro da capa ===================== */
/* Cada mancha tem borda irregular e respingos: espalha em ~0,6 s (tinta molhando o papel), fica um pouco e some até 2 s. */
function novaManchaModo(agora, grande) {
  prepararCapaModo(); MV.ultTinta = agora;
  const ang = Math.random() * 6.28, dist = grande ? 0.05 : 0.18 + Math.random() * 0.14;
  MV.manchas.push({ t: agora, grande, x: 0.5 + Math.cos(ang) * dist, y: 0.5 + Math.sin(ang) * dist, r: grande ? 0.62 : 0.2 + Math.random() * 0.12,
    f: [Math.random() * 6, Math.random() * 6, Math.random() * 6], gotas: Array.from({ length: grande ? 9 : 5 }, () => ({ a: Math.random() * 6.28, d: 1.15 + Math.random() * 0.5, r: 0.04 + Math.random() * 0.07 })) });
  if (MV.manchas.length > 4) MV.manchas.shift();
}
let MASC_MODO = null, TMP_MODO = null;
function formaMancha(g, x, y, r, f) {
  g.beginPath();
  for (let j = 0; j <= 40; j++) { const a = (j / 40) * 6.2832, k = 1 + 0.22 * Math.sin(3 * a + f[0]) + 0.13 * Math.sin(5 * a + f[1]) + 0.08 * Math.sin(9 * a + f[2]);
    const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k; if (j) g.lineTo(px, py); else g.moveTo(px, py); }
  g.closePath(); g.fill();
}
function desenharCapaModo(agora, cr) {
  const cv = document.getElementById("capa-fx"); if (!cv) return;
  MV.manchas = MV.manchas.filter((m) => agora - m.t < VIDA_TINTA);
  const C = MV.capa, s = document.getElementById("selo"), atual = s ? s.style.background || "" : "";
  if ((MV.manchas.length || cr > 0.03) && C.chave !== atual) prepararCapaModo(); // música nova: refaz a capa (a velha nunca vai por cima da nova)
  const pronta = C.chave === atual, comTinta = pronta && MV.manchas.length > 0 && !!C.pb, comCr = pronta && cr > 0.03 && !!C.img;
  const fx = [comTinta ? "tinta" : "", comCr ? "cr" : ""].filter(Boolean).join(" ");
  if (!fx) { if (MV.fxCapa) { cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); MV.fxCapa = ""; delete cv.dataset.fx; } return; } // limpa uma vez e para
  const g = cv.getContext("2d"), L = LADO_FX; g.clearRect(0, 0, L, L);
  if (comCr) { // só as cópias vermelha e ciano, deslocadas; o CSS as mistura (screen) com a capa de verdade embaixo: o ícone de quem não tem capa continua à vista
    const d = cr * L * 0.03; g.globalAlpha = Math.min(0.85, cr);
    g.drawImage(C.verm, -d, 0); g.globalCompositeOperation = "screen"; g.drawImage(C.ciano, d, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  }
  if (comTinta) {
    if (!MASC_MODO) { MASC_MODO = canvasModo(); TMP_MODO = canvasModo(); }
    const mg = MASC_MODO.getContext("2d"), tg = TMP_MODO.getContext("2d");
    mg.clearRect(0, 0, L, L); mg.fillStyle = "#000";
    for (const m of MV.manchas) { const t = agora - m.t, cresce = 1 - Math.pow(1 - Math.min(1, t / 600), 3), some = t < 1100 ? 1 : Math.max(0, 1 - (t - 1100) / 900);
      const r = m.r * L * cresce * (0.85 + 0.15 * some); mg.globalAlpha = some;
      formaMancha(mg, m.x * L, m.y * L, r, m.f);
      for (const gt of m.gotas) formaMancha(mg, m.x * L + Math.cos(gt.a) * r * gt.d, m.y * L + Math.sin(gt.a) * r * gt.d, gt.r * L * cresce, m.f); }
    mg.globalAlpha = 1;
    tg.globalCompositeOperation = "source-over"; tg.clearRect(0, 0, L, L); tg.drawImage(C.pb, 0, 0); tg.globalCompositeOperation = "destination-in"; tg.drawImage(MASC_MODO, 0, 0);
    g.drawImage(TMP_MODO, 0, 0);
  }
  if (fx !== MV.fxCapa) { MV.fxCapa = fx; cv.dataset.fx = fx; }
}

/* ===================== Brilhos (Nightcore) e linhas de velocidade (Phonk): camada da tela ===================== */
function rectModo(agora) { // onde está o mostrador na camada (lido no máximo 1 vez por segundo, só quando nasce algo)
  if (agora - MV.rectT < 1000 && MV.rect) return MV.rect;
  const cv = document.getElementById("fx-cv"), d = DIAL.getBoundingClientRect(), c = cv ? cv.getBoundingClientRect() : { left: 0, top: 0 };
  MV.rect = { x: d.left - c.left, y: d.top - c.top, w: d.width, h: d.height, W: Math.round(c.width || 0), H: Math.round(c.height || 0) }; MV.rectT = agora; return MV.rect;
}
function novosBrilhos(agora, n) {
  const r = rectModo(agora);
  for (let i = 0; i < n; i++) { const esq = Math.random() < 0.5, l = r.w * 0.16; // nas laterais da capa
    MV.brilhos.push({ t: agora, x: esq ? r.x + r.w * 0.16 - Math.random() * l : r.x + r.w * 0.84 + Math.random() * l, y: r.y + r.h * (0.55 + Math.random() * 0.4),
      tam: 2 + Math.random() * 2.5, sobe: r.h * (0.2 + Math.random() * 0.2), fase: Math.random() * 6 }); }
  if (MV.brilhos.length > 30) MV.brilhos.splice(0, MV.brilhos.length - 30);
}
function novasLinhas(agora, n) {
  const r = rectModo(agora);
  for (let i = 0; i < n; i++) MV.linhas.push({ t: agora, y: r.y + r.h * (0.1 + Math.random() * 0.8), w: 0.15 + Math.random() * 0.35, v: 2.2 + Math.random() * 1.5 });
  if (MV.linhas.length > 24) MV.linhas.splice(0, MV.linhas.length - 24);
}
function desenharTelaModo(agora) {
  const cv = document.getElementById("fx-cv"); if (!cv) return;
  MV.brilhos = MV.brilhos.filter((b) => agora - b.t < VIDA_BRILHO); MV.linhas = MV.linhas.filter((l) => agora - l.t < VIDA_LINHA);
  const fx = [MV.brilhos.length ? "brilho" : "", MV.linhas.length ? "linhas" : ""].filter(Boolean).join(" ");
  if (!fx) { if (MV.fxTela) { cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); MV.fxTela = ""; delete cv.dataset.fx; } return; }
  if (fx !== MV.fxTela) { MV.fxTela = fx; cv.dataset.fx = fx; }
  const { W, H } = rectModo(agora); if (!W || !H) return; // camada escondida: só o estado (tamanho lido no máximo 1 vez por segundo: nada de layout forçado por quadro)
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } // resolução 1×: traços finos não precisam de mais
  const g = cv.getContext("2d"); g.clearRect(0, 0, W, H);
  for (const b of MV.brilhos) { const p = (agora - b.t) / VIDA_BRILHO, a = Math.sin(p * Math.PI) * (0.55 + 0.25 * Math.sin(b.fase + agora / 160)), x = b.x, y = b.y - p * b.sobe, r = b.tam;
    g.fillStyle = `rgba(255,240,255,${Math.max(0, a).toFixed(3)})`; g.beginPath(); g.moveTo(x, y - r * 2);
    g.quadraticCurveTo(x, y, x + r * 2, y); g.quadraticCurveTo(x, y, x, y + r * 2); g.quadraticCurveTo(x, y, x - r * 2, y); g.quadraticCurveTo(x, y, x, y - r * 2); g.fill(); }
  if (MV.linhas.length) { g.lineWidth = 1.5;
    for (const l of MV.linhas) { const p = (agora - l.t) / VIDA_LINHA, x = W * (1.2 - p * l.v);
      g.strokeStyle = `rgba(255,255,255,${(0.35 * (1 - p)).toFixed(3)})`; g.beginPath(); g.moveTo(x, l.y); g.lineTo(x + l.w * W, l.y); g.stroke(); } }
}

/* ===================== Controles ===================== */
/* Linha no topo da folha Personalizar (só com apoio) e selo no Tocando agora com o nome do modo; o selo abre a folha. */
function htmlModoEdit() {
  const apoio = temApoio();
  if (!apoio && !PREVIA.liberada) return "";
  return `<p class="t">${T("Modo Edit")}</p>` + chipsDe([["", T("Desligado")]].concat(Object.entries(MODOS).map(([k, m]) => [k, m.nome])), modoAtual(), "data-modo-edit")
    + `<p class="note">${T("Muda o som e o visual juntos.")}</p>` + (apoio ? "" : `<p class="note" id="previa-nota">${notaPrevia()}</p>`);
}
function textoSeloModo() { // nome do modo; na prévia, com o tempo que falta
  const s = document.getElementById("selo-modo"); if (!s) return;
  const k = modoAtual(), t = k ? MODOS[k].nome + (!temApoio() && emPrevia() ? " · " + relogioPrevia(PV.fim - Date.now()) : "") : "";
  if (s.textContent !== t) s.textContent = t;
}
{ const s = document.getElementById("selo-modo"); if (s) s.addEventListener("click", () => abrirPersonalizar()); }
function aplicarModoVisual() {
  const k = modoAtual();
  if (k) APP.dataset.modo = k; else delete APP.dataset.modo;
  { const s = document.getElementById("selo-modo"); if (s) { s.hidden = !k; textoSeloModo(); s.setAttribute("aria-label", k ? T("Modo Edit: {0}. Toque para mudar", MODOS[k].nome) : ""); } }
  const m = receitaModo();
  if (m && m.satura !== 1) DIAL.style.setProperty("--me-sat", String(m.satura)); else DIAL.style.removeProperty("--me-sat");
  if (m && m.grao && typeof prepararGrao === "function") prepararGrao();
  if (m && (m.tinta || m.croma)) prepararCapaModo();
  zerarModoVisual();
}

/* ===================== Um passo por quadro ===================== */
function passoModo(agora, fq, ativo, escrever = true) {
  const m = receitaModo();
  if (!m || !MV.env) return;
  if (APP.dataset.letra === "1") return; // a letra aberta vence: o modo não escreve nada e as camadas saem pelo CSS (o som segue)
  const faixa = typeof queue !== "undefined" ? queue[qi] : null;
  if (faixa !== MV.faixa) { MV.giro = 0; MV.calmaT = 0; MV.rebob = false; }
  if ((!ativo && MV.ativoAnt) || faixa !== MV.faixa) { MV.drop = criarDrop(); MV.dropRest = 0; } // pausa ou música nova: a calma de antes não conta para drop
  if (!ativo && !MV.ativoAnt) MV.drop = MV.drop || criarDrop();
  MV.faixa = faixa; MV.ativoAnt = ativo;
  if (ativo && !cfg.leve && typeof vigiarBrilho === "function") vigiarBrilho(fq); // conta no máximo uma vez por quadro (o mostrador também vigia) // aparelho lento: mesma proteção dos visuais (data-semfx)
  const dt = fq * 16.667, leve = !!cfg.leve, semfx = APP.dataset.semfx === "1", k = ativo ? Math.max(0, Math.min(1.5, (+cfg.batF || 0.7) / 0.7)) : 0; // "força da batida" escala os golpes (0,7 = a receita)
  const b = ativo ? golpesQ.bumbo : 0, c = ativo ? golpesQ.caixa : 0;
  let golpe = b * k, drop = false;
  if (ativo && MV.drop.passo(graveEnv, b, agora)) { drop = true; MV.nDrops++; MV.dropRest = 2; MV.giro %= 360; } // drop: as próximas 2 batidas (esta inclusive) saem dobradas
  if (b && MV.dropRest > 0) { MV.dropRest--; golpe *= 2; }
  if (b) MV.lado = Math.random() < 0.5 ? -1 : 1;
  const e = MV.env.passo(Math.min(2, golpe), dt);
  const respira = ativo && m.respira ? m.respira * Math.max(0, Math.min(1, graveEnv)) : 0;
  const z = e * m.golpe.zoom + respira, x = m.tremida ? e * m.tremida * MV.lado : 0;
  // Rebobinar (Slowed): na calma a capa gira para trás, cada vez mais rápido; no drop volta ao lugar de uma vez
  const naCalma = !!m.rebobinar && ativo && MV.drop.emCalma(agora);
  MV.calmaT = naCalma ? MV.calmaT + dt : 0;
  if (naCalma && MV.calmaT < 8000) { MV.rebob = true; MV.giro -= dt * 0.05 * (0.4 + Math.min(1, MV.calmaT / 3000) * 2.2); } // calma longa demais (intro, música sem bumbo): para e endireita
  else {
    if (MV.rebob) { MV.rebob = false; MV.giro = ((MV.giro % 360) + 540) % 360 - 180; } // mesmo ângulo, no máximo meia volta: volta pelo caminho curto, sem borrão
    if (MV.giro) { MV.giro *= Math.exp(-dt / 120); if (Math.abs(MV.giro) < 0.5) MV.giro = 0; }
  }
  // efeitos desenhados: fora do modo leve e do aparelho lento; os da capa só onde a capa aparece
  const capaOk = !leve && !semfx && !SEM_CAPA.has(APP.dataset.visual), telaOk = !leve && !semfx;
  if (m.tinta && capaOk && ativo && (drop || (b >= 0.75 && agora - MV.ultTinta > 2200))) novaManchaModo(agora, drop);
  const cr = capaOk && m.croma && !cfg.semPisca ? MV.cro.passo(Math.max(c * 0.45, b >= 0.5 ? 0.7 : 0) * k * m.croma, dt) : 0;
  if (cr > 0.03 && !MV.capa.img) prepararCapaModo();
  if (telaOk && ativo) { if (m.brilhos && (c || drop)) novosBrilhos(agora, drop ? 6 : 2); if (m.linhas && (b >= 0.5 || drop)) novasLinhas(agora, drop ? 7 : 3); }
  // flash suave: cor da capa (CSS), sobe em ~80 ms, teto 15% (8% no leve), no máximo 1 por segundo; "Sem piscadas" tira
  const F = MV.fl, pedido = ativo && !cfg.semPisca ? Math.max(drop ? m.flashDrop : 0, m.flashBumbo && b >= 0.75 ? m.flashBumbo : 0) : 0;
  if (pedido && agora - F.ult >= 1000) { F.ult = agora; F.alvo = Math.min(leve ? 0.08 : 0.15, pedido * Math.min(1.5, k)); }
  if (F.alvo > F.v) { F.v = Math.min(F.alvo, F.v + F.alvo * dt / 80); if (F.v >= F.alvo) F.alvo = 0; }
  else { F.alvo = 0; F.v *= Math.exp(-dt / 130); if (F.v < 0.004) F.v = 0; }
  if (cfg.semPisca) F.v = F.alvo = 0;
  const vin = leve || !m.vinheta ? 0 : m.vinheta * (m.tremida ? (cfg.semPisca ? 0.8 : 0.6 + 0.4 * Math.min(1, e)) : 1); // no Phonk a vinheta fecha no golpe (Sem piscadas: parada)
  if (!escrever) return; // a conta roda todo quadro (o golpe dura um quadro); a tela só muda no ritmo dos desenhos
  escreverModo(z > 0.0015 ? (Math.round(z * 1000) / 1000).toFixed(3) : "", Math.round(x) ? String(Math.round(x)) : "",
    F.v > 0.004 ? F.v.toFixed(3) : "", vin > 0.02 ? vin.toFixed(2) : "", MV.giro ? MV.giro.toFixed(1) + "deg" : "");
  desenharCapaModo(agora, cr); desenharTelaModo(agora);
}

/* O app (js/app.js) já montou a tela antes deste arquivo carregar: com um modo guardado, aplica agora. */
if (modoAtual()) reaplicarModo();
