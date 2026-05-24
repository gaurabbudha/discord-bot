const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

const wheel = ['🔴', '⚫', '🟢'];

function getColor(pocket) {
  if (pocket === 0) {
    return 'green';
  }

  return pocket % 2 === 1 ? 'red' : 'black';
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('roulette')
    .setDescription('Bet on red, black, or green and spin the wheel')
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('How many coins to stake')
        .setRequired(true)
        .setMinValue(1),
    )
    .addStringOption((option) =>
      option
        .setName('color')
        .setDescription('Pick a winning color')
        .setRequired(true)
        .addChoices(
          { name: '🔴 Red', value: 'red' },
          { name: '⚫ Black', value: 'black' },
          { name: '🟢 Green', value: 'green' },
        ),
    ),

  async execute({ interaction, client }) {
    const amount = interaction.options.getInteger('amount');
    const color = interaction.options.getString('color');
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);

    if (user.wallet < amount) {
      await interaction.reply({
        embeds: [
          createEmbed(
            '🎡 Roulette Failed',
            `You only have ${formatCoins(user.wallet)} in your wallet, so you can’t stake ${formatCoins(amount)}. 🛑`,
            0xff6b6b,
          ),
        ],
      });
      return;
    }

    const pocket = Math.floor(Math.random() * 37);
    const result = getColor(pocket);
    const win = result === color;

    client.economy.removeWallet(interaction.user.id, interaction.guildId, amount);

    if (win) {
      const payout = color === 'green' ? amount * 14 : amount * 2;
      client.economy.addWallet(interaction.user.id, interaction.guildId, payout);
    }

    const finalUser = client.economy.getUser(interaction.user.id, interaction.guildId);
    const title = win ? '🎉 Roulette Win' : '💥 Roulette Loss';
    const colorCode = win ? 0x57cc99 : 0xff6b6b;
    const wheelEmoji = wheel[result === 'red' ? 0 : result === 'black' ? 1 : 2];
    const line = win
      ? `The wheel landed on ${wheelEmoji} **${result}** and you won ${formatCoins(color === 'green' ? amount * 14 : amount * 2)}! 🥳`
      : `The wheel landed on ${wheelEmoji} **${result}** and your ${color} bet missed. 🎡`;

    const embed = createEmbed(title, line, colorCode);
    embed.addFields(
      { name: '🎯 Your Pick', value: color, inline: true },
      { name: '🎡 Result', value: result, inline: true },
      { name: '💳 Wallet', value: formatCoins(finalUser.wallet), inline: true },
    );

    await interaction.reply({ embeds: [embed] });
  },
};
