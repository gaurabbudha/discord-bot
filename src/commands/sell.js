const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

const sellValues = {
  '🍪 Cookie': 35,
  '🎫 Lucky Ticket': 60,
  '💎 Crystal': 120,
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sell')
    .setDescription('Sell an item back to the shop')
    .addStringOption((option) =>
      option
        .setName('item')
        .setDescription('Which item would you like to sell')
        .setRequired(true)
        .addChoices(
          { name: '🍪 Cookie', value: '🍪 Cookie' },
          { name: '🎫 Lucky Ticket', value: '🎫 Lucky Ticket' },
          { name: '💎 Crystal', value: '💎 Crystal' },
        ),
    ),

  async execute({ interaction, client }) {
    const itemName = interaction.options.getString('item');
    const value = sellValues[itemName];
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);

    if (!value) {
      await interaction.reply({ embeds: [createEmbed('💸 Sell Failed', 'That item is not sellable.', 0xff6b6b)] });
      return;
    }

    if ((user.inventory[itemName] || 0) === 0) {
      await interaction.reply({
        embeds: [
          createEmbed(
            '💸 Sell Failed',
            `You don’t currently own **${itemName}**. You can’t sell what you don’t have. 📦`,
            0xff6b6b,
          ),
        ],
      });
      return;
    }

    client.economy.removeItem(interaction.user.id, interaction.guildId, itemName);
    client.economy.addWallet(interaction.user.id, interaction.guildId, value);

    await interaction.reply({
      embeds: [
        createEmbed(
          '💸 Item Sold',
          `You sold **${itemName}** for ${formatCoins(value)}. Your wallet is now a little heavier! 🪙`,
          0x57cc99,
        ),
      ],
    });
  },
};
