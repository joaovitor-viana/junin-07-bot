export const rnd = (n) => Math.floor(Math.random() * n);
export const pick = (a) => a[rnd(a.length)];
export const pct = () => rnd(101);
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const num = (jid) => String(jid || "").split("@")[0].split(":")[0];
export const strip = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const fmtNum = (n) => Number(n).toLocaleString("pt-BR");
export const dayKey = (d = new Date()) => new Date(d.getTime() - 3 * 3600e3).toISOString().slice(0, 10); // dia em Brasília
export const hhmm = (d = new Date()) => new Date(d.getTime() - 3 * 3600e3).toISOString().slice(11, 16);
export const greet = () => { const h = +hhmm().slice(0, 2); return h < 5 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; };
export function dur(ms) {
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return `${d ? d + "d " : ""}${h ? h + "h " : ""}${m}m ${s % 60}s`;
}
export function parseDuration(str) { // "30m", "2h", "7d", "10" (=dias)
  const m = String(str || "").trim().match(/^(\d+)\s*(s|m|h|d)?$/i);
  if (!m) return 0;
  const n = +m[1], u = (m[2] || "d").toLowerCase();
  return n * { s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[u];
}
export const onOff = (arg, cur) => {
  const a = strip(arg || "");
  if (["1", "on", "ligar", "ativar", "sim", "s"].includes(a)) return true;
  if (["0", "off", "desligar", "desativar", "nao", "n"].includes(a)) return false;
  return !cur;
};
/** Calculadora segura (sem eval): + - * / ^ % e parênteses. */
export function calc(expr) {
  const s = String(expr).replace(/,/g, ".").replace(/x/gi, "*").replace(/\s+/g, "");
  if (!/^[0-9+\-*/^%().]+$/.test(s)) throw new Error("expressão inválida");
  let i = 0;
  const peek = () => s[i];
  const num_ = () => {
    if (peek() === "(") { i++; const v = add(); if (peek() !== ")") throw new Error("parênteses"); i++; return v; }
    if (peek() === "-") { i++; return -pow(); }
    if (peek() === "+") { i++; return pow(); }
    const m = s.slice(i).match(/^\d*\.?\d+/);
    if (!m) throw new Error("número esperado");
    i += m[0].length; return parseFloat(m[0]);
  };
  const pow = () => { let v = num_(); if (peek() === "^") { i++; v = Math.pow(v, pow()); } return v; };
  const mul = () => { let v = pow(); while ("*/%".includes(peek() ?? "#")) { const o = s[i++]; const r = pow(); v = o === "*" ? v * r : o === "/" ? v / r : v % r; } return v; };
  const add = () => { let v = mul(); while ("+-".includes(peek() ?? "#")) { const o = s[i++]; const r = mul(); v = o === "+" ? v + r : v - r; } return v; };
  const v = add();
  if (i < s.length) throw new Error("expressão inválida");
  return v;
}
