const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

const diceFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('dice')
    .setDescription('Bet on a dice total and try to hit the target')
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('How many coins to stake')
        .setRequired(true)
        .setMinValue(1),
    )
    .addIntegerOption((option) =>
      option
        .setName('guess')
        .setDescription('Predict the total of the two dice')
        .setRequired(true)
        .setMinValue(2)
        .setMaxValue(12),
    ),

  async execute({ interaction, client }) {
    const amount = interaction.options.getInteger('amount');
    const guess = interaction.options.getInteger('guess');
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);

    if (user.wallet < amount) {
      await interaction.reply({
        embeds: [
          createEmbed(
            '🎲 Dice Failed',
            `You only have ${formatCoins(user.wallet)} in your wallet, so you can’t stake ${formatCoins(amount)}. 🎯`,
            0xff6b6b,
          ),
        ],
      });
      return;
    }

    const first = Math.floor(Math.random() * 6) + 1;
    const second = Math.floor(Math.random() * 6) + 1;
    const total = first + second;

    client.economy.removeWallet(interaction.user.id, interaction.guildId, amount);

    const hit = total === guess;

    if (hit) {
      client.economy.addWallet(interaction.user.id, interaction.guildId, amount * 2);
    }

    const finalUser = client.economy.getUser(interaction.user.id, interaction.guildId);
    const title = hit ? '🎉 Dice Jackpot' : '💥 Dice Bust';
    const color = hit ? 0x57cc99 : 0xff6b6b;
    const message = hit
      ? `Your lucky roll hit **${guess}** and doubled your stake! ✨`
      : `The dice landed on **${total}**, so your prediction missed by a mile. 🎯`;

    const embed = createEmbed(title, message, color);

    embed.addFields(
      { name: '🎯 Prediction', value: String(guess), inline: true },
      { name: '🎲 Roll', value: `${diceFaces[first - 1]} ${diceFaces[second - 1]} = **${total}**`, inline: true },
      { name: '💳 Wallet', value: formatCoins(finalUser.wallet), inline: true },
    );

    await interaction.reply({ embeds: [embed] });
  },
};
