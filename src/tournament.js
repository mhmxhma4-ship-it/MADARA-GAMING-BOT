const fs = require("node:fs");
const path = require("node:path");
const {
  SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ModalBuilder, TextInputBuilder, TextInputStyle, PermissionFlagsBits, ChannelType
} = require("discord.js");

const RED = 0xD71920;
const OPEN_ID = "madara_tournament_register";
const FILE = path.join(process.cwd(), "data", "tournament.json");
const STAFF = ["Owner", "Head Admin", "Moderator"];
const WIN_POINTS = 3;
let state = { status: "closed", title: "MADARA GAMING DUO CUP", registrations: [], panelChannelId: null, panelMessageId: null, leaderboardChannelId: null, leaderboardMessageId: null, openedAt: null, winners: {}, matches: [], scores: {} };

function load() {
  try {
    const p = JSON.parse(fs.readFileSync(FILE, "utf8"));
    if (p && Array.isArray(p.registrations)) state = { ...state, ...p, matches: p.matches || [], scores: p.scores || {} };
  } catch (_) {}
}
function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const temp = FILE + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(state, null, 2));
  fs.renameSync(temp, FILE);
}
function isStaff(i) {
  return Boolean(i.memberPermissions?.has(PermissionFlagsBits.Administrator) || i.member?.roles?.cache?.some(r => STAFF.includes(r.name)));
}

function isOwner(i) {
  return Boolean(i.guild?.ownerId === i.user.id || i.member?.roles?.cache?.some(r => r.name === "Owner"));
}
function leaderboardEmbed() {
  const entries = Object.entries(state.scores).sort((a, b) => b[1] - a[1]);
  return new EmbedBuilder().setColor(RED).setTitle("🏆 MADARA DUO LEADERBOARD")
    .setDescription(entries.length ? entries.map((e, n) => "**" + (n + 1) + ". " + e[0] + "** — " + e[1] + " pike").join("\n") : "Ende nuk ka ekipe me pike. Pikët shtohen pas cdo ndeshjeje te konfirmuar.")
    .setFooter({ text: "Vetem fitoret japin pike • MADARA GAMING" }).setTimestamp();
}
async function refreshLeaderboard(guild) {
  if (!guild) return;
  await guild.channels.fetch();
  let ch = state.leaderboardChannelId ? guild.channels.cache.get(state.leaderboardChannelId) : null;
  if (!ch) ch = guild.channels.cache.find(x => x.name === "🏆・tournament-leaderboard" && x.isTextBased());
  if (!ch) {
    const category = guild.channels.cache.find(x => x.type === ChannelType.GuildCategory && x.name.includes("FREE FIRE"));
    ch = await guild.channels.create({ name: "🏆・tournament-leaderboard", type: ChannelType.GuildText, ...(category ? { parent: category.id } : {}), permissionOverwrites: [
      { id: guild.roles.everyone.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory], deny: [PermissionFlagsBits.SendMessages] },
      { id: guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageMessages] },
      ...guild.roles.cache.filter(r => STAFF.includes(r.name)).map(r => ({ id: r.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.SendMessages] }))
    ] });
  }
  state.leaderboardChannelId = ch.id;
  let msg = state.leaderboardMessageId ? await ch.messages.fetch(state.leaderboardMessageId).catch(() => null) : null;
  if (!msg) {
    const recent = await ch.messages.fetch({ limit: 20 }).catch(() => null);
    msg = recent?.find(m => m.author.id === ch.client.user.id && m.embeds.some(e => e.title === "🏆 MADARA DUO LEADERBOARD"));
  }
  if (msg) { state.leaderboardMessageId = msg.id; await msg.edit({ embeds: [leaderboardEmbed()] }); }
  else { msg = await ch.send({ embeds: [leaderboardEmbed()] }); state.leaderboardMessageId = msg.id; }
  save();
}
function inviteButton() {
  return [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("madara_team_invite").setLabel("Fto shokun").setEmoji("👥").setStyle(ButtonStyle.Primary))];
}
function panelEmbed() {
  return new EmbedBuilder().setColor(RED).setTitle("🏆 " + state.title).setDescription([
    "**FORMATI: DUO (2 LOJTARE)**", "**Ndeshjet zhvillohen ne Free Fire dhe koordinohen ne Discord.**", "",
    state.status === "open" ? "🟢 REGJISTRIMET JANE HAPUR" : "🔴 REGJISTRIMET JANE MBYLLUR", "",
    "**SHPERBLIMET**", "🥇 **Vendi 1:** 3,000 Diamonds", "🥈 **Vendi 2:** 1,500 Diamonds", "🥉 **Vendi 3:** 500 Diamonds", "",
    "**Regjistrimi:** Vendos vetem emrin e ekipit dhe Free Fire UID.",
    "Kur regjistrohen dy ekipe, boti i bashkon automatikisht dhe hap ticket privat.", "",
    "**Ekipe te regjistruara:** " + state.registrations.length
  ].join("\n")).setFooter({ text: "MADARA GAMING • DUO Tournament" }).setTimestamp();
}
function panelComponents() {
  return [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(OPEN_ID).setLabel("Regjistro DUO").setEmoji("📝").setStyle(ButtonStyle.Danger).setDisabled(state.status !== "open"))];
}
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
  return guild.channels.create({ name: "🏆・tournament-registration", type: ChannelType.GuildText, ...(category ? { parent: category.id } : {}), topic: "Regjistrimi zyrtar per turnamentet DUO te MADARA GAMING.", permissionOverwrites: overwrites });
}
async function openTournament(i) {
  const title = i.options.getString("titulli") || "MADARA GAMING DUO CUP";
  const ch = await ensureTournamentChannel(i.guild);
  state = { ...state, status: "open", title: title.slice(0, 100), registrations: [], panelChannelId: ch.id, panelMessageId: null, openedAt: new Date().toISOString(), winners: {}, matches: [], scores: {} };
  const msg = await ch.send({ embeds: [panelEmbed()], components: panelComponents() });
  state.panelMessageId = msg.id;
  save();
  await refreshLeaderboard(i.guild).catch(() => {});
  return i.reply({ content: "Regjistrimet DUO u hapen te " + ch + ".", ephemeral: true });
}
async function showTeams(i) {
  if (!state.registrations.length) return i.reply({ content: "Ende nuk ka skuadra te regjistruara ne kete turnament.", ephemeral: true });
  const sorted = [...state.registrations].sort((a, b) => a.team.localeCompare(b.team));
  const chunks = []; let current = "";
  for (let index = 0; index < sorted.length; index++) {
    const reg = sorted[index];
    const related = state.matches.filter(m => [m.team1.team, m.team2.team].some(t => t.toLowerCase() === reg.team.toLowerCase()));
    const active = related.find(m => !["finished", "cancelled"].includes(m.status));
    const completed = related.filter(m => m.status === "finished").length;
    const status = active ? (active.status === "voting" ? "🗳️ Votim aktiv" : "🎮 Ne ndeshje") : completed ? "✅ Ka luajtur " + completed + " ndeshje" : "⏳ Ne pritje te kundershtarit";
    const teammate = reg.teammateDiscordUserId ? "<@" + reg.teammateDiscordUserId + ">" : reg.invitedTeammateId ? "📨 Ftesa ne pritje" : "Nuk ka ftuar ende";
    const score = state.scores[reg.team] || 0;
    const block = "**" + (index + 1) + ". " + reg.team + "**\n" + "🆔 UID: `" + (reg.gameUID || reg.captainUID || "N/A") + "`  •  🏆 " + score + " pike\n" + "👤 Kapiteni: <@" + reg.discordUserId + ">\n" + "👥 Shoku: " + teammate + "\n" + "📌 Statusi: " + status + "\n";
    if (current && (current + "\n" + block).length > 3600) { chunks.push(current); current = ""; }
    current += (current ? "\n" : "") + block;
  }
  if (current) chunks.push(current);
  const embeds = chunks.slice(0, 10).map((description, index) => new EmbedBuilder().setColor(RED).setTitle("👥 SKUADRAT E REGJISTRUARA" + (chunks.length > 1 ? " • " + (index + 1) + "/" + Math.min(chunks.length, 10) : "")).setDescription(description).setFooter({ text: "Totali: " + sorted.length + " skuadra • MADARA GAMING" }).setTimestamp());
  if (chunks.length > 10) embeds[9].setFooter({ text: "Shfaqen 250 skuadra nga " + sorted.length + ". • MADARA GAMING" });
  return i.reply({ embeds, ephemeral: true });
}
async function showRegistrations(i) {
  if (!state.registrations.length) return i.reply({ content: "Ende nuk ka ekipe te regjistruara.", ephemeral: true });
  const lines = state.registrations.slice(0, 25).map((r, n) => "**" + (n + 1) + ". " + r.team + "** — UID: " + (r.gameUID || r.captainUID || "N/A"));
  return i.reply({ embeds: [new EmbedBuilder().setColor(RED).setTitle("📋 EKIPE DUO").setDescription(lines.join("\n"))], ephemeral: true });
}
function findTeam(name) {
  return state.registrations.find(r => r.team.toLowerCase() === name.trim().toLowerCase());
}
function safeName(name) {
  return name.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").slice(0, 18) || "team";
}
function matchEmbed(match) {
  return new EmbedBuilder().setColor(RED).setTitle("🎮 DUO MATCH #" + match.id)
    .setDescription("**" + match.team1.team + " vs " + match.team2.team + "**\n\nNjoftoni ketu Room ID dhe Room Password qe ekipi tjeter te futet ne loje.\n\nPas perfundimit, dergoni screenshot-in e rezultatit si prove. Pastaj perdorni butonat e votimit.\n\n**Votat:** " + Object.keys(match.votes).length + "/2\n**Statusi:** " + (match.status === "voting" ? "Votimi aktiv" : match.status === "finished" ? "Perfunduar" : match.status === "cancelled" ? "Anuluar nga Owner" : "Ne pritje te proves"))
    .setFooter({ text: "Voton nga nje perfaqesues i secilit ekip. Fitorja = " + WIN_POINTS + " pike." });
}
function matchButtons(match) {
  return [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("madara_match_vote_" + match.id + "_1").setLabel("Team 1 fitoi").setStyle(ButtonStyle.Danger).setDisabled(match.status !== "voting"),
    new ButtonBuilder().setCustomId("madara_match_vote_" + match.id + "_2").setLabel("Team 2 fitoi").setStyle(ButtonStyle.Primary).setDisabled(match.status !== "voting")
  )];
}
async function hasProof(channel) {
  const messages = await channel.messages.fetch({ limit: 50 });
  return messages.some(m => m.attachments.some(a => a.contentType?.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(a.name || a.url)));
}
async function createMatch(i) {
  const one = findTeam(i.options.getString("team1", true));
  const two = findTeam(i.options.getString("team2", true));
  if (!one || !two) return i.reply({ content: "Nuk u gjet nje nga ekipet. Perdorni emrat ekzakte te regjistruar.", ephemeral: true });
  if (one.team.toLowerCase() === two.team.toLowerCase()) return i.reply({ content: "Nuk mund te krijosh ndeshje me te njejtin ekip.", ephemeral: true });
  const players = [one.discordUserId, two.discordUserId];
  if (new Set(players).size !== 2) return i.reply({ content: "I njejti perdorues nuk mund te regjistroje te dy ekipet.", ephemeral: true });
  const id = String(Date.now()).slice(-8);
  const category = i.guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && (c.name.toLowerCase().includes("tournament") || c.name.includes("FREE FIRE")));
  const overwrites = [
    { id: i.guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: i.guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] },
    ...players.map(id => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] })),
    ...i.guild.roles.cache.filter(r => STAFF.includes(r.name)).map(r => ({ id: r.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles] }))
  ];
  const ch = await i.guild.channels.create({
    name: "match-" + safeName(one.team) + "-vs-" + safeName(two.team) + "-" + id,
    type: ChannelType.GuildText, ...(category ? { parent: category.id } : {}),
    permissionOverwrites: overwrites, topic: "Ticket privat i ndeshjes DUO #" + id + ". Room ID, password dhe proof."
  });
  const match = { id, channelId: ch.id, team1: { team: one.team, players: [one.discordUserId], members: [one.discordUserId, one.teammateDiscordUserId].filter(Boolean) }, team2: { team: two.team, players: [two.discordUserId], members: [two.discordUserId, two.teammateDiscordUserId].filter(Boolean) }, votes: {}, status: "waiting-proof", createdAt: new Date().toISOString(), pointsAwarded: false };
  state.matches.push(match); save();
  await ch.send({ content: players.map(x => "<@" + x + ">").join(" ") + " — stafi: ndeshja juaj u krijua.", embeds: [matchEmbed(match)], components: [] });
  return i.reply({ content: "Ticket-i privat u krijua: " + ch + "\nRoom ID dhe Password ndahen brenda ketij kanali.", ephemeral: true });
}
async function updateMatchMessage(channel, match) {
  const messages = await channel.messages.fetch({ limit: 30 });
  const panel = messages.find(m => m.author.id === channel.client.user.id && m.embeds.some(e => e.title === "🎮 DUO MATCH #" + match.id));
  if (panel) await panel.edit({ embeds: [matchEmbed(match)], components: matchButtons(match) });
}
async function handleVote(i, client) {
  const parts = i.customId.split("_");
  const id = parts[3], selected = Number(parts[4]);
  const match = state.matches.find(m => m.id === id);
  if (!match) return i.reply({ content: "Kjo ndeshje nuk u gjet.", ephemeral: true });
  if (match.status !== "voting") return i.reply({ content: "Votimi nuk eshte aktiv. Duhet te dergohet fillimisht screenshot-i i proves.", ephemeral: true });
  const players = match.team1.players.concat(match.team2.players);
  if (!players.includes(i.user.id)) return i.reply({ content: "Vetem perfaqesuesit e dy ekipeve mund te votojne.", ephemeral: true });
  if (match.votes[i.user.id]) return i.reply({ content: "Ti ke votuar tashme. Vota nuk mund te ndryshohet.", ephemeral: true });
  match.votes[i.user.id] = selected;
  const count1 = Object.values(match.votes).filter(v => v === 1).length;
  const count2 = Object.values(match.votes).filter(v => v === 2).length;
  let result = "Vota jote u regjistrua. Team 1: " + count1 + " | Team 2: " + count2 + ".";
  if (Object.keys(match.votes).length === 2) {
    if (count1 === count2) {
      match.status = "tie";
      result += " Votimi perfundoi ne barazim. Stafi duhet te vendose fituesin me /tournament decide.";
    } else {
      const winner = count1 > count2 ? 1 : 2;
      match.status = "finished"; match.winner = winner;
      if (!match.pointsAwarded) {
        const winningTeam = winner === 1 ? match.team1.team : match.team2.team;
        state.scores[winningTeam] = (state.scores[winningTeam] || 0) + WIN_POINTS;
        match.pointsAwarded = true;
      }
      result += " Fitues: " + (winner === 1 ? match.team1.team : match.team2.team) + ". +" + WIN_POINTS + " pike!";
    }
  }
  save();
  await refreshLeaderboard(i.guild).catch(() => {});
  const channel = await client.channels.fetch(match.channelId).catch(() => null);
  if (channel) await updateMatchMessage(channel, match).catch(() => {});
  await i.reply({ content: result, ephemeral: true });
  if (match.status === "finished" && channel) {
    await channel.send({ embeds: [new EmbedBuilder().setColor(RED).setTitle("🏆 FITUESI I NDESHJES").setDescription("**" + (match.winner === 1 ? match.team1.team : match.team2.team) + "** merr **+" + WIN_POINTS + " pike**.\nVotat: " + count1 + " - " + count2 + ".") ] });
  }
}
async function decideMatch(i) {
  const id = i.options.getString("match_id", true);
  const winner = i.options.getInteger("fituesi", true);
  const match = state.matches.find(m => m.id === id);
  if (!match) return i.reply({ content: "Match ID nuk u gjet.", ephemeral: true });
  if (!["tie", "voting"].includes(match.status)) return i.reply({ content: "Kjo ndeshje nuk pret vendim te stafit.", ephemeral: true });
  match.winner = winner; match.status = "finished";
  if (!match.pointsAwarded) {
    const team = winner === 1 ? match.team1.team : match.team2.team;
    state.scores[team] = (state.scores[team] || 0) + WIN_POINTS;
    match.pointsAwarded = true;
  }
  save();
  await refreshLeaderboard(i.guild).catch(() => {});
  return i.reply({ content: "Fituesi u vendos: " + (winner === 1 ? match.team1.team : match.team2.team) + ". U dhane +" + WIN_POINTS + " pike.", ephemeral: true });
}
async function removeRegisteredTeam(guild, client, teamName) {
  const name = String(teamName || "").trim();
  const reg = state.registrations.find(r => r.team.toLowerCase() === name.toLowerCase());
  if (!reg) return { ok: false, message: "Skuadra nuk u gjet ne turnament." };

  const relatedMatches = state.matches.filter(m => m.team1.team.toLowerCase() === reg.team.toLowerCase() || m.team2.team.toLowerCase() === reg.team.toLowerCase());
  let cancelled = 0;
  for (const match of relatedMatches) {
    if (match.status === "finished" || match.status === "cancelled") continue;
    match.status = "cancelled";
    match.cancelledAt = new Date().toISOString();
    match.cancelledReason = "Team removed by tournament Owner";
    cancelled++;
    const channel = await client.channels.fetch(match.channelId).catch(() => null);
    if (channel) {
      const memberIds = [...(match.team1.players || []), ...(match.team2.players || []), ...(match.team1.members || []), ...(match.team2.members || [])];
      for (const userId of new Set(memberIds)) {
        await channel.permissionOverwrites.edit(userId, { ViewChannel: true, ReadMessageHistory: true, SendMessages: false, AttachFiles: false }).catch(() => {});
      }
      await updateMatchMessage(channel, match).catch(() => {});
      await channel.send({ embeds: [new EmbedBuilder().setColor(RED).setTitle("🚫 NDESHJA U ANULUA").setDescription("Ekipi **" + reg.team + "** u hoq nga turnamenti nga Owner. Ky ticket eshte mbyllur per mesazhe.") ] }).catch(() => {});
      await channel.setName(("archived-" + channel.name).slice(0, 100)).catch(() => {});
    }
  }
  state.registrations = state.registrations.filter(r => r.team.toLowerCase() !== reg.team.toLowerCase());
  delete state.scores[reg.team];
  save();
  await refreshPanel(client);
  await refreshLeaderboard(guild).catch(() => {});
  return { ok: true, team: reg.team, cancelled };
}
function getRegisteredTeams() {
  return state.registrations.map(r => ({ team: r.team, gameUID: r.gameUID || r.captainUID || "N/A", captainId: r.discordUserId, teammateId: r.teammateDiscordUserId || null, score: state.scores[r.team] || 0 }));
}
async function leaderboard(i) {
async function removeTeam(i, client) {
  const name = i.options.getString("team", true).trim();
  const reg = state.registrations.find(r => r.team.toLowerCase() === name.toLowerCase());
  if (!reg) return i.reply({ content: "Nuk u gjet ekipi **" + name + "** ne kete turnament.", ephemeral: true });

  const relatedMatches = state.matches.filter(m => m.team1.team.toLowerCase() === reg.team.toLowerCase() || m.team2.team.toLowerCase() === reg.team.toLowerCase());
  const cancelled = [];
  for (const match of relatedMatches) {
    if (match.status === "finished" || match.status === "cancelled") continue;
    match.status = "cancelled";
    match.cancelledAt = new Date().toISOString();
    match.cancelledReason = "Team removed by tournament Owner";
    cancelled.push(match);
    const channel = await client.channels.fetch(match.channelId).catch(() => null);
    if (channel) {
      const memberIds = [
        ...(match.team1.players || []), ...(match.team2.players || []),
        ...(match.team1.members || []), ...(match.team2.members || [])
      ];
      for (const userId of new Set(memberIds)) {
        await channel.permissionOverwrites.edit(userId, { ViewChannel: true, ReadMessageHistory: true, SendMessages: false, AttachFiles: false }).catch(() => {});
      }
      await updateMatchMessage(channel, match).catch(() => {});
      await channel.send({ embeds: [new EmbedBuilder().setColor(RED).setTitle("🚫 NDESHJA U ANULUA").setDescription("Ekipi **" + reg.team + "** u hoq nga turnamenti nga Owner. Ky ticket eshte mbyllur per mesazhe.") ] }).catch(() => {});
      await channel.setName(("archived-" + channel.name).slice(0, 100)).catch(() => {});
    }
  }

  state.registrations = state.registrations.filter(r => r.team.toLowerCase() !== reg.team.toLowerCase());
  delete state.scores[reg.team];
  save();
  await refreshPanel(client);
  await refreshLeaderboard(i.guild).catch(() => {});
  return i.reply({
    content: "Ekipi **" + reg.team + "** u hoq nga turnamenti.\n" +
      "• Ticket-e aktive te anuluara dhe te mbyllura: **" + cancelled.length + "**\n" +
      "• Pikët e ekipit u hoqen nga leaderboard.\n" +
      "• Ndeshjet e perfunduara mbeten ne historik.",
    ephemeral: true
  });
}

  const entries = Object.entries(state.scores).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return i.reply({ content: "Ende nuk ka ekipe me pike.", ephemeral: true });
  const lines = entries.map((e, n) => (n + 1) + ". **" + e[0] + "** — " + e[1] + " pike");
  return i.reply({ embeds: [new EmbedBuilder().setColor(RED).setTitle("🏆 MADARA DUO LEADERBOARD").setDescription(lines.join("\n"))] });
}
const commands = [
  new SlashCommandBuilder().setName("tournament").setDescription("Menaxho turnamentin DUO.")
    .addSubcommand(s => s.setName("open").setDescription("Hap regjistrimet DUO.").addStringOption(o => o.setName("titulli").setDescription("Emri i turnamentit").setRequired(false).setMaxLength(100)))
    .addSubcommand(s => s.setName("close").setDescription("Mbyll regjistrimet DUO."))
    .addSubcommand(s => s.setName("list").setDescription("Shfaq ekipet e regjistruara."))
    .addSubcommand(s => s.setName("teams").setDescription("Shfaq te gjitha skuadrat dhe lojtaret e regjistruar."))
    .addSubcommand(s => s.setName("remove").setDescription("Owner: hiq nje ekip nga turnamenti.").addStringOption(o => o.setName("team").setDescription("Emri ekzakt i ekipit").setRequired(true).setMaxLength(40)))
    .addSubcommand(s => s.setName("decide").setDescription("Stafi vendos fituesin kur votat jane barazim.").addStringOption(o => o.setName("match_id").setDescription("ID e ndeshjes").setRequired(true)).addIntegerOption(o => o.setName("fituesi").setDescription("1 per Team 1, 2 per Team 2").setRequired(true).setMinValue(1).setMaxValue(2)))
    .addSubcommand(s => s.setName("leaderboard").setDescription("Shfaq renditjen me pike."))
].map(c => c.toJSON());

function registerTournament(client) {
  load();
  client.guilds.fetch(process.env.GUILD_ID).then(guild => refreshLeaderboard(guild)).catch(e => console.error("Leaderboard init failed:", e));
  client.on("messageCreate", async message => {
    if (message.author.bot || !message.guild) return;
    const match = state.matches.find(m => m.channelId === message.channelId && m.status === "waiting-proof");
    if (!match || !message.attachments.some(a => a.contentType?.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(a.name || a.url))) return;
    match.proofMessageId = message.id; match.status = "voting"; save();
    await message.channel.send({ embeds: [new EmbedBuilder().setColor(RED).setTitle("📸 PROVA U PRANUA").setDescription("Screenshot-i u dergua. Tani perfaqesuesit e dy ekipeve votojne per fituesin.")], components: matchButtons(match) });
    await updateMatchMessage(message.channel, match).catch(() => {});
  });
  client.on("interactionCreate", async i => {
    try {
      if (i.isButton() && i.customId.startsWith("madara_match_vote_")) return handleVote(i, client);
      if (i.isButton() && i.customId === "madara_team_invite") {
        const reg = state.registrations.find(r => r.discordUserId === i.user.id);
        if (!reg) return i.reply({ content: "Nuk u gjet ekipi yt. Regjistrohu fillimisht.", ephemeral: true });
        if (reg.teammateDiscordUserId) return i.reply({ content: "Shoku yt eshte lidhur tashme me ekipin.", ephemeral: true });
        const modal = new ModalBuilder().setCustomId("madara_team_invite_modal").setTitle("Fto shokun ne ekip");
        modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("teammate_id").setLabel("Discord ID ose @mention").setPlaceholder("Shembull: 123456789012345678").setStyle(TextInputStyle.Short).setRequired(true).setMinLength(17).setMaxLength(25)));
        return i.showModal(modal);
      }
      if (i.isButton() && i.customId.startsWith("madara_team_accept_")) {
        const captainId = i.customId.slice("madara_team_accept_".length);
        const reg = state.registrations.find(r => r.discordUserId === captainId);
        if (!reg || reg.invitedTeammateId !== i.user.id) return i.reply({ content: "Kjo ftese nuk eshte per llogarine tende ose nuk eshte me aktive.", ephemeral: true });
        if (state.registrations.some(r => r.discordUserId === i.user.id || r.teammateDiscordUserId === i.user.id)) return i.reply({ content: "Je lidhur tashme me nje ekip tjeter.", ephemeral: true });
        reg.teammateDiscordUserId = i.user.id; reg.invitedTeammateId = null; reg.teammateAcceptedAt = new Date().toISOString(); save();
        for (const match of state.matches.filter(m => [m.team1.team, m.team2.team].includes(reg.team))) {
          const ch = await client.channels.fetch(match.channelId).catch(() => null);
          if (ch) { await ch.permissionOverwrites.edit(i.user.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true }).catch(() => {}); await ch.send("👥 <@" + i.user.id + "> u lidh me ekipin **" + reg.team + "** dhe tani ka akses ne kete ticket."); }
        }
        await i.message.edit({ content: "✅ <@" + i.user.id + "> pranoi ftesen dhe u lidh me ekipin **" + reg.team + "**.", components: [] }).catch(() => {});
        return i.reply({ content: "U lidhe me ekipin **" + reg.team + "**. Tani ke akses ne ticket-in e tij.", ephemeral: true });
      }
      if (i.isButton() && i.customId === OPEN_ID) {
        if (state.status !== "open") return i.reply({ content: "Regjistrimet jane mbyllur.", ephemeral: true });
        const modal = new ModalBuilder().setCustomId("madara_tournament_modal").setTitle("Regjistrimi DUO");
        const fields = [
          ["team", "Emri i ekipit", "p.sh. MADARA SQUAD", 2, 40],
          ["game_uid", "Free Fire UID", "ID e lojes", 5, 20]
        ];
        modal.addComponents(...fields.map(([id, label, placeholder, min, max]) => new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId(id).setLabel(label).setPlaceholder(placeholder).setStyle(TextInputStyle.Short).setMinLength(min).setMaxLength(max).setRequired(true))));
        return i.showModal(modal);
      }
      if (i.isModalSubmit() && i.customId === "madara_team_invite_modal") {
        const reg = state.registrations.find(r => r.discordUserId === i.user.id);
        if (!reg) return i.reply({ content: "Nuk u gjet regjistrimi yt.", ephemeral: true });
        if (reg.teammateDiscordUserId) return i.reply({ content: "Ekipi yt ka tashme nje shok te lidhur.", ephemeral: true });
        const raw = i.fields.getTextInputValue("teammate_id").trim();
        const teammateId = raw.replace(/[<@!>]/g, "");
        if (!/^\d{17,20}$/.test(teammateId) || teammateId === i.user.id) return i.reply({ content: "Vendos nje Discord ID te vlefshem te nje personi tjeter.", ephemeral: true });
        if (state.registrations.some(r => r.discordUserId === teammateId || r.teammateDiscordUserId === teammateId || r.invitedTeammateId === teammateId)) return i.reply({ content: "Ky person eshte regjistruar ose ka nje ftese aktive ne nje ekip tjeter.", ephemeral: true });
        const member = await i.guild.members.fetch(teammateId).catch(() => null);
        if (!member) return i.reply({ content: "Nuk e gjeta kete person ne serverin MADARA GAMING. Kontrollo Discord ID.", ephemeral: true });
        reg.invitedTeammateId = teammateId; reg.invitedAt = new Date().toISOString(); save();
        const channel = state.panelChannelId ? await i.guild.channels.fetch(state.panelChannelId).catch(() => null) : null;
        if (!channel?.isTextBased()) return i.reply({ content: "Nuk u gjet kanali i regjistrimit. Kontakto stafin.", ephemeral: true });
        await channel.send({ content: "📨 <@" + teammateId + ">, <@" + i.user.id + "> te fton te behesh pjese e ekipit **" + reg.team + "**. Pranoje ftesen me butonin me poshte.", components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("madara_team_accept_" + i.user.id).setLabel("Prano ftesen").setEmoji("✅").setStyle(ButtonStyle.Success))] });
        return i.reply({ content: "Ftesa iu dergua <@" + teammateId + ">. Prit qe ai/ajo ta pranoje.", ephemeral: true });
      }
      if (i.isModalSubmit() && i.customId === "madara_tournament_modal") {
        if (state.status !== "open") return i.reply({ content: "Regjistrimet u mbyllen para se te perfundoje formulari.", ephemeral: true });
        const team = i.fields.getTextInputValue("team").trim();
        const gameUID = i.fields.getTextInputValue("game_uid").trim().replace(/\s/g, "");
        if (!/^\d{5,20}$/.test(gameUID)) return i.reply({ content: "Free Fire UID duhet te jete numerike dhe 5-20 shifra.", ephemeral: true });
        if (state.registrations.some(r => r.team.toLowerCase() === team.toLowerCase() || r.gameUID === gameUID || r.discordUserId === i.user.id)) return i.reply({ content: "Ky emer ekipi, UID ose perdorues eshte regjistruar tashme.", ephemeral: true });
        const registration = { team, gameUID, discordUserId: i.user.id, registeredAt: new Date().toISOString() };
        state.registrations.push(registration);
        save(); await refreshPanel(client);
        const waiting = state.registrations.filter(r => !state.matches.some(m => [m.team1.team, m.team2.team].includes(r.team)));
        let notice = "Ekipi " + team + " u regjistrua. Boti do ta bashkoje automatikisht me ekipin tjeter qe regjistrohet.";
        if (waiting.length >= 2) {
          const one = waiting[0], two = waiting[1];
          const id = String(Date.now()).slice(-8);
          const category = i.guild.channels.cache.find(ch => ch.type === ChannelType.GuildCategory && (ch.name.toLowerCase().includes("tournament") || ch.name.includes("FREE FIRE")));
          const overwrites = [
            { id: i.guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
            { id: i.guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] },
            ...[one.discordUserId, two.discordUserId, one.teammateDiscordUserId, two.teammateDiscordUserId].filter(Boolean).map(uid => ({ id: uid, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] })),
            ...i.guild.roles.cache.filter(r => STAFF.includes(r.name)).map(r => ({ id: r.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles] }))
          ];
          const ch = await i.guild.channels.create({ name: "match-" + safeName(one.team) + "-vs-" + safeName(two.team) + "-" + id, type: ChannelType.GuildText, ...(category ? { parent: category.id } : {}), permissionOverwrites: overwrites, topic: "Ticket privat DUO #" + id + ". Room ID, password dhe screenshot proof." });
          const match = { id, channelId: ch.id, team1: { team: one.team, players: [one.discordUserId] }, team2: { team: two.team, players: [two.discordUserId] }, votes: {}, status: "waiting-proof", createdAt: new Date().toISOString(), pointsAwarded: false };
          state.matches.push(match); save();
          await ch.send({ content: "<@" + one.discordUserId + "> <@" + two.discordUserId + "> — u krijua ndeshja juaj. Dergo Room ID dhe Password ketu. Pas lojes ngarkoni screenshot-in e proves.", embeds: [matchEmbed(match)] });
          notice += "\nNdeshja u krijua automatikisht me **" + one.team + " vs " + two.team + "**: " + ch;
        }
        return i.reply({ content: notice + "\nPasi te regjistrohesh, perdor butonin me poshte per te ftuar shokun ne ekip.", components: inviteButton(), ephemeral: true });
      }
      if (!i.isChatInputCommand() || i.commandName !== "tournament") return;
      const sub = i.options.getSubcommand();
      if (sub === "teams") {
        if (!isStaff(i)) return i.reply({ content: "Vetem stafi mund te shikoje skuadrat e regjistruara.", ephemeral: true });
        return showTeams(i);
      }
      if (sub === "remove") {
        if (!isOwner(i)) return i.reply({ content: "Vetem Owner mund te heqe ekipe nga turnamenti.", ephemeral: true });
        return removeTeam(i, client);
      }
      if (sub === "leaderboard") return leaderboard(i);
      if (sub === "list") {
        if (!isStaff(i)) return i.reply({ content: "Vetem stafi mund te shikoje listen e regjistrimeve.", ephemeral: true });
        return showRegistrations(i);
      }
      if (!isStaff(i)) return i.reply({ content: "Vetem Owner dhe stafi mund ta menaxhojne turnamentin.", ephemeral: true });
      if (sub === "open") return openTournament(i);
      if (sub === "close") {
        if (state.status !== "open") return i.reply({ content: "Regjistrimet jane tashme te mbyllura.", ephemeral: true });
        state.status = "closed"; save(); await refreshPanel(client);
        return i.reply({ content: "Regjistrimet u mbyllen. U regjistruan " + state.registrations.length + " ekipe.", ephemeral: true });
      }
      if (sub === "decide") return decideMatch(i);
    } catch (e) {
      console.error("Tournament system error:", e);
      const p = { content: "Gabim ne sistemin e turnamentit. Kontrollo lejet e botit dhe provo perseri.", ephemeral: true };
      if (i.deferred || i.replied) await i.followUp(p).catch(() => {}); else if (i.isRepliable()) await i.reply(p).catch(() => {});
    }
  });
}
module.exports = { commands, registerTournament, getRegisteredTeams, removeRegisteredTeam };
