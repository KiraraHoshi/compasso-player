import assert from "node:assert/strict";

// 1.27.1: no PC a barra lateral vira um painel solto, com cantos arredondados, que termina acima do player (pedido do Jo-ah, 01/12/2026)
export default [[1920, 900], [1280, 720]].map(([w, h]) => ({
  nome: `PC ${w}x${h}: barra lateral solta das bordas, arredondada e acima do player`,
  largura: w, altura: h,
  rodar: async (p) => {
    const r = await p.avaliar(() => {
      ir("inicio");
      const nav = document.querySelector("nav"), mini = document.querySelector(".mini"), cs = getComputedStyle(nav);
      const a = nav.getBoundingClientRect(), b = mini.getBoundingClientRect();
      return { raio: parseFloat(cs.borderTopLeftRadius), raioBaixo: parseFloat(cs.borderBottomRightRadius), esq: a.left, topo: a.top, fim: a.bottom, mini: b.top, miniEsq: b.left, miniVisivel: b.height > 0, larg: innerWidth, rolagem: document.documentElement.scrollWidth };
    });
    assert.ok(r.raio >= 12 && r.raioBaixo >= 12, `cantos arredondados (raio ${r.raio}/${r.raioBaixo})`);
    assert.ok(r.esq >= 8, `solta da borda esquerda (${r.esq})`);
    assert.ok(r.topo >= 8, `solta do topo (${r.topo})`);
    if (r.miniVisivel) {
      assert.ok(r.fim <= r.mini - 6, `termina acima do player (${r.fim} x ${r.mini})`);
      assert.ok(Math.abs(r.miniEsq - r.esq) <= 2, `alinhada com o player à esquerda (${r.esq} x ${r.miniEsq})`);
    }
    assert.ok(r.rolagem <= r.larg, "nada passa da largura");
    await p.print(`pc-${w}-cantos`);
  },
}));
