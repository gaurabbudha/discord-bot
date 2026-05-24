const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

const symbols = ['🍒', '🍋', '⭐', '💎', '7️⃣', '🍀', '🪙'];

function rollReel() {
  return symbols[Math.floor(Math.random() * symbols.length)];
}

function getMultiplier(first, second, third) {
  if (first === second && second === third) {
    if (first === '💎') return 12;
    if (first === '7️⃣') return 8;
    return 5;
  }

  if (first === second || second === third || first === third) {
    return 2;
  }

  return 0;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('slots')
    .setDescription('Spin the slot machine and chase a jackpot')
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('How many coins to stake')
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
            '🎰 Slots Failed',
            `You only have ${formatCoins(user.wallet)} in your wallet, so you can’t stake ${formatCoins(amount)}. 🎯`,
            0xff6b6b,
          ),
        ],
      });
      return;
    }

    const first = rollReel();
    const second = rollReel();
    const third = rollReel();
    const multiplier = getMultiplier(first, second, third);

    client.economy.removeWallet(interaction.user.id, interaction.guildId, amount);

    if (multiplier > 0) {
      client.economy.addWallet(interaction.user.id, interaction.guildId, amount * multiplier);
    }

    const finalUser = client.economy.getUser(interaction.user.id, interaction.guildId);
    const title = multiplier >= 8 ? '💎 Mega Jackpot' : multiplier > 0 ? '🎉 Slots Win' : '💸 Slots Loss';
    const color = multiplier >= 8 ? 0xf9c74f : multiplier > 0 ? 0x57cc99 : 0xff6b6b;

    const embed = createEmbed(
      title,
      multiplier > 0
        ? `The reels landed on **${first} ${second} ${third}** and paid **${multiplier}x** your stake! 🎊`
        : `The reels landed on **${first} ${second} ${third}** and came up empty this time. 🎰`,
      color,
    );

    embed.addFields(
      { name: '🎰 Reels', value: `${first} | ${second} | ${third}`, inline: false },
      { name: '💳 Wallet', value: formatCoins(finalUser.wallet), inline: true },
    );

    await interaction.reply({ embeds: [embed] });
  },
};
