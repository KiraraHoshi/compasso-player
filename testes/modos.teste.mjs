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
];
