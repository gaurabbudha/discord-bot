const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('profile')
    .setDescription('View your economy profile, streaks, and inventory'),

  async execute({ interaction, client }) {
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);
    const inventory = client.economy.getInventory(interaction.user.id, interaction.guildId);
    const inventoryText = inventory.length
      ? inventory.map(([item, count]) => `• ${item} × ${count}`).join('\n')
      : 'No items in inventory yet.';

    const embed = createEmbed(
      '🧾 Economy Profile',
      `Here’s your full profile, ${interaction.user.username} 🏦`,
      0x8ecae6,
    );

    embed.addFields(
      { name: '💳 Wallet', value: formatCoins(user.wallet), inline: true },
      { name: '🏦 Bank', value: formatCoins(user.bank), inline: true },
      { name: '📈 Total Earned', value: formatCoins(user.totalEarned), inline: true },
      { name: '🔥 Daily Streak', value: String(user.dailyStreak), inline: true },
      { name: '💼 Work Streak', value: String(user.workStreak), inline: true },
      { name: '🎒 Inventory', value: inventoryText, inline: false },
    );

    await interaction.reply({ embeds: [embed] });
  },
};
