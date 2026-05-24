const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('See all commands for the economy bank bot'),

  async execute({ client, interaction }) {
    const commands = [...client.commands.values()]
      .map((command) => `/${command.data.name} — ${command.data.description}`)
      .join('\n');

    const embed = createEmbed(
      '📚 Economy Bank Help',
      `You can use either slash commands or prefix commands with this bot: ${client.user.username} 🏦\n\nUse **-help** to see the prefix style, or use **/${client.commands.first().data.name}** for slash commands.\n\n${commands}`,
      0x9b5de5,
    );

    await interaction.reply({ embeds: [embed] });
  },
};
