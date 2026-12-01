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

/* textos que o cartão escreve no canvas (fillText e strokeText) */
const textosDoCartao = (op) => {
  const ditos = [], P = CanvasRenderingContext2D.prototype, f = P.fillText, st = P.strokeText;
  P.fillText = function (t, ...r) { ditos.push(String(t)); return f.call(this, t, ...r); };
  P.strokeText = function (t, ...r) { ditos.push(String(t)); return st.call(this, t, ...r); };
  return desenharRecap(op).then((r) => { P.fillText = f; P.strokeText = st; return { textos: ditos.join(" | "), ok: !!(r && r.blob) }; });
};
/* uma imagem de fundo pequena, vermelha com um círculo claro, guardada como a do app */
const fundoDeTeste = () => { const c = document.createElement("canvas"); c.width = 120; c.height = 200; const g = c.getContext("2d"); g.fillStyle = "#c23b55"; g.fillRect(0, 0, 120, 200); g.fillStyle = "#f3eef2"; g.beginPath(); g.arc(40, 110, 30, 0, 7); g.fill(); localStorage.setItem("compasso.fundo", c.toDataURL("image/jpeg", 0.9)); };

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
    nome: "opção secreta: 7 toques na versão pedem a frase; só a frase certa liga o teste do apoio; mais 7 desligam; fica fora do backup",
    rodar: async (p) => {
      // 1.27.2: o código é público, então os 7 toques sozinhos não bastam. O app guarda só a impressão SHA-256 da frase;
      // aqui o teste troca a impressão pela de uma frase de mentira (a frase de verdade nunca entra no repositório).
      await p.avaliar(async () => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("frase de teste")); APOIO.hash = [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); ir("temas"); abrirPorta("sobre"); });
      await p.esperar(() => !!document.querySelector("[data-versao]"), 2000);
      const toques = (n) => p.avaliar((n) => { for (let i = 0; i < n; i++) document.querySelector("[data-versao]").click(); return apoioAtivo(); }, n);
      const responder = async (frase) => { await p.esperar(() => !!document.getElementById("pg"), 2000); await p.avaliar((f) => { document.getElementById("pg").value = f; document.querySelector("#sheet-b form").requestSubmit(); }, frase); await new Promise((r) => setTimeout(r, 300)); return p.avaliar(() => apoioAtivo()); };
      assert.equal(await toques(6), false, "6 toques não ligam");
      assert.equal(await p.avaliar(() => !!document.getElementById("pg")), false, "6 toques nem pedem a frase");
      await new Promise((r) => setTimeout(r, 1700)); // uma pausa de mais de 1,5 s recomeça a contagem
      assert.equal(await toques(7), false, "7 toques sozinhos não ligam mais");
      assert.equal(await responder("outra coisa"), false, "frase errada não liga");
      await toques(7);
      assert.equal(await responder("  Frase De Teste "), true, "a frase certa liga (sem diferença de maiúsculas nem espaços nas pontas)");
      assert.match(await p.avaliar(() => document.getElementById("toast").textContent), /teste do apoio/i);
      assert.equal(await p.avaliar(() => JSON.stringify(gerarBackup()).includes("apoioTeste")), false);
      assert.equal(await toques(7), false, "mais 7 desligam, sem pedir a frase");
      assert.equal(await p.avaliar(() => !!document.getElementById("pg")), false);
    },
  },
  {
    nome: "sequência: telas na ordem, avança e volta pelo toque, passa sozinha e fecha pelo voltar sem deixar o relógio rodando",
    rodar: async (p) => {
      const ids = await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); RECAP.tempo = 400; abrirRecap(2026); return [...document.querySelectorAll("#recap-st [data-tela]")].map((e) => e.dataset.tela); }, semear.toString());
      assert.deepEqual(ids, ["abertura", "musica", "artista", "tempo", "mes", "top", "cartao"]);
      assert.equal(await p.avaliar(() => [emRecap(), RS.i, document.querySelectorAll("#recap-st .rs-barras i").length]).then((r) => r.join("|")), "true|0|7");
      await p.avaliar(() => { RECAP.tempo = 60000; RS.ir(0); document.querySelector("#recap-st .rs-toque-d").click(); });
      assert.equal(await p.avaliar(() => RS.i), 1, "toque à direita avança");
      await p.avaliar(() => document.querySelector("#recap-st .rs-toque-e").click());
      assert.equal(await p.avaliar(() => RS.i), 0, "toque à esquerda volta");
      await p.avaliar(() => { RECAP.tempo = 300; RS.ir(0); });
      await p.esperar(() => RS.i >= 1, 2000);
      assert.equal(await p.avaliar(() => voltarUmPasso()), true);
      assert.equal(await p.avaliar(() => emRecap()), false, "o voltar fecha a sequência");
      await new Promise((r) => setTimeout(r, 700));
      assert.equal(await p.avaliar(() => String(RS.timer) + "|" + !!document.querySelector("#recap-st:not([hidden])")), "null|false", "nada continua rodando depois de fechar");
    },
  },
  {
    nome: "sequência: segurar pausa; sem dados mostra o aviso; com dois anos aparece o seletor de ano",
    rodar: async (p) => {
      await p.avaliar((sem) => { eval("(" + sem + ")")({ 2025: 2, 2026: 5 }); RECAP.tempo = 300; abrirRecap(2026); }, semear.toString());
      await p.avaliar(() => { RS.ir(0); document.querySelector("#recap-st .rs-toque-d").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); });
      await new Promise((r) => setTimeout(r, 650));
      assert.equal(await p.avaliar(() => [RS.i, RS.pausa].join("|")), "0|true", "segurando, não passa");
      await p.avaliar(() => { const e = document.querySelector("#recap-st .rs-toque-d"); e.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); e.click(); });
      assert.equal(await p.avaliar(() => [RS.i, RS.pausa].join("|")), "0|false", "soltar depois de segurar não avança");
      assert.deepEqual(await p.avaliar(() => [...document.querySelectorAll("#rs-ano option")].map((o) => o.value)), ["2026", "2025"]);
      await p.avaliar(() => { const s = document.getElementById("rs-ano"); s.value = "2025"; s.dispatchEvent(new Event("change", { bubbles: true })); });
      assert.equal(await p.avaliar(() => [RS.ano, RS.i].join("|")), "2025|0");
      await p.avaliar(() => { fecharRecap(); abrirRecap(2019); });
      assert.equal(await p.avaliar(() => emRecap()), false, "ano sem dados não abre a sequência");
      assert.match(await p.avaliar(() => document.getElementById("sheet").textContent), /ouça mais um pouco/i);
    },
  },
  {
    nome: "playlist do ano: as mais ouvidas na ordem, no máximo 50; a segunda vez pergunta e atualiza sem duplicar",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        // 60 músicas com tempo decrescente em 2026
        stats = { fx: {}, dias: { "2026-03-01": 99999 }, desde: 1 };
        for (let i = 0; i < 60; i++) { const x = { id: "z" + i, t: "Música " + i, a: "Artista", d: 200, sig: "z" + i }; faixas.push(x); porId.set(x.id, x); stats.fx[x.id] = { n: 1, s: 1000 - i, u: 1, y: { 2026: 1000 - i } }; }
        criarPlaylistDoAno(2026);
        const p = pls.filter((q) => q.nome === "Meu 2026");
        return { n: p.length, ids: p[0] && p[0].ids.join(","), esperado: rankFaixas("s", 2026).slice(0, 50).map((q) => q.x.id).join(","), tam: p[0] && p[0].ids.length };
      });
      assert.equal(r.n, 1); assert.equal(r.tam, 50); assert.equal(r.ids, r.esperado);
      await p.avaliar(() => { stats.fx.z59.y[2026] = 5000; criarPlaylistDoAno(2026); });
      await p.esperar(() => !!document.querySelector("#sheet [data-sim]"), 1500);
      await p.clicar("#sheet [data-sim]");
      const d = await p.avaliar(() => { const q = pls.filter((x) => x.nome === "Meu 2026"); return [q.length, q[0].ids[0], q[0].ids.length]; });
      assert.deepEqual(d, [1, "z59", 50], "atualizou a mesma playlist com o ranking de agora");
      assert.equal(await p.avaliar(() => { criarPlaylistDoAno(2019); return pls.some((x) => x.nome === "Meu 2019"); }), false, "ano sem música não cria playlist");
    },
  },
  {
    nome: "playlist do ano dentro da sequência: a pergunta aparece por cima do Recap",
    rodar: async (p) => {
      await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); RECAP.tempo = 60000; abrirRecap(2026); RS.ir(RS.telas.findIndex((t) => t.id === "top")); }, semear.toString());
      await p.clicar('#recap-st [data-tela="top"] [data-rplaylist]');
      await p.clicar('#recap-st [data-tela="top"] [data-rplaylist]');
      await p.esperar(() => !!document.querySelector("#sheet [data-sim]"), 1500);
      await new Promise((r) => setTimeout(r, 400)); // a folha sobe em 0,25 s
      const z = await p.avaliar(() => { const b = document.querySelector("#sheet [data-sim]").getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2).closest("[data-sim]") !== null; });
      assert.equal(z, true, "o botão da pergunta está por cima da sequência");
    },
  },
  {
    nome: "cartão sem apoio: só a prévia e os botões, e a imagem sai sempre no Noite Orologia",
    rodar: async (p) => {
      await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); RECAP.tempo = 60000; abrirRecap(2026); RS.ir(RS.telas.length - 1); }, semear.toString());
      await p.esperar(() => !!(document.querySelector('#recap-st [data-tela="cartao"] .rs-previa') || {}).src, 4000);
      const painel = await p.avaliar(() => document.querySelector('#recap-st [data-tela="cartao"]').textContent);
      assert.doesNotMatch(painel, /apoio|Capa viva|Relógio|Supporter/i);
      assert.equal(await p.avaliar(() => document.querySelectorAll("#recap-st [data-rest], #recap-st [data-rfundo], #recap-st [data-rcor]").length), 0);
      const r = await p.avaliar((tc) => eval("(" + tc + ")")({ ano: 2026, estilo: "relogio", fundo: "app" }), textosDoCartao.toString());
      assert.ok(r.ok); assert.match(r.textos, /OROLON/); assert.doesNotMatch(r.textos, /voltas/, "sem apoio o estilo pedido é ignorado");
    },
  },
  {
    nome: "cartão com o teste do apoio: três estilos; Cor da imagem e Harmonizar só com foto de fundo",
    antes: { "compasso.apoioTeste": "1" },
    rodar: async (p) => {
      await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); RECAP.tempo = 60000; abrirRecap(2026); RS.ir(RS.telas.length - 1); }, semear.toString());
      await p.esperar(() => !!(document.querySelector('#recap-st [data-tela="cartao"] .rs-previa') || {}).src, 4000);
      assert.deepEqual(await p.avaliar(() => [...document.querySelectorAll("#recap-st [data-rest]")].map((b) => b.dataset.rest)), ["noite", "capa", "relogio"]);
      assert.deepEqual(await p.avaliar(() => [...document.querySelectorAll("#recap-st [data-rcor]")].map((b) => b.dataset.rcor + ":" + b.disabled)), ["musica:false", "imagem:true", "harmonizar:true"], "sem foto, só a cor da música");
      const tc = textosDoCartao.toString();
      const capa = await p.avaliar((tc) => eval("(" + tc + ")")({ ano: 2026, estilo: "capa" }), tc);
      assert.ok(capa.ok); assert.match(capa.textos, /2026/); assert.match(capa.textos, /Música do ano/);
      const rel = await p.avaliar((tc) => eval("(" + tc + ")")({ ano: 2026, estilo: "relogio" }), tc);
      assert.ok(rel.ok); assert.match(rel.textos, /voltas/);
      await p.clicar('#recap-st [data-rest="relogio"]');
      await p.esperar(() => cartaoAtual && cartaoAtual.op.estilo === "relogio", 4000);
      // com foto de fundo, as cores ligam
      await p.avaliar((fd) => { eval("(" + fd + ")")(); fecharRecap(); abrirRecap(2026); RS.ir(RS.telas.length - 1); }, fundoDeTeste.toString());
      await p.esperar(() => !!document.querySelector('#recap-st [data-rfundo="app"]'), 3000);
      await p.clicar('#recap-st [data-rfundo="app"]');
      assert.deepEqual(await p.avaliar(() => [...document.querySelectorAll("#recap-st [data-rcor]")].map((b) => b.disabled)), [false, false, false]);
    },
  },
  {
    nome: "1.27.1: Capa viva e Relógio trazem as mesmas informações do Noite (música, artista, mês, top 5, dias)",
    antes: { "compasso.apoioTeste": "1" },
    rodar: async (p) => {
      const tc = textosDoCartao.toString();
      const esperado = await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); const R = dadosRecap(2026); return { art: R.art[0].n, quinta: R.fx[4] && R.fx[4].x.t, mes: R.nomeMes(+R.mesTop[0]) }; }, semear.toString());
      assert.ok(esperado.quinta, "o semeado tem pelo menos 5 músicas");
      for (const estilo of ["noite", "capa", "relogio"]) {
        const r = await p.avaliar((tc, estilo) => eval("(" + tc + ")")({ ano: 2026, estilo }), tc, estilo);
        assert.ok(r.ok, estilo);
        for (const k of ["Música do ano", "Artista do ano", "Mês mais musical", "TOP 5", esperado.art, esperado.mes, esperado.quinta.slice(0, 6)]) assert.ok(r.textos.toLowerCase().includes(k.toLowerCase()), `${estilo}: falta "${k}"`);
        assert.match(r.textos, /10 dias/, `${estilo}: falta o número de dias`);
      }
    },
  },
  {
    nome: "fundo com foto, cor da imagem e harmonizar saem; e saem também sem o desfoque do canvas (aparelho antigo)",
    antes: { "compasso.apoioTeste": "1" },
    rodar: async (p) => {
      await p.avaliar((sem, fd) => { eval("(" + sem + ")")({ 2026: 5 }); eval("(" + fd + ")")(); }, semear.toString(), fundoDeTeste.toString());
      const tc = textosDoCartao.toString();
      for (const op of [{ estilo: "capa", fundo: "app", cor: "harmonizar", desfoque: 8 }, { estilo: "noite", fundo: "app", cor: "imagem", desfoque: 0 }, { estilo: "relogio", fundo: "app", cor: "musica", desfoque: 24 }]) {
        const r = await p.avaliar((tc, op) => eval("(" + tc + ")")({ ano: 2026, ...op }), tc, op);
        assert.ok(r.ok, "não saiu: " + JSON.stringify(op));
      }
      const semFiltro = await p.avaliar((tc) => { delete CanvasRenderingContext2D.prototype.filter; return eval("(" + tc + ")")({ ano: 2026, estilo: "capa", fundo: "app", cor: "musica", desfoque: 10 }); }, tc);
      assert.ok(semFiltro.ok, "sem ctx.filter a imagem não saiu");
      assert.equal(await p.avaliar(() => blobCapa(dadosRecap(2026).fx[0].x)), null, "a música do ano de exemplo não tem capa: o cartão saiu mesmo assim");
    },
  },
  {
    nome: "imagem só do Recap: foto grande é reduzida (lado maior até 1080) e vira o fundo; armazenamento cheio avisa e não quebra",
    antes: { "compasso.apoioTeste": "1" },
    rodar: async (p) => {
      const arquivo = () => new Promise((ok) => { const c = document.createElement("canvas"); c.width = 3000; c.height = 2000; const g = c.getContext("2d"); g.fillStyle = "#2a6"; g.fillRect(0, 0, 3000, 2000); c.toBlob((b) => ok(new File([b], "foto.jpg", { type: "image/jpeg" })), "image/jpeg", 0.8); });
      const r = await p.avaliar(async (arq) => {
        const file = await eval("(" + arq + ")")();
        const ok = await guardarFundoRecap(file);
        const url = localStorage.getItem("compasso.recapFundo"), img = new Image(); img.src = url; await img.decode();
        return [ok, Math.max(img.width, img.height), RO.fundo, url.startsWith("data:image/jpeg")];
      }, arquivo.toString());
      assert.deepEqual(r, [true, 1080, "proprio", true]);
      const cheio = await p.avaliar(async (arq) => {
        localStorage.removeItem("compasso.recapFundo"); RO.fundo = "tema";
        const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "compasso.recapFundo") throw new Error("QuotaExceededError"); return orig.call(this, k, v); };
        const ok = await guardarFundoRecap(await eval("(" + arq + ")")());
        Storage.prototype.setItem = orig;
        return [ok, RO.fundo, !!localStorage.getItem("compasso.recapFundo"), document.getElementById("toast").textContent];
      }, arquivo.toString());
      assert.equal(cheio[0], false); assert.equal(cheio[1], "tema"); assert.equal(cheio[2], false);
      assert.match(cheio[3], /imagem/i);
      assert.equal(await p.avaliar(() => JSON.stringify(gerarBackup()).includes("recapFundo")), false, "a imagem do Recap não entra no backup");
    },
  },
  ...[[320, 640, false], [360, 780, true], [1280, 800, true]].map(([w, h, apoio]) => ({
    nome: `sequência e cartão cabem em ${w}px${apoio ? " (com o teste do apoio)" : ""}, com nome longo (prints)`,
    largura: w, altura: h,
    antes: apoio ? { "compasso.apoioTeste": "1", "compasso.perfil": { nome: "Joandson" } } : { "compasso.perfil": { nome: "Joandson" } },
    rodar: async (p) => {
      await p.avaliar((sem) => {
        eval("(" + sem + ")")({ 2026: 40 });
        const x = faixas.filter(visivel)[0]; x.t = "Uma música com um nome comprido demais para caber numa linha só do Recap"; x.a = "Artista com Nome Bem Comprido e Mais Um Sobrenome";
        RECAP.tempo = 600000; abrirRecap(2026);
      }, semear.toString());
      for (let i = 0; i < (await p.avaliar(() => RS.telas.length)); i++) {
        const id = await p.avaliar((i) => { RS.ir(i); return RS.telas[i].id; }, i);
        if (id === "cartao") await p.esperar(() => !!(document.querySelector('#recap-st [data-tela="cartao"] .rs-previa') || {}).src, 4000);
        await new Promise((r) => setTimeout(r, id === "cartao" ? 300 : 120));
        const sai = await p.avaliar(() => {
          const caixa = document.querySelector("#recap-st .rs-caixa").getBoundingClientRect(), fora = [];
          document.querySelectorAll("#recap-st .rs-tela:not([hidden]) *").forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.left < caixa.left - 1 || r.right > caixa.right + 1)) fora.push((e.className || e.tagName) + ""); });
          return { fora: fora.slice(0, 3), rola: document.documentElement.scrollWidth - innerWidth };
        });
        assert.deepEqual(sai.fora, [], `tela ${id} sai da caixa em ${w}px`);
        assert.ok(sai.rola <= 0, "a página rola de lado");
        await p.print(`recap-${w}${apoio ? "-apoio" : ""}-${i + 1}-${id}`);
      }
    },
  })),
  {
    nome: "revisão: com o Recap aberto, as teclas do app não mexem no player nem trocam de aba; espaço pausa",
    largura: 1280, altura: 800,
    rodar: async (p) => {
      await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); RECAP.tempo = 60000; abrirRecap(2026); }, semear.toString());
      const tecla = (k) => p.avaliar((k) => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })), k);
      const vista = await p.avaliar(() => APP.dataset.view);
      await tecla("3"); await tecla("/");
      assert.equal(await p.avaliar(() => APP.dataset.view), vista, "a tecla 3 trocou a aba por trás do Recap");
      assert.notEqual(await p.avaliar(() => document.activeElement.id), "q", "a barra levou o foco para a busca escondida");
      await tecla("ArrowRight");
      assert.equal(await p.avaliar(() => RS.i), 1, "a seta avança uma tela só");
      await tecla(" ");
      assert.equal(await p.avaliar(() => RS.pausa), true, "espaço pausa");
      await tecla(" ");
      assert.equal(await p.avaliar(() => RS.pausa), false, "espaço continua");
    },
  },
  {
    nome: "revisão: na tela do cartão, tocar à esquerda (no alto) volta",
    rodar: async (p) => {
      await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); RECAP.tempo = 60000; abrirRecap(2026); RS.ir(RS.telas.length - 1); }, semear.toString());
      const alvo = await p.avaliar(() => { const c = document.querySelector("#recap-st .rs-caixa").getBoundingClientRect(); const e = document.elementFromPoint(c.left + c.width * 0.1, c.top + c.height * 0.12); return !!(e && e.closest(".rs-toque-e")); });
      assert.equal(alvo, true, "o toque à esquerda no alto da tela do cartão não chega à zona de voltar");
    },
  },
  {
    nome: "revisão: playlist com o mesmo nome feita pela pessoa só muda se ela escolher; dá para criar outra e desfazer",
    rodar: async (p) => {
      await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); novaPlaylist("Meu 2026", [faixas.filter(visivel)[0].id]); criarPlaylistDoAno(2026); }, semear.toString());
      await p.esperar(() => !!document.querySelector("#sheet [data-outra]"), 1500);
      await p.clicar("#sheet [data-outra]");
      const r = await p.avaliar(() => pls.filter((x) => x.nome.startsWith("Meu 2026")).map((x) => x.nome + ":" + x.ids.length));
      assert.deepEqual(r.slice().sort(), ["Meu 2026 (2):" + (await p.avaliar(() => Math.min(50, rankFaixas("s", 2026).length))), "Meu 2026:1"].sort());
      await p.avaliar(() => criarPlaylistDoAno(2026));
      await p.esperar(() => !!document.querySelector("#sheet [data-sim]"), 1500);
      await p.clicar("#sheet [data-sim]");
      assert.ok(await p.avaliar(() => pls.find((x) => x.nome === "Meu 2026").ids.length > 1), "atualizou");
      await p.clicar("#toast button");
      assert.equal(await p.avaliar(() => pls.find((x) => x.nome === "Meu 2026").ids.length), 1, "desfazer devolve as músicas de antes");
    },
  },
  {
    nome: "revisão: sem dados no ano corrente, o Recap abre no último ano que tem",
    rodar: async (p) => {
      assert.equal(await p.avaliar((sem) => { eval("(" + sem + ")")({ 2026: 5 }); return anoRecapPadrao(new Date(2027, 5, 1)); }, semear.toString()), 2026);
    },
  },
];
