const {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionFlagsBits,
  PermissionsBitField,
  EmbedBuilder,
} = require("discord.js");

const { BOT_TOKEN, GUILD_ID } = process.env;
if (!BOT_TOKEN || !GUILD_ID) {
  console.error("Missing BOT_TOKEN or GUILD_ID.");
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

const rolesToCreate = [
  { name: "Owner", color: 0xD71920, hoist: true },
  { name: "Head Admin", color: 0xE67E22, hoist: true },
  { name: "Moderator", color: 0x3498DB, hoist: true },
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

async function postOnce(channel, marker, payload) {
  if (!channel || !channel.isTextBased()) return;
  const recent = await channel.messages.fetch({ limit: 30 });
  const targetTitle = payload.embeds?.[0]?.data?.title;
  if (recent.some((message) => message.author.id === client.user.id && message.embeds.some((embed) => embed.title === targetTitle))) {
    console.log("Pinned content already exists:", marker);
    return;
  }
  const message = await channel.send(payload);
  await message.pin().catch((error) => console.log("Could not pin message:", error.message));
  console.log("Posted server guide:", marker);
}

async function publishServerGuides(guild) {
  await guild.channels.fetch();
  const byName = (name) => guild.channels.cache.find((channel) => channel.name === name);

  const welcome = new EmbedBuilder()
    .setColor(0xD71920)
    .setTitle("🔥 Mire se erdhe ne MADARA GAMING!")
    .setDescription([
      "Komuniteti yne eshte per lojtaret e Free Fire qe duan te luajne, te gjejne skuader dhe te marrin pjese ne evente.",
      "",
      "**Fillo ketu:**",
      "1. Lexo 📜・server-rules.",
      "2. Zgjidh rolin tend te 🎭・choose-your-role.",
      "3. Prezantohu ne 💭・general-chat.",
      "4. Per skuader, shkruaj te 🤝・find-a-team.",
      "",
      "Respekto lojtaret dhe luaj fair. GLHF! 🏆",
      "",
    ].join("\n"))
    .setFooter({ text: "MADARA GAMING • Free Fire Community" });

  const rules = new EmbedBuilder()
    .setColor(0xE67E22)
    .setTitle("📜 Rregullat e MADARA GAMING")
    .setDescription([
      "**1. Respekti** — Mos ofendo, kerceno ose ngacmo anetaret.",
      "**2. Pa spam** — Mos perserit mesazhe dhe mos bej ping pa arsye.",
      "**3. Pa mashtrime** — Ndalohet promovimi i cheat-eve, hack-eve dhe llogarive te vjedhura.",
      "**4. Pa reklama** — Mos posto reklama ose invite pa lejen e stafit.",
      "**5. Privatesia** — Mos publiko te dhena personale ose biseda private pa leje.",
      "**6. Free Fire fair play** — Respekto lojtaret dhe rregullat e turneve.",
      "**7. Ndiq udhezimet e stafit** — Nese ke problem, hap nje ticket te 🎟️・open-a-ticket.",
      "",
      "Shkeljet mund te sjellin paralajmerim, mute ose perjashtim.",
      "",
    ].join("\n"))
    .setFooter({ text: "Duke qendruar ne server, pranon keto rregulla." });

  const announcements = new EmbedBuilder()
    .setColor(0xD71920)
    .setTitle("📢 MADARA GAMING eshte hapur!")
    .setDescription([
      "Mire se erdhet ne komunitetin tone Free Fire!",
      "Se shpejti do te publikojme njoftime per scrims, rank push dhe turne.",
      "Kontrolloni kete kanal per lajmet zyrtare.",
      "",
    ].join("\n"))
    .setFooter({ text: "MADARA GAMING • Play together. Win together." });

  const roles = new EmbedBuilder()
    .setColor(0x9B59B6)
    .setTitle("🎭 Zgjidh rolin tend")
    .setDescription([
      "Per momentin, kerko rolin qe deshiron nga nje moderator:",
      "",
      "👑 **Owner** — Pronari i serverit",
      "🛡️ **Head Admin / Moderator** — Stafi i serverit",
      "⭐ **VIP** — Anetar VIP",
      "🏆 **Pro Player** — Lojtar kompetitiv",
      "🎮 **Gamer** — Lojtar i komunitetit",
      "👤 **Member** — Anetar i komunitetit",
      "",
      "Mos kerko role stafi nese nuk je pjese e stafit.",
      "",
    ].join("\n"))
    .setFooter({ text: "MADARA GAMING • Role guide" });

  await postOnce(byName("👋・welcome"), "MADARA_WELCOME_V1", { embeds: [welcome] });
  await postOnce(byName("📜・server-rules"), "MADARA_RULES_V1", { embeds: [rules] });
  await postOnce(byName("📢・announcements"), "MADARA_ANNOUNCEMENT_V1", { embeds: [announcements] });
  await postOnce(byName("🎭・choose-your-role"), "MADARA_ROLES_V1", { embeds: [roles] });
}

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
        permissions: new PermissionsBitField([]),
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

  // Owner is reserved exclusively for the actual Discord server owner.
  const ownerMember = await guild.members.fetch(guild.ownerId);
  const allMembers = await guild.members.fetch();
  for (const member of allMembers.values()) {
    if (member.id !== guild.ownerId && member.roles.cache.has(roleMap.Owner.id)) {
      await member.roles.remove(roleMap.Owner, "Owner role is reserved for the server owner only");
      console.log("Removed Owner role from:", member.user.tag);
    }
  }
  if (!ownerMember.roles.cache.has(roleMap.Owner.id)) {
    await ownerMember.roles.add(roleMap.Owner, "Assign Owner role only to the server owner");
    console.log("Assigned Owner role to server owner:", ownerMember.user.tag);
  } else {
    console.log("Owner role is correctly assigned to the server owner only.");
  }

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

  const botTextPermissions = {
    ViewChannel: true,
    SendMessages: true,
    EmbedLinks: true,
    ReadMessageHistory: true,
    ManageMessages: true,
  };
  for (const channel of guild.channels.cache.values()) {
    if (channel.type === ChannelType.GuildText) {
      await channel.permissionOverwrites.edit(botMember.id, botTextPermissions)
        .catch((error) => console.log("Could not set bot permissions for", channel.name, error.message));
    }
  }

  await publishServerGuides(guild);
  console.log("MADARA GAMING setup, roles, channels, welcome and rules are ready.");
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


