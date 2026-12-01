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
