const fs = require("node:fs");
const path = require("node:path");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, PermissionFlagsBits, ChannelType } = require("discord.js");
const RED = 0xD71920, OPEN_ID = "madara_tournament_register";
const FILE = path.join(process.cwd(), "data", "tournament.json");
const STAFF = ["Owner", "Head Admin", "Moderator"];
let state = { status: "closed", title: "MADARA GAMING DUO CUP", registrations: [], panelChannelId: null, panelMessageId: null, openedAt: null, winners: {} };
function load() { try { const p = JSON.parse(fs.readFileSync(FILE, "utf8")); if (p && Array.isArray(p.registrations)) state = { ...state, ...p }; } catch (_) {} }
function save() { fs.mkdirSync(path.dirname(FILE), { recursive: true }); const t = FILE + ".tmp"; fs.writeFileSync(t, JSON.stringify(state, null, 2)); fs.renameSync(t, FILE); }
function isStaff(i) { return Boolean(i.memberPermissions?.has(PermissionFlagsBits.Administrator) || i.member?.roles?.cache?.some(r => STAFF.includes(r.name))); }
function panelEmbed() {
 const prizes = "🥇 **Vendi 1:** 3,000 Diamonds\n🥈 **Vendi 2:** 1,500 Diamonds\n🥉 **Vendi 3:** 500 Diamonds";
 return new EmbedBuilder().setColor(RED).setTitle("🏆 " + state.title).setDescription([
 "**FORMATI: DUO (2 LOJTARE)**", "**Ku zhvillohen lojrat:** ne Discord-in MADARA GAMING.", "",
 state.status === "open" ? "🟢 REGJISTRIMET JANE HAPUR" : "🔴 REGJISTRIMET JANE MBYLLUR", "",
 "**SHPRERBLIMET**", prizes, "", "**Si regjistrohesh?**",
 "Shtyp **Regjistro DUO**, ploteso emrin e ekipit dhe Free Fire UID-te e te dy lojtareve.",
 "Cdo UID mund te perdoret vetem ne nje ekip.", "", "**Ekipe te regjistruara:** " + state.registrations.length
 ].join("\n")).setFooter({ text: "MADARA GAMING • Fair Play • DUO Tournament" }).setTimestamp();
}
function panelComponents() { return [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(OPEN_ID).setLabel("Regjistro DUO").setEmoji("📝").setStyle(ButtonStyle.Danger).setDisabled(state.status !== "open"))]; }
async function refreshPanel(client) {
 if (!state.panelChannelId || !state.panelMessageId) return;
 const ch = await client.channels.fetch(state.panelChannelId).catch(() => null);
 if (!ch?.isTextBased()) return;
 const msg = await ch.messages.fetch(state.panelMessageId).catch(() => null);
 if (msg) await msg.edit({ embeds: [panelEmbed()], components: panelComponents() }).catch(() => {});
}
async function ensureTournamentChannel(guild) {
 await guild.channels.fetch();
 let ch = guild.channels.cache.find(c => c.name === "🏆・tournament-registration" && c.type === ChannelType.GuildText);
 if (ch) return ch;
 const category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.includes("FREE FIRE"));
 const staffRoles = guild.roles.cache.filter(r => STAFF.includes(r.name));
 const overwrites = [
  { id: guild.roles.everyone.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory], deny: [PermissionFlagsBits.SendMessages] },
  { id: guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages] },
  ...staffRoles.map(r => ({ id: r.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }))
 ];
 return guild.channels.create({ name: "🏆・tournament-registration", type: ChannelType.GuildText, ...(category ? { parent: category.id } : {}), topic: "Regjistrimi zyrtar per turnamentet DUO te MADARA GAMING.", permissionOverwrites: overwrites, reason: "MADARA GAMING tournament registration" });
}
async function openTournament(i) {
 const title = i.options.getString("titulli") || "MADARA GAMING DUO CUP";
 const ch = await ensureTournamentChannel(i.guild);
 state = { status: "open", title: title.slice(0, 100), registrations: [], panelChannelId: ch.id, panelMessageId: null, openedAt: new Date().toISOString(), winners: {} };
 const msg = await ch.send({ embeds: [panelEmbed()], components: panelComponents() });
 state.panelMessageId = msg.id; save();
 return i.reply({ content: "Regjistrimet DUO u hapen te " + ch + ".", ephemeral: true });
}
async function showRegistrations(i) {
 if (!state.registrations.length) return i.reply({ content: "Ende nuk ka ekipe te regjistruara.", ephemeral: true });
 const lines = state.registrations.slice(0, 40).map((r, n) => "**" + (n + 1) + ". " + r.team + "** — " + r.captainIGN + " (" + r.captainUID + ") + " + r.partnerIGN + " (" + r.partnerUID + ")");
 return i.reply({ embeds: [new EmbedBuilder().setColor(RED).setTitle("📋 EKIPE DUO TE REGJISTRUARA").setDescription(lines.join("\n")).setFooter({ text: state.registrations.length + " ekipe gjithsej" })], ephemeral: true });
}
async function publishWinners(i) {
 const place = i.options.getInteger("vendi", true), team = i.options.getString("ekipi", true).trim();
 const prize = ({ 1: "3,000 Diamonds", 2: "1,500 Diamonds", 3: "500 Diamonds" })[place];
 state.winners[String(place)] = team; save();
 const ch = i.guild.channels.cache.find(c => c.name.includes("tournament-results") && c.isTextBased());
 if (!ch) return i.reply({ content: "Fituesi u ruajt, por kanali i rezultateve nuk u gjet.", ephemeral: true });
 await ch.send({ embeds: [new EmbedBuilder().setColor(RED).setTitle("🏆 REZULTATI I MADARA DUO CUP").setDescription("🥇 **Vendi " + place + ": " + team + "**\n💎 Shperblimi: **" + prize + "**").setTimestamp()] });
 return i.reply({ content: "Fituesi per vendin " + place + " u publikua.", ephemeral: true });
}
const commands = [
 new SlashCommandBuilder().setName("tournament").setDescription("Menaxho turnamentin DUO te MADARA GAMING.")
 .addSubcommand(s => s.setName("open").setDescription("Hap regjistrimet DUO.").addStringOption(o => o.setName("titulli").setDescription("Emri i turnamentit").setRequired(false).setMaxLength(100)))
 .addSubcommand(s => s.setName("close").setDescription("Mbyll regjistrimet DUO."))
 .addSubcommand(s => s.setName("list").setDescription("Shfaq ekipet e regjistruara."))
 .addSubcommand(s => s.setName("winner").setDescription("Publiko fituesin e nje vendi.").addIntegerOption(o => o.setName("vendi").setDescription("Vendi 1, 2 ose 3").setRequired(true).setMinValue(1).setMaxValue(3)).addStringOption(o => o.setName("ekipi").setDescription("Emri i ekipit fitues").setRequired(true).setMaxLength(100)))
].map(c => c.toJSON());
function registerTournament(client) {
 load();
 client.on("interactionCreate", async i => {
  try {
   if (i.isButton() && i.customId === OPEN_ID) {
    if (state.status !== "open") return i.reply({ content: "Regjistrimet jane mbyllur.", ephemeral: true });
    const modal = new ModalBuilder().setCustomId("madara_tournament_modal").setTitle("Regjistrimi DUO");
    const fields = [
     ["team", "Emri i ekipit", "p.sh. MADARA SQUAD", 2, 40],
     ["captain_ign", "Free Fire emri yt", "Emri i lojtari 1", 2, 40],
     ["captain_uid", "Free Fire UID yt", "UID i lojtari 1", 5, 20],
     ["partner_ign", "Free Fire emri i partnerit", "Emri i lojtari 2", 2, 40],
     ["partner_uid", "Free Fire UID i partnerit", "UID i lojtari 2", 5, 20]
    ];
    modal.addComponents(...fields.map(([id, label, placeholder, min, max]) => new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId(id).setLabel(label).setPlaceholder(placeholder).setStyle(TextInputStyle.Short).setMinLength(min).setMaxLength(max).setRequired(true))));
    return i.showModal(modal);
   }
   if (i.isModalSubmit() && i.customId === "madara_tournament_modal") {
    if (state.status !== "open") return i.reply({ content: "Regjistrimet u mbyllen para se te perfundoje formulari.", ephemeral: true });
    const team = i.fields.getTextInputValue("team").trim(), captainIGN = i.fields.getTextInputValue("captain_ign").trim();
    const captainUID = i.fields.getTextInputValue("captain_uid").trim().replace(/\s/g, "");
    const partnerIGN = i.fields.getTextInputValue("partner_ign").trim(), partnerUID = i.fields.getTextInputValue("partner_uid").trim().replace(/\s/g, "");
    if (!/^\d{5,20}$/.test(captainUID) || !/^\d{5,20}$/.test(partnerUID) || captainUID === partnerUID) return i.reply({ content: "UID-te duhet te jene numerike, 5-20 shifra dhe te ndryshme.", ephemeral: true });
    const used = state.registrations.some(r => [r.captainUID, r.partnerUID].includes(captainUID) || [r.captainUID, r.partnerUID].includes(partnerUID));
    if (used) return i.reply({ content: "Njeri nga keto UID eshte regjistruar tashme ne nje ekip.", ephemeral: true });
    if (state.registrations.some(r => r.discordUserId === i.user.id)) return i.reply({ content: "Ti ke regjistruar tashme nje ekip DUO.", ephemeral: true });
    state.registrations.push({ team, captainIGN, captainUID, partnerIGN, partnerUID, discordUserId: i.user.id, registeredAt: new Date().toISOString() });
    save(); await refreshPanel(client);
    return i.reply({ content: "Ekipi " + team + " u regjistrua me sukses!\nLojtari 1: " + captainIGN + " (" + captainUID + ")\nLojtari 2: " + partnerIGN + " (" + partnerUID + ")", ephemeral: true });
   }
   if (!i.isChatInputCommand() || i.commandName !== "tournament") return;
   const sub = i.options.getSubcommand();
   if (sub === "list") { if (!isStaff(i)) return i.reply({ content: "Vetem stafi mund te shikoje listen e regjistrimeve.", ephemeral: true }); return showRegistrations(i); }
   if (!isStaff(i)) return i.reply({ content: "Vetem Owner dhe stafi mund ta menaxhojne turnamentin.", ephemeral: true });
   if (sub === "open") return openTournament(i);
   if (sub === "close") {
    if (state.status !== "open") return i.reply({ content: "Regjistrimet jane tashme te mbyllura.", ephemeral: true });
    state.status = "closed"; save(); await refreshPanel(client);
    return i.reply({ content: "Regjistrimet u mbyllen. U regjistruan " + state.registrations.length + " ekipe.", ephemeral: true });
   }
   if (sub === "winner") return publishWinners(i);
  } catch (e) {
   console.error("Tournament system error:", e);
   const p = { content: "Gabim ne sistemin e turnamentit. Kontrollo lejet e botit dhe provo perseri.", ephemeral: true };
   if (i.deferred || i.replied) await i.followUp(p).catch(() => {}); else if (i.isRepliable()) await i.reply(p).catch(() => {});
  }
 });
}
module.exports = { commands, registerTournament };
