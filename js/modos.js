/* Orolon: Modos Edit (1.28, Lote 1). Slowed + Reverb, Nightcore e Phonk Edit: som e visual mudam juntos, como nas edits.
   O que se vende é a comodidade do efeito pronto num toque; as peças soltas de Som continuam grátis (exceto o tom mudando, que só existe aqui).
   Só vale com o apoio (apoioAtivo, em js/recap.js). O modo NUNCA grava em cfg os valores dele: ao desligar, tudo volta como a pessoa deixou.
   Desenho: docs/superpowers/specs/2026-12-01-orolon-modos-edit-lote1-design.md */

/* ===================== Receitas ===================== */
/* Pontos de partida (ajustar ouvindo e vendo no celular).
   vel: velocidade com o tom mudando junto; reverb: chave de REVERBS; ap*: aprimorador (graves/agudos em dB, intensidade 0..1);
   corte: frequência do corte de agudos (0 = sem corte); golpe: envelope do bumbo (ms) e zoom máximo (fração);
   respira: zoom lento que segue o grave contínuo; tremida: px do tranco para o lado; flashCaixa/flashBumbo: opacidade do flash;
   croma: separação de cores na caixa; vinheta: força da vinheta; grao: grão de filme; satura: cor mais viva da capa. */
const MODOS = {
  slowed: { nome: "Slowed + Reverb", vel: 0.8, reverb: "salao", apGraves: 2, apAgudos: -2, apInt: 0, corte: 5200,
    golpe: { ataque: 80, volta: 600, zoom: 0.03 }, respira: 0.02, tremida: 0, flashCaixa: 0, flashBumbo: 0, croma: 0, vinheta: 0.45, grao: true, satura: 0.9 },
  nightcore: { nome: "Nightcore", vel: 1.25, reverb: "nenhum", apGraves: 0, apAgudos: 2, apInt: 0.2, corte: 0,
    golpe: { ataque: 16, volta: 150, zoom: 0.05 }, respira: 0, tremida: 0, flashCaixa: 0.35, flashBumbo: 0, croma: 0, vinheta: 0, grao: false, satura: 1.35 },
  phonk: { nome: "Phonk Edit", vel: 1, reverb: "nenhum", apGraves: 7, apAgudos: 1, apInt: 0.7, corte: 0,
    golpe: { ataque: 16, volta: 250, zoom: 0.1 }, respira: 0, tremida: 10, flashCaixa: 0, flashBumbo: 0.45, croma: 1, vinheta: 0.7, grao: false, satura: 1.15 },
};
const modoValido = (k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(MODOS, k);
function modoAtual() { return typeof apoioAtivo === "function" && apoioAtivo() && modoValido(cfg.modoEdit) ? cfg.modoEdit : ""; }
function receitaModo() { const k = modoAtual(); return k ? MODOS[k] : null; }

/* Liga ou desliga (k = "" desliga). Reaplica o som (velocidade, tom e efeitos) e a tela. */
function escolherModo(k) {
  cfg.modoEdit = modoValido(k) ? k : "";
  salvarCfg();
  reaplicarModo();
}
function reaplicarModo() {
  if (typeof aplicarVel === "function") aplicarVel();
  if (typeof trocarEfeitos === "function" && typeof ctx !== "undefined" && ctx) trocarEfeitos(); // remonta efeitos e Época (montarFiltros → montarEra) depois de baixar o volume: sem estalo
  if (typeof aplicarVisual === "function") aplicarVisual(); // o mostrador do modo, a Época e as camadas do modo (aplicarModoVisual)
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
/* Drop: a música passa um tempo bem mais calma que a média (energia abaixo de limiar × média por `calma` ms)
   e o bumbo volta forte. Depois de um drop, nada por `intervalo` ms. A média é móvel, de uns 4 s. */
function criarDrop({ calma = 2000, limiar = 0.5, intervalo = 8000 } = {}) {
  let media = -1, ultT = 0, calmaDesde = -1, armadoAte = -1, ultimo = -Infinity;
  return { passo(energia, bumbo, agora) {
    const dt = ultT ? Math.max(0, agora - ultT) : 0; ultT = agora;
    if (media < 0) media = energia; else media += (energia - media) * (1 - Math.exp(-dt / 4000));
    if (energia < limiar * media) { if (calmaDesde < 0) calmaDesde = agora; }
    else if (calmaDesde >= 0) { if (agora - calmaDesde >= calma) armadoAte = agora + 600; calmaDesde = -1; } // a calma acabou: espera o bumbo por um instante
    const pronto = (calmaDesde >= 0 && agora - calmaDesde >= calma) || agora <= armadoAte;
    if (pronto && bumbo >= 0.75 && agora - ultimo >= intervalo) { ultimo = agora; armadoAte = -1; calmaDesde = -1; return true; }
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

/* ===================== Tela (Tocando agora) ===================== */
/* Uma vez por quadro, de dentro do quadro() do app (nada de laço próprio). `ativo` já diz: tocando, "reagir à batida" ligado,
   sem "reduzir movimento" e na tela. Sem golpe tudo assenta em zero e as variáveis somem; cada uma só é escrita quando muda. */
const MV = { env: null, cro: null, fla: null, drop: null, lim: null, lado: 1, dropRest: 0, ult: { z: "", x: "", cr: "", fl: "", vin: "" } };
function zerarModoVisual() {
  const m = receitaModo();
  MV.env = m ? criarEnvelope(m.golpe) : null; MV.cro = criarEnvelope({ ataque: 17, volta: 220 }); MV.fla = criarEnvelope({ ataque: 17, volta: 120 });
  MV.drop = criarDrop(); MV.lim = criarLimiteFlash(3); MV.dropRest = 0;
  escreverModo("", "", "", "", "");
}
function escreverModo(z, x, cr, fl, vin) {
  const u = MV.ult, fla = document.getElementById("fx-flash"), cam = document.getElementById("fx-modo");
  if (z !== u.z) { u.z = z; if (z) DIAL.style.setProperty("--me-z", z); else DIAL.style.removeProperty("--me-z"); }
  if (x !== u.x) { u.x = x; if (x) DIAL.style.setProperty("--me-x", x); else DIAL.style.removeProperty("--me-x"); }
  if (cr !== u.cr) { u.cr = cr; if (cr) { DIAL.style.setProperty("--me-cr", cr); DIAL.dataset.cr = "1"; } else { DIAL.style.removeProperty("--me-cr"); delete DIAL.dataset.cr; } }
  if (fl !== u.fl && fla) { u.fl = fl; fla.style.opacity = fl; }
  if (vin !== u.vin && cam) { u.vin = vin; cam.style.opacity = vin; }
}
/* ===================== Controles ===================== */
/* Linha no topo da folha Personalizar (só com apoio) e selo no Tocando agora com o nome do modo; o selo abre a folha. */
function htmlModoEdit() {
  if (!(typeof apoioAtivo === "function" && apoioAtivo())) return "";
  return `<p class="t">${T("Modo Edit")}</p>` + chipsDe([["", T("Desligado")]].concat(Object.entries(MODOS).map(([k, m]) => [k, m.nome])), modoAtual(), "data-modo-edit")
    + `<p class="note">${T("Muda o som e o visual juntos.")}</p>`;
}
{ const s = document.getElementById("selo-modo"); if (s) s.addEventListener("click", () => abrirPersonalizar()); }
function aplicarModoVisual() {
  const k = modoAtual();
  if (k) APP.dataset.modo = k; else delete APP.dataset.modo;
  { const s = document.getElementById("selo-modo"); if (s) { s.hidden = !k; s.textContent = k ? MODOS[k].nome : ""; s.setAttribute("aria-label", k ? T("Modo Edit: {0}. Toque para mudar", MODOS[k].nome) : ""); } }
  const m = receitaModo();
  if (m && m.satura !== 1) DIAL.style.setProperty("--me-sat", String(m.satura)); else DIAL.style.removeProperty("--me-sat");
  if (m && m.grao && typeof prepararGrao === "function") prepararGrao();
  zerarModoVisual();
}
function passoModo(agora, fq, ativo, escrever = true) {
  const m = receitaModo();
  if (!m || !MV.env) return;
  if (APP.dataset.letra === "1") return; // a letra aberta vence: o modo não escreve nada e as camadas saem pelo CSS (o som segue)
  const faixa = typeof queue !== "undefined" ? queue[qi] : null;
  if (!ativo || faixa !== MV.faixa) { MV.faixa = faixa; MV.drop = criarDrop(); MV.dropRest = 0; } // pausa ou música nova: a calma de antes não conta para drop
  if (ativo && !cfg.leve && typeof vigiarBrilho === "function") vigiarBrilho(fq); // aparelho lento: mesma proteção dos visuais (data-semfx)
  const dt = fq * 16.667, leve = !!cfg.leve, k = ativo ? Math.max(0, Math.min(1.5, (+cfg.batF || 0.7) / 0.7)) : 0; // "força da batida" escala os golpes (0,7 = a receita)
  const b = ativo ? golpesQ.bumbo : 0, c = ativo ? golpesQ.caixa : 0, pr = ativo ? golpesQ.prato : 0;
  let golpe = b * k, clarao = 0;
  if (ativo && MV.drop.passo(graveEnv, b, agora)) MV.dropRest = 2; // drop: as próximas 2 batidas (esta inclusive) saem dobradas, com clarão
  if (b && MV.dropRest > 0) { MV.dropRest--; golpe *= 2; clarao = 0.5; }
  if (b) MV.lado = Math.random() < 0.5 ? -1 : 1;
  const e = MV.env.passo(Math.min(2, golpe), dt);
  const respira = ativo && m.respira ? m.respira * Math.max(0, Math.min(1, graveEnv)) : 0;
  const z = e * m.golpe.zoom + respira, x = m.tremida ? e * m.tremida * MV.lado : 0;
  const cr = leve || !m.croma || APP.dataset.semfx === "1" ? 0 : MV.cro.passo(c * k * m.croma, dt);
  let pedido = Math.max(clarao, m.flashBumbo && b >= 0.75 ? m.flashBumbo * k : 0, m.flashCaixa && (c || pr >= 0.5) ? m.flashCaixa * k : 0);
  if (pedido && !MV.lim.pode(agora)) pedido = 0; // no máximo 3 flashes por segundo
  const fl = Math.min(leve ? 0.2 : 0.5, MV.fla.passo(Math.min(0.5, pedido), dt));
  const vin = leve || !m.vinheta ? 0 : m.vinheta * (m.tremida ? 0.6 + 0.4 * Math.min(1, e) : 1); // no Phonk a vinheta fecha no golpe
  if (!escrever) return; // a conta roda todo quadro (o golpe dura um quadro); a tela só muda no ritmo dos desenhos
  escreverModo(z > 0.0015 ? (Math.round(z * 1000) / 1000).toFixed(3) : "", Math.round(x) ? String(Math.round(x)) : "", cr > 0.03 ? cr.toFixed(2) : "",
    fl > 0.02 ? fl.toFixed(2) : "", vin > 0.02 ? vin.toFixed(2) : "");
}

/* O app (js/app.js) já montou a tela antes deste arquivo carregar: com um modo guardado, aplica agora. */
if (modoAtual()) reaplicarModo();
