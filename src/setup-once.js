const {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionFlagsBits,
  PermissionsBitField,
} = require("discord.js");

const { BOT_TOKEN, GUILD_ID } = process.env;
if (!BOT_TOKEN || !GUILD_ID) {
  console.error("Missing BOT_TOKEN or GUILD_ID.");
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const rolesToCreate = [
  { name: "Owner", color: 0xD71920, hoist: true },
  { name: "Head Admin", color: 0xE67E22, hoist: true, permissions: [
    PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageRoles,
    PermissionFlagsBits.KickMembers, PermissionFlagsBits.ModerateMembers,
    PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ViewAuditLog,
  ]},
  { name: "Moderator", color: 0x3498DB, hoist: true, permissions: [
    PermissionFlagsBits.KickMembers, PermissionFlagsBits.ModerateMembers,
    PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ViewAuditLog,
  ]},
  { name: "VIP", color: 0xF1C40F, hoist: true },
  { name: "Pro Player", color: 0x9B59B6, hoist: true },
  { name: "Gamer", color: 0x2ECC71 },
  { name: "Member", color: 0x95A5A6 },
];

const structure = [
  { name: "📌 START HERE", channels: [
    ["👋・welcome", "text", true], ["📜・server-rules", "text", true],
    ["📢・announcements", "text", true], ["🎭・choose-your-role", "text", false],
  ]},
  { name: "💬 COMMUNITY", channels: [
    ["💭・general-chat", "text"], ["😂・memes", "text"],
    ["📸・screenshots", "text"], ["🤝・find-a-team", "text"],
  ]},
  { name: "🔥 FREE FIRE", channels: [
    ["🔥・free-fire-chat", "text"], ["🏆・rank-push", "text"],
    ["⚔️・scrims", "text"], ["🎬・gameplay-clips", "text"],
    ["🥇・tournament-results", "text", true],
  ]},
  { name: "🔊 VOICE", channels: [
    ["🎮・Lobby", "voice"], ["🔴・Squad 1", "voice"],
    ["🔵・Squad 2", "voice"], ["🟢・Squad 3", "voice"],
    ["🏆・Tournament Room", "voice"],
  ]},
  { name: "🎫 SUPPORT", channels: [
    ["🎟️・open-a-ticket", "text"], ["❓・help", "text"],
  ]},
  { name: "🔒 STAFF ONLY", private: true, channels: [
    ["🔐・staff-chat", "text"], ["🛡️・moderator-room", "text"],
    ["📋・mod-logs", "text"], ["🔊・staff-voice", "voice"],
  ]},
];

async function run() {
  const guild = await client.guilds.fetch(GUILD_ID);
  await guild.roles.fetch();
  await guild.channels.fetch();

  const roleMap = {};
  for (const def of rolesToCreate) {
    let role = guild.roles.cache.find((r) => r.name === def.name);
    if (!role) {
      role = await guild.roles.create({
        name: def.name,
        color: def.color,
        hoist: !!def.hoist,
        permissions: new PermissionsBitField(def.permissions || []),
        reason: "MADARA GAMING server setup",
      });
      console.log("Created role:", def.name);
    } else {
      console.log("Role exists:", def.name);
    }
    roleMap[def.name] = role;
  }

  const staffRoles = [roleMap.Owner, roleMap["Head Admin"], roleMap.Moderator];
  const botMember = await guild.members.fetchMe();

  for (const group of structure) {
    let category = guild.channels.cache.find(
      (c) => c.type === ChannelType.GuildCategory && c.name === group.name
    );
    const overwrites = [];
    if (group.private) {
      overwrites.push({ id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] });
      for (const role of staffRoles) {
        overwrites.push({ id: role.id, allow: [
          PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.Connect,
          PermissionFlagsBits.Speak,
        ]});
      }
      overwrites.push({ id: botMember.id, allow: [
        PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels,
      ]});
    }

    if (!category) {
      category = await guild.channels.create({
        name: group.name, type: ChannelType.GuildCategory,
        permissionOverwrites: overwrites,
        reason: "MADARA GAMING server setup",
      });
      console.log("Created category:", group.name);
    } else {
      console.log("Category exists:", group.name);
    }

    for (const [name, kind, readOnly] of group.channels) {
      const type = kind === "voice" ? ChannelType.GuildVoice : ChannelType.GuildText;
      const exists = guild.channels.cache.find(
        (c) => c.parentId === category.id && c.name === name && c.type === type
      );
      if (exists) {
        console.log("Channel exists:", name);
        continue;
      }
      const channelOverwrites = [...overwrites];
      if (readOnly && type === ChannelType.GuildText) {
        channelOverwrites.push({
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.AddReactions],
        });
      }
      await guild.channels.create({
        name, type, parent: category.id,
        permissionOverwrites: channelOverwrites,
        reason: "MADARA GAMING server setup",
      });
      console.log("Created channel:", name);
    }
  }

  console.log("MADARA GAMING setup completed.");
}

client.once("ready", async () => {
  try {
    await run();
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    client.destroy();
  }
});

client.login(BOT_TOKEN);
