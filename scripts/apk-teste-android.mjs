// Só para o APK de teste (workflow "App Android"): vira outro app, com.joah.orolon.teste, chamado "Orolon Teste".
// Assim ele instala ao lado da versão da Google Play, sem desinstalar nada. Os dados dos dois ficam separados;
// para levar a biblioteca e os ajustes, salvar o backup num e restaurar no outro.
// O envio da loja (android-loja.yml) não roda este script.
import { readFileSync, writeFileSync } from "node:fs";

const NOME = "Orolon Teste";
const gradle = "android/app/build.gradle";
let g = readFileSync(gradle, "utf8");
if (!g.includes('applicationIdSuffix ".teste"')) {
  g = g.replace(/buildTypes\s*\{/, (m) => m + `\n        debug {\n            applicationIdSuffix ".teste"\n        }`);
  if (!g.includes('applicationIdSuffix ".teste"')) { console.error("::error title=APK de teste::buildTypes não encontrado no build.gradle"); process.exit(1); }
  writeFileSync(gradle, g);
}

const strings = "android/app/src/main/res/values/strings.xml";
let s = readFileSync(strings, "utf8");
for (const chave of ["app_name", "title_activity_main"]) s = s.replace(new RegExp(`(<string name="${chave}">)[^<]*(</string>)`), `$1${NOME}$2`);
if (!s.includes(`<string name="app_name">${NOME}</string>`)) { console.error("::error title=APK de teste::app_name não encontrado no strings.xml"); process.exit(1); }
writeFileSync(strings, s);
console.log(g.match(/buildTypes[\s\S]*?\n    \}/)?.[0] || g);
console.log(s);
