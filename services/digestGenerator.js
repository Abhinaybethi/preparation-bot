const axios = require('axios');
const Article = require('../models/Article');
const Digest = require('../models/Digest');

async function generateDigest(date) {
  const articles = await Article.find({ date });
  if (!articles.length) throw new Error('No articles found for ' + date);

  const articleText = articles
    .map(a => `[${a.category}] ${a.title}: ${a.content}`)
    .join('\n\n');

  const prompt = `Below are today's news articles. Write exactly 5 bullet points summarizing the most important current-affairs facts an SSC CGL exam candidate should know today. Rules:
- Each bullet is ONE short sentence, no nested clauses (this will be read aloud by text-to-speech)
- Lead with the fact, not the source
- Cover a mix of categories if possible
- No markdown, no numbering, just plain sentences separated by newlines

Articles:
${articleText}`;

  const res = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );

  const text = res.data.choices[0].message.content;
  const bullets = text.split('\n').map(b => b.trim()).filter(Boolean).slice(0, 5);

  const digest = await Digest.findOneAndUpdate(
    { date },
    { date, bullets },
    { upsert: true, new: true }
  );

  return digest;
}

module.exports = { generateDigest };
