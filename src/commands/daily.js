const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins, formatTime, randomRange } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('daily')
    .setDescription('Claim your daily bonus coins'),

  async execute({ interaction, client }) {
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);
    const now = Date.now();
    const cooldown = 24 * 60 * 60 * 1000;

    if (now - user.lastDaily < cooldown) {
      const remaining = cooldown - (now - user.lastDaily);
      const embed = createEmbed(
        '⏳ Daily Bonus',
        `You already claimed your daily bonus. Come back in **${formatTime(remaining)}** for another reward! ✨`,
        0xff6b6b,
      );

      await interaction.reply({ embeds: [embed] });
      return;
    }

    const reward = randomRange(150, 300);
    user.wallet += reward;
    user.totalEarned += reward;
    user.dailyStreak += 1;
    user.lastDaily = now;
    client.economy.save();

    const embed = createEmbed(
      '🌅 Daily Bonus Claimed',
      `You collected **${reward}** coins! Your daily streak is now **${user.dailyStreak}** 🔥`,
      0x57cc99,
    );

    embed.addFields({ name: '💳 Wallet', value: formatCoins(user.wallet), inline: true });

    await interaction.reply({ embeds: [embed] });
  },
};
