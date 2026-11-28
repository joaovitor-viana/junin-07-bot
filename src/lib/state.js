// Estado persistente: global, usuários e grupos.
import { store } from "./db.js";
import { OWNER_NUMBER } from "../config.js";

const g = store("global", {
  owners: [], vip: [], blocked: [], blockedCmds: [], gblacklist: [], bannedGroups: [],
  vipCmds: [], goldCmds: {}, botName: "", ownerName: "", ownerNumber: "",
  botOff: false, autoread: false, anticall: false, antipv: 0, maxChars: 0, rentalGlobal: false,
  afk: null, takeDefault: null,
});
export const G = g.data;
export const saveG = g.save;

const u = store("users", { users: {} });
export const U = u.data.users;
export const saveU = u.save;
export function user(id) {
  const k = String(id).split("@")[0].split(":")[0];
  return (U[k] ||= { nick: "", gold: 0, pontos: 0, items: {}, afk: null, take: null, last: {}, msgs: 0, firstDay: "" });
}

const gr = store("groups", { groups: {} });
export const GR = gr.data.groups;
export const saveGR = gr.save;
export function group(gid) {
  return (GR[gid] ||= {
    anti: {}, advs: {}, mutes: [], counts: {}, notes: [], badwords: [], blacklist: [], whitelist: [],
    welcome: { on: false, text: "", leaveOn: false, leaveText: "", img: "", leaveImg: "" },
    rules: "", openAt: "", closeAt: "", admOnlyCmds: [], blockedCmds: [], cooldown: 0,
    parceria: {}, autoresp: {}, leaders: [], banned: false, rental: null, captions: {}, stickerCmds: {},
  });
}

export const ownerNumber = () => G.ownerNumber || OWNER_NUMBER || "";
// Números do Brasil chegam com ou sem o 9 depois do DDD (5548999... ou 554899...).
// Compara pela forma "sem o 9" para os dois formatos baterem.
const brKey = (n) => {
  n = String(n ?? "").split("@")[0].split(":")[0].replace(/\D/g, "");
  return n.length === 13 && n.startsWith("55") && n[4] === "9" ? n.slice(0, 4) + n.slice(5) : n;
};
const inList = (list, n) => list.some((x) => brKey(x) === n);
export const isOwnerNum = (n) => {
  n = brKey(n);
  return !!n && (n === brKey(ownerNumber()) || inList(G.owners, n));
};
export const isVip = (n) => { n = brKey(n); return !!n && inList(G.vip, n); };
