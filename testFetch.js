// Phase 2 test script — run once to verify Tavily fetch + MongoDB storage
// node testFetch.js
require('dotenv').config();
const connectDB = require('./config/db');
const { fetchAndStoreNews } = require('./services/newsFetcher');

connectDB().then(async () => {
  console.log('Starting news fetch...');
  const count = await fetchAndStoreNews();
  console.log(`Done. Saved ${count} articles.`);
  process.exit(0);
}).catch(err => {
  console.error(err);
  process.exit(1);
});
