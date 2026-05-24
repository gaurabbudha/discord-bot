const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');
const { requireAdmin } = require('../utils/access');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('admin-removemoney')
    .setDescription('Remove coins from a user wallet')
    .addUserOption((option) =>
      option.setName('user').setDescription('User to deduct from').setRequired(true),
    )
    .addIntegerOption((option) =>
      option.setName('amount').setDescription('Amount of coins to remove').setRequired(true).setMinValue(1),
    ),

  async execute({ interaction, client }) {
    if (!(await requireAdmin(interaction))) {
      return;
    }

    const target = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');
    const result = client.economy.adjustWallet(target.id, interaction.guildId, -amount);

    if (!result) {
      await interaction.reply({
        embeds: [
          createEmbed(
            '💸 Admin Adjustment Failed',
            'That deduction would put the user below 0 coins.',
            0xff6b6b,
          ),
        ],
        ephemeral: true,
      });
      return;
    }

    const embed = createEmbed(
      '💸 Admin Adjustment',
      `Removed **${formatCoins(amount)}** from ${target.username}.`,
      0xff6b6b,
    );

    embed.addFields({ name: '💳 New Wallet', value: formatCoins(result.wallet), inline: true });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
