const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

const shopItems = {
  '🍪 Cookie': { cost: 70, name: '🍪 Cookie' },
  '🎫 Lucky Ticket': { cost: 120, name: '🎫 Lucky Ticket' },
  '💎 Crystal': { cost: 250, name: '💎 Crystal' },
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('buy')
    .setDescription('Buy an item from the economy shop')
    .addStringOption((option) =>
      option
        .setName('item')
        .setDescription('Which item would you like to buy')
        .setRequired(true)
        .addChoices(
          { name: '🍪 Cookie', value: '🍪 Cookie' },
          { name: '🎫 Lucky Ticket', value: '🎫 Lucky Ticket' },
          { name: '💎 Crystal', value: '💎 Crystal' },
        ),
    ),

  async execute({ interaction, client }) {
    const itemName = interaction.options.getString('item');
    const item = shopItems[itemName];
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);

    if (!item) {
      await interaction.reply({ embeds: [createEmbed('🛍️ Buy Failed', 'That item is not in the shop right now.', 0xff6b6b)] });
      return;
    }

    if (user.wallet < item.cost) {
      await interaction.reply({
        embeds: [
          createEmbed(
            '🛍️ Buy Failed',
            `You need ${formatCoins(item.cost)} to buy ${itemName}, but you only have ${formatCoins(user.wallet)}. 😅`,
            0xff6b6b,
          ),
        ],
      });
      return;
    }

    client.economy.removeWallet(interaction.user.id, interaction.guildId, item.cost);
    client.economy.addItem(interaction.user.id, interaction.guildId, itemName);

    await interaction.reply({
      embeds: [
        createEmbed(
          '🛍️ Purchase Complete',
          `You bought **${itemName}** for ${formatCoins(item.cost)}! It’s now in your inventory. 🎉`,
          0x57cc99,
        ),
      ],
    });
  },
};
