/** Limita quantas tarefas pesadas (ex.: ffmpeg) rodam ao mesmo tempo. */
export function createLimiter(max) {
  let active = 0;
  const queue = [];
  const next = () => {
    if (active >= max || !queue.length) return;
    active++;
    const { task, resolve, reject } = queue.shift();
    task()
      .then(resolve, reject)
      .finally(() => {
        active--;
        next();
      });
  };
  return {
    run: (task) => new Promise((resolve, reject) => { queue.push({ task, resolve, reject }); next(); }),
    get pending() { return queue.length; },
    get active() { return active; },
  };
}
