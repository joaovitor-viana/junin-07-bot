import { bundle } from "../../lib/ctx.js";
import { mainMenu } from "../../lib/menus.js";
import { sendSubMenu } from "../../lib/menusend.js";
import { isOwnerNum, isVip } from "../../lib/state.js";

const sub = (name) => async (c) => sendSubMenu(c, name, c.args[0]);
export default bundle("menus", {
  menubaixar: sub("menubaixar"), menufig: sub("menufig"), menufigurinha: sub("menufig"), menulogos: sub("menulogos"),
  menugame: sub("menugame"), menubrincadeiras: sub("menugame"), menuanime: sub("menuanime"), menuadm: sub("menuadm"),
  menudono: { owner: true, run: sub("menudono") }, menuvip: sub("menuvip"), menurpg: sub("menurpg"),
  menuinfo: sub("menuinfo"), menupesquisas: sub("menupesquisas"), menuvideos: sub("menuvideos"), menuaudios: sub("menuaudios"), menumembros: sub("menumembros"),
  menucompleto: async (c) => c.say(mainMenu({ prefix: c.prefix, sender: c.sender, pushname: c.pushname, vip: isVip(c.sender) || isOwnerNum(c.sender), compact: false }), [c.sender]),
});
