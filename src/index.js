require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  ChannelType,
  PermissionFlagsBits,
  PermissionsBitField,
} = require("discord.js");

const { BOT_TOKEN, CLIENT_ID, GUILD_ID } = process.env;

if (!BOT_TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error("Missing BOT_TOKEN, CLIENT_ID, or GUILD_ID in environment.");
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const commands = [
  new SlashCommandBuilder()
    .setName("setup")
    .setDescription("Creates the MADARA GAMING roles, categories, and channels.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Checks whether MADARA GAMING BOT is online."),
].map((command) => command.toJSON());

const roleDefinitions = [
  { name: "Owner", color: 0xD71920, hoist: true },
  {
    name: "Head Admin",
    color: 0xE67E22,
    hoist: true,
    permissions: [
      PermissionFlagsBits.ManageChannels,
      PermissionFlagsBits.ManageRoles,
      PermissionFlagsBits.KickMembers,
      PermissionFlagsBits.ModerateMembers,
      PermissionFlagsBits.ManageMessages,
      PermissionFlagsBits.ViewAuditLog,
    ],
  },
  {
    name: "Moderator",
    color: 0x3498DB,
    hoist: true,
    permissions: [
      PermissionFlagsBits.KickMembers,
      PermissionFlagsBits.ModerateMembers,
      PermissionFlagsBits.ManageMessages,
      PermissionFlagsBits.ViewAuditLog,
    ],
  },
  { name: "VIP", color: 0xF1C40F, hoist: true },
  { name: "Pro Player", color: 0x9B59B6, hoist: true },
  { name: "Gamer", color: 0x2ECC71 },
  { name: "Member", color: 0x95A5A6 },
];

const categoryDefinitions = [
  {
    name: "📌 START HERE",
    channels: [
      { name: "👋・welcome", type: "text", readonly: true },
      { name: "📜・server-rules", type: "text", readonly: true },
      { name: "📢・announcements", type: "text", readonly: true },
      { name: "🎭・choose-your-role", type: "text" },
    ],
  },
  {
    name: "💬 COMMUNITY",
    channels: [
      { name: "💭・general-chat", type: "text" },
      { name: "😂・memes", type: "text" },
      { name: "📸・screenshots", type: "text" },
      { name: "🤝・find-a-team", type: "text" },
    ],
  },
  {
    name: "🔥 FREE FIRE",
    channels: [
      { name: "🔥・free-fire-chat", type: "text" },
      { name: "🏆・rank-push", type: "text" },
      { name: "⚔️・scrims", type: "text" },
      { name: "🎬・gameplay-clips", type: "text" },
      { name: "🥇・tournament-results", type: "text", readonly: true },
    ],
  },
  {
    name: "🔊 VOICE",
    channels: [
      { name: "🎮・Lobby", type: "voice" },
      { name: "🔴・Squad 1", type: "voice" },
      { name: "🔵・Squad 2", type: "voice" },
      { name: "🟢・Squad 3", type: "voice" },
      { name: "🏆・Tournament Room", type: "voice" },
    ],
  },
  {
    name: "🎫 SUPPORT",
    channels: [
      { name: "🎟️・open-a-ticket", type: "text" },
      { name: "❓・help", type: "text" },
    ],
  },
  {
    name: "🔒 STAFF ONLY",
    private: true,
    channels: [
      { name: "🔐・staff-chat", type: "text" },
      { name: "🛡️・moderator-room", type: "text" },
      { name: "📋・mod-logs", type: "text" },
      { name: "🔊・staff-voice", type: "voice" },
    ],
  },
];

async function ensureRole(guild, definition) {
  let role = guild.roles.cache.find((item) => item.name === definition.name);
  if (!role) {
    role = await guild.roles.create({
      name: definition.name,
      color: definition.color,
      hoist: Boolean(definition.hoist),
      mentionable: false,
      permissions: new PermissionsBitField(definition.permissions || []),
      reason: "MADARA GAMING initial server setup",
    });
    console.log("Created role:", role.name);
  }
  return role;
}

async function ensureCategory(guild, name, overwrites) {
  let category = guild.channels.cache.find(
    (channel) => channel.type === ChannelType.GuildCategory && channel.name === name
  );
  if (!category) {
    category = await guild.channels.create({
      name,
      type: ChannelType.GuildCategory,
      permissionOverwrites: overwrites,
      reason: "MADARA GAMING initial server setup",
    });
    console.log("Created category:", category.name);
  }
  return category;
}

async function ensureChannel(guild, category, definition, overwrites) {
  const type = definition.type === "voice" ? ChannelType.GuildVoice : ChannelType.GuildText;
  let channel = guild.channels.cache.find(
    (item) => item.parentId === category.id && item.name === definition.name && item.type === type
  );
  if (!channel) {
    const channelOverwrites = [...overwrites];
    if (definition.readonly && type === ChannelType.GuildText) {
      channelOverwrites.push({
        id: guild.roles.everyone.id,
        deny: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.AddReactions],
      });
    }
    channel = await guild.channels.create({
      name: definition.name,
      type,
      parent: category.id,
      permissionOverwrites: channelOverwrites,
      reason: "MADARA GAMING initial server setup",
    });
    console.log("Created channel:", channel.name);
  }
  return channel;
}

async function setupGuild(guild) {
  await guild.roles.fetch();
  await guild.channels.fetch();

  const roles = {};
  for (const definition of roleDefinitions) {
    roles[definition.name] = await ensureRole(guild, definition);
  }

  const everyone = guild.roles.everyone;
  const botMember = await guild.members.fetchMe();
  const staffRoles = [roles.Owner, roles["Head Admin"], roles.Moderator];

  for (const definition of categoryDefinitions) {
    const overwrites = [];
    if (definition.private) {
      overwrites.push({ id: everyone.id, deny: [PermissionFlagsBits.ViewChannel] });
      for (const role of staffRoles) {
        overwrites.push({
          id: role.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.Speak,
          ],
        });
      }
      overwrites.push({
        id: botMember.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.ManageChannels,
        ],
      });
    }

    const category = await ensureCategory(guild, definition.name, overwrites);
    for (const channelDefinition of definition.channels) {
      await ensureChannel(guild, category, channelDefinition, overwrites);
    }
  }

  return roles;
}

client.once("ready", async () => {
  console.log("Logged in as", client.user.tag);
  try {
    const rest = new REST({ version: "10" }).setToken(BOT_TOKEN);
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
    console.log("Slash commands registered for guild", GUILD_ID);
  } catch (error) {
    console.error("Command registration failed:", error);
  }
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "ping") {
    return interaction.reply({ content: "🏆 MADARA GAMING BOT eshte online!", ephemeral: true });
  }

  if (interaction.commandName === "setup") {
    if (interaction.guildId !== GUILD_ID) {
      return interaction.reply({ content: "Ky bot nuk eshte konfiguruar per kete server.", ephemeral: true });
    }
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: "Vetem administratoret mund te perdorin /setup.", ephemeral: true });
    }

    await interaction.reply({
      content: "⏳ Po krijoj rolet, kategorite dhe kanalet e MADARA GAMING...",
      ephemeral: true,
    });

    try {
      await setupGuild(interaction.guild);
      await interaction.editReply("✅ MADARA GAMING u konfigurua! Kontrollo kategorite dhe rolet ne server.");
    } catch (error) {
      console.error("Setup failed:", error);
      await interaction.editReply(
        "❌ Setup nuk perfundoi. Kontrollo lejet e botit dhe sigurohu qe roli i tij eshte mbi rolet qe menaxhon. Gabim: " +
          String(error.message || error).slice(0, 700)
      );
    }
  }
});

client.login(BOT_TOKEN);
