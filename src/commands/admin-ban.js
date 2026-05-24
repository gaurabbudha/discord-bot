const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../utils/format');
const { requireAdmin } = require('../utils/access');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('admin-ban')
    .setDescription('Ban a user from using the bot')
    .addUserOption((option) =>
      option.setName('user').setDescription('User to ban').setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('reason').setDescription('Ban reason').setRequired(false),
    ),

  async execute({ interaction, client }) {
    if (!(await requireAdmin(interaction))) {
      return;
    }

    const target = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'No reason provided';
    client.economy.banUser(target.id, reason);

    await interaction.reply({
      embeds: [
        createEmbed(
          '🚫 User Banned',
          `${target.username} has been banned from using the bot. Reason: **${reason}**`,
          0xff6b6b,
        ),
      ],
      ephemeral: true,
    });
  },
};
