// Resolve os exports do fork @innovatorssoft/baileys (CJS/ESM) em um só lugar.
import * as mod from "@innovatorssoft/baileys";

const root = mod.default && typeof mod.default === "object" ? { ...mod.default, ...mod } : mod;

export const makeWASocket =
  (typeof mod.default === "function" && mod.default) ||
  root.default?.default ||
  root.makeWASocket;

export const {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  downloadContentFromMessage,
  Browsers,
  makeCacheableSignalKeyStore,
  generateWAMessageFromContent,
  prepareWAMessageMedia,
  generateMessageIDV2,
  generateMessageID,
  proto,
} = root;

if (typeof makeWASocket !== "function") {
  throw new Error("Não foi possível localizar makeWASocket em @innovatorssoft/baileys.");
}
