const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

class Economy {
  constructor(filePath) {
    this.filePath = filePath;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    this.db = new Database(filePath);
    this.initSchema();
    this.migrateLegacyEconomy();
  }

  initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        user_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        wallet INTEGER NOT NULL DEFAULT 500,
        bank INTEGER NOT NULL DEFAULT 0,
        total_earned INTEGER NOT NULL DEFAULT 500,
        total_spent INTEGER NOT NULL DEFAULT 0,
        last_daily INTEGER NOT NULL DEFAULT 0,
        last_work INTEGER NOT NULL DEFAULT 0,
        last_crime INTEGER NOT NULL DEFAULT 0,
        daily_streak INTEGER NOT NULL DEFAULT 0,
        work_streak INTEGER NOT NULL DEFAULT 0,
        inventory TEXT NOT NULL DEFAULT '{}',
        PRIMARY KEY (user_id, guild_id)
      );

      CREATE TABLE IF NOT EXISTS admins (
        user_id TEXT PRIMARY KEY
      );

      CREATE TABLE IF NOT EXISTS bans (
        user_id TEXT PRIMARY KEY,
        reason TEXT NOT NULL,
        banned_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT NOT NULL,
        details TEXT NOT NULL,
        timestamp TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    const createdAt = new Date().toISOString();
    this.db
      .prepare(
        `INSERT OR IGNORE INTO meta (key, value) VALUES
          ('created_at', ?),
          ('updated_at', ?),
          ('schema_version', '1')`,
      )
      .run(createdAt, createdAt);
  }

  save() {
    this.db
      .prepare(`INSERT INTO meta (key, value) VALUES ('updated_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
      .run(new Date().toISOString());
  }

  parseInventory(input) {
    try {
      const parsed = JSON.parse(input || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  serializeInventory(inventory) {
    return JSON.stringify(inventory || {});
  }

  normalizeUser(row) {
    if (!row) {
      return null;
    }

    return {
      userId: row.user_id,
      guildId: row.guild_id,
      wallet: Number(row.wallet),
      bank: Number(row.bank),
      totalEarned: Number(row.total_earned),
      totalSpent: Number(row.total_spent),
      lastDaily: Number(row.last_daily),
      lastWork: Number(row.last_work),
      lastCrime: Number(row.last_crime),
      dailyStreak: Number(row.daily_streak),
      workStreak: Number(row.work_streak),
      inventory: this.parseInventory(row.inventory),
    };
  }

  getUser(userId, guildId) {
    const normalizedGuildId = guildId || 'dm';
    const row = this.db
      .prepare('SELECT * FROM users WHERE user_id = ? AND guild_id = ?')
      .get(String(userId), String(normalizedGuildId));

    if (row) {
      return this.normalizeUser(row);
    }

    this.db
      .prepare(
        `INSERT INTO users (
          user_id,
          guild_id,
          wallet,
          bank,
          total_earned,
          total_spent,
          last_daily,
          last_work,
          last_crime,
          daily_streak,
          work_streak,
          inventory
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(userId),
        String(normalizedGuildId),
        500,
        0,
        500,
        0,
        0,
        0,
        0,
        0,
        0,
        '{}',
      );

    return this.getUser(userId, normalizedGuildId);
  }

  getAllUsers() {
    return this.db
      .prepare(
        `SELECT user_id, guild_id, wallet, bank, total_earned, total_spent, daily_streak, work_streak, inventory
         FROM users
         ORDER BY user_id ASC`,
      )
      .all()
      .map((row) => ({
        userId: row.user_id,
        guildId: row.guild_id,
        wallet: Number(row.wallet),
        bank: Number(row.bank),
        totalEarned: Number(row.total_earned),
        totalSpent: Number(row.total_spent),
        dailyStreak: Number(row.daily_streak),
        workStreak: Number(row.work_streak),
        inventory: this.parseInventory(row.inventory),
      }));
  }

  getSummary() {
    return {
      users: Number(this.db.prepare('SELECT COUNT(*) AS count FROM users').get().count),
      admins: Number(this.db.prepare('SELECT COUNT(*) AS count FROM admins').get().count),
      bans: Number(this.db.prepare('SELECT COUNT(*) AS count FROM bans').get().count),
    };
  }

  isAdmin(userId) {
    return Boolean(
      this.db.prepare('SELECT 1 FROM admins WHERE user_id = ?').get(String(userId)),
    );
  }

  getAdmins() {
    return this.db.prepare('SELECT user_id FROM admins ORDER BY user_id ASC').all().map((row) => row.user_id);
  }

  addAdmin(userId) {
    this.db.prepare('INSERT OR IGNORE INTO admins (user_id) VALUES (?)').run(String(userId));
    this.logAction('admin_added', { userId: String(userId) });
    this.save();
    return this.getAdmins();
  }

  removeAdmin(userId) {
    this.db.prepare('DELETE FROM admins WHERE user_id = ?').run(String(userId));
    this.logAction('admin_removed', { userId: String(userId) });
    this.save();
    return this.getAdmins();
  }

  isBanned(userId) {
    return Boolean(this.db.prepare('SELECT 1 FROM bans WHERE user_id = ?').get(String(userId)));
  }

  canUseBot(userId) {
    return !this.isBanned(userId) || this.isAdmin(userId);
  }

  getBans() {
    return this.db
      .prepare('SELECT user_id, reason, banned_at FROM bans ORDER BY banned_at DESC')
      .all()
      .map((row) => ({
        userId: row.user_id,
        reason: row.reason,
        bannedAt: row.banned_at,
      }));
  }

  banUser(userId, reason = 'No reason provided') {
    this.db
      .prepare(
        `INSERT INTO bans (user_id, reason, banned_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET reason = excluded.reason, banned_at = excluded.banned_at`,
      )
      .run(String(userId), reason, new Date().toISOString());
    this.logAction('user_banned', { userId: String(userId), reason });
    this.save();
    return this.getBans().find((ban) => ban.userId === String(userId));
  }

  unbanUser(userId) {
    this.db.prepare('DELETE FROM bans WHERE user_id = ?').run(String(userId));
    this.logAction('user_unbanned', { userId: String(userId) });
    this.save();
    return true;
  }

  logAction(action, details = {}) {
    this.db
      .prepare('INSERT INTO audit_log (action, details, timestamp) VALUES (?, ?, ?)')
      .run(action, JSON.stringify(details), new Date().toISOString());
  }

  getAuditLog() {
    return this.db
      .prepare('SELECT action, details, timestamp FROM audit_log ORDER BY id DESC LIMIT 200')
      .all()
      .map((row) => ({
        action: row.action,
        details: JSON.parse(row.details),
        timestamp: row.timestamp,
      }));
  }

  updateUser(userId, guildId, updates) {
    const normalizedGuildId = guildId || 'dm';
    this.getUser(userId, normalizedGuildId);

    const fields = Object.keys(updates);

    if (!fields.length) {
      return this.getUser(userId, normalizedGuildId);
    }

    const assignments = fields.map((field) => `${field} = ?`).join(', ');
    const values = fields.map((field) => updates[field]);

    this.db.prepare(`UPDATE users SET ${assignments} WHERE user_id = ? AND guild_id = ?`).run(
      ...values,
      String(userId),
      String(normalizedGuildId),
    );

    return this.getUser(userId, normalizedGuildId);
  }

  addWallet(userId, guildId, amount) {
    const user = this.getUser(userId, guildId);
    const updatedUser = this.updateUser(userId, guildId, {
      wallet: user.wallet + amount,
      total_earned: user.totalEarned + amount,
    });
    this.logAction('wallet_added', { userId: String(userId), guildId: String(guildId || 'dm'), amount });
    this.save();
    return updatedUser;
  }

  adjustWallet(userId, guildId, amount) {
    const user = this.getUser(userId, guildId);

    if (user.wallet + amount < 0) {
      return null;
    }

    const updates = {
      wallet: user.wallet + amount,
    };

    if (amount > 0) {
      updates.total_earned = user.totalEarned + amount;
    } else {
      updates.total_spent = user.totalSpent + Math.abs(amount);
    }

    const updatedUser = this.updateUser(userId, guildId, updates);
    this.logAction('wallet_adjusted', { userId: String(userId), guildId: String(guildId || 'dm'), amount });
    this.save();
    return updatedUser;
  }

  setWallet(userId, guildId, amount) {
    const updatedUser = this.updateUser(userId, guildId, {
      wallet: Math.max(0, amount),
    });
    this.logAction('wallet_set', { userId: String(userId), guildId: String(guildId || 'dm'), amount });
    this.save();
    return updatedUser;
  }

  setBank(userId, guildId, amount) {
    const updatedUser = this.updateUser(userId, guildId, {
      bank: Math.max(0, amount),
    });
    this.logAction('bank_set', { userId: String(userId), guildId: String(guildId || 'dm'), amount });
    this.save();
    return updatedUser;
  }

  removeWallet(userId, guildId, amount) {
    const user = this.getUser(userId, guildId);

    if (user.wallet < amount) {
      return null;
    }

    const updatedUser = this.updateUser(userId, guildId, {
      wallet: user.wallet - amount,
      total_spent: user.totalSpent + amount,
    });
    this.logAction('wallet_removed', { userId: String(userId), guildId: String(guildId || 'dm'), amount });
    this.save();
    return updatedUser;
  }

  deposit(userId, guildId, amount) {
    const user = this.getUser(userId, guildId);

    if (user.wallet < amount) {
      return null;
    }

    const updatedUser = this.updateUser(userId, guildId, {
      wallet: user.wallet - amount,
      bank: user.bank + amount,
    });
    this.logAction('bank_deposit', { userId: String(userId), guildId: String(guildId || 'dm'), amount });
    this.save();
    return updatedUser;
  }

  withdraw(userId, guildId, amount) {
    const user = this.getUser(userId, guildId);

    if (user.bank < amount) {
      return null;
    }

    const updatedUser = this.updateUser(userId, guildId, {
      wallet: user.wallet + amount,
      bank: user.bank - amount,
    });
    this.logAction('bank_withdraw', { userId: String(userId), guildId: String(guildId || 'dm'), amount });
    this.save();
    return updatedUser;
  }

  transfer(fromId, guildId, toId, amount) {
    const fromUser = this.getUser(fromId, guildId);

    if (fromUser.wallet < amount) {
      return null;
    }

    const toUser = this.getUser(toId, guildId);
    const updatedFromUser = this.updateUser(fromId, guildId, {
      wallet: fromUser.wallet - amount,
      total_spent: fromUser.totalSpent + amount,
    });
    const updatedToUser = this.updateUser(toId, guildId, {
      wallet: toUser.wallet + amount,
      total_earned: toUser.totalEarned + amount,
    });
    this.logAction('wallet_transfer', { fromId: String(fromId), toId: String(toId), guildId: String(guildId || 'dm'), amount });
    this.save();
    return { fromUser: updatedFromUser, toUser: updatedToUser };
  }

  addItem(userId, guildId, itemName, amount = 1) {
    const user = this.getUser(userId, guildId);
    const inventory = { ...user.inventory };
    inventory[itemName] = (inventory[itemName] || 0) + amount;
    const updatedUser = this.updateUser(userId, guildId, {
      inventory: this.serializeInventory(inventory),
    });
    this.logAction('item_added', { userId: String(userId), guildId: String(guildId || 'dm'), itemName, amount });
    this.save();
    return updatedUser;
  }

  removeItem(userId, guildId, itemName, amount = 1) {
    const user = this.getUser(userId, guildId);
    const inventory = { ...user.inventory };

    if ((inventory[itemName] || 0) < amount) {
      return null;
    }

    inventory[itemName] = (inventory[itemName] || 0) - amount;

    if (inventory[itemName] === 0) {
      delete inventory[itemName];
    }

    const updatedUser = this.updateUser(userId, guildId, {
      inventory: this.serializeInventory(inventory),
    });
    this.logAction('item_removed', { userId: String(userId), guildId: String(guildId || 'dm'), itemName, amount });
    this.save();
    return updatedUser;
  }

  getInventory(userId, guildId) {
    return Object.entries(this.getUser(userId, guildId).inventory);
  }

  getLeaderboard() {
    return this.db
      .prepare(
        `SELECT user_id, guild_id, wallet + bank AS balance
         FROM users
         ORDER BY balance DESC`,
      )
      .all()
      .map((row) => ({
        userId: row.user_id,
        guildId: row.guild_id,
        balance: Number(row.balance),
      }));
  }

  migrateLegacyEconomy() {
    const legacyPath = path.join(path.dirname(this.filePath), 'economy.json');

    if (!fs.existsSync(legacyPath)) {
      return;
    }

    const existing = this.db.prepare('SELECT COUNT(*) AS count FROM users').get();

    if (Number(existing.count) > 0) {
      return;
    }

    try {
      const legacyData = JSON.parse(fs.readFileSync(legacyPath, 'utf8'));

      if (!legacyData || !legacyData.users) {
        return;
      }

      const insert = this.db.prepare(
        `INSERT INTO users (
          user_id,
          guild_id,
          wallet,
          bank,
          total_earned,
          total_spent,
          last_daily,
          last_work,
          last_crime,
          daily_streak,
          work_streak,
          inventory
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      for (const [key, user] of Object.entries(legacyData.users)) {
        const parts = key.split(':');
        const guildId = parts[0] === 'dm' ? 'dm' : parts[0];
        const userId = parts.slice(1).join(':');

        insert.run(
          String(userId),
          String(guildId),
          Number(user.wallet || 500),
          Number(user.bank || 0),
          Number(user.totalEarned || 500),
          Number(user.totalSpent || 0),
          Number(user.lastDaily || 0),
          Number(user.lastWork || 0),
          Number(user.lastCrime || 0),
          Number(user.dailyStreak || 0),
          Number(user.workStreak || 0),
          JSON.stringify(user.inventory || {}),
        );
      }

      this.save();
    } catch (error) {
      console.error('Failed to migrate legacy economy data:', error);
    }
  }
}

module.exports = Economy;
