const express = require('express');
const router = express.Router();
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const { generateMCQs } = require('../services/mcqGenerator');

// GET today's quiz — generates if missing, strips answers before sending
router.get('/today', async (req, res) => {
  try {
    const date = new Date().toISOString().split('T')[0];
    let questions = await Question.find({ date });
    if (!questions.length) questions = await generateMCQs(date);

    // Strip correctIndex/explanation — don't leak answers to frontend
    const safe = questions.map(q => ({
      _id: q._id,
      category: q.category,
      question: q.question,
      options: q.options,
    }));
    res.json(safe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/quiz/answer — submit an answer, get result + explanation
router.post('/answer', async (req, res) => {
  try {
    const { questionId, selectedIndex } = req.body;
    if (selectedIndex === undefined || !questionId) {
      return res.status(400).json({ error: 'questionId and selectedIndex are required' });
    }

    const question = await Question.findById(questionId);
    if (!question) return res.status(404).json({ error: 'Question not found' });

    const wasCorrect = Number(selectedIndex) === question.correctIndex;

    question.timesAsked += 1;
    if (wasCorrect) question.timesCorrect += 1;
    await question.save();

    await Attempt.create({
      questionId,
      category: question.category,
      date: new Date().toISOString().split('T')[0],
      wasCorrect,
    });

    res.json({
      wasCorrect,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/quiz/weak-categories — categories with accuracy < 60% and >= 3 attempts
router.get('/weak-categories', async (req, res) => {
  try {
    const stats = await Attempt.aggregate([
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          correct: { $sum: { $cond: ['$wasCorrect', 1, 0] } },
        },
      },
      { $match: { total: { $gte: 3 } } },
      {
        $project: {
          category: '$_id',
          accuracy: { $multiply: [{ $divide: ['$correct', '$total'] }, 100] },
          total: 1,
        },
      },
      { $match: { accuracy: { $lt: 60 } } },
      { $sort: { accuracy: 1 } },
    ]);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/quiz/stats — overall attempt stats
router.get('/stats', async (req, res) => {
  try {
    const stats = await Attempt.aggregate([
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          correct: { $sum: { $cond: ['$wasCorrect', 1, 0] } },
        },
      },
      {
        $project: {
          category: '$_id',
          total: 1,
          correct: 1,
          accuracy: { $multiply: [{ $divide: ['$correct', '$total'] }, 100] },
        },
      },
      { $sort: { accuracy: -1 } },
    ]);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/quiz/session — smart quiz: new questions + ones you got wrong before
// Strategy:
//   • questions never attempted (timesAsked === 0) → "new"
//   • questions attempted but never correct (timesCorrect === 0) → "retry"
//   • Mix: up to 6 new + up to 4 retries = 10 questions
//   If today has no questions yet, generate them first
router.get('/session', async (req, res) => {
  try {
    const date = new Date().toISOString().split('T')[0];

    // Ensure we have enough new questions in the pool. If fewer than 8 are unasked, generate a new batch on demand.
    const unaskedCount = await Question.countDocuments({ timesAsked: 0 });
    if (unaskedCount < 8) {
      console.log('Running low on unasked questions. Generating 8 new questions from historical news bank...');
      await generateMCQs();
    }

    // New questions (never attempted), prioritise today's first
    const newQs = await Question.aggregate([
      { $match: { timesAsked: 0 } },
      { $addFields: { isToday: { $eq: ['$date', date] } } },
      { $sort: { isToday: -1, createdAt: -1 } },
      { $limit: 6 },
    ]);

    // Retry questions (attempted at least once, never gotten right)
    const retryQs = await Question.find({
      timesAsked: { $gt: 0 },
      timesCorrect: 0,
    })
      .sort({ timesAsked: -1 }) // most-failed first
      .limit(4)
      .lean();

    // Mark retries so frontend can badge them
    let combined = [
      ...newQs.map(q => ({ ...q, isRetry: false })),
      ...retryQs.map(q => ({ ...q, isRetry: true })),
    ];

    // Fallback: If we don't have enough questions (target: 8), fill with already mastered questions
    if (combined.length < 8) {
      const needed = 8 - combined.length;
      const combinedIds = combined.map(q => q._id);
      const fillers = await Question.aggregate([
        { $match: { _id: { $nin: combinedIds } } },
        { $sample: { size: needed } }
      ]);
      combined = [
        ...combined,
        ...fillers.map(q => ({ ...q, isRetry: false, isReview: true }))
      ];
    }

    // Shuffle combined list
    combined.sort(() => Math.random() - 0.5);

    // Strip answers
    const safe = combined.map(q => ({
      _id:      q._id,
      category: q.category,
      question: q.question,
      options:  q.options,
      isRetry:  q.isRetry,
      isReview: q.isReview || false,
    }));

    res.json(safe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/quiz/recap — all questions the user has ever gotten correct (for revision)
router.get('/recap', async (req, res) => {
  try {
    const mastered = await Question.find({ timesCorrect: { $gt: 0 } })
      .sort({ updatedAt: -1 });

    res.json(mastered.map(q => ({
      _id:          q._id,
      date:         q.date,
      category:     q.category,
      question:     q.question,
      options:      q.options,
      correctIndex: q.correctIndex,
      explanation:  q.explanation,
      timesAsked:   q.timesAsked,
      timesCorrect: q.timesCorrect,
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
