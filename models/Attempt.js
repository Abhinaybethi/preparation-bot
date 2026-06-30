const mongoose = require('mongoose');

const attemptSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
  category: String,
  date: String,
  wasCorrect: Boolean,
}, { timestamps: true });

module.exports = mongoose.model('Attempt', attemptSchema);
