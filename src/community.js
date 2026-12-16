const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const RED = 0xD71920;
const STAFF = ["Owner", "Head Admin", "Moderator"];
const SELF_ROLES = ["VIP", "Pro Player", "Gamer"];
const xp = new Map(), spam = new Map(), warns = new Map();
const commands = [
 new SlashCommandBuilder().setName("help").setDescription("Shfaq komandat e botit."),
 new SlashCommandBuilder().setName("serverinfo").setDescription("Informacion per serverin."),
 new SlashCommandBuilder().setName("staff").setDescription("Shfaq stafin."),
 new SlashCommandBuilder().setName("rules").setDescription("Shfaq rregullat."),
 new SlashCommandBuilder().setName("roles").setDescription("Zgjidh rolin tend."),
 new SlashCommandBuilder().setName("suggest").setDescription("Dergo sugjerim.").addStringOption(o=>o.setName("teksti").setDescription("Sugjerimi").setRequired(true).setMaxLength(900)),
 new SlashCommandBuilder().setName("announce").setDescription("Publiko njoftim.").addStringOption(o=>o.setName("mesazhi").setDescription("Njoftimi").setRequired(true).setMaxLength(1800)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
 new SlashCommandBuilder().setName("poll").setDescription("Krijo sondazh.").addStringOption(o=>o.setName("pyetja").setDescription("Pyetja").setRequired(true).setMaxLength(250)).addStringOption(o=>o.setName("opsioni1").setDescription("Opsioni 1").setRequired(true).setMaxLength(80)).addStringOption(o=>o.setName("opsioni2").setDescription("Opsioni 2").setRequired(true).setMaxLength(80)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
 new SlashCommandBuilder().setName("warn").setDescription("Paralajmero anetar.").addUserOption(o=>o.setName("anetari").setDescription("Anetari").setRequired(true)).addStringOption(o=>o.setName("arsyeja").setDescription("Arsyeja").setRequired(true).setMaxLength(500)).setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
 new SlashCommandBuilder().setName("clear").setDescription("Fshi mesazhe.").addIntegerOption(o=>o.setName("sasia").setDescription("1-100").setRequired(true).setMinValue(1).setMaxValue(100)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
 new SlashCommandBuilder().setName("timeout").setDescription("Vendos timeout.").addUserOption(o=>o.setName("anetari").setDescription("Anetari").setRequired(true)).addIntegerOption(o=>o.setName("minuta").setDescription("Minuta").setRequired(true).setMinValue(1).setMaxValue(40320)).addStringOption(o=>o.setName("arsyeja").setDescription("Arsyeja").setRequired(false).setMaxLength(500)).setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
 new SlashCommandBuilder().setName("kick").setDescription("Largo anetar.").addUserOption(o=>o.setName("anetari").setDescription("Anetari").setRequired(true)).addStringOption(o=>o.setName("arsyeja").setDescription("Arsyeja").setRequired(false).setMaxLength(500)).setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
 new SlashCommandBuilder().setName("rank").setDescription("Shfaq nivelin dhe XP."),
 new SlashCommandBuilder().setName("leaderboard").setDescription("Top 10 anetaret me XP."),
 new SlashCommandBuilder().setName("ownerpanel").setDescription("Hap panelin privat te pronarit te serverit.")
].map(c=>c.toJSON());
function staff(m){return !!(m?.permissions?.has(PermissionFlagsBits.Administrator)||m?.roles?.cache?.some(r=>STAFF.includes(r.name)));}

function isOwner(i){
 const configured=(process.env.OWNER_ID||"").trim();
 return Boolean(i.guild && (i.user.id===i.guild.ownerId || (configured && i.user.id===configured)));
}
function ownerRows(page="overview", teams=[]){
 const rows=[new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("madara_owner_overview").setLabel("Kryesore").setEmoji("🏠").setStyle(ButtonStyle.Danger),
  new ButtonBuilder().setCustomId("madara_owner_members").setLabel("Anetaret").setEmoji("👥").setStyle(ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId("madara_owner_security").setLabel("Siguria").setEmoji("🛡️").setStyle(ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId("madara_owner_bot").setLabel("Bot Control").setEmoji("🤖").setStyle(ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId("madara_owner_logs").setLabel("Audit Logs").setEmoji("📋").setStyle(ButtonStyle.Secondary)
 ),new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("madara_owner_tournamentTeams").setLabel("Remove Team").setEmoji("🏆").setStyle(ButtonStyle.Primary)
 )];
 if(page==="tournamentTeams" && teams.length){
  rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("madara_owner_team_select").setPlaceholder("Zgjidh ekipin qe do te heqesh").addOptions(teams.slice(0,25).map(x=>({label:x.team.slice(0,100),value:x.team.slice(0,100),description:"UID: "+String(x.gameUID).slice(0,40)+" • "+x.score+" pike"})))));
 }
 return rows;
}
async function ownerPanelPayload(guild,page="overview",tournamentApi=null,notice=""){
 const base=new EmbedBuilder().setColor(RED).setTitle("👑 MADARA OWNER PANEL").setFooter({text:"MADARA GAMING • Panel privat"}).setTimestamp();
 if(page==="overview"){
  base.setDescription("Kontrolli kryesor i serverit. Per te pare ose hequr nje skuader, shtyp butonin **Remove Team**.")
   .addFields({name:"👥 Anetare",value:String(guild.memberCount),inline:true},{name:"💬 Kanale",value:String(guild.channels.cache.size),inline:true},{name:"🎭 Role",value:String(guild.roles.cache.size),inline:true},{name:"👑 Pronari",value:"<@"+guild.ownerId+">",inline:true},{name:"🤖 Bot",value:"Aktiv",inline:true},{name:"🆔 Server ID",value:guild.id,inline:true});
 } else if(page==="members"){
  const roles=["Owner","Head Admin","Moderator","VIP","Pro Player","Gamer","Member"];
  base.setTitle("👥 MENAXHIMI I ANETAREVE").setDescription(roles.map(n=>{const r=guild.roles.cache.find(x=>x.name===n);return "**"+n+"**: "+(r?r.members.size:0)+" anetare";}).join("\n")).addFields({name:"Totali",value:String(guild.memberCount),inline:true},{name:"Owner i serverit",value:"<@"+guild.ownerId+">",inline:true});
 } else if(page==="security"){
  const perms=guild.members.me?.permissions;
  const checks=[["Manage Roles",PermissionFlagsBits.ManageRoles],["Manage Channels",PermissionFlagsBits.ManageChannels],["Kick Members",PermissionFlagsBits.KickMembers],["Ban Members",PermissionFlagsBits.BanMembers],["View Audit Log",PermissionFlagsBits.ViewAuditLog]];
  base.setTitle("🛡️ SIGURIA E SERVERIT").setDescription(checks.map(([n,p])=>(perms?.has(p)?"✅ ":"❌ ")+n).join("\n")).addFields({name:"Owner i autorizuar",value:"<@"+guild.ownerId+">",inline:true},{name:"ID shtese OWNER_ID",value:process.env.OWNER_ID?"E konfiguruar":"Nuk eshte vendosur",inline:true});
 } else if(page==="bot"){
  base.setTitle("🤖 KONTROLLI I BOTIT").setDescription(["**Status:** Procesi eshte aktiv nese po sheh kete panel.","**MADARA AI:** "+(process.env.GROQ_API_KEY?"API key eshte vendosur":"Mungon GROQ_API_KEY"),"**Server i lidhur:** "+guild.name,"**Komandat:** /ping, /ai, /setup, /ownerpanel dhe komandat e komunitetit.","","Ky seksion eshte informues; nuk ndryshon konfigurimet ose celesat sekrete."].join("\n"));
 } else if(page==="tournamentTeams"){
  const teams=tournamentApi?.getRegisteredTeams?.()||[];
  base.setTitle("🏆 REMOVE TEAM • SKUADRAT").setDescription(teams.length ? teams.map((x,n)=>"**"+(n+1)+". "+x.team+"**\nUID: \`"+x.gameUID+"\` • "+x.score+" pike\nKapiteni: <@"+x.captainId+"> • Shoku: "+(x.teammateId?"<@"+x.teammateId+">":"Pa shok te lidhur")).join("\n\n").slice(0,3900) : "Nuk ka skuadra te regjistruara ne kete turnament.");
  if(notice)base.addFields({name:"Veprimi i fundit",value:notice.slice(0,1000)});
  if(teams.length>25)base.setFooter({text:"Shfaqen 25 skuadrat e para nga "+teams.length+"."});
 } else if(page==="logs"){
  base.setTitle("📋 AUDIT LOGS");
  try{const logs=await guild.fetchAuditLogs({limit:8});const lines=[...logs.entries.values()].slice(0,8).map(e=>"• **"+e.action+"** — "+(e.executor?e.executor.tag:"I panjohur")+" <t:"+Math.floor(e.createdTimestamp/1000)+":R>");base.setDescription(lines.join("\n")||"Nuk ka veprime te fundit.");}
  catch(e){base.setDescription("Nuk mund te lexoj Audit Logs. Jepi botit lejen **View Audit Log**.");}
 }
 return {embeds:[base],components:ownerRows(page,tournamentApi?.getRegisteredTeams?.()||[]),ephemeral:true};
}

function level(n){return Math.floor(Math.sqrt((n||0)/100));}
async function log(g,t,d){const c=g.channels.cache.find(x=>x.name==="📋・mod-logs"&&x.isTextBased());if(c)await c.send({embeds:[new EmbedBuilder().setColor(RED).setTitle(t).setDescription(String(d).slice(0,3500)).setTimestamp()]}).catch(()=>{});}
async function publishRules(ch){if(!ch?.isTextBased())return;const m=await ch.messages.fetch({limit:30}).catch(()=>null);if(m?.some(x=>x.author.id===ch.client.user.id&&x.embeds.some(e=>e.title==="📜 RREGULLAT E MADARA GAMING")))return;await ch.send({embeds:[new EmbedBuilder().setColor(RED).setTitle("📜 RREGULLAT E MADARA GAMING").setDescription(["**1. Respekto te gjithe** — pa fyerje apo ngacmime.","**2. Pa spam** — mos perserit mesazhe ose ping.","**3. Pa mashtrime** — ndalohet promovimi i cheat-eve.","**4. Pa reklama pa leje** — mos posto linke promocionale.","**5. Perdore kanalin e duhur**.","**6. Ruaj privatesine** — mos publiko te dhena personale.","**7. Ndiq udhezimet e stafit** — ankesat me ticket.","**8. Fair play** — respekto lojtaret e tjere."].join("\n")).setFooter({text:"MADARA GAMING • Shkeljet mund te sjellin masa moderimi."})]});}
async function publishRolePanel(ch){if(!ch?.isTextBased())return;const m=await ch.messages.fetch({limit:30}).catch(()=>null);if(m?.some(x=>x.author.id===ch.client.user.id&&x.embeds.some(e=>e.title==="🎭 ZGJIDH ROLIN TEND")))return;const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("madara_role_VIP").setLabel("VIP").setEmoji("⭐").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("madara_role_Pro Player").setLabel("Pro Player").setEmoji("🏆").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("madara_role_Gamer").setLabel("Gamer").setEmoji("🎮").setStyle(ButtonStyle.Success));await ch.send({embeds:[new EmbedBuilder().setColor(RED).setTitle("🎭 ZGJIDH ROLIN TEND").setDescription("Shtyp butonin per te marre ose hequr rolin.")],components:[row]});}
async function onInteraction(i,client,tournamentApi){
 if(i.isStringSelectMenu()&&i.customId==="madara_owner_team_select"){
  if(!isOwner(i))return i.reply({content:"⛔ Vetem Owner-i i autorizuar mund ta perdore kete panel.",ephemeral:true});
  const team=i.values[0];
  return i.update({embeds:[new EmbedBuilder().setColor(RED).setTitle("⚠️ KONFIRMO HEQJEN E SKUADRES").setDescription("A je i sigurt qe do te heqesh skuadren **"+team+"** nga turnamenti?\n\nPiket e saj do te hiqen dhe ndeshjet aktive do te anulohen.")],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("madara_owner_remove_confirm_"+Buffer.from(team).toString("base64url")).setLabel("Po, hiqe skuadren").setStyle(ButtonStyle.Danger),new ButtonBuilder().setCustomId("madara_owner_remove_cancel").setLabel("Anulo").setStyle(ButtonStyle.Secondary))]});
 }
 if(i.isButton()&&i.customId==="madara_owner_remove_cancel"){
  if(!isOwner(i))return i.reply({content:"Vetem Owner.",ephemeral:true});
  const payload=await ownerPanelPayload(i.guild,"tournamentTeams",tournamentApi);
  return i.update({embeds:payload.embeds,components:payload.components});
 }
 if(i.isButton()&&i.customId.startsWith("madara_owner_remove_confirm_")){
  if(!isOwner(i))return i.reply({content:"Vetem Owner.",ephemeral:true});
  if(!tournamentApi?.removeRegisteredTeam)return i.reply({content:"Funksioni i turnamentit nuk eshte gati. Bej restart botit.",ephemeral:true});
  const encoded=i.customId.slice("madara_owner_remove_confirm_".length);
  const team=Buffer.from(encoded,"base64url").toString("utf8");
  await i.deferUpdate();
  const result=await tournamentApi.removeRegisteredTeam(i.guild,client,team);
  const payload=await ownerPanelPayload(i.guild,"tournamentTeams",tournamentApi,result.ok?"U hoq skuadra "+result.team+". Ticket-e aktive te anuluara: "+result.cancelled+".":result.message);
  return i.editReply({embeds:payload.embeds,components:payload.components});
 }
 if(i.isButton()&&i.customId.startsWith("madara_owner_")){
  if(!isOwner(i))return i.reply({content:"⛔ Vetem Owner-i i autorizuar mund ta perdore kete panel.",ephemeral:true});
  const page=i.customId.slice("madara_owner_".length);
  const payload=await ownerPanelPayload(i.guild,page,tournamentApi);
  return i.update({embeds:payload.embeds,components:payload.components});
 }
 if(i.isButton()&&i.customId.startsWith("madara_role_")){const n=i.customId.slice(12);if(!SELF_ROLES.includes(n))return;const r=i.guild.roles.cache.find(x=>x.name===n);if(!r)return i.reply({content:"Roli mungon. Kerko nga stafi te beje /setup.",ephemeral:true});if(i.member.roles.cache.has(r.id)){await i.member.roles.remove(r);return i.reply({content:"Roli "+n+" u hoq.",ephemeral:true});}await i.member.roles.add(r);return i.reply({content:"Tani ke rolin "+n+".",ephemeral:true});}
 if(!i.isChatInputCommand())return;const n=i.commandName,g=i.guild;
 if(n==="ownerpanel"){
  if(!isOwner(i))return i.reply({content:"⛔ Vetem pronari i serverit ose ID-ja e autorizuar OWNER_ID mund ta hape panelin.",ephemeral:true});
  const payload=await ownerPanelPayload(g,"overview",tournamentApi);
  return i.reply(payload);
 }
 if(n==="help")return i.reply({embeds:[new EmbedBuilder().setColor(RED).setTitle("🤖 MADARA BOT • KOMANDAT").setDescription("**Komuniteti:** /serverinfo /staff /rules /roles /suggest\n**Aktiviteti:** /rank /leaderboard\n**Moderimi:** /warn /clear /timeout /kick\n**Administrimi:** /announce /poll /setup\n**AI:** /ai ose shkruaj te #🤖・madara-ai\n**Kontroll:** /ping")],ephemeral:true});
 if(n==="serverinfo")return i.reply({embeds:[new EmbedBuilder().setColor(RED).setTitle("📊 "+g.name).setThumbnail(g.iconURL()).addFields({name:"Anetare",value:String(g.memberCount),inline:true},{name:"Kanale",value:String(g.channels.cache.size),inline:true},{name:"Role",value:String(g.roles.cache.size),inline:true},{name:"Krijuar",value:"<t:"+Math.floor(g.createdTimestamp/1000)+":D>",inline:true})],ephemeral:true});
 if(n==="staff")return i.reply({embeds:[new EmbedBuilder().setColor(RED).setTitle("🛡️ STAFI MADARA").setDescription(STAFF.map(x=>{const r=g.roles.cache.find(y=>y.name===x);return (r?"<@&"+r.id+">":x)+": "+(r?r.members.size:0)+" anetare";}).join("\n"))],ephemeral:true});
 if(n==="rules"||n==="roles"){const nm=n==="rules"?"📜・server-rules":"🎭・choose-your-role",c=g.channels.cache.find(x=>x.name===nm);return i.reply({content:c?"Shiko ketu: <#"+c.id+">":"Kanali nuk u gjet. Kerko /setup.",ephemeral:true});}
 if(n==="suggest"){const c=g.channels.cache.find(x=>x.name==="💡・suggestions"&&x.isTextBased());if(!c)return i.reply({content:"Mungon kanali i sugjerimeve. Bej /setup.",ephemeral:true});const m=await c.send({embeds:[new EmbedBuilder().setColor(RED).setTitle("💡 Sugjerim i ri").setDescription(i.options.getString("teksti",true)).addFields({name:"Dergoi",value:String(i.user),inline:true},{name:"Statusi",value:"Ne shqyrtim",inline:true}).setTimestamp()]});await m.react("👍");await m.react("👎");return i.reply({content:"Sugjerimi u dergua: "+m.url,ephemeral:true});}
 if(n==="announce"){if(!staff(i.member))return i.reply({content:"Vetem stafi.",ephemeral:true});const c=g.channels.cache.find(x=>x.name==="📢・announcements"&&x.isTextBased());if(!c)return i.reply({content:"Kanali nuk u gjet.",ephemeral:true});await c.send({embeds:[new EmbedBuilder().setColor(RED).setTitle("📢 NJOFTIM MADARA GAMING").setDescription(i.options.getString("mesazhi",true)).setFooter({text:"Nga "+i.user.username}).setTimestamp()]});return i.reply({content:"Njoftimi u publikua.",ephemeral:true});}
 if(n==="poll"){const q=i.options.getString("pyetja",true),a=i.options.getString("opsioni1",true),b=i.options.getString("opsioni2",true);const m=await i.channel.send({embeds:[new EmbedBuilder().setColor(RED).setTitle("📊 SONDazh").setDescription("**"+q+"**\n\n👍 "+a+"\n👎 "+b)]});await m.react("👍");await m.react("👎");return i.reply({content:"Sondazhi u krijua.",ephemeral:true});}
 if(n==="warn"){const u=i.options.getUser("anetari",true),r=i.options.getString("arsyeja",true),k=g.id+":"+u.id,a=warns.get(k)||[];a.push(r);warns.set(k,a);await u.send("Ke marre paralajmerim ne "+g.name+". Arsyeja: "+r).catch(()=>{});await log(g,"⚠️ Paralajmerim",u+" nga "+i.user+": "+r);return i.reply({content:u+" u paralajmerua.",ephemeral:true});}
 if(n==="clear"){const d=await i.channel.bulkDelete(i.options.getInteger("sasia",true),true);await log(g,"🧹 Pastrim",i.user+" fshiu "+d.size+" mesazhe.");return i.reply({content:"U fshine "+d.size+" mesazhe.",ephemeral:true});}
 if(n==="timeout"){const u=i.options.getUser("anetari",true),m=await g.members.fetch(u.id),mins=i.options.getInteger("minuta",true),r=i.options.getString("arsyeja")||"Pa arsye";if(!m.moderatable)return i.reply({content:"Nuk mund ta vendos ne timeout. Kontrollo hierarkine e roleve.",ephemeral:true});await m.timeout(mins*60000,r);await log(g,"⏳ Timeout",u+" per "+mins+" minuta nga "+i.user);return i.reply({content:u+" u vendos ne timeout per "+mins+" minuta.",ephemeral:true});}
 if(n==="kick"){const u=i.options.getUser("anetari",true),m=await g.members.fetch(u.id),r=i.options.getString("arsyeja")||"Pa arsye";if(!m.kickable)return i.reply({content:"Nuk mund ta largoj kete anetar.",ephemeral:true});await m.kick(r);await log(g,"👢 Anetar i larguar",u.tag+" nga "+i.user+": "+r);return i.reply({content:u.tag+" u largua.",ephemeral:true});}
 if(n==="rank"){const p=xp.get(g.id+":"+i.user.id)||0;return i.reply({embeds:[new EmbedBuilder().setColor(RED).setTitle("🏅 Niveli yt").setDescription("Niveli: "+level(p)+"\nXP: "+p)],ephemeral:true});}
 if(n==="leaderboard"){const a=[...xp.entries()].filter(x=>x[0].startsWith(g.id+":")).sort((x,y)=>y[1]-x[1]).slice(0,10);return i.reply({embeds:[new EmbedBuilder().setColor(RED).setTitle("🏆 TOP 10").setDescription(a.length?a.map((x,j)=>"**"+(j+1)+".** <@"+x[0].split(":")[1]+"> — "+x[1]+" XP").join("\n"):"Ende nuk ka aktivitet.")],ephemeral:true});}
}
function registerCommunity(client,tournamentApi){
 client.on("interactionCreate",async i=>{try{await onInteraction(i,client,tournamentApi);}catch(e){console.error("Community command:",e);const p={content:"Veprimi deshtoi. Kontrollo lejet e botit.",ephemeral:true};if(i.deferred||i.replied)await i.followUp(p).catch(()=>{});else if(i.isRepliable())await i.reply(p).catch(()=>{});}});
 client.on("guildMemberAdd",async m=>{const r=m.guild.roles.cache.find(x=>x.name==="Member");if(r)await m.roles.add(r).catch(()=>{});});
 client.on("guildMemberRemove",async m=>{const c=m.guild.channels.cache.find(x=>x.name==="👋・welcome"&&x.isTextBased());if(c)await c.send({embeds:[new EmbedBuilder().setColor(0x777777).setTitle("Anetar u largua").setDescription(m.user.tag+" u largua nga MADARA GAMING.")]}).catch(()=>{});await log(m.guild,"Anetar u largua",m.user.tag);});
 client.on("messageCreate",async m=>{if(!m.guild||m.author.bot||m.guild.id!==process.env.GUILD_ID)return;const k=m.guild.id+":"+m.author.id,now=Date.now(),d=spam.get(k)||{times:[],last:""};d.times=d.times.filter(t=>now-t<8000);d.times.push(now);if((d.times.length>=6||(m.content.length>10&&d.last===m.content))&&!staff(m.member)){await m.delete().catch(()=>{});await log(m.guild,"🚨 Anti-spam",m.author+" u bllokua nga filtri ne "+m.channel);return;}d.last=m.content;spam.set(k,d);if(m.content.trim().length>=5){const old=xp.get(k)||0,next=old+10;xp.set(k,next);if(level(next)>level(old))await m.channel.send("🎉 "+m.author+" kalove ne nivelin "+level(next)+"!").catch(()=>{});}});
 client.on("messageDelete",async m=>{if(m.guild&&!m.author?.bot)await log(m.guild,"🗑️ Mesazh i fshire","Autori: "+(m.author||"I panjohur")+"\nKanali: "+m.channel+"\n"+(m.content||"Pa tekst").slice(0,1000));});
}
module.exports={commands,registerCommunity,publishRules,publishRolePanel};
