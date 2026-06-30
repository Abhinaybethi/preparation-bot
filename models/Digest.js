const mongoose = require('mongoose');

const digestSchema = new mongoose.Schema({
  date: { type: String, required: true, unique: true },
  bullets: [String],
}, { timestamps: true });

module.exports = mongoose.model('Digest', digestSchema);
