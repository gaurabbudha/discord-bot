const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../utils/format');

const shopItems = [
  { name: '🍪 Cookie', cost: 70, description: 'A tasty treat that looks great on your profile.' },
  { name: '🎫 Lucky Ticket', cost: 120, description: 'Boosts your odds in future mini-games.' },
  { name: '💎 Crystal', cost: 250, description: 'A shiny collectible that can be sold later.' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('shop')
    .setDescription('View the available economy shop items'),

  async execute({ interaction }) {
    const lines = shopItems
      .map((item) => `**${item.name}** — ${item.cost} 🪙\n${item.description}`)
      .join('\n\n');

    const embed = createEmbed(
      '🛍️ Economy Shop',
      `Use /buy <item> and /sell <item> to manage your collection.\n\n${lines}`,
      0x8ecae6,
    );

    await interaction.reply({ embeds: [embed] });
  },
};
