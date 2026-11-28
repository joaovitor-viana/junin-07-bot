import fs from "node:fs";
import path from "node:path";
import { LOG_DIR, LOG_LEVEL } from "../config.js";

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const COLORS = { debug: "\x1b[90m", info: "\x1b[36m", warn: "\x1b[33m", error: "\x1b[31m" };
const RESET = "\x1b[0m";
const MAX_LOG_BYTES = 5 * 1024 * 1024;

let stream = null;
function getStream() {
  if (stream) return stream;
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const file = path.join(LOG_DIR, "bot.log");
    if (fs.existsSync(file) && fs.statSync(file).size > MAX_LOG_BYTES) {
      fs.renameSync(file, path.join(LOG_DIR, "bot.old.log"));
    }
    stream = fs.createWriteStream(file, { flags: "a" });
    stream.on("error", () => (stream = null));
  } catch {
    stream = null;
  }
  return stream;
}

function fmt(arg) {
  if (arg instanceof Error) return arg.stack || `${arg.name}: ${arg.message}`;
  if (typeof arg === "string") return arg;
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
}

export function createLogger(scope) {
  const min = LEVELS[LOG_LEVEL] ?? LEVELS.info;
  const log = (level, args) => {
    if (LEVELS[level] < min) return;
    const ts = new Date().toISOString().replace("T", " ").slice(0, 19);
    const text = args.map(fmt).join(" ");
    const line = `${ts} [${level.toUpperCase()}] [${scope}] ${text}`;
    (level === "error" ? console.error : console.log)(`${COLORS[level]}${line}${RESET}`);
    getStream()?.write(line + "\n");
  };
  return {
    debug: (...a) => log("debug", a),
    info: (...a) => log("info", a),
    warn: (...a) => log("warn", a),
    error: (...a) => log("error", a),
  };
}
