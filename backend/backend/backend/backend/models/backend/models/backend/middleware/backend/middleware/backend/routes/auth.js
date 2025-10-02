const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

router.post('/register', async (req, res) => {
  const { email, password } = req.body;
  let u = new User({ email });
  await u.setPassword(password);
  try {
    await u.save();
  } catch(e) { return res.status(400).json({ error: 'Email exists' }); }
  const token = jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { email: u.email, id: u._id } });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const u = await User.findOne({ email });
  if (!u) return res.status(400).json({ error: 'Invalid' });
  const ok = await u.validatePassword(password);
  if (!ok) return res.status(400).json({ error: 'Invalid' });
  const token = jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { email: u.email, id: u._id, role: u.role } });
});

module.exports = router;
