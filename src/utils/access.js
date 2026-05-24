const { createEmbed } = require('./format');

async function requireAdmin(interaction) {
  if (interaction.client.economy.isAdmin(interaction.user.id)) {
    return true;
  }

  await interaction.reply({
    embeds: [
      createEmbed(
        '🔒 Admin Access Required',
        'Only admins can use this command. Contact the bot owner if you need access.',
        0xff6b6b,
      ),
    ],
    ephemeral: true,
  });

  return false;
}

module.exports = {
  requireAdmin,
};
