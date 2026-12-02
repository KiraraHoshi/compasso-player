import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// 1.28: Modos Edit, Lote 1 (Slowed + Reverb, Nightcore, Phonk Edit e drop). Só valem com o apoio ligado.

const APOIO = { "compasso.apoioTeste": "1" };
const CALMO = `{ const o = window.matchMedia.bind(window); window.matchMedia = (q) => (/reduced-motion/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : o(q)); }`;

/* Toca com o modo ligado e golpes falsos na escuta (o mesmo truque dos testes do Relógio); devolve os valores que a camada do modo escreveu.
   golpe(i) diz o golpe de cada quadro; ajustar(cfg) roda antes de tocar. */
const tocarModo = async (p, modo, golpe, ajustar = "") => p.avaliar(async (modo, golpeSrc, ajustarSrc) => {
  const quadros = (n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); });
  const golpeDe = eval("(" + golpeSrc + ")");
  cfg.leve = false; cfg.reage = true; if (ajustarSrc) eval("(" + ajustarSrc + ")")();
  escolherModo(modo); tocar(); await quadros(3);
  const o = ouvirBatidas; let i = 0; ouvirBatidas = (a) => { o(a); return golpeDe(i++); };
  const fl = document.getElementById("fx-flash"), vin = document.getElementById("fx-modo");
  const cf = document.getElementById("capa-fx"), tf = document.getElementById("fx-cv");
  const ler = () => ({ z: DIAL.style.getPropertyValue("--me-z"), x: DIAL.style.getPropertyValue("--me-x"), cr: DIAL.style.getPropertyValue("--me-cr"), fl: fl ? fl.style.opacity : "?", vin: vin ? vin.style.opacity : "?",
    giro: DIAL.style.getPropertyValue("--me-giro"), capa: cf ? cf.dataset.fx || "" : "?", tela: tf ? tf.dataset.fx || "" : "?" });
  const vistos = { z: new Set(), x: new Set(), cr: new Set(), fl: new Set(), vin: new Set(), giro: new Set(), capa: new Set(), tela: new Set() };
  for (let k = 0; k < 40; k++) { await quadros(1); const v = ler(); for (const c in vistos) vistos[c].add(v[c]); }
  ouvirBatidas = () => { o(performance.now()); return { bumbo: 0, caixa: 0, prato: 0 }; };
  await new Promise((ok) => setTimeout(ok, 2200)); await quadros(2); // a mancha de tinta vive 2 s
  const depois = ler();
  ouvirBatidas = o; pausar();
  return { vistos: Object.fromEntries(Object.entries(vistos).map(([c, s]) => [c, [...s]])), depois, visual: APP.dataset.visual, modo: APP.dataset.modo || "" };
}, modo, golpe.toString(), ajustar ? ajustar.toString() : "");
const BUMBO_E_CAIXA = (i) => ({ bumbo: i % 6 === 0 ? 1 : 0, caixa: i % 6 === 3 ? 1 : 0, prato: i % 2 ? 0.6 : 0 });

export default [
  {
    nome: "modos: sem apoio o modo guardado não vale; com apoio vale; valor desconhecido vira desligado",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        cfg.modoEdit = "phonk";
        const semApoio = [modoAtual(), receitaModo()];
        localStorage.setItem("compasso.apoioTeste", "1");
        const comApoio = [modoAtual(), !!receitaModo(), receitaModo() === MODOS.phonk];
        escolherModo("xyz"); const invalido = cfg.modoEdit;
        escolherModo("slowed"); const ok = cfg.modoEdit;
        localStorage.removeItem("compasso.apoioTeste");
        return { semApoio, comApoio, invalido, ok, chaves: Object.keys(MODOS) };
      });
      assert.deepEqual(r.semApoio, ["", null]);
      assert.deepEqual(r.comApoio, ["phonk", true, true]);
      assert.equal(r.invalido, "");
      assert.equal(r.ok, "slowed");
      assert.deepEqual(r.chaves, ["slowed", "nightcore", "phonk"]);
    },
  },
  {
    nome: "modos: o backup leva o modo; backup com modo inválido é ignorado sem quebrar",
    antes: APOIO,
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        escolherModo("nightcore"); const leva = gerarBackup().ajustes.modoEdit;
        escolherModo("");
        restaurarBackup({ formato: "compasso-backup", versao: 1, ajustes: { modoEdit: "nightcore" } }); const volta = modoAtual();
        restaurarBackup({ formato: "compasso-backup", versao: 1, ajustes: { modoEdit: 42 } }); const num = [cfg.modoEdit, modoAtual()];
        restaurarBackup({ formato: "compasso-backup", versao: 1, ajustes: { modoEdit: "__proto__" } }); const proto = [cfg.modoEdit, modoAtual()];
        return { leva, volta, num, proto };
      });
      assert.equal(r.leva, "nightcore");
      assert.equal(r.volta, "nightcore");
      assert.deepEqual(r.num, ["", ""]);
      assert.deepEqual(r.proto, ["", ""]);
    },
  },
  {
    nome: "modos: velocidade e tom do modo nos dois tocadores (também depois de trocar de música); desligar devolve os da pessoa sem mexer em cfg.vel",
    antes: APOIO,
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        prepararAudio(); cfg.vel = 1.25; aplicarVel();
        const ver = () => els.map((a) => [a.playbackRate, a.defaultPlaybackRate, a.preservesPitch]);
        escolherModo("slowed"); const ligado = ver(), velGuardada = cfg.vel;
        els[1].src = "audio/inexistente.mp3"; els[1].load(); await new Promise((r) => setTimeout(r, 50)); // a próxima música carrega no outro tocador
        const depoisTroca = [els[1].playbackRate, els[1].preservesPitch];
        const ef = velEfetiva();
        escolherModo(""); const desligado = ver();
        return { ligado, velGuardada, depoisTroca, ef, desligado, botao: document.getElementById("b-vel").textContent };
      });
      assert.deepEqual(r.ligado, [[0.8, 0.8, false], [0.8, 0.8, false]], "os dois tocadores a 0,8 e com o tom mudando");
      assert.equal(r.velGuardada, 1.25, "o modo não grava a velocidade dele em cfg.vel");
      assert.deepEqual(r.depoisTroca, [0.8, false], "o tocador que recebe a próxima música continua no modo");
      assert.equal(r.ef, 0.8);
      assert.deepEqual(r.desligado, [[1.25, 1.25, true], [1.25, 1.25, true]], "desligado: a velocidade da pessoa e o tom mantido");
      assert.match(r.botao, /1,25|1\.25/);
    },
  },
  {
    nome: "modos: com modo ligado o botão de velocidade não muda cfg.vel e oferece desligar o modo",
    antes: APOIO,
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        prepararAudio(); cfg.vel = 1; aplicarVel(); escolherModo("nightcore");
        const rot = document.getElementById("b-vel").textContent;
        document.getElementById("b-vel").click();
        const vel = cfg.vel, folha = document.getElementById("sheet-b").textContent;
        return { rot, vel, folha };
      });
      assert.match(r.rot, /1,25|1\.25/, "o botão mostra a velocidade do modo");
      assert.equal(r.vel, 1, "cfg.vel não muda");
      assert.match(r.folha, /segue o modo Edit/);
      await p.clicar("#sheet-b .btn:not(.ghost)");
      assert.equal(await p.avaliar(() => [modoAtual(), els[0].playbackRate].join("|")), "|1");
    },
  },
  {
    nome: "modos: a sessão de mídia recebe a velocidade do modo (os dois setPositionState usam velEfetiva)",
    node: true,
    rodar: async () => {
      const { readFileSync } = await import("node:fs");
      const fonte = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
      assert.equal((fonte.match(/playbackRate: x\.demo \? 1 : velEfetiva\(\)/g) || []).length, 2);
    },
  },
  {
    nome: "modos: o modo troca reverb e aprimorador pelos dele e põe o corte de agudos; desligar volta aos da pessoa; o salão não aparece em Som",
    antes: APOIO,
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        prepararAudio(); cfg.reverb = "sala"; cfg.apGraves = 3; cfg.apAgudos = 0; cfg.apInt = 0.5;
        const pessoa = JSON.stringify(efeitosEfetivos());
        escolherModo("slowed"); const slowed = efeitosEfetivos();
        escolherModo("phonk"); const phonk = efeitosEfetivos();
        escolherModo(""); const volta = JSON.stringify(efeitosEfetivos());
        return { pessoa, slowed, phonk, volta, cfgIntacto: [cfg.reverb, cfg.apGraves, cfg.apInt].join("|"), chips: htmlReverb() };
      });
      assert.equal(r.slowed.reverb, "salao");
      assert.ok(r.slowed.corte > 0, "o Slowed abafa os agudos");
      assert.equal(r.phonk.reverb, "nenhum");
      assert.ok(r.phonk.apGraves >= 6, "o Phonk reforça os graves");
      assert.equal(r.phonk.corte, 0);
      assert.equal(r.volta, r.pessoa, "desligado: os efeitos da pessoa");
      assert.equal(r.cfgIntacto, "sala|3|0.5");
      assert.doesNotMatch(r.chips, /salao/);
    },
  },
  {
    nome: "modos: com modo ligado a Época sai da cadeia; a escuta ouve antes do reverb do Slowed e volta ao fim da cadeia sem ele",
    antes: APOIO,
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        prepararAudio(); cfg.era = "80"; montarEra(); const eraAntes = eraNos.length;
        escolherModo("slowed"); montarFiltros(); montarEra();
        const eraModo = eraNos.length, tapSlowed = pontoEscuta() !== saidaEra, marca = !!pontoEscuta()._escuta;
        escolherModo("nightcore"); montarFiltros();
        const tapNight = pontoEscuta() === saidaEra;
        escolherModo(""); montarFiltros(); montarEra();
        return { eraAntes, eraModo, tapSlowed, marca, tapNight, eraDepois: eraNos.length, cfgEra: cfg.era, dsEra: document.getElementById("app").dataset.era };
      });
      assert.ok(r.eraAntes > 0, "a Época de 80 monta a cadeia dela");
      assert.equal(r.eraModo, 0, "com modo, a Época fica de fora");
      assert.ok(r.tapSlowed && r.marca, "no Slowed a escuta sai de antes do reverb");
      assert.ok(r.tapNight, "sem reverb do modo, a escuta fica no fim da cadeia");
      assert.ok(r.eraDepois > 0, "desligado: a Época volta");
      assert.equal(r.cfgEra, "80");
    },
  },
  {
    nome: "modos: ligando e desligando o Slowed várias vezes, o ramo dos desenhos fica ligado a exatamente um nó (nunca surdo, nunca dobrado)",
    antes: APOIO,
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        const fontes = new Map(), P = AudioNode.prototype, c0 = P.connect, d0 = P.disconnect;
        P.connect = function (dest, ...x) { if (dest && dest === atrasoViz) fontes.set(this, (fontes.get(this) || 0) + 1); return c0.call(this, dest, ...x); };
        P.disconnect = function (dest, ...x) { if (!dest || dest === atrasoViz) fontes.delete(this); return d0.call(this, dest, ...x); };
        prepararAudio(); montarFiltros();
        const passos = [];
        for (const k of ["slowed", "", "slowed", "nightcore", "slowed", "phonk", ""]) { escolherModo(k); montarFiltros(); passos.push([...fontes.values()].reduce((a, b) => a + b, 0)); }
        const fim = fontes.has(saidaEra);
        P.connect = c0; P.disconnect = d0;
        return { passos, fim };
      });
      assert.deepEqual(r.passos, [1, 1, 1, 1, 1, 1, 1], "uma ligação só ao atrasoViz em cada passo");
      assert.ok(r.fim, "desligado, a escuta volta ao fim da cadeia");
    },
  },
  {
    nome: "modos: envelope sobe na hora (ataque de 1 quadro), volta sozinho e fica exatamente em 0 sem golpe",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        const seco = criarEnvelope({ ataque: 17, volta: 150 }), primeiro = seco.passo(1, 16);
        let t = 16, v = primeiro; while (v >= 0.1 && t < 2000) { v = seco.passo(0, 16); t += 16; }
        const lento = criarEnvelope({ ataque: 80, volta: 600 }), l1 = lento.passo(1, 16); let lmax = l1; for (let i = 0; i < 6; i++) lmax = Math.max(lmax, lento.passo(0, 16));
        const parado = criarEnvelope({ ataque: 17, volta: 150 }); let soma = 0; for (let i = 0; i < 50; i++) soma += parado.passo(0, 16);
        const fim = criarEnvelope({ ataque: 17, volta: 150 }); fim.passo(1, 16); let f = 1; for (let i = 0; i < 400; i++) f = fim.passo(0, 16);
        return { primeiro, tempoQueda: t, l1, lmax, soma, f };
      });
      assert.ok(r.primeiro >= 0.95, `ataque seco: ${r.primeiro}`);
      assert.ok(r.tempoQueda <= 400, `volta de 150 ms cai abaixo de 0,1 em até 400 ms (${r.tempoQueda} ms)`);
      assert.ok(r.l1 < 0.5 && r.lmax > 0.6, `ataque de 80 ms sobe em alguns quadros (${r.l1.toFixed(2)} → ${r.lmax.toFixed(2)})`);
      assert.equal(r.soma, 0, "sem golpe, nada");
      assert.equal(r.f, 0, "assenta exatamente em 0");
    },
  },
  {
    nome: "modos: drop só depois de uma parte calma e com bumbo forte; não dispara em música constante; respeita o intervalo",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        const rodar = (trechos) => { // trechos: [ms, energia]; no fim de cada trecho um bumbo forte
          const d = criarDrop({ calma: 2000, limiar: 0.5, intervalo: 8000 }); let t = 0; const res = [];
          for (const [ms, en, bumbo, cada] of trechos) { let disp = false; for (let i = 0; i < ms; i += 16) { t += 16; if (d.passo(en, cada && i % cada < 16 ? 1 : 0, t)) disp = true; } t += 16; if (d.passo(en, bumbo, t)) disp = true; res.push(disp); }
          return res;
        };
        return {
          constante: rodar([[6000, 1, 1, 480]]),
          drop: rodar([[4000, 1, 0, 480], [2500, 0.3, 0], [16, 1, 1]]),
          dropFraco: rodar([[4000, 1, 0, 480], [2500, 0.3, 0], [16, 1, 0.4]]),
          calmaCurta: rodar([[4000, 1, 0, 480], [1000, 0.3, 0], [16, 1, 1]]),
          dois: rodar([[4000, 1, 0, 480], [2500, 0.3, 0], [16, 1, 1], [500, 1, 0, 480], [2500, 0.3, 0], [16, 1, 1]]),
          semBumbo: rodar([[4000, 1, 0, 480], [2500, 1, 0], [16, 1, 1]]),
          calmaAgora: (() => { const d = criarDrop(); let t = 0; for (let i = 0; i < 100; i++) d.passo(1, i % 30 ? 0 : 1, (t += 16)); const a = d.emCalma(t); for (let i = 0; i < 160; i++) d.passo(1, 0, (t += 16)); return [a, d.emCalma(t)]; })(),
        };
      });
      assert.deepEqual(r.constante, [false], "música constante não tem drop");
      assert.deepEqual(r.drop, [false, false, true], "calma de 2,5 s e o bumbo volta forte: drop");
      assert.deepEqual(r.dropFraco, [false, false, false], "bumbo fraco depois da calma não conta");
      assert.deepEqual(r.calmaCurta, [false, false, false], "calma de 1 s é curta demais");
      assert.deepEqual(r.dois, [false, false, true, false, false, false], "outro drop 3 s depois é ignorado (intervalo de 8 s)");
      assert.deepEqual(r.semBumbo, [false, false, true], "2,5 s sem bumbo (mesmo sem a energia cair) e o bumbo volta forte: drop (a regra que o Jo-ah aprovou no protótipo)");
      assert.deepEqual(r.calmaAgora, [false, true], "emCalma diz quando a música está na calma (move o Rebobinar)");
    },
  },
  {
    nome: "modos: no máximo 3 flashes por segundo",
    rodar: async (p) => {
      const r = await p.avaliar(() => { const l = criarLimiteFlash(3); let a = 0; for (let i = 0; i < 10; i++) if (l.pode(i * 100)) a++; let b = 0; for (let i = 0; i < 10; i++) if (l.pode(1000 + i * 400)) b++; return [a, b]; });
      assert.ok(r[0] <= 3, `10 pedidos em 1 s: ${r[0]} flashes`);
      assert.ok(r[1] >= 8, `pedidos espaçados de 400 ms passam: ${r[1]}`);
    },
  },
  {
    nome: "modos na tela: o modo não prende o mostrador (a pessoa troca à vontade); o estilo grátis da Aura sai enquanto o modo vale e volta ao desligar",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        cfg.auraEst = "phonk"; escolherVisual("aura");
        const antes = [APP.dataset.visual, APP.dataset.estilo];
        escolherModo("phonk"); const ligado = [APP.dataset.visual, APP.dataset.modo, APP.dataset.estilo || ""];
        escolherVisual("vinil"); const trocou = [APP.dataset.visual, APP.dataset.modo];
        escolherVisual("aura"); escolherModo(""); const desligado = [APP.dataset.visual, APP.dataset.modo || "", APP.dataset.estilo];
        return { antes, ligado, trocou, desligado, cfgVisual: cfg.visual };
      });
      assert.deepEqual(r.antes, ["aura", "phonk"]);
      assert.deepEqual(r.ligado, ["aura", "phonk", ""], "com modo: o mostrador continua o da pessoa e o Phonk grátis da Aura sai de cena");
      assert.deepEqual(r.trocou, ["vinil", "phonk"], "com o modo ligado dá para escolher outro mostrador");
      assert.deepEqual(r.desligado, ["aura", "", "phonk"]);
      assert.equal(r.cfgVisual, "aura", "a escolha da pessoa não muda");
    },
  },
  {
    nome: "modos na tela: o Phonk Edit dá zoom, tremida, separação de cores, flash e vinheta nos golpes, e tudo assenta sem golpe",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await tocarModo(p, "phonk", BUMBO_E_CAIXA);
      assert.equal(r.visual, "relogio", "o mostrador é o da pessoa");
      assert.ok(r.vistos.z.filter(Boolean).length >= 3, `zoom variou: ${r.vistos.z.join(" ")}`);
      assert.ok(r.vistos.x.filter(Boolean).length >= 2, `tremida: ${r.vistos.x.join(" ")}`);
      assert.ok(r.vistos.capa.some((v) => v.includes("cr")), `a separação de cores é desenhada na própria capa: ${r.vistos.capa.join(" ")}`);
      assert.ok(r.vistos.tela.some((v) => v.includes("linhas")), `linhas de velocidade no bumbo: ${r.vistos.tela.join(" ")}`);
      assert.ok(r.vistos.fl.filter((v) => v && +v > 0).length >= 1, `flash: ${r.vistos.fl.join(" ")}`);
      assert.ok(Math.max(...r.vistos.fl.map((v) => +v || 0)) <= 0.15, "flash suave: nunca passa de 15%");
      assert.equal(r.depois.z, "", "sem golpe, a capa volta ao lugar");
      assert.equal(r.depois.x, "");
      assert.equal(r.depois.cr, "");
      assert.ok(!(+r.depois.fl > 0), "sem golpe, sem flash");
      assert.equal(r.depois.capa, "", "sem golpe, o canvas da capa fica limpo"); assert.equal(r.depois.tela, "");
    },
  },
  {
    nome: "modos na tela: com \"reduzir movimento\" nada do modo se mexe nem pisca, mesmo com golpes",
    antes: APOIO, hash: "tocando", script: CALMO,
    rodar: async (p) => {
      assert.equal(await p.avaliar(() => calmo), true);
      const r = await tocarModo(p, "phonk", BUMBO_E_CAIXA);
      assert.deepEqual(r.vistos.z, [""]); assert.deepEqual(r.vistos.x, [""]); assert.deepEqual(r.vistos.cr, [""]);
      assert.ok(r.vistos.fl.every((v) => !(+v > 0)), "sem flash");
      assert.deepEqual(r.vistos.capa, [""]); assert.deepEqual(r.vistos.tela, [""]); assert.deepEqual(r.vistos.giro, [""]);
      assert.equal(r.modo, "phonk", "o modo continua ligado (o som dele vale)");
    },
  },
  {
    nome: "modos na tela: no modo leve só zoom e flash mínimo (sem separação de cores nem vinheta); sem \"reagir à batida\" a capa não reage; com a letra aberta nada é escrito",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const leve = await tocarModo(p, "phonk", BUMBO_E_CAIXA, () => { cfg.leve = true; });
      assert.ok(leve.vistos.capa.every((v) => !v.includes("cr")), "leve: sem separação de cores");
      assert.ok(leve.vistos.vin.every((v) => !(+v > 0)), "leve: sem vinheta");
      assert.ok(Math.max(...leve.vistos.fl.map((v) => +v || 0)) <= 0.08, "leve: flash mínimo");
      assert.deepEqual(leve.vistos.capa, [""], "leve: sem desenho na capa"); assert.deepEqual(leve.vistos.tela, [""], "leve: sem linhas nem brilhos");
      const semReage = await tocarModo(p, "phonk", BUMBO_E_CAIXA, () => { cfg.reage = false; });
      assert.deepEqual(semReage.vistos.z, [""], "sem reagir à batida, sem zoom");
      const letra = await tocarModo(p, "phonk", BUMBO_E_CAIXA, () => { APP.dataset.letra = "1"; });
      assert.deepEqual(letra.vistos.z, [""], "com a letra aberta, o modo não escreve nada");
    },
  },
  {
    nome: "modos na tela: o Slowed pulsa macio (sem flash nem tremida) e mancha a capa no bumbo forte; o Nightcore solta brilhos na caixa e não pisca fora do drop",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const slowed = await tocarModo(p, "slowed", BUMBO_E_CAIXA);
      assert.ok(slowed.vistos.z.filter(Boolean).length >= 3, "o Slowed pulsa");
      assert.deepEqual(slowed.vistos.x, [""], "o Slowed não treme");
      assert.ok(slowed.vistos.fl.every((v) => !(+v > 0)), "o Slowed não pisca");
      assert.ok(slowed.vistos.capa.some((v) => v.includes("tinta")), `mancha de tinta na capa: ${slowed.vistos.capa.join(" ")}`);
      assert.equal(slowed.depois.capa, "", "a mancha some sozinha");
      const night = await tocarModo(p, "nightcore", BUMBO_E_CAIXA);
      assert.ok(night.vistos.tela.some((v) => v.includes("brilho")), `brilhos na caixa: ${night.vistos.tela.join(" ")}`);
      assert.ok(night.vistos.fl.every((v) => !(+v > 0)), "o Nightcore não pisca na caixa nem no prato (só no drop)");
    },
  },
  {
    nome: "modos: ao reabrir o app com o modo ligado, a tela e a velocidade já vêm do modo",
    antes: { ...APOIO, "compasso.cfg": { modoEdit: "slowed", visual: "aura" } }, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => { const v = [APP.dataset.visual, APP.dataset.modo]; prepararAudio(); return [...v, els[0].playbackRate, els[0].preservesPitch]; });
      assert.deepEqual(r, ["aura", "slowed", 0.8, false]);
    },
  },
  {
    nome: "modos: desligar o apoio (7 toques) com um modo ligado volta a tela e o som ao normal na hora",
    antes: { ...APOIO, "compasso.cfg": { modoEdit: "nightcore", visual: "vinil" } },
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        prepararAudio(); const antes = [APP.dataset.visual, els[0].playbackRate];
        ir("temas"); abrirPorta("sobre"); await new Promise((ok) => setTimeout(ok, 300));
        for (let i = 0; i < 7; i++) document.querySelector("[data-versao]").click();
        return { antes, depois: [APP.dataset.visual, els[0].playbackRate, els[0].preservesPitch, cfg.modoEdit] };
      });
      assert.deepEqual(r.antes, ["vinil", 1.25]);
      assert.deepEqual(r.depois, ["vinil", 1, true, "nightcore"], "sem apoio o modo guardado não vale (e continua guardado)");
    },
  },
  {
    nome: "modos, controles: sem apoio a folha Personalizar não fala em modo Edit e não há selo",
    hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(async () => { abrirPersonalizar(); await new Promise((ok) => setTimeout(ok, 200)); const s = document.getElementById("selo-modo"); return { texto: document.getElementById("sheet-b").textContent, chips: document.querySelectorAll("[data-modo-edit]").length, selo: !!s && !s.hidden }; });
      assert.doesNotMatch(r.texto, /Modo Edit|Nightcore|Slowed/);
      assert.equal(r.chips, 0);
      assert.equal(r.selo, false);
    },
  },
  {
    nome: "modos, controles: com apoio, os chips ligam o modo e mostram o selo; o selo abre a folha (não desliga); Desligado esconde o selo",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      await p.avaliar(() => abrirPersonalizar());
      await p.esperar(() => document.querySelectorAll("[data-modo-edit]").length === 4, 2000);
      assert.match(await p.avaliar(() => document.getElementById("sheet-b").textContent), /Modo Edit/);
      await p.clicar('[data-modo-edit="nightcore"]');
      const s1 = await p.avaliar(() => { const s = document.getElementById("selo-modo"); return [modoAtual(), !s.hidden, s.textContent]; });
      assert.deepEqual(s1, ["nightcore", true, "Nightcore"]);
      await p.avaliar(() => fecharFolha()); await new Promise((r) => setTimeout(r, 400));
      await p.clicar("#selo-modo"); await new Promise((r) => setTimeout(r, 300));
      const s2 = await p.avaliar(() => [modoAtual(), !!document.querySelector("#sheet-b [data-modo-edit]")]);
      assert.deepEqual(s2, ["nightcore", true], "o selo abre a folha e o modo continua");
      await p.clicar('[data-modo-edit=""]');
      assert.deepEqual(await p.avaliar(() => [modoAtual(), document.getElementById("selo-modo").hidden]), ["", true]);
    },
  },
  {
    nome: "modos, controles: em 320 px com o modo ligado nada passa da largura",
    antes: APOIO, hash: "tocando", largura: 320, altura: 640,
    rodar: async (p) => {
      const r = await p.avaliar(async () => { escolherModo("slowed"); abrirPersonalizar(); await new Promise((ok) => setTimeout(ok, 300)); return [document.documentElement.scrollWidth, innerWidth, document.getElementById("sheet-b").scrollWidth <= document.getElementById("sheet-b").clientWidth + 1]; });
      assert.ok(r[0] <= r[1], `página: ${r[0]} > ${r[1]}`);
      assert.ok(r[2], "a folha não rola para o lado");
      await p.print("modo-folha-320");
    },
  },
  /* ---- acertos da revisão independente (1.28) ---- */
  {
    nome: "revisão: o modo só escreve estilo no ritmo dos desenhos (~60 por segundo), não em todo quadro de tela de 120 Hz",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await tocarModo(p, "phonk", BUMBO_E_CAIXA, () => { ritmoSvg.pode = () => false; });
      assert.deepEqual(r.vistos.z, [""], "com o ritmo dos desenhos dizendo 'agora não', nada é escrito");
    },
  },
  {
    nome: "revisão: no modo leve a capa dá o zoom do golpe (a regra do leve não apaga o transform do modo)",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        const quadros = (n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); });
        definirLeve(true); escolherModo("phonk"); tocar(); await quadros(3);
        const o = ouvirBatidas; let i = 0; ouvirBatidas = (a) => { o(a); return { bumbo: i++ % 6 === 0 ? 1 : 0, caixa: 0, prato: 0 }; };
        const vistos = new Set(); for (let k = 0; k < 30; k++) { await quadros(1); vistos.add(getComputedStyle(document.getElementById("disc")).transform); }
        ouvirBatidas = o; pausar(); return [...vistos];
      });
      assert.ok(r.some((t) => t && t !== "none"), `transform da capa no leve: ${r.join(" | ")}`);
    },
  },
  {
    nome: "revisão: com a letra aberta, a vinheta e o flash do modo saem de cima da letra",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => { escolherModo("phonk"); APP.dataset.letra = "1"; return ["fx-modo", "fx-flash"].map((id) => getComputedStyle(document.getElementById(id)).display); });
      assert.deepEqual(r, ["none", "none"]);
    },
  },
  {
    nome: "revisão: pausa ou troca de música no meio de uma parte calma não gera drop falso (e sem pausa o drop continua valendo)",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        escolherModo("slowed");
        const rodar = (meio) => { // conta os drops (MV.nDrops)
          aplicarModoVisual(); let t = 1000; const n0 = MV.nDrops;
          const passo = (ativo, grave, bumbo) => { t += 16; graveEnv = grave; golpesQ.bumbo = bumbo; golpesQ.caixa = golpesQ.prato = 0; passoModo(t, 1, ativo); };
          for (let i = 0; i < 250; i++) passo(true, 1, 0);
          for (let i = 0; i < 160; i++) passo(true, 0.2, 0);
          meio(passo);
          passo(true, 1, 1); for (let i = 0; i < 5; i++) passo(true, 1, 0);
          return MV.nDrops - n0;
        };
        const semPausa = rodar(() => {});
        const comPausa = rodar((passo) => { for (let i = 0; i < 60; i++) passo(false, 0.2, 0); });
        const q0 = queue.slice(), i0 = qi; const comTroca = rodar(() => { queue = [queue[(qi + 1) % queue.length]]; qi = 0; }); queue = q0; qi = i0;
        golpesQ.bumbo = 0; return { semPausa, comPausa, comTroca };
      });
      assert.equal(r.semPausa, 1, "controle: calma de 2,5 s e bumbo forte dão drop");
      assert.equal(r.comPausa, 0, "depois de uma pausa, o primeiro bumbo não é drop");
      assert.equal(r.comTroca, 0, "depois de trocar de música, o primeiro bumbo não é drop");
    },
  },
  {
    nome: "revisão: aparelho lento — o modo liga a mesma proteção dos visuais (data-semfx) e então tira a separação de cores",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        escolherModo("phonk"); brilhoAura.desligado = false; brilhoAura.lento = 0; delete APP.dataset.semfx;
        for (let i = 0; i < 80; i++) { nQuadro++; passoModo(1000 + i * 50, 3, true); } // quadros de 50 ms seguidos
        const semfx = APP.dataset.semfx;
        let cr = false; for (let i = 0; i < 20; i++) { golpesQ.caixa = i % 3 === 0 ? 1 : 0; passoModo(9000 + i * 16, 1, true); if ((document.getElementById("capa-fx").dataset.fx || "").includes("cr")) cr = true; }
        golpesQ.caixa = 0; return { semfx, cr };
      });
      assert.equal(r.semfx, "1", "a proteção ligou");
      assert.equal(r.cr, false, "sem separação de cores no aparelho lento");
    },
  },
  /* ---- efeitos na capa, em qualquer mostrador (02/12/2026, depois do teste no celular) ---- */
  {
    nome: "capa: com modo, a mola da capa (--ds) continua e o golpe do modo soma a ela no transform",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => { escolherModo("phonk"); DIAL.style.setProperty("--ds", "1.1"); DIAL.style.setProperty("--me-z", "0.1"); DIAL.style.setProperty("--me-giro", "-30deg");
        const m = new DOMMatrix(getComputedStyle(document.getElementById("disc")).transform); DIAL.style.removeProperty("--ds"); DIAL.style.removeProperty("--me-z"); DIAL.style.removeProperty("--me-giro");
        return [Math.hypot(m.a, m.b).toFixed(2), (Math.atan2(m.b, m.a) * 180 / Math.PI).toFixed(0)]; });
      assert.deepEqual(r, ["1.21", "-30"], "escala 1,1 × 1,1 e o giro do modo");
    },
  },
  {
    nome: "capa: os efeitos moram dentro da capa (giram com ela no Vinil) e só desenham onde a capa aparece",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        const quadros = (n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); });
        const cf = document.getElementById("capa-fx"), dentro = !!cf.closest(".gira") && !!cf.closest("#disc");
        const tinta = async (visual) => { escolherVisual(visual); escolherModo("slowed"); tocar(); await quadros(3); const o = ouvirBatidas; let i = 0, viu = false;
          ouvirBatidas = (a) => { o(a); return { bumbo: i++ % 20 === 0 ? 1 : 0, caixa: 0, prato: 0 }; };
          for (let k = 0; k < 30; k++) { await quadros(1); if ((cf.dataset.fx || "").includes("tinta")) viu = true; }
          ouvirBatidas = o; pausar(); return viu; };
        return { dentro, aura: await tinta("aura"), vinil: await tinta("vinil"), barras: await tinta("barras") };
      });
      assert.equal(r.dentro, true, "o canvas fica dentro da capa (.gira)");
      assert.equal(r.aura, true, "na Aura a tinta aparece na capa"); assert.equal(r.vinil, true, "no Vinil também");
      assert.equal(r.barras, false, "nas Barras a capa não aparece: nada é desenhado nela");
    },
  },
  {
    nome: "capa: no Slowed a capa gira para trás durante a calma e volta ao lugar no drop, com uma mancha grande",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        escolherModo("slowed"); aplicarModoVisual(); let t = 1000; const giro = () => parseFloat(DIAL.style.getPropertyValue("--me-giro")) || 0;
        const passo = (grave, bumbo) => { t += 16; graveEnv = grave; golpesQ.bumbo = bumbo; golpesQ.caixa = golpesQ.prato = 0; passoModo(t, 1, true); };
        for (let i = 0; i < 250; i++) passo(1, i % 30 ? 0 : 1);
        const antes = giro(); for (let i = 0; i < 200; i++) passo(0.2, 0); const naCalma = giro();
        passo(1, 1); const drops = MV.nDrops, grande = MV.manchas.some((m) => m.grande);
        for (let i = 0; i < 60; i++) passo(1, 0); const depois = giro();
        golpesQ.bumbo = 0; return { antes, naCalma, drops, grande, depois };
      });
      assert.equal(r.antes, 0, "com bumbo seguido a capa não gira");
      assert.ok(r.naCalma < -20, `na calma a capa volta para trás: ${r.naCalma}`);
      assert.equal(r.drops, 1, "o bumbo depois da calma é o drop"); assert.equal(r.grande, true, "no drop a mancha é grande");
      assert.ok(Math.abs(r.depois) < 2, `depois do drop a capa volta ao lugar: ${r.depois}`);
    },
  },
  {
    nome: "flash suave: cor da capa (não branco), no máximo 1 por segundo mesmo com bumbo forte em todo quadro",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        escolherModo("phonk"); aplicarModoVisual(); const fl = document.getElementById("fx-flash"); let t = 1000, subidas = 0, ant = 0, max = 0;
        for (let i = 0; i < 125; i++) { t += 16; golpesQ.bumbo = 1; golpesQ.caixa = golpesQ.prato = 0; graveEnv = 1; passoModo(t, 1, true); const v = +fl.style.opacity || 0; if (v > 0 && ant === 0) subidas++; ant = v; max = Math.max(max, v); }
        golpesQ.bumbo = 0; return { subidas, max, fundo: getComputedStyle(fl).backgroundImage };
      });
      assert.ok(r.subidas >= 1 && r.subidas <= 2, `2 s de bumbo em todo quadro: ${r.subidas} flashes`);
      assert.ok(r.max > 0 && r.max <= 0.15, `força: ${r.max}`);
      assert.match(r.fundo, /radial-gradient/, "um clarão do centro, não a tela branca");
    },
  },
  {
    nome: "Sem piscadas: tira o flash dos modos e o clarão da capa dos estilos da Aura; fica em Ajustes › Aparência e no backup",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        cfg.semPisca = true; aplicarEfeitos(); escolherModo("phonk"); aplicarModoVisual(); const fl = document.getElementById("fx-flash"); let t = 1000, max = 0;
        for (let i = 0; i < 60; i++) { t += 16; golpesQ.bumbo = i % 10 ? 0 : 1; graveEnv = 1; passoModo(t, 1, true); max = Math.max(max, +fl.style.opacity || 0); }
        golpesQ.bumbo = 0; escolherModo("");
        const clarao = getComputedStyle(document.getElementById("disc"), "::before").display;
        ir("temas"); abrirPorta("aparencia"); await new Promise((ok) => setTimeout(ok, 300));
        const opcao = !!document.querySelector('[data-tg="semPisca"]');
        const b = JSON.parse(JSON.stringify(gerarBackup())); cfg.semPisca = false; restaurarBackup(b);
        return { max, clarao, opcao, volta: cfg.semPisca };
      });
      assert.equal(r.max, 0, "sem flash do modo");
      assert.equal(r.clarao, "none", "sem o clarão branco da capa (Aura Phonk)");
      assert.equal(r.opcao, true, "a opção está em Aparência › Efeitos");
      assert.equal(r.volta, true, "o backup leva a opção");
    },
  },
  {
    nome: "revisão: ligar e desligar o modo monta a Época uma vez só (depois de baixar o volume), não duas",
    antes: APOIO,
    rodar: async (p) => {
      const n = await p.avaliar(async () => {
        prepararAudio(); cfg.era = "80"; montarFiltros(); let k = 0; const m0 = montarEra; montarEra = function () { k++; return m0.apply(this, arguments); };
        escolherModo("slowed"); await new Promise((ok) => setTimeout(ok, 200)); const a = k; k = 0;
        escolherModo(""); await new Promise((ok) => setTimeout(ok, 200)); montarEra = m0; return [a, k];
      });
      assert.deepEqual(n, [1, 1]);
    },
  },
  {
    nome: "revisão (já existia): reverb adulterado no backup (\"toString\") não quebra a cadeia de som",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        restaurarBackup({ formato: "compasso-backup", versao: 1, ajustes: { reverb: "toString" } });
        prepararAudio(); let erro = ""; try { montarFiltros(); } catch (e) { erro = String(e); }
        return { erro, rv: efeitosEfetivos().reverb };
      });
      assert.equal(r.erro, ""); assert.equal(r.rv, "nenhum");
    },
  },
  /* ---- acertos da revisão dos efeitos na capa (02/12/2026) ---- */
  {
    nome: "revisão capa: trocar de música troca a capa desenhada no canvas (antes ficava a da música anterior por cima da nova)",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        escolherModo("phonk"); aplicarModoVisual(); const s = document.getElementById("selo"); let t = 1000;
        const passo = (bumbo) => { t += 16; golpesQ.bumbo = bumbo; golpesQ.caixa = golpesQ.prato = 0; graveEnv = 1; passoModo(t, 1, true); };
        for (let i = 0; i < 10; i++) passo(i % 5 ? 0 : 1);
        s.style.background = "linear-gradient(rgb(1, 2, 3), rgb(4, 5, 6))"; // a próxima música
        for (let i = 0; i < 10; i++) passo(i % 5 ? 0 : 1);
        golpesQ.bumbo = 0; return [MV.capa.chave === s.style.background, MV.capa.chave];
      });
      assert.equal(r[0], true, `a capa do canvas segue o selo: ${r[1]}`);
    },
  },
  {
    nome: "revisão capa: o Rebobinar não acumula voltas — numa calma longa para e endireita, e ao pausar volta pelo caminho curto (sem borrão)",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        escolherModo("slowed"); aplicarModoVisual(); let t = 1000, ant = 0, salto = 0, maxAbs = 0;
        const giro = () => parseFloat(DIAL.style.getPropertyValue("--me-giro")) || 0;
        const passo = (ativo, grave, bumbo) => { t += 16; graveEnv = grave; golpesQ.bumbo = bumbo; golpesQ.caixa = golpesQ.prato = 0; passoModo(t, 1, ativo); const g = giro(); salto = Math.max(salto, Math.abs(((g - ant) % 360 + 540) % 360 - 180)); /* distância do ângulo: -1000° e 80° são a mesma posição */ maxAbs = Math.max(maxAbs, Math.abs(g)); ant = g; };
        for (let i = 0; i < 120; i++) passo(true, 1, i % 30 ? 0 : 1);
        for (let i = 0; i < 400; i++) passo(true, 0.2, 0); // 6,4 s de calma
        for (let i = 0; i < 60; i++) passo(false, 0.2, 0); // pausa
        const saltoPausa = salto, depoisPausa = giro(); salto = 0; maxAbs = 0;
        for (let i = 0; i < 700; i++) passo(true, 0.2, 0); // 11 s de calma sem drop
        golpesQ.bumbo = 0; return { saltoPausa, depoisPausa, saltoLonga: salto, maxLonga: maxAbs, fimLonga: giro() };
      });
      assert.ok(r.saltoPausa <= 25, `ao pausar, no máximo 25° de um quadro para o outro: ${r.saltoPausa}`);
      assert.ok(Math.abs(r.depoisPausa) < 2, `pausado, a capa volta ao lugar: ${r.depoisPausa}`);
      assert.ok(r.saltoLonga <= 25, `calma longa: sem salto: ${r.saltoLonga}`);
      assert.ok(Math.abs(r.fimLonga) < 2, `depois de ~8 s de calma sem drop a capa endireita: ${r.fimLonga}`);
    },
  },
  {
    nome: "revisão capa: a camada de brilhos não lê o tamanho da tela a cada quadro (leitura forçada de layout)",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const n = await p.avaliar(() => {
        escolherModo("nightcore"); aplicarModoVisual(); let t = 1000, leu = 0;
        const d = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth"), r0 = Element.prototype.getBoundingClientRect;
        Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get() { leu++; return d.get.call(this); } });
        Element.prototype.getBoundingClientRect = function () { leu++; return r0.call(this); };
        try { for (let i = 0; i < 60; i++) { t += 16; golpesQ.bumbo = 0; golpesQ.caixa = 1; golpesQ.prato = 0; graveEnv = 1; passoModo(t, 1, true); } }
        finally { Object.defineProperty(Element.prototype, "clientWidth", d); Element.prototype.getBoundingClientRect = r0; golpesQ.caixa = 0; }
        return leu;
      });
      assert.ok(n <= 6, `1 s de brilhos: ${n} leituras de tamanho (no máximo uma por segundo)`);
    },
  },
  {
    nome: "revisão capa: o realce de cor do modo fica na arte parada (selo), não num filtro sobre a capa com canvas animado",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => { escolherModo("nightcore"); return [getComputedStyle(document.getElementById("disc")).filter, getComputedStyle(document.getElementById("selo")).filter]; });
      assert.equal(r[0], "none"); assert.match(r[1], /saturate/);
    },
  },
  {
    nome: "revisão capa: com Sem piscadas o Phonk não clareia a capa (cores separadas) nem pulsa a vinheta na batida",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        const rodar = (sem) => { cfg.semPisca = sem; escolherModo("phonk"); aplicarModoVisual(); let t = 1000; const cf = document.getElementById("capa-fx"), vin = document.getElementById("fx-modo"), cr = new Set(), v = new Set();
          for (let i = 0; i < 60; i++) { t += 16; golpesQ.bumbo = i % 8 ? 0 : 1; golpesQ.caixa = i % 8 === 4 ? 1 : 0; golpesQ.prato = 0; graveEnv = 1; passoModo(t, 1, true); cr.add((cf.dataset.fx || "").includes("cr")); v.add(vin.style.opacity); }
          golpesQ.bumbo = golpesQ.caixa = 0; cfg.semPisca = false; return { cr: [...cr], vin: v.size }; };
        return { com: rodar(false), sem: rodar(true) };
      });
      assert.ok(r.com.cr.includes(true) && r.com.vin > 1, "controle: sem a opção, cores e vinheta acompanham a batida");
      assert.deepEqual(r.sem.cr, [false], "com Sem piscadas, sem cores separadas");
      assert.equal(r.sem.vin, 1, "com Sem piscadas, a vinheta fica parada");
    },
  },
  {
    nome: "revisão capa: backup com Sem piscadas adulterado (\"false\" em texto) não liga a opção",
    rodar: async (p) => {
      const v = await p.avaliar(() => { restaurarBackup({ formato: "compasso-backup", versao: 1, ajustes: { semPisca: "false" } }); return cfg.semPisca; });
      assert.equal(v, false);
    },
  },
  {
    nome: "revisão capa: com \"reduzir movimento\" o CSS segura a capa parada mesmo com o modo ligado",
    antes: APOIO, hash: "tocando", script: CALMO,
    rodar: async (p) => {
      // o truque CALMO finge só o matchMedia do JS; a regra @media do CSS se confere na folha de estilo
      const t = await p.avaliar(() => [...document.styleSheets].flatMap((s) => [...s.cssRules]).filter((r) => r.media && /reduced-motion/.test(r.media.mediaText)).map((r) => r.cssText).join(" "));
      assert.match(t, /\.app\[data-modo\] \.disc[^{]*\{[^}]*transform: none/);
    },
  },
  /* ---- teste no celular (02/12/2026, tarde): grão do Slowed invisível e o Rebobinar não acontecia ---- */
  {
    nome: "celular: bumbos fracos numa parte mais baixa da música não seguram a calma (o Rebobinar e o drop acontecem como no protótipo)",
    antes: APOIO,
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        const rodar = (trechos) => { const d = criarDrop(); let t = 0, disp = false, calma = false;
          for (const [ms, en, cada] of trechos) for (let i = 0; i < ms; i += 16) { t += 16; if (d.passo(en, cada && i % cada < 16 ? 1 : 0, t)) disp = true; if (d.emCalma(t)) calma = true; }
          t += 16; if (d.passo(1, 1, t)) disp = true; return { calma, disp }; };
        return { baixa: rodar([[5000, 1, 480], [3000, 0.55, 480]]), cheia: rodar([[5000, 1, 480], [3000, 0.95, 480]]) };
      });
      assert.deepEqual(r.baixa, { calma: true, disp: true }, "parte com o grave a 55% do pico da música e bumbos fracos: é calma, e o bumbo forte depois é o drop");
      assert.deepEqual(r.cheia, { calma: false, disp: false }, "controle: com os bumbos fortes de sempre, não há calma nem drop");
    },
  },
  {
    nome: "celular: o grão do Slowed aparece (camada própria, com força de verdade) e se mexe enquanto toca",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        const quadros = (n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); });
        cfg.leve = false; delete APP.dataset.semfx; escolherVisual("aura"); escolherModo("slowed"); tocar(); await quadros(3);
        const fx = document.getElementById("fx-aura"), cs = getComputedStyle(fx), vistos = new Set();
        for (let i = 0; i < 40; i++) { await quadros(1); vistos.add(fx.style.transform); }
        pausar(); return { display: cs.display, fundo: cs.backgroundImage.slice(0, 20), opac: +cs.opacity, mexeu: vistos.size };
      });
      assert.equal(r.display, "block"); assert.match(r.fundo, /url\(/);
      assert.ok(r.opac >= 0.9, `o grão não fica apagado pela vinheta: ${r.opac}`);
      assert.ok(r.mexeu >= 3, `o grão muda de lugar: ${r.mexeu}`);
    },
  },
  {
    nome: "celular: no Phonk as cores separadas não cobrem a capa (sem capa, o ícone do Orolon continua à vista): só as cópias coloridas, misturadas por cima",
    antes: APOIO, hash: "tocando",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        escolherModo("phonk"); aplicarModoVisual(); const cf = document.getElementById("capa-fx"); let t = 1000, maxA = 0, viu = false;
        for (let i = 0; i < 12; i++) { t += 16; golpesQ.bumbo = i === 0 ? 1 : 0; golpesQ.caixa = golpesQ.prato = 0; graveEnv = 1; passoModo(t, 1, true);
          if ((cf.dataset.fx || "").includes("cr")) { viu = true; const d = cf.getContext("2d").getImageData(0, 0, 256, 256).data; for (let k = 3; k < d.length; k += 4) maxA = Math.max(maxA, d[k]); } }
        golpesQ.bumbo = 0; return { viu, maxA, mistura: getComputedStyle(cf).mixBlendMode };
      });
      assert.equal(r.viu, true, "controle: as cores separadas foram desenhadas");
      assert.ok(r.maxA < 255, `o canvas não pinta uma capa opaca por cima da de verdade: alfa máximo ${r.maxA}`);
      assert.equal(r.mistura, "screen", "as cópias se misturam com a capa de baixo (mesma conta do protótipo)");
    },
  },
  {
    nome: "modos: um laço só (js/modos.js não pede quadro nem cria relógio)",
    node: true,
    rodar: async () => {
      const src = readFileSync(new URL("../js/modos.js", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
      assert.doesNotMatch(src, /requestAnimationFrame|setInterval|setTimeout/);
    },
  },
];
