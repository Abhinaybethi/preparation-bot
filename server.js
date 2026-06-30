require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const connectDB = require('./config/db');

const { fetchAndStoreNews } = require('./services/newsFetcher');
const { generateDigest } = require('./services/digestGenerator');
const { generateMCQs } = require('./services/mcqGenerator');

const digestRoutes = require('./routes/digest');
const quizRoutes = require('./routes/quiz');
const notesRoutes = require('./routes/notes');

const app = express();
connectDB();

app.use(cors());
app.use(express.json());

app.use('/api/digest', digestRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/notes', notesRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Manual trigger endpoint (useful during dev)
app.post('/api/pipeline/run', async (req, res) => {
  try {
    const date = new Date().toISOString().split('T')[0];
    console.log('Manual pipeline triggered for', date);
    const saved = await fetchAndStoreNews();
    const digest = await generateDigest(date);
    const questions = await generateMCQs(date);
    res.json({ saved, bulletCount: digest.bullets.length, questionCount: questions.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Phase 6 — Cron: run every day at 6:00 AM server time
cron.schedule('0 6 * * *', async () => {
  console.log('Running daily news pipeline...');
  const date = new Date().toISOString().split('T')[0];
  try {
    await fetchAndStoreNews();
    await generateDigest(date);
    await generateMCQs(date);
    console.log('Daily pipeline complete for', date);
  } catch (err) {
    console.error('Daily pipeline error:', err.message);
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));