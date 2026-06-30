const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema({
  date: { type: String, required: true }, // YYYY-MM-DD
  category: { type: String, required: true }, // national, international, schemes, sports, awards
  title: String,
  content: String,
  url: String,
  source: String,
}, { timestamps: true });

module.exports = mongoose.model('Article', articleSchema);
