const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('transfer')
    .setDescription('Send coins to another user')
    .addUserOption((option) =>
      option.setName('user').setDescription('Who should receive the coins').setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('How many coins to send')
        .setRequired(true)
        .setMinValue(1),
    ),

  async execute({ interaction, client }) {
    const target = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');

    if (target.id === interaction.user.id) {
      await interaction.reply({
        embeds: [createEmbed('💸 Transfer Failed', 'You cannot send coins to yourself. 🤔', 0xff6b6b)],
      });
      return;
    }

    const result = client.economy.transfer(interaction.user.id, interaction.guildId, target.id, amount);

    if (!result) {
      const user = client.economy.getUser(interaction.user.id, interaction.guildId);
      await interaction.reply({
        embeds: [
          createEmbed(
            '💸 Transfer Failed',
            `You only have ${formatCoins(user.wallet)} in your wallet, so that transfer is too large. 🏧`,
            0xff6b6b,
          ),
        ],
      });
      return;
    }

    const embed = createEmbed(
      '💸 Transfer Complete',
      `You sent **${formatCoins(amount)}** to ${target.username}! ✨`,
      0x9b5de5,
    );

    await interaction.reply({ embeds: [embed] });
  },
};
