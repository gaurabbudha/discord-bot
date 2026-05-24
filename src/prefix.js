const { createEmbed } = require('./utils/format');

const USER_MENTION_PATTERN = /^<@!?(\d+)>$/;
const SNOWFLAKE_PATTERN = /^\d{15,21}$/;

function isSnowflake(value) {
  return SNOWFLAKE_PATTERN.test(value);
}

function simplifyText(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeChoiceValue(input, choices = []) {
  if (!choices.length) {
    return input;
  }

  const normalizedInput = simplifyText(input);

  const exact = choices.find((choice) => choice.value === input || choice.name === input);
  if (exact) {
    return exact.value;
  }

  const match = choices.find((choice) => {
    const normalizedChoice = simplifyText(choice.value);
    const normalizedName = simplifyText(choice.name);

    return normalizedChoice === normalizedInput || normalizedName === normalizedInput || normalizedChoice.includes(normalizedInput) || normalizedName.includes(normalizedInput);
  });

  if (match) {
    return match.value;
  }

  return input;
}

async function resolveUser(message, token) {
  const mentionMatch = token.match(USER_MENTION_PATTERN);
  if (mentionMatch) {
    const userId = mentionMatch[1];
    return message.client.users.fetch(userId).catch(() => null);
  }

  if (isSnowflake(token)) {
    return message.client.users.fetch(token).catch(() => null);
  }

  const mention = message.mentions.users.first();
  if (mention) {
    return mention;
  }

  return null;
}

function createOptions(values) {
  return {
    getUser(name) {
      return values[name] ?? null;
    },
    getString(name) {
      return values[name] ?? null;
    },
    getInteger(name) {
      return values[name] ?? null;
    },
    getNumber(name) {
      return values[name] ?? null;
    },
  };
}

function createInteraction(message, command, values) {
  const interaction = {
    client: message.client,
    user: message.author,
    guildId: message.guildId,
    channelId: message.channelId,
    member: message.member,
    commandName: command.data.name,
    replied: false,
    deferred: false,
    options: createOptions(values),
    async reply(payload) {
      this.replied = true;
      return message.reply(payload);
    },
    async followUp(payload) {
      return message.reply(payload);
    },
  };

  return interaction;
}

async function parseOptions(command, args, message) {
  const optionDefs = command.data.toJSON().options || [];
  const values = {};
  let cursor = 0;

  for (const option of optionDefs) {
    if (option.type === 6) {
      const token = args[cursor];
      if (!token) {
        if (option.required) {
          return { error: `Missing required user option: ${option.name}` };
        }
        continue;
      }

      const user = await resolveUser(message, token);
      if (!user) {
        return { error: `Could not find user: ${token}` };
      }

      values[option.name] = user;
      cursor += 1;
      continue;
    }

    if (option.type === 4) {
      const token = args[cursor];
      if (!token) {
        if (option.required) {
          return { error: `Missing required number option: ${option.name}` };
        }
        continue;
      }

      const parsed = Number(token);
      if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
        return { error: `Invalid number for ${option.name}: ${token}` };
      }

      if (option.min_value !== undefined && parsed < option.min_value) {
        return { error: `Value for ${option.name} must be at least ${option.min_value}` };
      }

      if (option.max_value !== undefined && parsed > option.max_value) {
        return { error: `Value for ${option.name} must be at most ${option.max_value}` };
      }

      values[option.name] = parsed;
      cursor += 1;
      continue;
    }

    if (option.type === 3) {
      const remaining = args.slice(cursor).join(' ').trim();
      if (!remaining) {
        if (option.required) {
          return { error: `Missing required text option: ${option.name}` };
        }
        values[option.name] = null;
        continue;
      }

      const normalized = normalizeChoiceValue(remaining, option.choices || []);
      if (option.choices?.length && !option.choices.some((choice) => choice.value === normalized)) {
        return {
          error: `Invalid value for ${option.name}. Choose from: ${option.choices.map((choice) => choice.value).join(', ')}`,
        };
      }

      values[option.name] = normalized;
      cursor = args.length;
      continue;
    }

    return { error: `Unsupported option type for ${option.name}` };
  }

  return { values };
}

async function handlePrefixCommand(message, client) {
  if (message.author.bot) {
    return false;
  }

  const content = message.content.trim();
  if (!content.startsWith('-')) {
    return false;
  }

  const commandText = content.slice(1).trim();
  if (!commandText) {
    return false;
  }

  const [rawName, ...args] = commandText.split(/\s+/);
  const commandName = rawName.toLowerCase();
  const command = client.commands.get(commandName);

  if (!command) {
    await message.reply({
      embeds: [
        createEmbed(
          '❓ Unknown Command',
          `I don't recognize that command. Try **-help** to see the available commands.`,
          0xff6b6b,
        ),
      ],
    });
    return true;
  }

  const parsed = await parseOptions(command, args, message);
  if (parsed.error) {
    await message.reply({
      embeds: [createEmbed('⚠️ Invalid Command', parsed.error, 0xff6b6b)],
    });
    return true;
  }

  const interaction = createInteraction(message, command, parsed.values);

  try {
    await command.execute({ client, interaction });
  } catch (error) {
    console.error(error);

    const fallback = createEmbed(
      '⚠️ Something went wrong',
      'That command hit an unexpected error. Please try again in a moment.',
      0xff6b6b,
    );

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ embeds: [fallback] });
      return;
    }

    await interaction.reply({ embeds: [fallback] });
  }

  return true;
}

module.exports = {
  handlePrefixCommand,
};
