const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../utils/format');
const { requireAdmin } = require('../utils/access');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('admin-removeadmin')
    .setDescription('Remove admin access from a user')
    .addUserOption((option) =>
      option.setName('user').setDescription('User to demote').setRequired(true),
    ),

  async execute({ interaction, client }) {
    if (!(await requireAdmin(interaction))) {
      return;
    }

    const target = interaction.options.getUser('user');
    client.economy.removeAdmin(target.id);

    await interaction.reply({
      embeds: [
        createEmbed(
          '🛡️ Admin Removed',
          `${target.username} no longer has admin privileges.`,
          0xff6b6b,
        ),
      ],
      ephemeral: true,
    });
  },
};
