import { PREFIX } from "./config.js";
import { findCommand } from "./commands.js";
import { createLogger } from "./utils/logger.js";
import { getText, unwrap } from "./utils/message.js";
import { runHooks } from "./lib/hooks.js";

const log = createLogger("loader");

export async function onMessagesUpsert(sock, { messages, type }) {
  if (type !== "notify") return;
  for (const info of messages) {
    try {
      await handleMessage(sock, info);
    } catch (error) {
      log.error("erro ao processar mensagem:", error);
    }
  }
}

async function handleMessage(sock, info) {
  if (!info.message || info.key.remoteJid === "status@broadcast") return;

  const ts = Number(info.messageTimestamp?.low ?? info.messageTimestamp) || 0;
  if (ts && Date.now() / 1000 - ts > 120) return; // ignora backlog antigo (reconexão)

  const content = unwrap(info.message);
  const text = getText(content).trim();
  log.debug(`msg de ${info.key.participant || info.key.remoteJid}: ${text.slice(0, 60) || "(mídia)"}`);
  // ganchos extras (contador, antis, AFK, jogos...). Falha aqui nunca derruba os comandos.
  try {
    if (await runHooks(sock, info, { text, content })) return;
  } catch (e) {
    log.warn("gancho falhou:", e.message);
  }
  if (!text.startsWith(PREFIX)) return;

  const [rawCommand, ...args] = text.slice(PREFIX.length).trim().split(/\s+/);
  const command = findCommand(rawCommand || "");
  if (!command) {
    log.debug(`comando desconhecido: ${rawCommand}`);
    return;
  }

  const from = info.key.remoteJid;
  const sender = info.key.participant || from;
  const reply = (message) => sock.sendMessage(from, { text: message }, { quoted: info });
  const react = (emoji) => sock.sendMessage(from, { react: { text: emoji, key: info.key } }).catch((e) => log.warn("falha ao reagir:", e.message));

  log.info(`comando "${rawCommand}" de ${sender} em ${from.endsWith("@g.us") ? "grupo" : "privado"}`);
  const t0 = Date.now();
  try {
    await command.handle({
      sock,
      info,
      from,
      sender,
      args,
      command: rawCommand.toLowerCase(),
      prefix: PREFIX,
      pushname: info.pushName || "Usuário",
      isGroup: from.endsWith("@g.us"),
      reply,
      react,
    });
    log.info(`comando "${rawCommand}" finalizado em ${Date.now() - t0}ms`);
  } catch (error) {
    log.error(`comando "${rawCommand}" quebrou:`, error);
    await reply("❌ Ocorreu um erro interno. Tente novamente.").catch(() => {});
  }
}
