import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "commands");
const registry = new Map(); // alias -> comando
const unique = new Set();

function walk(folder) {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(folder, e.name);
    return e.isDirectory() ? walk(full) : e.name.endsWith(".js") ? [full] : [];
  });
}

export async function loadCommands() {
  for (const file of walk(dir)) {
    const { default: command } = await import(pathToFileURL(file).href);
    if (!command?.commands?.length || typeof command.handle !== "function") continue;
    unique.add(command);
    for (const alias of command.commands) registry.set(alias.toLowerCase(), command);
  }
  console.log(`[commands] ${unique.size} comandos carregados`);
}

export const findCommand = (name) => registry.get(name.toLowerCase());
export const listCommands = () => [...unique];
