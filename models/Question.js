const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  date: { type: String, required: true },
  category: String,
  question: { type: String, required: true },
  options: { type: [String], required: true }, // length 4
  correctIndex: { type: Number, required: true }, // 0-3
  explanation: String,
  timesAsked: { type: Number, default: 0 },
  timesCorrect: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Question', questionSchema);
