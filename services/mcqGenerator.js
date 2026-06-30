const axios = require('axios');
const Article = require('../models/Article');
const Question = require('../models/Question');

const MAX_RETRIES = 3;

async function generateMCQs(date) {
  let articles = [];
  if (date) {
    articles = await Article.find({ date });
  }

  // Fallback: Sample 12 random articles from the database if no articles for this date
  if (!articles || !articles.length) {
    articles = await Article.aggregate([{ $sample: { size: 12 } }]);
  }

  if (!articles || !articles.length) {
    throw new Error('No articles found in the database to generate MCQs.');
  }

  const targetDate = date || new Date().toISOString().split('T')[0];

  const articleText = articles
    .map(a => `[${a.category}] ${a.title}: ${a.content}`)
    .join('\n\n');

  const prompt = `You are creating SSC CGL exam-style current affairs MCQs from today's news. Generate exactly 8 questions covering different categories.

Return ONLY valid JSON, no markdown fences, no preamble, no explanation outside the JSON. Format:
[
  {
    "category": "national",
    "question": "...",
    "options": ["A text", "B text", "C text", "D text"],
    "correctIndex": 0,
    "explanation": "one line explanation"
  }
]

Make distractors plausible, not obviously wrong. Base every question strictly on facts present in the articles below.

Articles:
${articleText}`;

  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 2000,
          response_format: { type: 'json_object' },
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );

      let text = res.data.choices[0].message.content.trim();
      // Strip markdown fences if present
      text = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');

      let mcqs;
      const parsed = JSON.parse(text);
      // response_format json_object can wrap array in a key — handle both
      if (Array.isArray(parsed)) {
        mcqs = parsed;
      } else {
        // Try common wrapper keys, then fall back to first value
        mcqs = parsed.questions || parsed.mcqs || parsed.data || Object.values(parsed)[0];
      }

      if (!Array.isArray(mcqs) || mcqs.length === 0) {
        throw new Error('Parsed MCQs is not a valid non-empty array');
      }

      const saved = await Question.insertMany(
        mcqs.map(q => ({ ...q, date: targetDate }))
      );

      return saved;
    } catch (err) {
      lastError = err;
      console.warn(`MCQ generation attempt ${attempt}/${MAX_RETRIES} failed: ${err.message}`);
      if (attempt < MAX_RETRIES) await new Promise(r => setTimeout(r, 1500 * attempt));
    }
  }

  throw new Error(`MCQ generation failed after ${MAX_RETRIES} attempts: ${lastError.message}`);
}

module.exports = { generateMCQs };
