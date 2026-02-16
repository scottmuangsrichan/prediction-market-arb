const Parser = require('rss-parser');
const parser = new Parser();

// Using Nitter instances for RSS (nitter.net is often rate-limited, trying alternatives)
// Reliable instances: nitter.poast.org, nitter.moomoo.me, etc.
const NITTER_INSTANCES = [
  'https://nitter.poast.org',
  'https://nitter.privacydev.net',
];

const ACCOUNTS = ['Tier10k', 'GlitchedDeals', 'Polymarket'];
const KEYWORDS = ['bitcoin', 'odds', 'price', 'glitch', 'mistake', 'arb', 'bet', 'polymarket'];

async function checkFeeds() {
  const instance = NITTER_INSTANCES[Math.floor(Math.random() * NITTER_INSTANCES.length)];
  
  console.log(`Checking Twitter feeds via ${instance}...`);

  for (const account of ACCOUNTS) {
    try {
      const feedUrl = `${instance}/${account}/rss`;
      const feed = await parser.parseURL(feedUrl);
      
      console.log(`\n--- @${account} ---`);
      
      // Check last 3 tweets
      feed.items.slice(0, 3).forEach(item => {
        const text = item.contentSnippet || item.content || '';
        const isMatch = KEYWORDS.some(k => text.toLowerCase().includes(k));
        
        console.log(`[${item.pubDate}] ${text.substring(0, 100)}...`);
        
        if (isMatch) {
            console.log(`🚨 ALERT: Match found for @${account}!`);
            // In a real bot, we would send a Discord message here via webhook or OpenClaw message tool
        }
      });
      
    } catch (error) {
      console.error(`Error checking @${account}:`, error.message);
    }
  }
}

checkFeeds();
