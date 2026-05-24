const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../utils/format');
const { requireAdmin } = require('../utils/access');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('admin-addadmin')
    .setDescription('Grant admin access to a user')
    .addUserOption((option) =>
      option.setName('user').setDescription('User to promote').setRequired(true),
    ),

  async execute({ interaction, client }) {
    if (!(await requireAdmin(interaction))) {
      return;
    }

    const target = interaction.options.getUser('user');
    client.economy.addAdmin(target.id);

    await interaction.reply({
      embeds: [
        createEmbed(
          '👑 Admin Added',
          `${target.username} now has full admin access to the bot and admin panel.`,
          0x9b5de5,
        ),
      ],
      ephemeral: true,
    });
  },
};
