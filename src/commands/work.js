const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins, formatTime, randomRange } = require('../utils/format');

const jobs = ['Freelance coder', 'Community manager', 'Stream host', 'Game tester'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('work')
    .setDescription('Earn coins by doing a quick job shift'),

  async execute({ interaction, client }) {
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);
    const now = Date.now();
    const cooldown = 60 * 60 * 1000;

    if (now - user.lastWork < cooldown) {
      const remaining = cooldown - (now - user.lastWork);
      const embed = createEmbed(
        '⏳ Work Shift',
        `Your next job shift is available in **${formatTime(remaining)}**. Keep grinding! 💼`,
        0xff6b6b,
      );

      await interaction.reply({ embeds: [embed] });
      return;
    }

    const job = jobs[randomRange(0, jobs.length - 1)];
    const reward = randomRange(80, 180);
    user.wallet += reward;
    user.totalEarned += reward;
    user.workStreak += 1;
    user.lastWork = now;
    client.economy.save();

    const embed = createEmbed(
      '💼 Work Complete',
      `You worked as a **${job}** and earned **${reward}** coins! Your work streak is **${user.workStreak}** 🧠`,
      0x00b4d8,
    );

    embed.addFields({ name: '💳 Wallet', value: formatCoins(user.wallet), inline: true });

    await interaction.reply({ embeds: [embed] });
  },
};
