import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// 1.28: prévia dos Modos Edit para quem não tem apoio (30 s, depois trava com contagem). Escondida: só o APK de teste libera.

const raiz = new URL("../", import.meta.url);
const ler = (f) => readFileSync(new URL(f, raiz), "utf8");

export default [
  {
    nome: "prévia: escondida por padrão (sem apoio nada muda e a folha não mostra o modo)",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        const liberada = PREVIA.liberada;
        escolherModo("slowed");
        return { liberada, modo: modoAtual(), html: htmlModoEdit(), vel: velEfetiva() };
      });
      assert.equal(r.liberada, false);
      assert.equal(r.modo, "");
      assert.equal(r.html, "");
      assert.equal(r.vel, 1);
    },
  },
  {
    nome: "prévia: liga o modo por um tempo, não grava em cfg, acaba sozinha e trava com contagem",
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        PREVIA.liberada = true; cfg.vel = 1;
        const convite = htmlModoEdit();
        PREVIA.dur = 400; PREVIA.espera = 60000;
        const t0 = Date.now();
        escolherModo("slowed");
        const durante = { modo: modoAtual(), vel: velEfetiva(), cfgModo: cfg.modoEdit, selo: document.getElementById("selo-modo").textContent, html: htmlModoEdit() };
        const prox = +localStorage.getItem("compasso.previaModo") - t0;
        escolherModo("phonk"); const trocou = modoAtual(); // trocar dentro da prévia não gasta outra
        await new Promise((ok) => setTimeout(ok, 1700)); // o fim vem do relógio de 1 s do app
        const depois = { modo: modoAtual(), vel: velEfetiva(), aviso: document.getElementById("toast").textContent, cfgModo: cfg.modoEdit };
        escolherModo("nightcore"); const travado = modoAtual(), avisoTrava = document.getElementById("toast").textContent;
        const htmlTrava = htmlModoEdit();
        localStorage.setItem("compasso.previaModo", String(Date.now() - 1)); PV.prox = 0; // passou a espera
        escolherModo("nightcore"); const deNovo = modoAtual();
        escolherModo(""); const desligou = modoAtual(); // desligar encerra a prévia
        return { convite, durante, prox, trocou, depois, travado, avisoTrava, htmlTrava, deNovo, desligou };
      });
      assert.match(r.convite, /data-modo-edit/);
      assert.match(r.convite, /30 s/);
      assert.equal(r.durante.modo, "slowed");
      assert.equal(r.durante.vel, 0.8);
      assert.equal(r.durante.cfgModo, "", "a prévia não grava o modo em cfg");
      assert.match(r.durante.selo, /Slowed/);
      assert.match(r.durante.selo, /0:0\d/, "o selo mostra o tempo que falta");
      assert.match(r.durante.html, /Prévia/);
      assert.ok(r.prox >= 60000 && r.prox <= 61000, "a próxima prévia fica marcada já no começo: fim + espera (" + r.prox + ")");
      assert.equal(r.trocou, "phonk");
      assert.equal(r.depois.modo, "");
      assert.equal(r.depois.vel, 1);
      assert.match(r.depois.aviso, /apoio/);
      assert.equal(r.depois.cfgModo, "");
      assert.equal(r.travado, "", "durante a espera não abre outra prévia");
      assert.match(r.avisoTrava, /nova prévia em/i);
      assert.match(r.htmlTrava, /nova prévia em 0:5\d|nova prévia em 1:00/i);
      assert.equal(r.deNovo, "nightcore");
      assert.equal(r.desligou, "");
    },
  },
  {
    nome: "prévia: espera guardada longe demais (relógio voltado ou dado mexido) é cortada no máximo",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        PREVIA.liberada = true; PREVIA.dur = 30000; PREVIA.espera = 15 * 60000;
        localStorage.setItem("compasso.previaModo", String(Date.now() + 365 * 864e5));
        const falta = proximaPrevia() - Date.now();
        localStorage.setItem("compasso.previaModo", "abc");
        const lixo = proximaPrevia();
        return { falta, lixo };
      });
      assert.ok(r.falta <= 30000 + 15 * 60000 + 50 && r.falta > 30000 + 15 * 60000 - 1000, "cortada em prévia + espera, não zerada (" + r.falta + ")");
      assert.equal(r.lixo, 0);
    },
  },
  {
    nome: "prévia: com apoio vale o modo guardado, não a prévia (e nada é marcado)",
    antes: { "compasso.apoioTeste": "1" },
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        PREVIA.liberada = true;
        escolherModo("phonk");
        return { modo: modoAtual(), cfgModo: cfg.modoEdit, marca: localStorage.getItem("compasso.previaModo"), html: htmlModoEdit() };
      });
      assert.equal(r.modo, "phonk");
      assert.equal(r.cfgModo, "phonk");
      assert.equal(r.marca, null);
      assert.doesNotMatch(r.html, /Prévia|30 s/);
    },
  },
  {
    nome: "prévia: acaba pelo timeupdate com a tela apagada (som, efeitos, camada e chip da folha voltam)",
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        PREVIA.liberada = true; prepararAudio(); cfg.vel = 1;
        escolherModo("slowed"); trocarEfeitos(); abrirPersonalizar();
        await new Promise((ok) => setTimeout(ok, 300));
        const durante = { modo: APP.dataset.modo || "", assin: efeitosVivos && efeitosVivos.assin, chip: (document.querySelector("#sheet-b [data-modo-edit].on") || {}).dataset?.modoEdit };
        PV.fim = Date.now() - 1; // a hora passou, mas o relógio de 1 s ainda não rodou (tela apagada)
        el.dispatchEvent(new Event("timeupdate"));
        const fim = Date.now(), modoJa = APP.dataset.modo || "";
        await new Promise((ok) => setTimeout(ok, 400)); // os efeitos trocam depois de baixar o volume
        return { durante, depois: { modo: modoJa, vel: el.playbackRate, assin: efeitosVivos && efeitosVivos.assin, chip: (document.querySelector("#sheet-b [data-modo-edit].on") || {}).dataset?.modoEdit, aviso: document.getElementById("toast").textContent }, rapido: Date.now() - fim < 50 };
      });
      assert.equal(r.durante.modo, "slowed");
      assert.match(String(r.durante.assin), /salao/);
      assert.equal(r.durante.chip, "slowed");
      assert.equal(r.depois.modo, "");
      assert.equal(r.depois.vel, 1);
      assert.doesNotMatch(String(r.depois.assin), /salao/);
      assert.equal(r.depois.chip, "", "o chip Desligado acende com a folha aberta");
      assert.match(r.depois.aviso, /prévia acabou/);
    },
  },
  {
    nome: "prévia: com o armazenamento bloqueado a espera vale na memória",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        PREVIA.liberada = true; PREVIA.dur = 30000;
        const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "compasso.previaModo") throw new Error("cheio"); return s.call(this, k, v); };
        escolherModo("slowed"); escolherModo("");
        escolherModo("phonk"); const travado = modoAtual();
        Storage.prototype.setItem = s;
        return { travado, guardado: localStorage.getItem("compasso.previaModo") };
      });
      assert.equal(r.guardado, null);
      assert.equal(r.travado, "");
    },
  },
  {
    nome: "prévia: a espera fica fora do backup",
    rodar: async (p) => {
      const r = await p.avaliar(() => {
        PREVIA.liberada = true; PREVIA.dur = 30000;
        escolherModo("slowed");
        const b = JSON.stringify(gerarBackup());
        escolherModo("");
        return { tem: /previa/i.test(b), marca: !!localStorage.getItem("compasso.previaModo") };
      });
      assert.equal(r.marca, true);
      assert.equal(r.tem, false);
    },
  },
  {
    nome: "prévia: só o APK de teste libera (OROLON_TESTE no workflow do APK, nunca no da loja)",
    node: true,
    rodar: async () => {
      const modos = ler("js/modos.js"), www = ler("scripts/preparar-www.mjs");
      assert.equal(modos.split("liberada: false").length, 2, "a marca aparece uma vez só em js/modos.js");
      assert.match(www, /OROLON_TESTE/);
      assert.match(www, /liberada: false/);
      assert.match(ler(".github/workflows/android.yml"), /OROLON_TESTE=1 npm run www/);
      assert.doesNotMatch(ler(".github/workflows/android-loja.yml"), /OROLON_TESTE/);
    },
  },
  {
    nome: "prévia: folha e selo durante a prévia (celular)",
    hash: "tocando", largura: 360, altura: 780,
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        PREVIA.liberada = true; escolherModo("phonk"); abrirPersonalizar();
        await new Promise((ok) => setTimeout(ok, 2100)); // a contagem anda no relógio de 1 s do app
        const nota = document.getElementById("previa-nota"), selo = document.getElementById("selo-modo"), rs = selo.getBoundingClientRect();
        return { nota: nota && nota.textContent, selo: selo.textContent, visivel: !selo.hidden && rs.width > 0, cabe: rs.right <= innerWidth && rs.left >= 0 };
      });
      await p.print("128-previa-celular");
      assert.match(r.nota, /Prévia: 0:2\d restantes/, "a contagem andou: " + r.nota);
      assert.match(r.selo, /Phonk Edit · 0:2\d/);
      assert.ok(r.visivel && r.cabe, "o selo aparece inteiro");
    },
  },
  {
    nome: "prévia: folha e selo durante a prévia (PC)",
    hash: "tocando", largura: 1280, altura: 800,
    rodar: async (p) => {
      const r = await p.avaliar(async () => {
        PREVIA.liberada = true; escolherModo("phonk"); abrirPersonalizar();
        await new Promise((ok) => setTimeout(ok, 2100)); // a contagem anda no relógio de 1 s do app
        const nota = document.getElementById("previa-nota"), selo = document.getElementById("selo-modo"), rs = selo.getBoundingClientRect();
        return { nota: nota && nota.textContent, selo: selo.textContent, visivel: !selo.hidden && rs.width > 0, cabe: rs.right <= innerWidth && rs.left >= 0 };
      });
      await p.print("128-previa-pc");
      assert.match(r.nota, /Prévia: 0:2\d restantes/, "a contagem andou: " + r.nota);
      assert.match(r.selo, /Phonk Edit · 0:2\d/);
      assert.ok(r.visivel && r.cabe, "o selo aparece inteiro");
    },
  },
];
