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
];
