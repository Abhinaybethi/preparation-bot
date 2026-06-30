const axios = require('axios');
const Article = require('../models/Article');

const CATEGORIES = {
  national:      'India national current affairs 2024 2025',
  international: 'international world news important events 2024 2025',
  schemes:       'India government schemes policies programs launched 2024 2025',
  sports:        'India sports awards championships 2024 2025',
  awards:        'India awards honours appointments 2024 2025',
};

async function fetchCategory(category, query) {
  const res = await axios.post('https://api.tavily.com/search', {
    api_key: process.env.TAVILY_API_KEY,
    query,
    search_depth: 'basic',
    max_results: 8,
    days: 365, // last 1 year
  });
  return res.data.results || [];
}

async function fetchAndStoreNews() {
  const today = new Date().toISOString().split('T')[0];
  let totalSaved = 0;

  for (const [category, query] of Object.entries(CATEGORIES)) {
    try {
      const results = await fetchCategory(category, query);

      for (const r of results) {
        const exists = await Article.findOne({ url: r.url, date: today });
        if (exists) continue;

        await Article.create({
          date: today,
          category,
          title: r.title,
          content: r.content,
          url: r.url,
          source: r.url ? new URL(r.url).hostname : 'unknown',
        });
        totalSaved++;
      }
    } catch (err) {
      console.error(`Error fetching category [${category}]:`, err.message);
    }
  }

  console.log(`Saved ${totalSaved} new articles for ${today}`);
  return totalSaved;
}

module.exports = { fetchAndStoreNews };
