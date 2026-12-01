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
  if (typeof trocarEfeitos === "function" && typeof ctx !== "undefined" && ctx) { trocarEfeitos(); montarEra(); }
  if (typeof aplicarVisual === "function") aplicarVisual(); // a Época também mexe no mostrador
  if (typeof aplicarModoVisual === "function") aplicarModoVisual();
}
