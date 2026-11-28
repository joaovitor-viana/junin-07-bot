import fs from "node:fs";
import readline from "node:readline/promises";
import pino from "pino";
import { AUTH_DIR, PHONE_NUMBER } from "./config.js";
import {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeWASocket,
  useMultiFileAuthState,
} from "./baileys.js";
import { onMessagesUpsert } from "./loader.js";
import { createLogger } from "./utils/logger.js";
import { getSentMessage } from "./utils/soundSticker.js";
import { botStatus } from "./lib/health.js";

const log = createLogger("connection");
const retryCache = new Map();
const msgRetryCounterCache = {
  get: (k) => retryCache.get(k),
  set: (k, v) => {
    retryCache.set(k, v);
    if (retryCache.size > 2000) retryCache.delete(retryCache.keys().next().value);
  },
  del: (k) => retryCache.delete(k),
  flushAll: () => retryCache.clear(),
};
const baileysLogger = pino({ level: process.env.BAILEYS_LOG_LEVEL || "silent" });

let reconnectAttempts = 0;
let pairingRequested = false;

async function askPhoneNumber() {
  if (PHONE_NUMBER) return PHONE_NUMBER.replace(/\D/g, "");
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Número do bot (DDI+DDD+número, só dígitos): ");
  rl.close();
  return answer.replace(/\D/g, "");
}

export async function connect() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

  let version;
  try {
    ({ version } = await fetchLatestBaileysVersion());
    log.info(`versão do WhatsApp Web: ${version.join(".")}`);
  } catch (error) {
    log.warn("não foi possível buscar a versão mais recente, usando a padrão da lib:", error.message);
  }

  const sock = makeWASocket({
    ...(version ? { version } : {}),
    auth: state,
    logger: baileysLogger,
    browser: Browsers?.ubuntu?.("Chrome") ?? ["Ubuntu", "Chrome", "22.04.4"],
    printQRInTerminal: false,
    markOnlineOnConnect: false,
    syncFullHistory: false,
    generateHighQualityLinkPreview: false,
    msgRetryCounterCache,
    maxMsgRetryCount: 5,
    getMessage: async (key) => {
      const found = getSentMessage(key.id);
      log.debug(`getMessage(${key.id}) → ${found ? "encontrada (reenviando)" : "não encontrada"}`);
      return found;
    },
  });

  sock.ev.on("creds.update", saveCreds);
  sock.ev.on("messages.upsert", (data) => onMessagesUpsert(sock, data));

  sock.ev.on("connection.update", ({ connection, lastDisconnect }) => {
    if (connection) {
      log.info(`estado da conexão: ${connection}`);
      botStatus.connection = connection;
    }

    if (connection === "open") {
      reconnectAttempts = 0;
      botStatus.pairingCode = null;
      botStatus.user = sock.user?.id ?? "?";
      log.info(`conectado como ${sock.user?.id ?? "?"}`);
      return;
    }
    if (connection !== "close") return;

    const status = lastDisconnect?.error?.output?.statusCode;
    log.warn(`conexão fechada (código ${status ?? "?"}): ${lastDisconnect?.error?.message ?? "sem detalhes"}`);

    if (status === DisconnectReason.loggedOut) {
      log.error("sessão encerrada pelo WhatsApp. Apagando assets/auth — rode de novo para parear.");
      try { fs.rmSync(AUTH_DIR, { recursive: true, force: true }); } catch {}
      process.exit(1);
    }

    // Ainda não pareado (código expirou sem ser usado): pede um código novo na reconexão.
    if (!sock.authState.creds.registered) {
      pairingRequested = false;
      botStatus.pairingCode = null;
    }

    reconnectAttempts++;
    const delay = Math.min(3000 * reconnectAttempts, 30_000);
    log.info(`reconectando em ${delay / 1000}s (tentativa ${reconnectAttempts})...`);
    setTimeout(() => connect().catch((e) => log.error("falha ao reconectar:", e)), delay);
  });

  if (!sock.authState.creds.registered && !pairingRequested) {
    pairingRequested = true;
    const number = await askPhoneNumber();
    if (!number) throw new Error("número inválido");
    await new Promise((r) => setTimeout(r, 3000));
    const code = await sock.requestPairingCode(number);
    log.info(`CÓDIGO DE PAREAMENTO: ${code}`);
    botStatus.pairingCode = code;
    botStatus.pairingAt = Date.now();
    console.log(`\n👉 Código: ${code}\nWhatsApp > Aparelhos conectados > Conectar com número de telefone\n`);
  }

  return sock;
}
