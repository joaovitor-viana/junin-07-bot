const WRAPPERS = [
  "ephemeralMessage",
  "viewOnceMessage",
  "viewOnceMessageV2",
  "viewOnceMessageV2Extension",
  "documentWithCaptionMessage",
  "editedMessage",
];

/** Remove wrappers (efêmera, visualização única, editada...) até chegar no conteúdo real. */
export function unwrap(message) {
  let current = message;
  for (let i = 0; i < 6; i++) {
    const inner = WRAPPERS.map((w) => current?.[w]?.message).find(Boolean);
    if (!inner) break;
    current = inner;
  }
  return current;
}

export function getText(content) {
  return (
    content?.conversation ||
    content?.extendedTextMessage?.text ||
    content?.imageMessage?.caption ||
    content?.videoMessage?.caption ||
    ""
  );
}

/** contextInfo existe dentro do tipo da mensagem (texto, vídeo, imagem...). */
export function getContextInfo(content) {
  if (!content) return undefined;
  for (const value of Object.values(content)) {
    if (value && typeof value === "object" && value.contextInfo) return value.contextInfo;
  }
  return undefined;
}

/** Vídeo enviado junto do comando (legenda) ou citado, incluindo visualização única. */
export function getVideoSource(info) {
  const content = unwrap(info.message);
  const quoted = unwrap(getContextInfo(content)?.quotedMessage);
  return content?.videoMessage || quoted?.videoMessage || null;
}
