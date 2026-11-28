// Servidor HTTP mínimo para hospedagens tipo Render/Koyeb.
// Só liga se a variável PORT existir (no Termux/PC não abre porta nenhuma).
// "/"       → página com estado da conexão e o código de pareamento atual
// "/health" → "ok" (use no cron-job.org / UptimeRobot para o serviço não dormir)
import http from "node:http";
import { createLogger } from "../utils/logger.js";
import { BOT_NAME } from "../config.js";

const log = createLogger("health");
const startedAt = Date.now();

export const botStatus = {
  connection: "iniciando",
  pairingCode: null,
  pairingAt: null,
  user: null,
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page() {
  const up = Math.floor((Date.now() - startedAt) / 1000);
  const upTxt = `${Math.floor(up / 3600)}h ${Math.floor((up % 3600) / 60)}min`;
  const code = botStatus.pairingCode
    ? `<p class="code">${esc(botStatus.pairingCode)}</p>
       <p>WhatsApp do bot → Aparelhos conectados → Conectar com número de telefone.<br>
       Gerado às ${esc(new Date(botStatus.pairingAt).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" }))}
       — se expirar, recarregue a página em alguns segundos que sai um novo.</p>`
    : botStatus.connection === "open"
      ? `<p>✅ Conectado como <b>${esc(botStatus.user)}</b></p>`
      : `<p>Aguardando código de pareamento…</p>`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="15">
<title>${esc(BOT_NAME)} — status</title>
<style>body{font-family:system-ui,sans-serif;max-width:480px;margin:40px auto;padding:0 16px;color:#222}
.code{font-size:2.4rem;font-weight:700;letter-spacing:.25rem;background:#eef;padding:12px;border-radius:8px;text-align:center}
small{color:#777}</style></head><body>
<h1>${esc(BOT_NAME)}</h1>
<p>Estado: <b>${esc(botStatus.connection)}</b></p>
${code}
<small>No ar há ${upTxt}. A página atualiza sozinha a cada 15 s.</small>
</body></html>`;
}

export function startHealthServer() {
  const port = Number(process.env.PORT);
  if (!port) return;
  http
    .createServer((req, res) => {
      if (req.url?.startsWith("/health")) {
        res.writeHead(200, { "content-type": "text/plain" });
        return res.end("ok");
      }
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      res.end(page());
    })
    .listen(port, "0.0.0.0", () => log.info(`servidor de status ouvindo na porta ${port}`));
}
