/**
 * Polymarket Live Trading Module
 * Connects to Polymarket CLOB API for real execution
 * 
 * Required: API_KEY and PRIVATE_KEY from Polymarket account
 */

const axios = require('axios');
const fs = require('fs');

// CONFIG - Fill these in when you have API access
const POLYMARKET_CONFIG = {
  apiKey: process.env.POLYMARKET_API_KEY || '',
  privateKey: process.env.POLYMARKET_PRIVATE_KEY || '',
  baseUrl: 'https://clob.polymarket.com',
  chainId: 137 // Polygon
};

// Check if credentials exist
function hasCredentials() {
  return POLYMARKET_CONFIG.apiKey && POLYMARKET_CONFIG.privateKey;
}

// Get order book for a market
async function getOrderBook(tokenId) {
  try {
    const response = await axios.get(`${POLYMARKET_CONFIG.baseUrl}/book`, {
      params: { token_id: tokenId },
      headers: POLYMARKET_CONFIG.apiKey ? {
        'POLYMARKET_API_KEY': POLYMARKET_CONFIG.apiKey
      } : {}
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching order book:', error.message);
    return null;
  }
}

// Place a buy order
async function placeBuyOrder(tokenId, price, size) {
  if (!hasCredentials()) {
    console.log('⚠️  No API credentials. Paper trade only.');
    return { status: 'PAPER_TRADE', tokenId, price, size };
  }

  try {
    const order = {
      token_id: tokenId,
      price: price,
      size: size,
      side: 'BUY',
      type: 'LIMIT'
    };

    const response = await axios.post(
      `${POLYMARKET_CONFIG.baseUrl}/order`,
      order,
      {
        headers: {
          'POLYMARKET_API_KEY': POLYMARKET_CONFIG.apiKey,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log(`✅ Order placed: ${size} @ $${price}`);
    return response.data;
  } catch (error) {
    console.error('❌ Order failed:', error.message);
    return null;
  }
}

// Get current positions
async function getPositions() {
  if (!hasCredentials()) {
    return [];
  }

  try {
    const response = await axios.get(
      `${POLYMARKET_CONFIG.baseUrl}/positions`,
      {
        headers: {
          'POLYMARKET_API_KEY': POLYMARKET_CONFIG.apiKey
        }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching positions:', error.message);
    return [];
  }
}

// Cancel all open orders
async function cancelAllOrders() {
  if (!hasCredentials()) {
    console.log('⚠️  No API credentials. Skipping cancel.');
    return;
  }

  try {
    await axios.delete(`${POLYMARKET_CONFIG.baseUrl}/orders`, {
      headers: {
        'POLYMARKET_API_KEY': POLYMARKET_CONFIG.apiKey
      }
    });
    console.log('✅ All orders cancelled');
  } catch (error) {
    console.error('Error cancelling orders:', error.message);
  }
}

// Get market info
async function getMarketInfo(conditionId) {
  try {
    const response = await axios.get(
      `${POLYMARKET_CONFIG.baseUrl}/markets/${conditionId}`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching market info:', error.message);
    return null;
  }
}

// Export functions
module.exports = {
  hasCredentials,
  getOrderBook,
  placeBuyOrder,
  getPositions,
  cancelAllOrders,
  getMarketInfo,
  POLYMARKET_CONFIG
};

// If run directly, test connection
if (require.main === module) {
  console.log('🦞 Polymarket Trading Module');
  console.log(`Credentials: ${hasCredentials() ? '✅ Configured' : '⚠️  Missing (paper mode)'}`);
  
  if (!hasCredentials()) {
    console.log('\nTo enable live trading, set:');
    console.log('  export POLYMARKET_API_KEY=your_key');
    console.log('  export POLYMARKET_PRIVATE_KEY=your_private_key');
    console.log('\nOr edit this file and add credentials directly.');
  }
}
