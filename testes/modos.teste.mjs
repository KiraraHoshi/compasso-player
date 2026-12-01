import assert from "node:assert/strict";

// 1.28: Modos Edit, Lote 1 (Slowed + Reverb, Nightcore, Phonk Edit e drop). Só valem com o apoio ligado.

const APOIO = { "compasso.apoioTeste": "1" };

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
];
