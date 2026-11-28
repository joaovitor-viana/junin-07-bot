// Menu principal do JUNIN-07, com botões clicáveis. Mantém os aliases de antes (menu | help | ajuda).
import { buildCtx } from "../../lib/ctx.js";
import { sendMainMenu } from "../../lib/menusend.js";

export default {
  name: "menu",
  description: "Menu principal com botões.",
  commands: ["menu", "help", "ajuda"],
  usage: "menu",
  handle: async (base) => sendMainMenu(buildCtx(base)),
};
