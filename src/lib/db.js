// Banco JSON simples (assets/db/*.json) com gravação atrasada e atômica.
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve("assets", "db");
const stores = new Map();

export function store(name, def = {}) {
  if (stores.has(name)) return stores.get(name);
  fs.mkdirSync(DIR, { recursive: true });
  const file = path.join(DIR, `${name}.json`);
  let data;
  try { data = JSON.parse(fs.readFileSync(file, "utf8")); } catch { data = {}; }
  for (const [k, v] of Object.entries(def)) if (!(k in data)) data[k] = structuredClone(v);
  let timer = null;
  const write = () => {
    try { fs.writeFileSync(`${file}.tmp`, JSON.stringify(data)); fs.renameSync(`${file}.tmp`, file); } catch {}
  };
  const s = {
    data,
    save() { clearTimeout(timer); timer = setTimeout(write, 600); timer.unref?.(); },
    flush() { clearTimeout(timer); write(); },
  };
  stores.set(name, s);
  return s;
}

process.on("exit", () => { for (const s of stores.values()) s.flush(); });
