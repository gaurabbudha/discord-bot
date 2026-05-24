const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits } = require('discord.js');
const dotenv = require('dotenv');
const Economy = require('./utils/economy');
const { createEmbed } = require('./utils/format');
const { startAdminServer } = require('./server');
const { handlePrefixCommand } = require('./prefix');

dotenv.config();

if (!process.env.DISCORD_TOKEN) {
  throw new Error('Missing DISCORD_TOKEN in environment variables.');
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});

client.commands = new Collection();
client.economy = new Economy(path.join(__dirname, '..', 'data', 'database.sqlite'));

const commandsPath = path.join(__dirname, 'commands');
for (const file of fs.readdirSync(commandsPath).filter((entry) => entry.endsWith('.js'))) {
  const command = require(path.join(commandsPath, file));
  client.commands.set(command.data.name, command);
}

client.once('ready', () => {
  console.log(`✅ ${client.user.tag} is online with ${client.commands.size} slash commands.`);
  startAdminServer(client);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  if (!client.economy.canUseBot(interaction.user.id)) {
    await interaction.reply({
      embeds: [
        createEmbed(
          '🚫 Access Restricted',
          'You are banned from using this bot. Contact an admin if you think this is an error.',
          0xff6b6b,
        ),
      ],
      ephemeral: true,
    });
    return;
  }

  const command = client.commands.get(interaction.commandName);

  if (!command) {
    return;
  }

  try {
    await command.execute({ client, interaction });
  } catch (error) {
    console.error(error);

    const fallback = createEmbed(
      '⚠️ Something went wrong',
      'The command hit an unexpected error. Please try again in a moment.',
      0xff6b6b,
    );

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ embeds: [fallback], ephemeral: true });
      return;
    }

    await interaction.reply({ embeds: [fallback], ephemeral: true });
  }
});

client.on('messageCreate', async (message) => {
  await handlePrefixCommand(message, client);
});

client.login(process.env.DISCORD_TOKEN);
