import { spawn } from "node:child_process";

const TIMEOUT_MS = 90_000;

export class NoAudioError extends Error {
  constructor() {
    super("O vídeo não tem áudio.");
    this.name = "NoAudioError";
  }
}

export function runFfmpeg(args, { signal } = {}) {
  return new Promise((resolve, reject) => {
    const ff = spawn("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-nostdin", ...args], {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    let done = false;
    const finish = (fn, value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      fn(value);
    };
    const onAbort = () => {
      ff.kill("SIGKILL");
      finish(reject, new Error("cancelado"));
    };
    const timer = setTimeout(() => {
      ff.kill("SIGKILL");
      finish(reject, new Error("ffmpeg demorou demais (timeout)."));
    }, TIMEOUT_MS);

    if (signal?.aborted) return onAbort();
    signal?.addEventListener("abort", onAbort, { once: true });

    ff.stderr.on("data", (d) => {
      stderr += d;
      if (stderr.length > 8000) stderr = stderr.slice(-8000);
    });
    ff.on("error", (e) =>
      finish(reject, e.code === "ENOENT" ? new Error("ffmpeg não está instalado (pkg install ffmpeg).") : e)
    );
    ff.on("close", (code) => {
      if (code === 0) return finish(resolve);
      if (/matches no streams|does not contain any stream|Stream map/i.test(stderr)) {
        return finish(reject, new NoAudioError());
      }
      finish(reject, new Error(stderr.trim().split("\n").slice(-2).join(" | ").slice(-300) || `ffmpeg exit ${code}`));
    });
  });
}

/** Confere se o ffmpeg tem os encoders necessários. Retorna { ok, missing }. */
export function checkFfmpeg() {
  return new Promise((resolve) => {
    const p = spawn("ffmpeg", ["-hide_banner", "-encoders"]);
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.on("error", () => resolve({ ok: false, missing: ["ffmpeg"] }));
    p.on("close", () => {
      const missing = ["libwebp", "libopus"].filter((e) => !out.includes(e));
      resolve({ ok: missing.length === 0, missing });
    });
  });
}
