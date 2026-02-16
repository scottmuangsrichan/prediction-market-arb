/**
 * Kalshi Trading Module
 * CFTC-regulated prediction markets for US traders
 * 
 * Required: RSA Key Pair (provided by Kalshi)
 * Docs: https://docs.kalshi.com
 */

const axios = require('axios');
const fs = require('fs');
const crypto = require('crypto');

// CONFIG - Using provided credentials
const KALSHI_CONFIG = {
  baseUrl: 'https://api.elections.kalshi.com/trade-api/v2',
  keyId: '957d603a-73cc-406d-a63e-acb814f9a874',
  privateKeyPath: './kalshi-private-key.pem',
  privateKey: null // Will load from file
};

// Check if credentials exist
function hasCredentials() {
  return KALSHI_CONFIG.keyId && (KALSHI_CONFIG.privateKey || fs.existsSync(KALSHI_CONFIG.privateKeyPath));
}

// Load private key
function getPrivateKey() {
  if (KALSHI_CONFIG.privateKey) {
    return KALSHI_CONFIG.privateKey;
  }
  if (fs.existsSync(KALSHI_CONFIG.privateKeyPath)) {
    return fs.readFileSync(KALSHI_CONFIG.privateKeyPath, 'utf8');
  }
  return null;
}

// Generate authentication signature (Kalshi uses RSA-SHA256)
function generateAuthSignature(method, path, timestamp, body = '') {
  const privateKey = getPrivateKey();
  if (!privateKey) return null;

  const message = `${method}\n${path}\n${timestamp}\n${body}`;
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(message);
  sign.end();
  
  return sign.sign(privateKey, 'base64');
}

// Make authenticated request
async function kalshiRequest(method, path, data = null) {
  if (!hasCredentials()) {
    console.log('⚠️  No Kalshi credentials. Paper trade only.');
    return null;
  }

  const timestamp = Date.now().toString();
  const body = data ? JSON.stringify(data) : '';
  const signature = generateAuthSignature(method, path, timestamp, body);

  if (!signature) {
    throw new Error('Failed to generate signature');
  }

  try {
    const response = await axios({
      method,
      url: `${KALSHI_CONFIG.baseUrl}${path}`,
      data,
      headers: {
        'KALSHI-ACCESS-KEY': KALSHI_CONFIG.keyId,
        'KALSHI-ACCESS-SIGNATURE': signature,
        'KALSHI-ACCESS-TIMESTAMP': timestamp,
        'Content-Type': 'application/json'
      }
    });

    return response.data;
  } catch (error) {
    console.error(`Kalshi API error (${path}):`, error.response?.data || error.message);
    return null;
  }
}

// Get all active markets
async function getMarkets() {
  return await kalshiRequest('GET', '/markets');
}

// Get specific market
async function getMarket(ticker) {
  return await kalshiRequest('GET', `/markets/${ticker}`);
}

// Get order book
async function getOrderBook(ticker) {
  return await kalshiRequest('GET', `/markets/${ticker}/orderbook`);
}

// Place buy order
async function placeBuyOrder(ticker, side, price, count) {
  if (!hasCredentials()) {
    console.log('⚠️  Paper trade:', { ticker, side, price, count });
    return { status: 'PAPER_TRADE', ticker, side, price, count };
  }

  const order = {
    ticker,
    side, // 'yes' or 'no'
    price, // In cents (0-99)
    count // Number of contracts
  };

  const result = await kalshiRequest('POST', '/orders', order);
  
  if (result) {
    console.log(`✅ Order placed: ${count} ${side} @ ${price}¢`);
  }
  
  return result;
}

// Get positions
async function getPositions() {
  return await kalshiRequest('GET', '/portfolio/positions');
}

// Get balance
async function getBalance() {
  return await kalshiRequest('GET', '/portfolio/balance');
}

// Cancel all orders
async function cancelAllOrders() {
  if (!hasCredentials()) {
    console.log('⚠️  Paper mode: No orders to cancel');
    return;
  }

  const orders = await kalshiRequest('GET', '/orders');
  if (orders && orders.orders) {
    for (const order of orders.orders) {
      if (order.status === 'open') {
        await kalshiRequest('DELETE', `/orders/${order.order_id}`);
      }
    }
  }
  console.log('✅ All orders cancelled');
}

// Get market candles (for analysis)
async function getMarketCandles(ticker, series_ticker, min_ts, max_ts) {
  const params = new URLSearchParams({
    series_ticker,
    min_ts: min_ts.toString(),
    max_ts: max_ts.toString()
  });
  return await kalshiRequest('GET', `/markets/${ticker}/candles?${params}`);
}

// Export functions
module.exports = {
  hasCredentials,
  getPrivateKey,
  getMarkets,
  getMarket,
  getOrderBook,
  placeBuyOrder,
  getPositions,
  getBalance,
  cancelAllOrders,
  getMarketCandles,
  KALSHI_CONFIG
};

// If run directly, test connection
if (require.main === module) {
  console.log('🎯 Kalshi Trading Module');
  console.log(`Credentials: ${hasCredentials() ? '✅ Configured' : '⚠️  Missing (paper mode)'}`);
  
  if (!hasCredentials()) {
    console.log('\nTo enable live trading:');
    console.log('  1. Generate RSA key pair:');
    console.log('     openssl genrsa -out kalshi-private-key.pem 2048');
    console.log('     openssl rsa -in kalshi-private-key.pem -pubout -out kalshi-public-key.pem');
    console.log('  2. Send public key to Kalshi (Settings > API Keys)');
    console.log('  3. Set environment variables:');
    console.log('     export KALSHI_KEY_ID=your_key_id');
    console.log('     export KALSHI_PRIVATE_KEY_PATH=./kalshi-private-key.pem');
  } else {
    console.log('\nTesting connection...');
    getBalance().then(balance => {
      if (balance) {
        console.log('✅ Connected to Kalshi');
        console.log(`Balance: $${balance.balance / 100}`);
      }
    });
  }
}
