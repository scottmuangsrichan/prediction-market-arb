const axios = require('axios');

const EXA_API_KEY = 'f874c862-a565-45ee-aba0-9c8ff440be2d';
const EXA_API_URL = 'https://api.exa.ai/search';

async function search(query) {
  try {
    const response = await axios.post(
      EXA_API_URL,
      {
        query: query,
        numResults: 5,
        useAutoprompt: true, // Let Exa refine the query
      },
      {
        headers: {
          'x-api-key': EXA_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    const results = response.data.results;

    if (!results || results.length === 0) {
      console.log('No results found.');
      return;
    }

    console.log(`\nSearch Results for: "${query}"\n`);
    results.forEach((result, index) => {
      console.log(`${index + 1}. ${result.title || 'Untitled'}`);
      console.log(`   URL: ${result.url}`);
      if (result.author) console.log(`   Author: ${result.author}`);
      if (result.publishedDate) console.log(`   Date: ${result.publishedDate}`);
      console.log('');
    });

  } catch (error) {
    console.error('Error searching Exa:', error.response ? error.response.data : error.message);
  }
}

// Get query from command line args
const query = process.argv.slice(2).join(' ');

if (!query) {
  console.log('Usage: node exa_search.js <query>');
} else {
  search(query);
}
