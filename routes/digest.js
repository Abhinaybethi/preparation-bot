const express = require('express');
const router = express.Router();
const Digest = require('../models/Digest');
const { generateDigest } = require('../services/digestGenerator');

// GET today's digest — generates on-demand if missing
router.get('/today', async (req, res) => {
  try {
    const date = new Date().toISOString().split('T')[0];
    let digest = await Digest.findOne({ date });
    if (!digest) digest = await generateDigest(date);
    res.json(digest);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET digest for a specific date (YYYY-MM-DD)
router.get('/:date', async (req, res) => {
  try {
    const digest = await Digest.findOne({ date: req.params.date });
    if (!digest) return res.status(404).json({ error: 'No digest for that date' });
    res.json(digest);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
