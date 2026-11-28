import { randomBytes } from "node:crypto";
import { SOUND_STICKER_MODE } from "../config.js";
import * as baileys from "../baileys.js";
import { createLogger } from "./logger.js";

const log = createLogger("soundsticker");

// ---------------------------------------------------------------------------------------------
// Formato nativo (método validado no FigAudio v5): a Baileys ainda não sabe gravar
//   Message.audioStickerMessage        → campo 134 (tag 1074), tipo FutureProofMessage
//   StickerMessage.audioMessage        → campo 26  (tag 210),  tipo AudioMessage
// então ensinamos o encoder do protobuf a gravar esses dois campos.
// ---------------------------------------------------------------------------------------------
const PATCH_FLAG = Symbol.for("bot.audioSticker.encoder");

export function nativeTypesAvailable(proto) {
  const M = proto?.Message;
  return (
    typeof M?.encode === "function" &&
    typeof M.FutureProofMessage?.encode === "function" &&
    typeof M.StickerMessage?.encode === "function" &&
    typeof M.AudioMessage?.encode === "function"
  );
}

export function applyProtoPatch(proto) {
  if (!nativeTypesAvailable(proto)) {
    throw new Error("a versão da baileys não possui os tipos de protobuf necessários.");
  }
  const Msg = proto.Message;
  if (Msg[PATCH_FLAG]) return false;

  const fields = [
    [Msg, "audioStickerMessage", 1074, Msg.FutureProofMessage],
    [Msg.StickerMessage, "audioMessage", 210, Msg.AudioMessage],
  ];
  for (const [type, field, tag, schema] of fields) {
    const original = type.encode;
    type.encode = function (message, writer) {
      const result = original.call(this, message, writer);
      if (message?.[field]) return schema.encode(message[field], result.uint32(tag).fork()).ldelim();
      return result;
    };
  }
  Object.defineProperty(Msg, PATCH_FLAG, { value: true });
  return true;
}

/** Aplica o patch uma vez no início. Retorna true se o modo nativo ficou disponível. */
export function initNativeSoundSticker(deps = baileys) {
  if (SOUND_STICKER_MODE === "fallback") return false;
  try {
    const applied = applyProtoPatch(deps.proto);
    if (applied) log.info("patch do protobuf aplicado (audioStickerMessage 134 / audioMessage 26)");
    return true;
  } catch (error) {
    log.warn(`formato nativo indisponível: ${error.message}`);
    return false;
  }
}

// Guarda o que foi enviado para a Baileys reenviar quando o WhatsApp pedir (retry).
// Sem isso o destinatário pode ficar preso em "Aguardando mensagem".
const sentCache = new Map();
export const getSentMessage = (id) => sentCache.get(id);
function remember(id, content) {
  sentCache.set(id, content);
  if (sentCache.size > 500) sentCache.delete(sentCache.keys().next().value);
}

async function sendNative(sock, jid, stickerBuffer, audioBuffer, { seconds }, deps) {
  const upload = { upload: sock.waUploadToServer };

  // sobe figurinha e áudio ao mesmo tempo
  const [stickerPrep, audioPrep] = await Promise.all([
    deps.prepareWAMessageMedia({ sticker: stickerBuffer, mimetype: "image/webp", isAnimated: true }, upload),
    deps.prepareWAMessageMedia(
      { audio: audioBuffer, mimetype: "audio/ogg; codecs=opus", ptt: false, seconds: Math.max(1, Math.ceil(seconds || 1)) },
      upload
    ),
  ]);
  const stickerMessage = stickerPrep?.stickerMessage;
  const audioMessage = audioPrep?.audioMessage;
  if (!stickerMessage || !audioMessage) throw new Error("upload de mídia não devolveu sticker/áudio");
  stickerMessage.width = 512;
  stickerMessage.height = 512;
  stickerMessage.isAnimated = true;

  const media = deps.proto.Message.fromObject({ stickerMessage });
  media.stickerMessage.audioMessage = audioMessage;

  const id = deps.generateMessageIDV2
    ? deps.generateMessageIDV2(sock.user?.id)
    : deps.generateMessageID();

  const content = {
    proto: media,
    audioStickerMessage: { message: media },
    messageContextInfo: { messageSecret: randomBytes(32) },
  };
  remember(id, content);
  await sock.relayMessage(jid, content, { messageId: id });
  return id;
}

async function sendFallback(sock, jid, stickerBuffer, audioBuffer, { quote, seconds }) {
  const sent = await sock.sendMessage(jid, { sticker: stickerBuffer, isAnimated: true }, { quoted: quote });
  await sock.sendMessage(
    jid,
    { audio: audioBuffer, mimetype: "audio/ogg; codecs=opus", ptt: true, seconds: Math.max(1, Math.ceil(seconds || 1)) },
    { quoted: sent || quote }
  );
}

/** Envia a figurinha com áudio. Retorna "native" ou "fallback" (o modo realmente usado). */
export async function sendSoundSticker(sock, jid, stickerBuffer, audioBuffer, opts = {}, deps = baileys) {
  if (SOUND_STICKER_MODE !== "fallback") {
    try {
      applyProtoPatch(deps.proto); // idempotente
      const id = await sendNative(sock, jid, stickerBuffer, audioBuffer, opts, deps);
      log.info(`figurinha sonora NATIVA enviada (id ${id})`);
      return "native";
    } catch (error) {
      log.error("envio nativo falhou:", error);
      if (SOUND_STICKER_MODE === "native") throw error;
      log.warn("caindo para o modo fallback (figurinha + áudio)");
    }
  }
  await sendFallback(sock, jid, stickerBuffer, audioBuffer, opts);
  log.info("figurinha + áudio enviados (modo fallback)");
  return "fallback";
}
