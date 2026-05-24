const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('See the richest players in the server'),

  async execute({ interaction, client }) {
    const leaderboard = client.economy.getLeaderboard();
    const top = leaderboard.slice(0, 10);

    if (top.length === 0) {
      await interaction.reply({ embeds: [createEmbed('🏆 Leaderboard', 'No players have joined the economy yet. Start earning coins first! 🚀', 0x00bbf9)] });
      return;
    }

    const lines = top
      .map((entry, index) => `${index + 1}. <@${entry.userId}> — ${formatCoins(entry.balance)}`)
      .join('\n');

    const embed = createEmbed('🏆 Richest Players', `Top 10 wallets and bank balances in this server:\n\n${lines}`, 0xf9c74f);

    await interaction.reply({ embeds: [embed] });
  },
};
