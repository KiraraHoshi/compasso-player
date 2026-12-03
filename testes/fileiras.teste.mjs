import assert from "node:assert/strict";

// 1.28: no PC, as fileiras que andam para o lado (mostradores na folha Personalizar, "Tocadas há pouco" no Início)
// andam com a rodinha do mouse e arrastando com o botão apertado (pedido do Jo-ah, 03/12/2026).

const rodinha = (sel, dy) => { const f = document.querySelector(sel), e = new WheelEvent("wheel", { deltaY: dy, bubbles: true, cancelable: true });
  (f.querySelector("button") || f).dispatchEvent(e); return { x: f.scrollLeft, barrou: e.defaultPrevented }; };

export default [
  {
    nome: "fileiras: a rodinha anda os mostradores para o lado e, na ponta, deixa a folha rolar",
    hash: "tocando", largura: 1280, altura: 800,
    rodar: async (p) => {
      await p.avaliar(async () => { abrirPersonalizar(); await new Promise((ok) => setTimeout(ok, 350)); });
      const m = await p.avaliar(() => { const f = document.querySelector("#sheet .minis"); return { sobra: f.scrollWidth - f.clientWidth }; });
      assert.ok(m.sobra > 20, "no PC a fileira dos mostradores é maior que a folha (" + m.sobra + ")");
      const a = await p.avaliar(rodinha, "#sheet .minis", 100);
      assert.ok(a.x > 0, "a rodinha para baixo anda para a direita");
      assert.equal(a.barrou, true, "a folha não rola junto");
      const b = await p.avaliar(rodinha, "#sheet .minis", -100);
      assert.ok(b.x < a.x, "a rodinha para cima volta");
      await p.avaliar(() => { const f = document.querySelector("#sheet .minis"); f.scrollLeft = f.scrollWidth; });
      const c = await p.avaliar(rodinha, "#sheet .minis", 100);
      assert.equal(c.barrou, false, "na ponta, a rodinha volta a rolar a folha");
    },
  },
  {
    nome: "fileiras: arrastar com o mouse anda a fileira e não escolhe o mostrador onde soltou",
    hash: "tocando", largura: 1280, altura: 800,
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        abrirPersonalizar(); await new Promise((ok) => setTimeout(ok, 350));
        const f = document.querySelector("#sheet .minis"), alvo = [...f.querySelectorAll("[data-vis]")].filter((b) => b.dataset.vis !== cfg.visual)[3], antes = cfg.visual;
        const pe = (tipo, x) => alvo.dispatchEvent(new PointerEvent(tipo, { pointerType: "mouse", button: 0, buttons: tipo === "pointerup" ? 0 : 1, clientX: x, clientY: 600, bubbles: true, cancelable: true }));
        pe("pointerdown", 600); pe("pointermove", 560); pe("pointermove", 480); const meio = { x: f.scrollLeft, puxando: f.classList.contains("puxando") };
        pe("pointerup", 480); alvo.click();
        const depois = { visual: cfg.visual, puxando: f.classList.contains("puxando") };
        alvo.click(); // um clique normal depois continua escolhendo
        return { meio, depois, antes, clique: cfg.visual, esperado: alvo.dataset.vis };
      });
      assert.ok(r.meio.x >= 100, "andou o quanto o mouse arrastou (" + r.meio.x + ")");
      assert.equal(r.meio.puxando, true);
      assert.equal(r.depois.visual, r.antes, "soltar depois de arrastar não é clique");
      assert.equal(r.depois.puxando, false);
      assert.equal(r.clique, r.esperado);
    },
  },
  {
    nome: "fileiras: com encaixe (Início), passo pequeno do touchpad anda; escolher um mostrador não volta a fileira ao começo",
    hash: "tocando", largura: 1280, altura: 800,
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const f = document.createElement("div"); f.className = "ini-fileira"; f.style.width = "260px";
        f.innerHTML = Array.from({ length: 8 }, () => `<button class="alb ini-alb" style="flex:none;width:120px">x</button>`).join("");
        document.body.append(f);
        for (let i = 0; i < 4; i++) { f.firstChild.dispatchEvent(new WheelEvent("wheel", { deltaY: 20, bubbles: true, cancelable: true })); await espera(16); }
        await espera(500); const pequeno = f.scrollLeft; f.remove();
        abrirPersonalizar(); await espera(350);
        const m = document.querySelector("#sheet .minis"); m.scrollLeft = 200; await espera(50);
        const alvo = [...m.querySelectorAll("[data-vis]")].find((b) => b.dataset.vis !== cfg.visual && b.getBoundingClientRect().left > m.getBoundingClientRect().left);
        alvo.click(); await espera(50);
        return { pequeno, rolado: document.querySelector("#sheet .minis").scrollLeft };
      });
      assert.ok(r.pequeno > 0, "quatro passos de 20 px andaram a fileira com encaixe (" + r.pequeno + ")");
      assert.ok(r.rolado > 100, "depois de escolher, a fileira continua onde estava (" + r.rolado + ")");
    },
  },
  {
    nome: "fileiras: a do Início (Tocadas há pouco) também anda com a rodinha; toque no celular fica com o navegador",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        const f = document.createElement("div"); f.className = "ini-fileira"; f.style.width = "200px";
        f.innerHTML = Array.from({ length: 8 }, () => `<button class="alb ini-alb" style="flex:none;width:120px">x</button>`).join("");
        document.body.append(f);
        const e = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true }); f.firstChild.dispatchEvent(e);
        const roda = f.scrollLeft;
        f.scrollLeft = 0; f.style.scrollSnapType = "none";
        const t = (tipo, x) => f.firstChild.dispatchEvent(new PointerEvent(tipo, { pointerType: "touch", clientX: x, bubbles: true }));
        t("pointerdown", 150); t("pointermove", 50); t("pointerup", 50);
        const toque = f.scrollLeft; f.remove();
        return { roda, barrou: e.defaultPrevented, toque };
      });
      assert.ok(r.roda > 0);
      assert.equal(r.barrou, true);
      assert.equal(r.toque, 0, "no toque quem rola é o próprio navegador");
    },
  },
];
