const axios = require('axios');

// Using the newer Gamma API for events
const GAMMA_API_URL = 'https://gamma-api.polymarket.com/events';

async function scanGamma() {
  try {
    console.log('Fetching Polymarket Gamma data...');
    const response = await axios.get(GAMMA_API_URL, {
      params: {
        limit: 20,
        active: true,
        closed: false,
        // sort: 'volume' // Optional sorting if supported
      }
    });
    
    const events = response.data; // Usually an array directly or inside .data

    if (!events || events.length === 0) {
      console.log('No events found.');
      return;
    }

    console.log(`Scanned ${events.length} events.`);
    
    // Filter for events with markets
    const tradeableEvents = events.filter(e => e.markets && e.markets.length > 0);

    console.log(`Found ${tradeableEvents.length} tradeable events.`);
    
    console.log('\nTop 5 Events:');
    tradeableEvents.slice(0, 5).forEach(e => {
      console.log(`Event: ${e.title}`);
      e.markets.forEach(m => {
        // Find outcome prices
        const outcomePrices = JSON.parse(m.outcomePrices || '[]');
        const clobTokenIds = JSON.parse(m.clobTokenIds || '[]');
        
        console.log(`  Market: ${m.question}`);
        if (outcomePrices.length > 0) {
            console.log(`  Prices: YES: ${outcomePrices[0]} | NO: ${outcomePrices[1] || 'N/A'}`);
        } else {
            console.log('  Prices: N/A (No recent trades)');
        }
      });
      console.log('');
    });

  } catch (error) {
    console.error('Error scanning Gamma:', error.message);
    if (error.response) console.error('Response:', error.response.data);
  }
}

scanGamma();
