# Orolon no Android

O app Android é o mesmo site, empacotado com o [Capacitor](https://capacitorjs.com). Tudo é montado no GitHub Actions; nada precisa ser instalado no PC.

## APK de teste (automático)

Cada envio que mexe no app (na `main` ou em qualquer branch) gera um APK de teste, publicado em **Releases → Android (teste)**. A página diz de qual branch ele veio; o último envio substitui o anterior.
Ele é assinado com a chave fixa de `android-teste/`, então cada versão nova instala por cima da anterior.
Desde a 1.28 ele é outro app: pacote `com.joah.orolon.teste`, nome **"Orolon Teste"** (`scripts/apk-teste-android.mjs`, só no envio de teste). Instala ao lado da versão da Play.

## Versão da Google Play (.aab)

O arquivo da loja é assinado com a **chave de envio**, que nunca entra no repositório.

1. Cadastre os segredos uma vez: **Settings → Secrets and variables → Actions → New repository secret**
   - `OROLON_CHAVE_BASE64`: o conteúdo de `orolon-envio.base64.txt`
   - `OROLON_CHAVE_SENHA`: a senha da chave
   - `OROLON_CHAVE_ALIAS`: `orolon`
2. Na aba **Actions**, abra **App Android (loja)** e clique em **Run workflow**.
3. No fim da execução, baixe o `.aab` em **Artifacts** e envie no Play Console.

O `versionCode` sai da versão do app (1.16.0 → 116000), então sempre cresce. Para mandar uma atualização à loja, suba a versão em `js/app.js` antes.

Na primeira publicação, deixe ativado o **Play App Signing** (o padrão): o Google guarda a chave final do app, e a chave de envio pode ser trocada pelo suporte se um dia se perder.

## Permissões

`scripts/permissoes-android.mjs` acrescenta as permissões de reprodução em segundo plano (serviço de mídia, notificação e manter o aparelho acordado). Sem a de serviço de mídia, o Android 14+ fecha o app ao tocar.

O mesmo script **tira a permissão de internet** (`INTERNET`), que o Capacitor põe de fábrica: o Orolon não acessa a rede, e as telas do app são servidas de dentro do aparelho. Os dois workflows conferem o manifesto final e falham se ela voltar. O pacote da loja é montado com `OROLON_LOJA=1`, que troca o aviso de versões novas (Ajustes › Sobre) para "chegam pela Google Play".

`scripts/musicas-android.mjs` liga o plugin `android-plugin/MusicasPlugin.java` (lê a biblioteca de mídia do Android para "Procurar músicas no aparelho") e acrescenta a permissão de ler músicas: `READ_MEDIA_AUDIO` no Android 13+ e `READ_EXTERNAL_STORAGE` até o 12. Essa permissão é aceita pela Google Play para players de música; na ficha da loja, declare que o app lê arquivos de áudio do aparelho para tocá-los, sem enviar nada.

## Fone e notificação (1.20)

O mesmo plugin avisa o app quando um fone entra ou sai (com fio, Bluetooth ou USB) e quando a pessoa toca na notificação de mídia. Isso usa o aviso de aparelhos de som do Android (`registerAudioDeviceCallback`), que **não pede permissão nova**. Para pausar ao tirar o fone, ele ouve o aviso "o som vai sair pelo alto-falante" (`ACTION_AUDIO_BECOMING_NOISY`), que chega antes da troca. O plugin também mantém a tela ligada no modo carro e na tela cheia (`FLAG_KEEP_SCREEN_ON`). Por isso, "Tocar ao conectar o fone" só funciona com o Orolon aberto ou em segundo plano.

## Backup (1.21)

- **Enviar backup:** o plugin grava o arquivo na pasta temporária do app e abre o compartilhamento do Android pelo `FileProvider` que o Capacitor já traz. Quem envia é o app escolhido pela pessoa; o Orolon continua sem acessar a internet.
- **Backup automático:** a pessoa escolhe uma pasta no seletor do Android, que libera só aquela pasta (sem permissão de armazenamento). O app grava uma cópia por dia (`orolon-backup-AAAA-MM-DD-xxxx.json`, em que `xxxx` é a marca do aparelho) e mantém as 5 mais novas **daquele aparelho**; cópias de outro aparelho nunca são apagadas nem trocadas. No celular novo, ao escolher a mesma pasta, o app mostra as cópias que já existem e pergunta se é para restaurar uma delas antes de gravar qualquer coisa.

## Barras do sistema (1.26.5 a 1.26.7)

O app ocupa a tela de ponta a ponta, como a Google pede para o Android 15+ (SDK 35+):

- `capacitor.config.json` usa `SystemBars.insetsHandling: "native"`, e a `MainActivity` (escrita por `scripts/musicas-android.mjs`) chama `EdgeToEdge.enable(this)` **depois** do `super.onCreate`. Antes dele, a janela ainda tem o tema da tela de abertura e a imagem dela vira uma faixa no topo (defeito da 1.26.5, visto num Poco X7).
- A cor dos ícones da barra de status segue o tema do app (`SystemBars.setStyle` a cada troca de tema).
- Com o WebView do sistema abaixo da versão 140, a página não passa por trás das barras: o Capacitor afasta a tela delas, e o espaço que sobra mostra o fundo da janela, que o `setStyle` repinta de cinza. Por isso o app pinta esse fundo com a cor do tema (`corDaJanela` no plugin) depois de cada `setStyle` e de cada giro da tela (1.26.7, visto num Galaxy M52 com Android 13).

## APK de teste e versão da Play

Desde a 1.28 são dois apps separados (`com.joah.orolon.teste` e `com.joah.orolon`): os dois ficam instalados juntos, cada um com os seus dados. Para levar a biblioteca e os ajustes de um para o outro, salve o backup num e restaure no outro. Na mesma pasta de backup, cada um grava com a sua marca e não apaga as cópias do outro.
Quem tem um APK de teste anterior à 1.28 (pacote `com.joah.orolon`, chave de teste) fica com ele como estava; o novo aparece como um app a mais. Depois de passar os dados, o antigo pode ser desinstalado.

## Política de privacidade

[`privacidade.html`](https://kirarahoshi.github.io/compasso-player/privacidade.html), em português e inglês.
