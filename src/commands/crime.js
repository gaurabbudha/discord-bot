const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins, formatTime, randomRange } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('crime')
    .setDescription('Take a risky job and chase a big payout'),

  async execute({ interaction, client }) {
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);
    const now = Date.now();
    const cooldown = 2 * 60 * 60 * 1000;

    if (now - user.lastCrime < cooldown) {
      const remaining = cooldown - (now - user.lastCrime);
      await interaction.reply({
        embeds: [
          createEmbed(
            '🕵️ Crime Cooldown',
            `You’re still on cooldown. Try again in **${formatTime(remaining)}**.`,
            0xff6b6b,
          ),
        ],
      });
      return;
    }

    const success = randomRange(0, 100) >= 55;

    if (success) {
      const reward = randomRange(120, 320);
      client.economy.addWallet(interaction.user.id, interaction.guildId, reward);
      user.lastCrime = now;
      client.economy.save();

      await interaction.reply({
        embeds: [
          createEmbed(
            '🕵️ Heist Successful',
            `Your risky operation paid off! You stole **${formatCoins(reward)}** and escaped cleanly. 🏃‍♂️`,
            0x57cc99,
          ),
        ],
      });
      return;
    }

    const penalty = randomRange(50, 140);
    client.economy.removeWallet(interaction.user.id, interaction.guildId, penalty);
    user.lastCrime = now;
    client.economy.save();

    await interaction.reply({
      embeds: [
        createEmbed(
          '🚨 Crime Failed',
          `The operation went wrong and you lost **${formatCoins(penalty)}**. Stay sharp, detective. 🛡️`,
          0xff6b6b,
        ),
      ],
    });
  },
};
