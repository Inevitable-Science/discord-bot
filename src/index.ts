/*import { ENV } from "./utils/env";

// ---- Discord Helpers ----
import { Client, GatewayIntentBits, ActivityType, ChannelType, BaseInteraction, ChatInputCommandInteraction, CommandInteractionOptionResolver, GuildMember, APIInteractionGuildMember } from "discord.js";
import { REST } from '@discordjs/rest';
import { Routes } from 'discord-api-types/v9';
import { client } from "./utils/client";
// ---- Generic ----
import fs from 'fs';
import path from 'path';
import { Command } from "./utils/types";
__dirname = path.resolve();

// ---- Discord Bot Vars ----
const token = ENV.TOKEN;
const clientId = ENV.CLIENT_ID;

const rest = new REST({ version: '9' }).setToken(token);

const commands: Command[] = [];
const commandFiles = fs.readdirSync('./src/commands').filter(file => file.endsWith('.ts'));

for (const file of commandFiles) {
  const command = require(`./src/commands/${file}`);
  commands.push(command);
}

client.once('clientReady', async () => {
  console.log(`Logged in as ${client.user?.tag}`);

  client.user?.setStatus('idle');
  client.user?.setActivity('DeSci is Inevitable', { type: ActivityType.Custom });
  
  try {
    console.log('Started refreshing application (/) commands.');
    
    await rest.put(
      Routes.applicationCommands(clientId),
      { body: [] },
    );

    const guilds = client.guilds.cache;
    //const guildIds = guildArray;
    for (const guild of guilds) {
      await rest.put(
        Routes.applicationGuildCommands(clientId, guild[1].id),
        { body: commands },
      );
    }

    console.log('Successfully reloaded application (/) commands.');
    const servers = client.guilds.cache.size;
    console.log(`The bot is currently in ${servers} servers.`);
  } catch (error) {
    console.error(error);
  }
});

client.on('interactionCreate', async (interaction: BaseInteraction) => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, options, member } = interaction;
  const command = commands.find(cmd => cmd.name === commandName);

  if (command) {
    try {
      command.execute(interaction, options, member, client);
      console.log(interaction.user.username);
    } catch (error) {
      console.error(error);
      interaction.reply({ content: 'There was an error executing the command.', ephemeral: true });
    }
  }
});

client.login(token);*/






import { ENV } from "./utils/env";
import { Client, GatewayIntentBits, ActivityType, BaseInteraction } from "discord.js";
import { REST } from '@discordjs/rest';
import { Routes } from 'discord-api-types/v9';
import { client } from "./utils/client";
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Command } from "./utils/types";

// Get __dirname for ES modules
__dirname = path.resolve();

// ---- Discord Bot Vars ----
const token = ENV.TOKEN;
const clientId = ENV.CLIENT_ID;

const rest = new REST({ version: '9' }).setToken(token);

// ---- Load Commands ----
const commands: Command[] = [];
const commandsPath = path.join(__dirname, './src/commands');

// Change to .js if you're running compiled code, .ts if running with ts-node
const commandFiles = fs.readdirSync(commandsPath).filter(file => 
  file.endsWith('.ts') // or .ts depending on your setup
);

const fetchCommands = async () => {
  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
  //  const commandModule = require(filePath);
    const commandModule = await import(filePath);
    
    // Handle both default and named exports
    const command = commandModule.default || Object.values(commandModule)[0];
    commands.push(command);
    console.log(`Loaded command: ${command.name}`);
  }
};

// ---- Client Ready Event ----
client.once('clientReady', async () => {
  console.log(`Logged in as ${client.user?.tag}`);

  await fetchCommands();
  console.log(`Total commands loaded: ${commands.length}`);

  client.user?.setStatus('idle');
  client.user?.setActivity('DeSci is Inevitable', { type: ActivityType.Custom });
  
  try {
    console.log('Started refreshing application (/) commands.');
    
    // Clear global commands
    await rest.put(
      Routes.applicationCommands(clientId),
      { body: [] },
    );

    // Register commands to all guilds
    const guilds = client.guilds.cache;
    
    // Format commands for Discord API
    const commandData = commands.map(cmd => ({
      name: cmd.name,
      description: cmd.description,
      options: cmd.options
    }));

    console.log('Registering commands:', commandData);

    for (const [guildId, guild] of guilds) {
      await rest.put(
        Routes.applicationGuildCommands(clientId, guildId),
        { body: commandData },
      );
      console.log(`Registered commands in: ${guild.name}`);
    }

    console.log('Successfully reloaded application (/) commands.');
    console.log(`The bot is currently in ${guilds.size} servers.`);
  } catch (error) {
    console.error('Error registering commands:', error);
  }
});

// ---- Interaction Handler ----
client.on('interactionCreate', async (interaction: BaseInteraction) => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, options, member } = interaction;
  const command = commands.find(cmd => cmd.name === commandName);
  

  if (!command) {
    console.log(`Command not found: ${commandName}`);
    return;
  }

  try {
    await command.execute(interaction, options, member as any, client);
    console.log(`${interaction.user.username} executed: ${commandName}`);
  } catch (error) {
    console.error(`Error executing ${commandName}:`, error);
    
    const replyMethod = interaction.replied || interaction.deferred ? 'followUp' : 'reply';
    await interaction[replyMethod]({ 
      content: 'There was an error executing the command.', 
      ephemeral: true 
    }).catch(console.error);
  }
});

client.login(token);