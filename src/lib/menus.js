// Menus do JUNIN-07 (molduras/emoji). Dados: [comando, dica opcional].
import { BOT_NAME } from "../config.js";
import { G, isVip, ownerNumber } from "./state.js";
import { greet, hhmm } from "./text.js";

export const botName = () => G.botName || BOT_NAME;
export const ownerName = () => G.ownerName || "Dono";

const SECTIONS = {
  menus: ["🍸", "✿", [
    ["add_parceria", "@"], ["configurarbot", "_Como Configurar_"], ["menubaixar"], ["menufig"], ["menulogos"], ["menuvip"],
    ["menugame"], ["menuanime"], ["menudono"], ["menuadm"], ["menurpg"], ["menumembros"], ["menupesquisas"], ["menuvideos"],
    ["menuaudios"], ["menuinfo"], ["menucompleto"]]],
  info: ["🌷", "🎀", [
    ["infocmd", '"_comando_"'], ["listacmd"], ["infobot"], ["idiomas"], ["infobv"], ["infodono"], ["infoclosegp"], ["infoadv"],
    ["info_listanegra"], ["infocontador"], ["ping"]]],
  pesquisas: ["🔮", "✧", [
    ["gemini", '"pesquisa"'], ["gpt", '"pesquisa"'], ["ytstalk", "_@usuario_"], ["animeinfo", '"Nome"'], ["piterest", '"titulo"'],
    ["letra", '"Lyrics da música"'], ["dicionario", '"palavra"'], ["criarimg", '"descrição"'], ["npm", '"pacote"'], ["bingimg", '"txt"'],
    ["noticias"], ["terra"], ["buscar", '"txt"'], ["noticiaesp", '"txt"'], ["wikipedia", '"txt"'], ["book", '"txt"'],
    ["clima", '"bahia"'], ["filme", '"movie"'], ["serie", '"txt"'], ["tiktok_stalker", "_@usuario_"]]],
  videos: ["🎬", "🍿", [["tomp3"], ["videocontrario"], ["videolento"], ["videorapido"]]],
  audios: ["🔊", "✧", [
    ["grave"], ["grave2"], ["esquilo"], ["estourar"], ["estourar2"], ["bass"], ["bass2"], ["bass3"], ["vozmenino"], ["reverse"],
    ["fat"], ["alto"], ["deep"], ["deep1"], ["speedup"], ["audiolento"]]],
  members: ["🧉", "🌌", [
    ["perfil", '"seu perfil"'], ["hd", '"marcar imagem"'], ["simi", '"Fale algo"'], ["printsite", '"_Url_"'], ["totext", '"marcar audio / video"'],
    ["traduzir", "_pt/en_ txt"], ["wame", '"_texto ou não_"'], ["signo", '"virgem"'], ["tagme"], ["cantadas"], ["fatos"], ["moedas"],
    ["status"], ["contar", '"texto/marcar"'], ["tabela"], ["ptvmsg", '"video"'], ["tabelagp"], ["afk", '"texto"'], ["suicidio", "(❗)"],
    ["falar", 'pt "txt"'], ["nick", '"Seu nick"'], ["conselho"], ["rankativo"], ["rankinativo"], ["me"], ["check", '"@usuario"'],
    ["admins"], ["bug", '"texto"'], ["avalie", '"1/10"'], ["sugestao", '"texto"'], ["convite", '"url"'], ["listavip"],
    ["emoji", '"🥺+🥵"'], ["repetir", '"🗿"'], ["criador"], ["sn", '"Pergunta"'], ["calcular", '"2+2"'], ["dono"], ["alugar"],
    ["sf", "(vídeo com áudio)"]]],
  baixar: ["📥", "🎧", [
    ["play", '"txt/url"'], ["playvideo", '"txt/url"'], ["playdoc", '"txt/url"'], ["play_audio", '"txt/url"'], ["play_video", '"txt/url"'],
    ["ytbuscar", '"txt"'], ["ytmp4", '"url"'], ["ytmp3", '"url"'], ["pinterest", '"txt"'], ["pinterest_video", '"url"'], ["lyrics", '"txt"'],
    ["shazam", '"marcar audio"'], ["tiktok", '"url"'], ["tiktok2", '"url"'], ["facebook_video", '"url"'], ["facebook_audio", '"url"'],
    ["deezer", '"txt"'], ["instagram", '"url"'], ["insta2", '"url"'], ["insta_video", '"url"'], ["insta_audio", '"url"'],
    ["gitclone", '"url"'], ["imgpralink", '"marcar image"'], ["videopralink", '"marcar video"']]],
  figurinha: ["🎴", "💟", [
    ["s"], ["f"], ["figu"], ["toimg"], ["togif"], ["idfigu"], ["take"], ["rgtake"], ["mytake"], ["rmtake"], ["rgfigu", "<comando>"],
    ["rmfigu", "<posição>"], ["listafigu"], ["attp", '"txt"'], ["attp2", '"txt"'], ["attp3", '"txt"'], ["attp4", '"txt"'], ["ttp", '"txt"'], ["ttp2", '"txt"'], ["ttp3", '"txt"'],
    ["ttp4", '"txt"'], ["ttp5", '"txt"'], ["ttp6", '"txt"'], ["rename", '"pack/autor"'], ["qc", '"txt"'], ["figemoji", '"🥺"'], ["figmeme"], ["figanime"],
    ["bully"], ["cuddle"], ["cry"], ["hug"], ["awoo"], ["kiss"], ["lick"], ["pat"], ["smug"], ["bonk"], ["yeet"], ["blush"], ["smile"],
    ["wave"], ["highfive"], ["handhold"], ["nom"], ["bite"], ["glomp"], ["slap"], ["kill"], ["happy"], ["wink"], ["poke"], ["dance"], ["cringe"]]],
  logos: ["🎨", "✨", [
    ["lixo"], ["lgbt"], ["morto"], ["preso"], ["deletem"], ["procurado"], ["borrar"], ["merda"],
    ["neon"], ["neon1"], ["neon2"], ["neon3"], ["neon3d"], ["neondevil"], ["neongreen"], ["efeitoneon"], ["hackneon"], ["blackpink"],
    ["fire"], ["metalfire"], ["demonfire"], ["lava"], ["thunder"], ["thunderv2"], ["blood"], ["horror"], ["halloween"], ["demongreen"],
    ["toxic"], ["matrix"], ["glitch2"], ["shadow"], ["carbon"], ["style"], ["luxury"], ["metalgold"], ["3dgold"], ["gold"], ["cup"],
    ["lobometal"], ["metalblue"], ["areia"], ["3dstone"], ["lapis"], ["ossos"], ["asfalto"], ["madeira"], ["florwooden"], ["jeans"],
    ["papel"], ["gelo"], ["neve"], ["natal"], ["nuvem"], ["berry"], ["pink"], ["romantic"], ["lovemsg"], ["lovemsg2"], ["lovemsg3"],
    ["rainbow"], ["smoke"], ["vidro"], ["break"], ["fiction"], ["cemiterio"], ["harryp"], ["narutologo"], ["angelwing"], ["angelglx"],
    ["wingeffect"], ["coffecup"], ["coffecup2"], ["txtborboleta"], ["cattxt"], ["gizquadro"], ["txtquadrinhos"], ["colaq"], ["transformer"],
    ["jokerlogo"], ["logogame"], ["mascotegame"], ["fpsmascote"], ["equipemascote"], ["girlmascote"], ["ffavatar"], ["plabe"]]],
  game: ["🎮", "🎲", [
    ["personalidade"], ["linda"], ["lindo"], ["gay"], ["hetero"], ["lesbica"], ["tapa"], ["beijo"], ["louca"], ["carinho"], ["abraco"],
    ["matar"], ["gado"], ["chute"], ["casal"], ["feio"], ["corno"], ["vesgo"], ["bebado"], ["gostoso"], ["gostosa"], ["golpista"],
    ["shipo"], ["chance"], ["sn"], ["pontos"], ["checkpts"], ["rankpts"], ["ranklinda"], ["ranklindo"], ["rankbebado"], ["rankgay"],
    ["rankcorno"], ["rankotaku"], ["rankpobre"], ["rankrico"], ["rankfeio"], ["rankgostosa"], ["rankgostoso"], ["rankgado"],
    ["jogov", '"@"'], ["resetv"], ["cassino", "<valor>"], ["minerar"], ["forca", "solo/global"], ["fc", "<letra/palavra>"], ["enigma"],
    ["revelar_enigma"], ["anagrama"], ["revelar_anagrama"], ["casar", '"@"'], ["divorciar"], ["minhadupla"], ["cancelar"],
    ["criar_familia", '"nome"'], ["adotar", '"@"'], ["deserdar", '"@"'], ["sair_familia"], ["deletar_familia"], ["aceitar"], ["recusar"],
    ["vord", "<palavra>"], ["eununca"], ["verdade", "<leve/médio/pesado>"], ["desafio", "<leve/médio/pesado>"]]],
  anime: ["🌸", "🎐", [
    ["animeinfo", '"nome"'], ["waifu"], ["neko"], ["megumin"], ["shinobu"], ["yuno"], ["daki"], ["aqua"], ["aizen"], ["goku"], ["nezuko"],
    ["makima"], ["kaguya"], ["nagatoro"], ["sakura"], ["itsuki"], ["chizuru"], ["hinata"], ["akame"], ["komi"], ["esdeath"], ["muzan"],
    ["gojo"], ["mitsuri"], ["yoruichi"], ["rukia"], ["fubuki"], ["anya"], ["yuta"]]],
  admin: ["🛡", "⚔", [
    ["ban", '"@"'], ["promover", '"@"'], ["rebaixar", '"@"'], ["adverter", '"_@pessoa_"'], ["rm_adv", '"_@pessoa_"'], ["lista_adv"],
    ["ver_adv", '"@pessoa"'], ["limpar_adv"], ["aceitar_todos"], ["ausente", '"texto de ausência"'], ["ativo"], ["anotar", '"texto"'],
    ["anotacoes"], ["rmnota", '"nº"'], ["banghost", "(⚠)"], ["mute", '"@pessoa"'], ["desmute", '"@pessoa"'], ["prefixos"],
    ["add_palavra", '"palavrão"'], ["rm_palavra", '"palavrão"'], ["listanegra", '"55xxxx"'], ["tirardalista", '"55xxxx"'],
    ["listabranca", "<@ / list>"], ["rmlistabranca", "<@>"], ["revelar", '"viewOnce"'], ["sh_num", '"5521"'], ["linkgp"], ["resetlink"],
    ["sorteio"], ["sortear"], ["totag", '"mensagem"'], ["hidetag", '"texto"'], ["marcar", '"marca membros"'], ["marcar2"], ["atividades"],
    ["msgadm", '"texto"'], ["regras"], ["setregras", '"texto"'], ["resetvelha"], ["banfake", "(⚠)"], ["gp", "a/f"], ["tempocmd", "_segundos_"],
    ["opengp", '"06:00"'], ["closegp", '"22:00"'], ["time-status"], ["rm_opengp"], ["bemvindo"], ["bemvindo2"], ["legendabv", '"texto"'],
    ["legendasaiu", '"texto"'], ["fundo_bemvindo", "(imagem)"], ["fundo_saiu", "(imagem)"], ["descgp", '"texto"'], ["fotogp", '"marcar image"'],
    ["gpinfo"], ["nomegp", '"name"'], ["statusgp"], ["autodl", "1/0"], ["addcmdadm", "<cmd>"], ["delcmdadm", "<cmd>"], ["listacmdadm"],
    ["add_parceria", '"@ limite"'], ["rm_parceria", '"@"'], ["addresposta", '"gatilho|resposta"'], ["delresposta", '"gatilho"'], ["listaresposta"],
    ["antilink"], ["advlink"], ["antilinkgp"], ["advlinkgp"], ["antibots"], ["antimarcar"], ["advflood"], ["autosticker"], ["antifake"],
    ["anti_notas"], ["anticontato"], ["antiloc"], ["limitcmd"], ["antipalavra"], ["so_adm"], ["antiimg"], ["antivideo"], ["antiaudio"],
    ["antidoc"], ["antisticker"], ["anticatalogo"], ["autoban"], ["x9viewonce"], ["limitexto", "<nº>"], ["x9adm"], ["simih"], ["modorpg"],
    ["modogamer"], ["autoresposta"]]],
  rpg: ["💰", "⚒", [
    ["gold", "( _carteira_ )"], ["doargold", "( _doar golds_ )"], ["vergold", "(_marcar user_)"], ["minerar", "( _mineração_ )"],
    ["forca", "(_solo/global_)"], ["roubar", "( _roubar usuarios_ )"], ["loja", "( _loja de items_ )"], ["comprar", "<item>"],
    ["cassino", "( _tentar a sorte_ )"], ["rankgold", "( _ranking dos mais ricos_ )"], ["vingar", "( _vingar assaltantes_ )"],
    ["embebedar", "( _embriagar usuarios_ )"], ["quiz", "( _quiz de números_ )"], ["sorteiogold", '"_quantidade_"'],
    ["zerar_rankgold"], ["addgold", '"_@user/quantidade_"'], ["rmgold", '"_@user/quantidade_"']]],
  dono: ["👑", "🔱", [
    ["nome_bot", '"nome"'], ["nick_dono", '"nome"'], ["numero_dono", '"55xxxx"'], ["adddono", '"55xxxx"'], ["deldono", '"55xxxx"'],
    ["donogp", "<@user>"], ["rmdonogp", "<@user>"], ["donosgp"], ["statusbot"], ["zerar_rank"], ["limpar_contador"], ["listablock"],
    ["addgold", '"@ qtd"'], ["addcmdvip", "<cmd>"], ["delcmdvip", "<cmd>"], ["addvip", '"@"'], ["delvip", '"@"'], ["servip"],
    ["block", '"@"'], ["unblock", '"@"'], ["blockcmd", "<cmd>"], ["unblockcmd", "<cmd>"],
    ["listacmdblock"], ["blockcmdg", "<cmd>"], ["unblockcmdg", "<cmd>"], ["listacmdg"], ["reiniciar"], ["setbio", '"texto"'],
    ["bangp"], ["unbangp"], ["autoread", "1/0"], ["boton"], ["botoff"], ["anticall", "1/0"], ["antipv", "0/1/2"],
    ["limitecaracteres", "<nº>"], ["bcgc", '"texto"'], ["transmitir", '"texto"'], ["entrar", '"_link grupo_"'], ["add", '"55xxx"'],
    ["listanegrag", '"55xxxx"'], ["tirardalistag", '"55xxxx"'], ["listagp"], ["exit_gp"], ["sair"], ["idgp"], ["setgemini", '"key"'], ["botoes", "native/hl/legacy/off"], ["testbotoes"], ["diagnostico"]]],
  vip: ["💎", "👑", [
    ["cep", '"01001000"'], ["ip", '"8.8.8.8"'], ["ddd", '"11"'], ["encurtalink", '"url"'], ["gerarcpf"], ["getperfil", '"@"'],
    ["getbio", '"@"'], ["totext", '"marcar audio"']]],
};
export const MENU_SECTIONS = SECTIONS;
export { SECTIONS };
export const PAGE = 24;
export function pageInfo(key, page = 1) {
  const all = SECTIONS[key][2], pages = Math.max(1, Math.ceil(all.length / PAGE));
  const pg = Math.min(Math.max(1, parseInt(page) || 1), pages);
  return { items: all.slice((pg - 1) * PAGE, pg * PAGE), page: pg, pages, total: all.length };
}

const TOP = (e) => `┏╾ׁ═╼･ﾟ♡ﾟ･｡${e}｡･ﾟ♡ﾟ･╾ᷓ═╼┓`;
const BOT = (e) => `┗╾ׁ═╼･ﾟ♡ﾟ･｡${e}｡･ﾟ♡ﾟ･╾ᷓ═╼┛`;
const INV = "‎".repeat(800);

function block(prefix, key, bullet, title, only) {
  const [emoji, deco, all] = SECTIONS[key];
  const items = only || all;
  const head = title ? [TOP(emoji), `┣━〔 • ${title} • ${emoji} 〕`, BOT(emoji), "╎"] : [];
  return [
    ...head, TOP(emoji), `┃╭╾ׁ═╼〔 • ${deco} • 〕╾ׁ═╼╮`,
    ...items.map(([c, h]) => `┃╎୨୧ ${bullet || emoji} ${prefix}${c}${h ? " " + h : ""}`),
    `┃╰╾ׁ═╼〔 • ${deco} • 〕╾ׁ═╼╯`, BOT(emoji), "╎",
  ].join("\n");
}
const banner = (t, e = "🌸") => `┏╾ׁ═╼°❀•°: | ⊱${e}⊰ | :°•❀°╾ᷓ═╼┓\n┃           ୨୧ *${t}* ୨୧\n┗╾ׁ═╼°❀•°: | ⊱${e}⊰ | :°•❀°╾ᷓ═╼┛\n╎`;
const foot = () => `\n✰ۣۜۜ͜͡${botName()}\n\n✰✰✰✰✰`;

export function mainMenu({ prefix, sender, pushname, vip, compact }) {
  const n = String(sender).split("@")[0].split(":")[0];
  const head = [
    "┏╾ׁ═╼°❀•°: | ⊱🌸⊰ | :°•❀°╾ᷓ═╼┓", `┃           ୨୧ *Welcome TwT* ୨୧`, "┗╾ׁ═╼°❀•°: | ⊱🌸⊰ | :°•❀°╾ᷓ═╼┛", "╎",
    "‎┏╾ׁ═╼･ﾟ♡ﾟ･｡🎀｡･ﾟ♡ﾟ･╾ᷓ═╼┓", "┃╭╾ׁ═╼〔 • 💌 • 〕╾ׁ═╼╮", "┃╎✧･ﾟ: *✧･ﾟ:* :･ﾟ✧",
    `┃╎  *Oiê @${n} ${greet()}*`, "┃╎ -", `┃╎ ୨୧ *Número*: ${n}`, `┃╎ ୨୧ *Bot*: ${botName()}`, `┃╎ ୨୧ *Dono*: ${ownerName()}`,
    `┃╎ ୨୧ *Usuario*: ${pushname}`, `┃╎ ୨୧ *Premium*: ${vip ? "*Sim*" : "_Não_"}`, `┃╎ ୨୧ *Hora*: ${hhmm()}`, "┃╎ -",
    "┃╎✧･ﾟ: *✧･ﾟ:* :･ﾟ✧", "┃╰╾ׁ═╼〔 • 💌 • 〕╾ׁ═╼╯", "┗╾ׁ═╼･ﾟ♡ﾟ･｡🎀｡･ﾟ♡ﾟ･╾ᷓ═╼┛‎",
  ].join("\n");
  const sec = (k, bullet, title) => block(prefix, k, bullet, title);
  if (compact) return `${head}\n╎\n${sec("menus", null, "𝑴𝒆𝒏𝒖𝒔")}\n👇 *Toque em ABRIR MENUS* para navegar.`;
  return `${head}\n${INV}╎\n${sec("menus", null, "𝑴𝒆𝒏𝒖𝒔")}\n${sec("info", "🌷", "𝑰𝒏𝒇𝒐𝒓𝒎𝒂𝒄̧𝒐̃𝒆𝒔")}\n${sec("pesquisas", "🔮", "𝑷𝒆𝒔𝒒𝒖𝒊𝒔𝒂𝒔")}\n${sec("videos", "🎬", "𝑽í𝒅𝒆𝒐𝒔")}\n${sec("audios", "⚘", "𝓐́𝓾𝓭𝓲𝓸𝓼")}\n${sec("members", "🧉", "𝑴𝒆𝒎𝒃𝒆𝒓𝒔")}${foot()}`;
}
export function subMenu(key, prefix, titulo, emojiBanner, page = 1) {
  const { items, page: pg, pages } = pageInfo(key, page);
  const pager = pages > 1 ? `\n📄 *Página ${pg}/${pages}*` : "";
  return `${banner(titulo, emojiBanner)}\n${block(prefix, key, null, null, items)}${pager}\n👇 *Toque em EXECUTAR* para usar um comando.`;
}

export const SUBMENUS = {
  menubaixar: ["baixar", "𝑫𝒐𝒘𝒏𝒍𝒐𝒂𝒅𝒔", "📥"], menufig: ["figurinha", "𝑭𝒊𝒈𝒖𝒓𝒊𝒏𝒉𝒂𝒔", "🎴"], menulogos: ["logos", "𝑳𝒐𝒈𝒐𝒔", "🎨"],
  menugame: ["game", "𝑩𝒓𝒊𝒏𝒄𝒂𝒅𝒆𝒊𝒓𝒂𝒔", "🎮"], menuanime: ["anime", "𝑨𝒏𝒊𝒎𝒆𝒔", "🌸"], menuadm: ["admin", "𝑨𝒅𝒎𝒊𝒏𝒊𝒔𝒕𝒓𝒂𝒅𝒐𝒓𝒆𝒔", "🛡"],
  menudono: ["dono", "𝑷𝒓𝒐𝒑𝒓𝒊𝒆𝒕𝒂́𝒓𝒊𝒐", "👑"], menuvip: ["vip", "𝑽𝑰𝑷", "💎"],
  menuinfo: ["info", "𝑰𝒏𝒇𝒐𝒓𝒎𝒂𝒄̧𝒐̃𝒆𝒔", "🌷"], menupesquisas: ["pesquisas", "𝑷𝒆𝒔𝒒𝒖𝒊𝒔𝒂𝒔", "🔮"], menuvideos: ["videos", "𝑽í𝒅𝒆𝒐𝒔", "🎬"],
  menuaudios: ["audios", "𝓐́𝓾𝓭𝓲𝓸𝓼", "🔊"], menumembros: ["members", "𝑴𝒆𝒎𝒃𝒆𝒓𝒔", "🧉"],
};
export function rpgMenu({ prefix, sender }) {
  const n = String(sender).split("@")[0].split(":")[0];
  return `${INV}ঔৣ͜͡${greet()} @${n} Seja bem vindo ao menu de comandos do sistema de RPG do bot!\n\n${block(prefix, "rpg")}\n👑 Dono: wa.me/${ownerNumber() || "—"}${foot()}`;
}
export const allMenuNames = () => new Set(Object.values(SECTIONS).flatMap(([, , items]) => items.map(([c]) => c)));
export const findHint = (cmd) => {
  for (const [k, [, , items]] of Object.entries(SECTIONS)) for (const [c, h] of items) if (c === cmd) return { section: k, hint: h || "" };
  return null;
};
void isVip;
