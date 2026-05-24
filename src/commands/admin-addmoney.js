const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');
const { requireAdmin } = require('../utils/access');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('admin-addmoney')
    .setDescription('Add coins to a user wallet')
    .addUserOption((option) =>
      option.setName('user').setDescription('User to reward').setRequired(true),
    )
    .addIntegerOption((option) =>
      option.setName('amount').setDescription('Amount of coins to add').setRequired(true).setMinValue(1),
    ),

  async execute({ interaction, client }) {
    if (!(await requireAdmin(interaction))) {
      return;
    }

    const target = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');
    const user = client.economy.adjustWallet(target.id, interaction.guildId, amount);

    const embed = createEmbed(
      '💰 Admin Adjustment',
      `Added **${formatCoins(amount)}** to ${target.username}.`,
      0x57cc99,
    );

    embed.addFields({ name: '💳 New Wallet', value: formatCoins(user.wallet), inline: true });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
