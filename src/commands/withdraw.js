const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('withdraw')
    .setDescription('Withdraw coins from your bank')
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('How many coins you want to withdraw')
        .setRequired(true)
        .setMinValue(1),
    ),

  async execute({ interaction, client }) {
    const amount = interaction.options.getInteger('amount');
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);

    if (user.bank < amount) {
      const embed = createEmbed(
        '🏦 Withdraw Failed',
        `Your bank only has ${formatCoins(user.bank)}, so you can’t withdraw that much. 🏛️`,
        0xff6b6b,
      );
      await interaction.reply({ embeds: [embed] });
      return;
    }

    client.economy.withdraw(interaction.user.id, interaction.guildId, amount);

    const embed = createEmbed(
      '🏦 Withdrawal Successful',
      `You withdrew **${formatCoins(amount)}** from your bank. Your wallet is ready to spend! 💸`,
      0x00bbf9,
    );

    embed.addFields(
      { name: '💳 Wallet', value: formatCoins(user.wallet + amount), inline: true },
      { name: '🏦 Bank', value: formatCoins(user.bank - amount), inline: true },
    );

    await interaction.reply({ embeds: [embed] });
  },
};
