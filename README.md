# JUNIN-07👑 — Bot de WhatsApp (@innovatorssoft/baileys)

Requisitos: Node 20+ e ffmpeg (com libwebp e libopus).

```
npm install
npm run selftest   # testa ffmpeg + geração da figurinha com áudio (sem WhatsApp)
npm start
```

Na 1ª execução digite o número do bot e use o código de pareamento em
WhatsApp > Aparelhos conectados > Conectar com número de telefone.

## Logs
- Terminal e arquivo `logs/bot.log` (rotaciona em 5 MB).
- `LOG_LEVEL=debug npm start` mostra tudo (inclusive cada mensagem recebida).
- `BAILEYS_LOG_LEVEL=info npm start` liga os logs internos da lib.

## Figurinha com áudio (`/sf`, `/soundsticker`, `/stickeraudio`)
Usa o mesmo método nativo do FigAudio v5: o bot ensina o protobuf da Baileys a gravar
`audioStickerMessage` (campo 134) e `audioMessage` dentro da figurinha (campo 26), envia por
`relayMessage` e guarda a mensagem para reenvio (evita ficar em "Aguardando mensagem").

`SOUND_STICKER_MODE`:
- `auto` (padrão): tenta o nativo e, se falhar, envia figurinha + áudio separados.
- `native`: só nativo (dá erro se falhar).
- `fallback`: sempre figurinha + áudio separados.

O som só toca na figurinha para quem tem WhatsApp com o recurso (liberado em beta).

## Velocidade
- Figurinha (WebP) e áudio (Opus) são convertidos ao mesmo tempo.
- Sem ffprobe/ffmpeg extra: se o vídeo não tem áudio, o ffmpeg avisa e cancela a figurinha.
- Encoder mais rápido (compression_level 1) com 4 perfis de qualidade e salto de etapas.
- Upload da figurinha e do áudio em paralelo; avisos ("⏳", reação) não bloqueiam.
- Mensagens com mais de 2 min (backlog de reconexão) são ignoradas.
O log mostra o tempo de cada etapa e o total (`concluído em X s`).

Outras variáveis: BOT_PREFIX, BOT_NAME, OWNER_NUMBER, PHONE_NUMBER.

Novo comando = novo arquivo em `src/commands/<pasta>/` exportando
`{ name, description, commands: [...], usage, handle }`.

---
## Comandos do JUNIN-07👑
~540 comandos organizados em menus: `menu`, `menubaixar`, `menufig`, `menulogos`,
`menugame`, `menuanime`, `menuadm`, `menurpg`, `menuvip`, `menudono`. Lista completa: **COMANDOS.md**.

**Primeiro uso:** defina o dono com `OWNER_NUMBER=55DDDNUMERO npm start` (ou `/numero_dono 55...`).

**Opcional (só ativa o que usa):**
- `yt-dlp` (`pkg install yt-dlp`) → play, ytmp3/4, tiktok, instagram, facebook...
- `imagemagick` (`pkg install imagemagick`) → togif / toimg de figurinha animada
- `GEMINI_API_KEY` ou `/setgemini CHAVE` → gemini, gpt, simi, totext
- `ACRCLOUD_HOST/KEY/SECRET` → shazam • `TENOR_API_KEY` → emoji • `FONT_PATH` → fonte dos logos

Dados salvos em `assets/db/*.json`. Créditos de licença em `NOTICE.md`.

## Menu com botões
`/menu` abre o menu principal com botão **📂 ABRIR MENUS** (lista) + atalhos. Cada submenu (`menufig`, `menuadm`...)
mostra os comandos em páginas de 24 e tem botão **⚡ EXECUTAR**, **➡️ Próxima**, **⬅️ Anterior** e **🏠 Menu principal**.
Se os botões não aparecerem no seu WhatsApp: dono usa `/testbotoes`, vê qual modo apareceu e ativa com
`/botoes native` | `/botoes hl` | `/botoes legacy` | `/botoes off` (texto puro). `/menucompleto` mostra a lista inteira em texto.

## Diagnóstico
Dono: `/diagnostico` testa ffmpeg, fonte, yt-dlp, imagemagick, chaves e ~20 serviços da internet e diz quais comandos
estão afetados. Para YouTube com bloqueio anti-bot: `YT_COOKIES=/caminho/cookies.txt npm start`.

## Hospedar no Render (grátis)
1. Suba **o conteúdo desta pasta** num repositório (privado) do GitHub.
2. Render → New → Blueprint → escolha o repo (usa `render.yaml` + `Dockerfile`).
   Preencha `PHONE_NUMBER` (número do bot) e `OWNER_NUMBER` (seu número).
3. Abra a URL do serviço (`https://junin-07-xxxx.onrender.com`): o código de pareamento aparece na página.
4. Para não dormir: no cron-job.org crie um job a cada 10 min para `https://SUA-URL/health`.

O plano grátis apaga o disco quando o serviço reinicia/faz deploy: aí é só abrir a URL e parear de novo.
Dados em `assets/db` (configs dos grupos, RPG, VIP...) também voltam ao zero nesses momentos.
