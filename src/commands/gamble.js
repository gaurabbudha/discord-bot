const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins, randomRange } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('gamble')
    .setDescription('Try your luck and win or lose a jackpot')
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('How many coins you want to gamble')
        .setRequired(true)
        .setMinValue(1),
    ),

  async execute({ interaction, client }) {
    const amount = interaction.options.getInteger('amount');
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);

    if (user.wallet < amount) {
      await interaction.reply({
        embeds: [
          createEmbed(
            '🎲 Gamble Failed',
            `You only have ${formatCoins(user.wallet)} in your wallet, so you can’t stake that much. 🎯`,
            0xff6b6b,
          ),
        ],
      });
      return;
    }

    const win = randomRange(0, 100) >= 45;
    const payout = win ? amount * 2 : 0;

    if (win) {
      client.economy.addWallet(interaction.user.id, interaction.guildId, payout);
    } else {
      client.economy.removeWallet(interaction.user.id, interaction.guildId, amount);
    }

    const status = win ? '🎉 You won!' : '💥 You lost this round.';
    const finalWallet = win ? user.wallet + payout : user.wallet - amount;

    const embed = createEmbed(
      '🎲 Gamble Result',
      `${status}\nYou ${win ? 'won' : 'lost'} ${formatCoins(win ? payout : amount)}.`,
      win ? 0x57cc99 : 0xff6b6b,
    );

    embed.addFields({ name: '💳 Wallet', value: formatCoins(finalWallet), inline: true });

    await interaction.reply({ embeds: [embed] });
  },
};
