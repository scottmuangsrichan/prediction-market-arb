/**
 * Micro-Arbitrage Bot - KALSHI VERSION
 * Strategy: Scalp inefficiencies in prediction markets
 * Platform: Kalshi (CFTC-regulated, US-legal)
 * Capital: $20 USDC
 */

const fs = require('fs');
const kalshi = require('./kalshi-trading');

// CONFIG
const CONFIG = {
  capital: 20,           // Starting capital in USD
  riskPercent: 0.05,     // 5% risk per trade ($1)
  minInefficiency: 0.02, // YES+NO must be < $0.98 (2% gap)
  targetProfit: 0.01,    // Close when YES+NO > $0.99 (1% profit)
  checkInterval: 30000,  // 30 seconds
  maxPositions: 2,       // Max 2 concurrent trades
  dailyLossLimit: 5,     // Stop after losing $5
  dailyProfitTarget: 10  // Stop after $10 profit
};

// State
let state = {
  dailyPnl: 0,
  tradesToday: 0,
  positions: [],
  dailyStats: { wins: 0, losses: 0, totalTrades: 0 },
  platform: 'KALSHI'
};

// Load/save state
function loadState() {
  try {
    if (fs.existsSync('kalshi-bot-state.json')) {
      state = JSON.parse(fs.readFileSync('kalshi-bot-state.json', 'utf8'));
    }
  } catch (e) {
    console.log('No previous state, starting fresh');
  }
}

function saveState() {
  fs.writeFileSync('kalshi-bot-state.json', JSON.stringify(state, null, 2));
}

// Get active markets from Kalshi
async function getMarkets() {
  try {
    const data = await kalshi.getMarkets();
    if (!data || !data.markets) return [];
    
    // Filter for active, tradeable markets
    const markets = data.markets
      .filter(m => m.status === 'active' && m.open_time < Date.now() / 1000)
      .map(m => ({
        ticker: m.ticker,
        title: m.title,
        description: m.description,
        category: m.category,
        yesPrice: m.yes_bid / 100 || 0.5,  // Convert cents to decimal
        noPrice: m.no_bid / 100 || 0.5,
        lastPrice: m.last_price / 100 || 0.5,
        closeTime: m.close_time,
        volume: m.volume || 0
      }));
    
    return markets;
  } catch (error) {
    console.error('Error fetching markets:', error.message);
    return [];
  }
}

// Find inefficiencies (YES+NO < $0.98)
function findInefficiencies(markets) {
  const opportunities = [];
  
  markets.forEach(market => {
    // Calculate implied probabilities
    const yesPrice = market.yesPrice;
    const noPrice = market.noPrice;
    const total = yesPrice + noPrice;
    
    // Inefficiency found: total < $0.98 (or > $1.02 for reverse arb)
    if (total < (1 - CONFIG.minInefficiency) || total > (1 + CONFIG.minInefficiency)) {
      opportunities.push({
        ...market,
        yesPrice,
        noPrice,
        total,
        inefficiency: Math.abs(1 - total),
        potentialProfit: Math.abs(1 - total) * 100,
        tradeType: total < 1 ? 'BOTH' : 'REVERSE'
      });
    }
  });
  
  // Sort by biggest inefficiency
  return opportunities.sort((a, b) => b.inefficiency - a.inefficiency);
}

// Calculate position size
function calculatePositionSize() {
  return Math.floor(CONFIG.capital * CONFIG.riskPercent); // $1 per trade in cents
}

// Execute trade (paper or live)
async function executeTrade(opportunity) {
  const positionSize = calculatePositionSize(); // $1 in cents = 100
  const timestamp = new Date().toISOString();
  const isLive = kalshi.hasCredentials();
  
  if (isLive) {
    console.log(`\n🔴 LIVE TRADE EXECUTING`);
    
    // Place real orders on Kalshi
    // Note: Kalshi prices are in cents (0-99)
    const yesPriceCents = Math.floor(opportunity.yesPrice * 100);
    const noPriceCents = Math.floor(opportunity.noPrice * 100);
    
    const yesOrder = await kalshi.placeBuyOrder(
      opportunity.ticker,
      'yes',
      yesPriceCents,
      1 // 1 contract = $1
    );
    
    const noOrder = await kalshi.placeBuyOrder(
      opportunity.ticker,
      'no',
      noPriceCents,
      1
    );
    
    if (yesOrder && noOrder && yesOrder.status !== 'PAPER_TRADE') {
      console.log(`✅ LIVE ORDERS PLACED on Kalshi`);
      console.log(`YES: 1 contract @ ${yesPriceCents}¢`);
      console.log(`NO: 1 contract @ ${noPriceCents}¢`);
    } else if (yesOrder?.status === 'PAPER_TRADE') {
      console.log(`📄 PAPER TRADE (Kalshi)`);
    } else {
      console.log(`❌ Order failed`);
      return null;
    }
  } else {
    console.log(`\n📄 PAPER TRADE (Kalshi - no credentials)`);
  }
  
  const trade = {
    id: Date.now(),
    timestamp,
    ticker: opportunity.ticker,
    market: opportunity.title,
    yesPrice: opportunity.yesPrice,
    noPrice: opportunity.noPrice,
    total: opportunity.total,
    positionSize,
    status: 'OPEN',
    entryTime: Date.now(),
    mode: isLive ? 'LIVE' : 'PAPER',
    platform: 'KALSHI'
  };
  
  state.positions.push(trade);
  state.tradesToday++;
  
  console.log(`Market: ${opportunity.title.substring(0, 60)}...`);
  console.log(`YES: $${opportunity.yesPrice.toFixed(2)} | NO: $${opportunity.noPrice.toFixed(2)}`);
  console.log(`Total: $${opportunity.total.toFixed(3)} (gap: ${(opportunity.inefficiency * 100).toFixed(2)}%)`);
  console.log(`Size: $${positionSize/100} per side | Mode: ${isLive ? '🔴 LIVE' : '📄 PAPER'}\n`);
  
  saveState();
  return trade;
}

// Check if position should close
function checkPositionClose(position, currentMarket) {
  if (!currentMarket) return { shouldClose: false };
  
  const yesPrice = currentMarket.yesPrice;
  const noPrice = currentMarket.noPrice;
  const total = yesPrice + noPrice;
  
  // Close if efficiency restored (within 1% of $1.00)
  if (Math.abs(total - 1) < CONFIG.targetProfit) {
    const profit = (position.positionSize / 100 * 2) * (1 - position.total);
    return {
      shouldClose: true,
      profit,
      total,
      reason: 'Efficiency restored'
    };
  }
  
  // Close if held too long (15 min max for Kalshi)
  const holdTime = (Date.now() - position.entryTime) / 1000 / 60;
  if (holdTime > 15) {
    const profit = (position.positionSize / 100 * 2) * (total - position.total);
    return {
      shouldClose: true,
      profit,
      total,
      reason: 'Time limit (15 min)'
    };
  }
  
  return { shouldClose: false };
}

// Close position
function closePosition(position, closeData) {
  const profit = closeData.profit;
  state.dailyPnl += profit;
  state.dailyStats.totalTrades++;
  
  if (profit > 0) {
    state.dailyStats.wins++;
  } else {
    state.dailyStats.losses++;
  }
  
  position.status = 'CLOSED';
  position.exitPrice = closeData.total;
  position.profit = profit;
  position.exitTime = Date.now();
  position.exitReason = closeData.reason;
  
  console.log(`\n💰 POSITION CLOSED`);
  console.log(`Market: ${position.market.substring(0, 50)}...`);
  console.log(`Profit: $${profit.toFixed(2)}`);
  console.log(`Reason: ${closeData.reason}`);
  console.log(`Daily P&L: $${state.dailyPnl.toFixed(2)}\n`);
  
  state.positions = state.positions.filter(p => p.id !== position.id);
  saveState();
}

// Check daily limits
function checkDailyLimits() {
  if (state.dailyPnl <= -CONFIG.dailyLossLimit) {
    console.log(`\n🛑 DAILY LOSS LIMIT HIT: $${state.dailyPnl.toFixed(2)}`);
    return false;
  }
  
  if (state.dailyPnl >= CONFIG.dailyProfitTarget) {
    console.log(`\n🎯 DAILY PROFIT TARGET HIT: $${state.dailyPnl.toFixed(2)}`);
    return false;
  }
  
  return true;
}

// Print status
function printStatus() {
  const isLive = kalshi.hasCredentials();
  
  console.log('\n═══════════════════════════════════════');
  console.log(`${isLive ? '🔴 LIVE' : '📄 PAPER'} KALSHI MICRO-ARBITRAGE`);
  console.log('═══════════════════════════════════════');
  console.log(`Capital: $${CONFIG.capital} | Risk: ${CONFIG.riskPercent * 100}% ($${CONFIG.capital * CONFIG.riskPercent})`);
  console.log(`Daily P&L: $${state.dailyPnl.toFixed(2)}`);
  console.log(`Trades Today: ${state.tradesToday}`);
  console.log(`Active Positions: ${state.positions.length}`);
  console.log(`Win/Loss: ${state.dailyStats.wins}/${state.dailyStats.losses}`);
  console.log(`Mode: ${isLive ? '🔴 LIVE TRADING' : '📄 PAPER TRADING'}`);
  console.log('═══════════════════════════════════════\n');
}

// Main loop
async function main() {
  const isLive = kalshi.hasCredentials();
  
  console.log('\n🎯 KALSHI MICRO-ARBITRAGE BOT');
  console.log(`Mode: ${isLive ? '🔴 LIVE TRADING' : '📄 PAPER TRADING'}`);
  console.log(`Capital: $${CONFIG.capital} | Strategy: Inefficiency Scalping\n`);
  
  if (!isLive) {
    console.log('⚠️  PAPER MODE: No Kalshi credentials');
    console.log('   Generate RSA keys and add to Kalshi account\n');
    console.log('   Steps:');
    console.log('   1. openssl genrsa -out kalshi-private-key.pem 2048');
    console.log('   2. openssl rsa -in kalshi-private-key.pem -pubout -out kalshi-public-key.pem');
    console.log('   3. Upload public key to Kalshi (Settings > API)');
    console.log('   4. Set KALSHI_KEY_ID and KALSHI_PRIVATE_KEY_PATH\n');
  }
  
  loadState();
  
  if (!checkDailyLimits()) {
    console.log('Daily limits already hit. Exiting.');
    return;
  }
  
  // Main loop
  setInterval(async () => {
    try {
      if (!checkDailyLimits()) {
        process.exit(0);
      }
      
      const markets = await getMarkets();
      console.log(`Scanned ${markets.length} Kalshi markets`);
      
      // Check existing positions
      for (const position of state.positions) {
        const currentMarket = markets.find(m => m.ticker === position.ticker);
        const closeCheck = checkPositionClose(position, currentMarket);
        
        if (closeCheck.shouldClose) {
          closePosition(position, closeCheck);
        }
      }
      
      // Find new opportunities
      if (state.positions.length < CONFIG.maxPositions) {
        const opportunities = findInefficiencies(markets);
        
        if (opportunities.length > 0) {
          const best = opportunities[0];
          console.log(`\n🔍 Found ${opportunities.length} inefficiencies`);
          console.log(`Best: ${best.title.substring(0, 60)} (${(best.inefficiency * 100).toFixed(2)}% gap)`);
          
          await executeTrade(best);
          printStatus();
        }
      }
      
    } catch (error) {
      console.error('Error in main loop:', error.message);
    }
  }, CONFIG.checkInterval);
  
  setInterval(printStatus, 60000);
}

// Handle shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down gracefully...');
  saveState();
  printStatus();
  process.exit(0);
});

// Start
main();
