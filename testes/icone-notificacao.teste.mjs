// 1.28.1: o ícone pequeno da notificação de mídia (barra de cima e cartão de mídia) é o logo do Orolon, não o alto-falante
// genérico do plugin @capgo/capacitor-media-session (pedido de um testador, 05/12/2026).
// O plugin usa R.drawable.ic_baseline_volume_up_24; um desenho com o mesmo nome no app vale no lugar do dele.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, cpSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const NOME = "ic_baseline_volume_up_24";
const SERVICO = "node_modules/@capgo/capacitor-media-session/android/src/main/java/com/capgo/mediasession/MediaSessionService.java";

function preparar(servico) { // roda o preparo do plugin num projeto Android mínimo; devolve o desenho gerado (ou o erro)
  const dir = mkdtempSync(join(tmpdir(), "orolon-icone-")), pasta = join(dir, "android/app/src/main/java/com/joah/orolon");
  try {
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, "MainActivity.java"), "package com.joah.orolon;\n\npublic class MainActivity {}\n");
    writeFileSync(join(dir, "android/app/src/main/AndroidManifest.xml"), "<manifest>\n    <application>\n    </application>\n</manifest>\n");
    cpSync(join(RAIZ, "android-plugin"), join(dir, "android-plugin"), { recursive: true });
    if (servico != null) { mkdirSync(join(dir, SERVICO, ".."), { recursive: true }); writeFileSync(join(dir, SERVICO), servico); }
    try { execFileSync(process.execPath, [join(RAIZ, "scripts/musicas-android.mjs")], { cwd: dir, stdio: "pipe" }); }
    catch (e) { return { erro: String(e.stderr || e.message) }; }
    const arq = join(dir, "android/app/src/main/res/drawable", NOME + ".xml");
    return { xml: existsSync(arq) ? readFileSync(arq, "utf8") : null };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export default [
  {
    nome: "notificação: o preparo do Android põe o logo do Orolon no lugar do alto-falante do plugin",
    node: true,
    rodar: async () => {
      const { xml, erro } = preparar(null);
      assert.equal(erro, undefined, erro);
      assert.ok(xml, "o desenho " + NOME + ".xml foi criado em res/drawable do app");
      assert.match(xml, /<vector[\s\S]*android:viewportWidth="100"/, "é um desenho vetorial do logo (mesma grade 100×100 do orolon.svg)");
      assert.match(xml, /android:width="24dp"[\s\S]*android:height="24dp"/, "tamanho de ícone de barra de status");
      assert.match(xml, /A30 30 0 1 1 20\.3 45\.3|a30,30/i, "o anel do O (o mesmo arco do orolon.svg)");
      assert.ok(!/#(?!FFFFFFFF|FFFFFF\b)[0-9A-F]{6,8}/i.test(xml.replace(/#FFFFFF(FF)?/gi, "")), "só branco: o Android pinta o ícone da barra pela transparência");
    },
  },
  {
    nome: "notificação: se o plugin mudar o nome do ícone, o preparo falha em vez de voltar ao alto-falante calado",
    node: true,
    rodar: async () => {
      const certo = preparar(`.setSmallIcon(R.drawable.${NOME})`);
      assert.equal(certo.erro, undefined, certo.erro);
      assert.ok(certo.xml);
      const outro = preparar(`.setSmallIcon(R.drawable.ic_outro_nome)`);
      assert.ok(outro.erro && outro.erro.includes(NOME), "avisa que o plugin não usa mais " + NOME);
    },
  },
];
