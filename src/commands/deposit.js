const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('deposit')
    .setDescription('Deposit coins into your bank')
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('How many coins you want to deposit')
        .setRequired(true)
        .setMinValue(1),
    ),

  async execute({ interaction, client }) {
    const amount = interaction.options.getInteger('amount');
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);

    if (user.wallet < amount) {
      const embed = createEmbed(
        '🏦 Deposit Failed',
        `You only have ${formatCoins(user.wallet)} in your wallet, so that deposit can’t go through. 💸`,
        0xff6b6b,
      );
      await interaction.reply({ embeds: [embed] });
      return;
    }

    client.economy.deposit(interaction.user.id, interaction.guildId, amount);

    const embed = createEmbed(
      '🏦 Deposit Successful',
      `You deposited **${formatCoins(amount)}** into your bank vault. Your savings are growing! 🌱`,
      0x57cc99,
    );

    embed.addFields(
      { name: '💳 Wallet', value: formatCoins(user.wallet - amount), inline: true },
      { name: '🏦 Bank', value: formatCoins(user.bank + amount), inline: true },
    );

    await interaction.reply({ embeds: [embed] });
  },
};
