// seedNews.js
// Script to fetch historical news from the last 1 year and seed the database with articles.
require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios');
const Article = require('./models/Article');

const queries = [
  // National
  { category: 'national', q: 'India national news key events January 2025' },
  { category: 'national', q: 'India national current affairs November 2024' },
  { category: 'national', q: 'India major national developments September 2024' },
  { category: 'national', q: 'India bilateral meets developments July 2024' },
  // International
  { category: 'international', q: 'international news key global events December 2024' },
  { category: 'international', q: 'major world summits agreements October 2024' },
  { category: 'international', q: 'global current affairs important for exams August 2024' },
  // Schemes
  { category: 'schemes', q: 'India government schemes launched 2024' },
  { category: 'schemes', q: 'PM schemes initiatives India January 2025' },
  { category: 'schemes', q: 'new welfare policies India government 2024' },
  // Sports
  { category: 'sports', q: 'India sports achievements Olympics Paralympics 2024' },
  { category: 'sports', q: 'major sports tournaments cricket hockey India 2024' },
  { category: 'sports', q: 'national sports awards winners India 2024' },
  // Awards
  { category: 'awards', q: 'Padma awards Nobel prize winners India context 2024' },
  { category: 'awards', q: 'Sahitya Akademi National Film Awards 2024' },
  { category: 'awards', q: 'important appointments chiefs India 2024 2025' }
];

async function fetchAndStoreHistoricalNews() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected.');

  let totalSaved = 0;

  for (const item of queries) {
    console.log(`Fetching: [${item.category}] -> "${item.q}"`);
    try {
      const res = await axios.post('https://api.tavily.com/search', {
        api_key: process.env.TAVILY_API_KEY,
        query: item.q,
        search_depth: 'basic',
        max_results: 6,
      });

      const results = res.data.results || [];
      console.log(`Found ${results.length} results.`);

      for (const r of results) {
        // Try to estimate a date from the content/URL or fallback to an arbitrary date in the last year
        // We will save it with a date string to keep it structured.
        // Let's parse year/month from the query or default to a reasonable date
        let dateStr = '2024-08-15'; // Default middle of the year
        const matchYear = item.q.match(/(2024|2025)/);
        const matchMonth = item.q.match(/(January|February|March|April|May|June|July|August|September|October|November|December)/i);
        
        if (matchYear) {
          const year = matchYear[0];
          let month = '06';
          if (matchMonth) {
            const m = matchMonth[0].toLowerCase();
            if (m.startsWith('jan')) month = '01';
            else if (m.startsWith('feb')) month = '02';
            else if (m.startsWith('mar')) month = '03';
            else if (m.startsWith('apr')) month = '04';
            else if (m.startsWith('may')) month = '05';
            else if (m.startsWith('jun')) month = '06';
            else if (m.startsWith('jul')) month = '07';
            else if (m.startsWith('aug')) month = '08';
            else if (m.startsWith('sep')) month = '09';
            else if (m.startsWith('oct')) month = '10';
            else if (m.startsWith('nov')) month = '11';
            else if (m.startsWith('dec')) month = '12';
          }
          dateStr = `${year}-${month}-15`;
        }

        const exists = await Article.findOne({ url: r.url });
        if (exists) continue;

        await Article.create({
          date: dateStr,
          category: item.category,
          title: r.title,
          content: r.content,
          url: r.url,
          source: r.url ? new URL(r.url).hostname : 'unknown',
        });
        totalSaved++;
      }
    } catch (err) {
      console.error(`Error fetching "${item.q}":`, err.message);
    }
    // Sleep briefly to avoid hitting rate limits
    await new Promise(r => setTimeout(r, 1000));
  }

  console.log(`Seeding complete. Saved ${totalSaved} new historical articles.`);
  process.exit(0);
}

fetchAndStoreHistoricalNews().catch(err => {
  console.error(err);
  process.exit(1);
});
