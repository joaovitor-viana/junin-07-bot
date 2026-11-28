const UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36";
const opt = (o = {}) => ({ ...o, headers: { "user-agent": UA, ...(o.headers || {}) }, signal: AbortSignal.timeout(o.timeout ?? 25000) });

async function ok(url, o) {
  const r = await fetch(url, opt(o));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
}
export const jget = async (url, o) => (await ok(url, o)).json();
export const tget = async (url, o) => (await ok(url, o)).text();
export const bget = async (url, o) => Buffer.from(await (await ok(url, o)).arrayBuffer());
export const jpost = async (url, body, o = {}) =>
  (await ok(url, { ...o, method: "POST", headers: { "content-type": "application/json", ...(o.headers || {}) }, body: JSON.stringify(body) })).json();

/** Envia arquivo ao catbox.moe e devolve o link público. */
export async function uploadCatbox(buffer, filename = "file.bin") {
  const form = new FormData();
  form.append("reqtype", "fileupload");
  form.append("fileToUpload", new Blob([buffer]), filename);
  const r = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: form, signal: AbortSignal.timeout(60000), headers: { "user-agent": UA } });
  const t = (await r.text()).trim();
  if (!r.ok || !t.startsWith("http")) throw new Error(`upload falhou: ${t.slice(0, 80)}`);
  return t;
}
