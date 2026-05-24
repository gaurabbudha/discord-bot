const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('balance')
    .setDescription('Check your wallet, bank, and total savings'),

  async execute({ interaction, client }) {
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);

    const embed = createEmbed(
      '💰 Your Balance',
      `Here’s your current balance, ${interaction.user.username} 🏦`,
      0x00bbf9,
    );

    embed.addFields(
      { name: '💳 Wallet', value: formatCoins(user.wallet), inline: true },
      { name: '🏦 Bank', value: formatCoins(user.bank), inline: true },
      { name: '🧮 Total', value: formatCoins(user.wallet + user.bank), inline: true },
    );

    await interaction.reply({ embeds: [embed] });
  },
};
