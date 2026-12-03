const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

const authController = {
  async login(req, res) {
    try {
      const { username, password } = req.body;
      const admin = await Admin.findByUsername(username);

      if (!admin) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const valid = await bcrypt.compare(password, admin.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: admin.id, username: admin.username },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      res.json({ token, admin: { id: admin.id, username: admin.username, email: admin.email } });
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  async getMe(req, res) {
    try {
      const admin = await Admin.findById(req.admin.id);
      res.json(admin);
    } catch (err) {
      res.status(500).json({ error: 'Server error' });
    }
  }
};

module.exports = authController;
