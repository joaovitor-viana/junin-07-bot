export default {
  name: "ping",
  description: "Mostra se o bot está online.",
  commands: ["ping"],
  usage: "ping",
  handle: async ({ reply, info }) => {
    const latency = Date.now() - Number(info.messageTimestamp) * 1000;
    await reply(`🏓 Pong! ~${Math.max(latency, 0)}ms`);
  },
};
