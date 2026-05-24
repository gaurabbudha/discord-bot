const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../utils/format');
const { requireAdmin } = require('../utils/access');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('admin-unban')
    .setDescription('Unban a user from using the bot')
    .addUserOption((option) =>
      option.setName('user').setDescription('User to unban').setRequired(true),
    ),

  async execute({ interaction, client }) {
    if (!(await requireAdmin(interaction))) {
      return;
    }

    const target = interaction.options.getUser('user');
    client.economy.unbanUser(target.id);

    await interaction.reply({
      embeds: [
        createEmbed(
          '✅ User Unbanned',
          `${target.username} can use the bot again.`,
          0x57cc99,
        ),
      ],
      ephemeral: true,
    });
  },
};
