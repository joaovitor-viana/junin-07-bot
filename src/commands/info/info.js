import { listCommands } from "../../commands.js";
import { bundle } from "../../lib/ctx.js";
import { findHint, ownerName, botName } from "../../lib/menus.js";
import { G, ownerNumber } from "../../lib/state.js";
import { dur, strip } from "../../lib/text.js";

const LANGS = "pt (português) • en (inglês) • es (espanhol) • fr (francês) • it (italiano) • de (alemão) • ja (japonês) • ko (coreano) • ru (russo) • ar (árabe) • hi (hindi) • zh-CN (chinês) • tr (turco) • la (latim)";
const started = Date.now();

const TOPICS = {
  infobv: () => "*👋 BEM-VINDO / SAÍDA*\n\n• *bemvindo* liga/desliga a mensagem de boas-vindas.\n• *bemvindo2* liga/desliga a despedida.\n• *legendabv texto* / *legendasaiu texto* personalizam as mensagens. Use *#nome#* (marca o membro), *#grupo#* e *#desc#*.\n• *fundo_bemvindo* / *fundo_saiu* (marque uma imagem) definem a imagem enviada junto.",
  infoclosegp: () => "*⏰ ABRIR/FECHAR AUTOMÁTICO*\n\n• *opengp 06:00* abre o grupo todo dia nesse horário.\n• *closegp 22:00* fecha o grupo todo dia nesse horário.\n• *time-status* mostra os horários definidos.\n• *rm_opengp* remove os dois.\n• *gp a* / *gp f* abrem/fecham na hora.\n\nO bot precisa ser *ADM* do grupo. Horário de Brasília.",
  infoadv: () => "*⚠️ ADVERTÊNCIAS*\n\n• *adverter @pessoa* dá 1 advertência.\n• *rm_adv @pessoa* tira 1.\n• *ver_adv @pessoa* / *lista_adv* mostram as advertências.\n• *limpar_adv* zera todas.\n\nCom *3/3* advertências o membro é removido. Os sistemas *advlink*, *advlinkgp* e *advflood* advertêm automaticamente.",
  info_listanegra: () => "*🚫 LISTA NEGRA*\n\n• *listanegra 55xxxxxxxxxxx* (ou marque alguém) impede esse número de entrar no grupo — se entrar, é removido.\n• *tirardalista 55xxx* remove da lista.\n• *listabranca* / *rmlistabranca* controlam números sempre permitidos (ignoram os sistemas anti).\n• Dono: *listanegrag* / *tirardalistag* valem para todos os grupos.",
  infocontador: () => "*📊 CONTADOR DE MENSAGENS*\n\nO bot conta as mensagens de cada membro no grupo (desde que foi adicionado).\n\n• *rankativo* mais ativos • *rankinativo* menos ativos\n• *atividades* resumo geral • *tabelagp* tabela do grupo • *me* seu perfil\n• Dono: *limpar_contador* / *zerar_rank*.",
  infodono: () => `*👑 DONO*\n\n• Nome: ${ownerName()}\n• Contato: ${ownerNumber() ? "wa.me/" + ownerNumber() : "(não definido — dono use *numero_dono*)"}`,
};

export default bundle("info", {
  infobv: async (c) => c.say(TOPICS.infobv()),
  infoclosegp: async (c) => c.say(TOPICS.infoclosegp()),
  infoadv: async (c) => c.say(TOPICS.infoadv()),
  info_adverter: async (c) => c.say(TOPICS.infoadv()),
  info_listanegra: async (c) => c.say(TOPICS.info_listanegra()),
  infocontador: async (c) => c.say(TOPICS.infocontador()),
  infodono: async (c) => c.say(TOPICS.infodono()),
  infobot: async (c) => {
    const n = new Set(listCommands().flatMap((x) => x.commands)).size;
    await c.say(`*🤖 ${botName()}*\n\n• Dono: ${ownerName()}\n• Prefixo: *${c.prefix}*\n• Comandos: *${n}*\n• Online há: ${dur(Date.now() - started)}\n• Node: ${process.version}\n• Memória: ${(process.memoryUsage().rss / 1048576).toFixed(0)} MB\n\nUse *${c.prefix}menu* para ver tudo.`);
  },
  listacmd: async (c) => {
    const all = [...new Set(listCommands().flatMap((x) => x.commands))].filter((x) => x === strip(x)).sort();
    await c.say(`*📜 LISTA DE COMANDOS (${all.length})*\n\n${all.map((x) => c.prefix + x).join(" • ")}`);
  },
  idiomas: async (c) => c.say(`*🌐 IDIOMAS*\n\n${LANGS}\n\nExemplo: *${c.prefix}traduzir en bom dia*`),
  infocmd: { needsArg: '"comando"', run: async (c) => {
    const name = strip(c.args[0]).replace(c.prefix, "");
    const h = findHint(name);
    const t = TOPICS[name]?.();
    if (!h && !t) return c.say(`❌ Não conheço o comando *${name}*. Veja *${c.prefix}listacmd*.`);
    await c.say(t || `*ℹ️ ${c.prefix}${name}*\n\n• Menu: ${h.section}\n• Uso: *${c.prefix}${name}* ${h.hint}`);
  } },
  configurarbot: async (c) => c.say(`*⚙️ CONFIGURAR O BOT*\n\nDono (use no privado ou grupo):\n• *${c.prefix}nome_bot Nome* • *${c.prefix}nick_dono Nome* • *${c.prefix}numero_dono 55xxxxxxxxxxx*\n• *${c.prefix}adddono 55xxx* adiciona outro dono\n• *${c.prefix}setgemini CHAVE* ativa *gemini/gpt/simi/totext*\n\nVariáveis de ambiente: BOT_PREFIX, BOT_NAME, OWNER_NUMBER, PHONE_NUMBER, GEMINI_API_KEY, ACRCLOUD_HOST/KEY/SECRET (shazam), TENOR_API_KEY (emoji), FONT_PATH.\nBotões opcionais: instale *yt-dlp* para os comandos de download.\n\n_Dono atual:_ ${ownerNumber() || "não definido"} • _VIPs:_ ${G.vip.length}`),
});
