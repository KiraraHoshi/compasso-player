import assert from "node:assert/strict";

// 1.27: Recap novo (sequência de stories, cartão com painel, playlist do ano, estilos de apoio escondidos)

/* semeia escuta: horas por ano (dias espalhados) e as faixas de exemplo com tempo no ano */
const semear = (porAno) => {
  stats = { fx: {}, dias: {}, desde: 1 };
  for (const [ano, horas] of Object.entries(porAno)) {
    const s = horas * 3600;
    for (let d = 1; d <= 10; d++) stats.dias[`${ano}-03-${String(d).padStart(2, "0")}`] = s / 10;
    faixas.filter(visivel).forEach((x, i) => {
      const f = stats.fx[x.id] || (stats.fx[x.id] = { n: 1, s: 0, u: 1, y: {} });
      const parte = Math.round(s / (i + 2)); f.s += parte; f.y[ano] = (f.y[ano] || 0) + parte;
    });
  }
};

export default [
  {
    nome: "ano do Recap: em janeiro mostra o ano que passou; depois, o ano corrente",
    rodar: async (p) => {
      const r = await p.avaliar((sem) => {
        eval("(" + sem + ")")({ 2026: 5, 2027: 1 });
        return [anoRecapPadrao(new Date(2027, 0, 15)), anoRecapPadrao(new Date(2027, 1, 2)), anosRecap().join(",")];
      }, semear.toString());
      assert.deepEqual(r, [2026, 2027, "2027,2026"]);
      const vazio = await p.avaliar((sem) => { eval("(" + sem + ")")({ 2027: 1 }); return anoRecapPadrao(new Date(2027, 0, 15)); }, semear.toString());
      assert.equal(vazio, 2027, "sem dados do ano anterior, janeiro fica no ano corrente");
      const d = await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); const R = dadosRecap(2026); return [R.ano, Math.round(R.totalAno), R.fx.length > 0, R.art.length > 0]; }, semear.toString());
      assert.deepEqual(d, [2026, 18000, true, true]);
    },
  },
  {
    nome: "opção secreta: 7 toques na versão ligam o teste do apoio, mais 7 desligam; fica fora do backup",
    rodar: async (p) => {
      await p.avaliar(() => { ir("temas"); abrirPorta("sobre"); });
      await p.esperar(() => !!document.querySelector("[data-versao]"), 2000);
      const toques = (n) => p.avaliar((n) => { for (let i = 0; i < n; i++) document.querySelector("[data-versao]").click(); return apoioAtivo(); }, n);
      assert.equal(await toques(6), false, "6 toques não ligam");
      await new Promise((r) => setTimeout(r, 1700)); // uma pausa de mais de 1,5 s recomeça a contagem
      assert.equal(await toques(7), true, "7 toques ligam");
      assert.match(await p.avaliar(() => document.getElementById("toast").textContent), /teste do apoio/i);
      assert.equal(await p.avaliar(() => JSON.stringify(gerarBackup()).includes("apoioTeste")), false);
      assert.equal(await toques(7), false, "mais 7 desligam");
    },
  },
];
