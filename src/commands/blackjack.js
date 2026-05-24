const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, formatCoins } = require('../utils/format');

const suits = ['♠️', '♥️', '♦️', '♣️'];
const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function createDeck() {
  const deck = [];

  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ suit, rank });
    }
  }

  for (let i = deck.length - 1; i > 0; i -= 1) {
    const swapIndex = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[swapIndex]] = [deck[swapIndex], deck[i]];
  }

  return deck;
}

function cardValue(card) {
  if (card.rank === 'A') {
    return 11;
  }

  if (['J', 'Q', 'K'].includes(card.rank)) {
    return 10;
  }

  return Number(card.rank);
}

function handValue(cards) {
  let total = 0;
  let aces = 0;

  for (const card of cards) {
    if (card.rank === 'A') {
      aces += 1;
    }

    total += cardValue(card);
  }

  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }

  return total;
}

function formatHand(cards) {
  return cards.map((card) => `${card.rank}${card.suit}`).join(' ');
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('blackjack')
    .setDescription('Play a high-energy blackjack round with a betting twist')
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('How many coins to stake')
        .setRequired(true)
        .setMinValue(1),
    ),

  async execute({ interaction, client }) {
    const amount = interaction.options.getInteger('amount');
    const user = client.economy.getUser(interaction.user.id, interaction.guildId);

    if (user.wallet < amount) {
      await interaction.reply({
        embeds: [
          createEmbed(
            '🃏 Blackjack Failed',
            `You only have ${formatCoins(user.wallet)} in your wallet, so you can’t stake ${formatCoins(amount)}. 🪙`,
            0xff6b6b,
          ),
        ],
      });
      return;
    }

    const deck = createDeck();
    const playerCards = [deck.pop(), deck.pop()];
    const dealerCards = [deck.pop(), deck.pop()];

    let playerValue = handValue(playerCards);
    let dealerValue = handValue(dealerCards);

    while (playerValue < 17) {
      playerCards.push(deck.pop());
      playerValue = handValue(playerCards);
    }

    while (dealerValue < 17) {
      dealerCards.push(deck.pop());
      dealerValue = handValue(dealerCards);
    }

    client.economy.removeWallet(interaction.user.id, interaction.guildId, amount);

    const playerBlackjack = playerCards.length === 2 && playerValue === 21;
    const dealerBlackjack = dealerCards.length === 2 && dealerValue === 21;
    let result = 'loss';

    if (playerBlackjack && dealerBlackjack) {
      result = 'push';
      client.economy.addWallet(interaction.user.id, interaction.guildId, amount);
    } else if (playerBlackjack) {
      result = 'win';
      client.economy.addWallet(interaction.user.id, interaction.guildId, Math.round(amount * 2.5));
    } else if (dealerBlackjack) {
      result = 'loss';
    } else if (playerValue > 21) {
      result = 'loss';
    } else if (dealerValue > 21) {
      result = 'win';
      client.economy.addWallet(interaction.user.id, interaction.guildId, amount * 2);
    } else if (playerValue > dealerValue) {
      result = 'win';
      client.economy.addWallet(interaction.user.id, interaction.guildId, amount * 2);
    } else if (playerValue < dealerValue) {
      result = 'loss';
    } else {
      result = 'push';
      client.economy.addWallet(interaction.user.id, interaction.guildId, amount);
    }

    const finalUser = client.economy.getUser(interaction.user.id, interaction.guildId);
    const title = result === 'win' ? '🎉 Blackjack Victory' : result === 'push' ? '🤝 Blackjack Push' : '💥 Blackjack Bust';
    const color = result === 'win' ? 0x57cc99 : result === 'push' ? 0xf9c74f : 0xff6b6b;

    const embed = createEmbed(
      title,
      result === 'win'
        ? `Your hand **${playerValue}** beats the dealer’s **${dealerValue}** and your wallet gets a boost! 🪙`
        : result === 'push'
          ? `It’s a push! The dealer and you both landed on **${playerValue}**, so your stake is returned. ↩️`
          : `The dealer stands on **${dealerValue}** while your hand ends at **${playerValue}**. 🎲`,
      color,
    );

    embed.addFields(
      { name: '🧑 Your Hand', value: formatHand(playerCards), inline: true },
      { name: '🏦 Dealer Hand', value: formatHand(dealerCards), inline: true },
      { name: '💳 Wallet', value: formatCoins(finalUser.wallet), inline: false },
    );

    await interaction.reply({ embeds: [embed] });
  },
};
