const express = require('express');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

function authMiddleware(req, res, next) {
  const expectedToken = process.env.ADMIN_PANEL_TOKEN || 'change-me';
  const provided = req.headers['x-admin-token'] || req.query.token;

  if (provided !== expectedToken) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  next();
}

function startAdminServer(client) {
  const app = express();
  const port = Number(process.env.ADMIN_PANEL_PORT || 3000);

  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/api/status', authMiddleware, (_req, res) => {
    res.json({
      status: 'online',
      guilds: client.guilds.cache.size,
      commands: client.commands.size,
    });
  });

  app.get('/api/summary', authMiddleware, (_req, res) => {
    res.json(client.economy.getSummary());
  });

  app.get('/api/users', authMiddleware, (_req, res) => {
    res.json(client.economy.getAllUsers());
  });

  app.get('/api/admins', authMiddleware, (_req, res) => {
    res.json(client.economy.getAdmins());
  });

  app.get('/api/bans', authMiddleware, (_req, res) => {
    res.json(client.economy.getBans());
  });

  app.get('/api/audit', authMiddleware, (_req, res) => {
    res.json(client.economy.getAuditLog());
  });

  app.post('/api/users/:userId/adjust', authMiddleware, (req, res) => {
    const amount = Number(req.body.amount);

    if (!Number.isFinite(amount)) {
      return res.status(400).json({ error: 'Amount must be a number.' });
    }

    const result = client.economy.adjustWallet(req.params.userId, req.body.guildId || 'dm', amount);

    if (!result) {
      return res.status(400).json({ error: 'Balance cannot go below 0.' });
    }

    res.json({ success: true, user: result });
  });

  app.post('/api/users/:userId/set-wallet', authMiddleware, (req, res) => {
    const amount = Number(req.body.amount);

    if (!Number.isFinite(amount)) {
      return res.status(400).json({ error: 'Amount must be a number.' });
    }

    const result = client.economy.setWallet(req.params.userId, req.body.guildId || 'dm', amount);
    res.json({ success: true, user: result });
  });

  app.post('/api/users/:userId/ban', authMiddleware, (req, res) => {
    const reason = req.body.reason || 'No reason provided';
    const result = client.economy.banUser(req.params.userId, reason);
    res.json({ success: true, ban: result });
  });

  app.post('/api/users/:userId/unban', authMiddleware, (_req, res) => {
    const result = client.economy.unbanUser(req.params.userId);
    res.json({ success: true, unbanned: result });
  });

  app.post('/api/admins', authMiddleware, (req, res) => {
    const result = client.economy.addAdmin(req.body.userId);
    res.json({ success: true, admins: result });
  });

  app.delete('/api/admins/:userId', authMiddleware, (req, res) => {
    const result = client.economy.removeAdmin(req.params.userId);
    res.json({ success: true, admins: result });
  });

  app.get('/', (_req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
  });

  app.listen(port, () => {
    console.log(`🌐 Admin panel available at http://localhost:${port}`);
  });

  return `http://localhost:${port}`;
}

module.exports = {
  startAdminServer,
};
