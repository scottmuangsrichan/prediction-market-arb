const axios = require('axios');
const fs = require('fs');
const polymarket = require('./polymarket-trading');

/**
 * Micro-Arbitrage Bot for Polymarket
 * Strategy: Scalp inefficiencies in 5-min markets
 * 
 * VERSION: Live Trading Enabled (when credentials provided)
 * Risk: 5% per trade ($1)
 */

// Config
const CONFIG = {
  capital: 20,           // Starting capital in USD
  riskPercent: 0.05,     // 5% risk per trade ($1)
  minInefficiency: 0.02, // YES+NO must be < $0.98 (2% gap)
  targetProfit: 0.01,    // Close when YES+NO > $0.99 (1% profit)
  checkInterval: 30000,  // 30 seconds
  maxPositions: 2,       // Max 2 concurrent trades
  dailyLossLimit: 5,     // Stop after losing $5
  dailyProfitTarget: 10  // Stop after making $10
};

// State
let state = {
  dailyPnl: 0,
  tradesToday: 0,
  positions: [],
  dailyStats: {
    wins: 0,
    losses: 0,
    totalTrades: 0
  }
};

// Load/save state
function loadState() {
  try {
    if (fs.existsSync('bot-state.json')) {
      state = JSON.parse(fs.readFileSync('bot-state.json'));
    }
  } catch (e) {
    console.log('No previous state, starting fresh');
  }
}

function saveState() {
  fs.writeFileSync('bot-state.json', JSON.stringify(state, null, 2));
}

// Get active 5-min markets from Polymarket Gamma API
async function get5MinMarkets() {
  try {
    const response = await axios.get('https://gamma-api.polymarket.com/events', {
      params: {
        active: true,
        closed: false,
        limit: 50
      }
    });
    
    // Filter for short-duration markets (5-15 min)
    const markets = [];
    response.data.forEach(event => {
      if (event.markets) {
        event.markets.forEach(market => {
          // Check if it's a short-term market (crypto, live events)
          const isShortTerm = market.question?.toLowerCase().includes('5m') ||
                             market.question?.toLowerCase().includes('5 minute') ||
                             market.question?.toLowerCase().includes('btc') ||
                             market.question?.toLowerCase().includes('eth') ||
                             market.question?.toLowerCase().includes('price');
          
          if (isShortTerm && market.active && !market.closed) {
            markets.push({
              id: market.id,
              question: market.question,
              slug: market.marketSlug,
              outcomes: JSON.parse(market.outcomePrices || '[]'),
              tokenIds: JSON.parse(market.clobTokenIds || '[]'),
              endDate: market.endDate
            });
          }
        });
      }
    });
    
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
    if (market.outcomes.length >= 2) {
      const yesPrice = parseFloat(market.outcomes[0]) || 0;
      const noPrice = parseFloat(market.outcomes[1]) || 0;
      const total = yesPrice + noPrice;
      
      // Inefficiency found: total < $0.98
      if (total < (1 - CONFIG.minInefficiency)) {
        opportunities.push({
          ...market,
          yesPrice,
          noPrice,
          total,
          inefficiency: 1 - total,
          potentialProfit: (1 - total) * 100
        });
      }
    }
  });
  
  // Sort by biggest inefficiency
  return opportunities.sort((a, b) => b.inefficiency - a.inefficiency);
}

// Calculate position size
function calculatePositionSize() {
  return CONFIG.capital * CONFIG.riskPercent; // $1 per trade
}

// Execute trade (paper or live)
async function executeTrade(opportunity) {
  const positionSize = calculatePositionSize(); // $1 per trade
  const timestamp = new Date().toISOString();
  
  // Check if live trading available
  const isLive = polymarket.hasCredentials();
  
  if (isLive) {
    console.log(`\n🔴 LIVE TRADE EXECUTING`);
    
    // Place real orders on Polymarket
    const yesOrder = await polymarket.placeBuyOrder(
      opportunity.tokenIds[0],
      opportunity.yesPrice,
      positionSize
    );
    
    const noOrder = await polymarket.placeBuyOrder(
      opportunity.tokenIds[1],
      opportunity.noPrice,
      positionSize
    );
    
    if (yesOrder && noOrder) {
      console.log(`✅ LIVE ORDERS PLACED`);
      console.log(`YES: ${positionSize} @ $${opportunity.yesPrice}`);
      console.log(`NO: ${positionSize} @ $${opportunity.noPrice}`);
    } else {
      console.log(`❌ Order failed, cancelling...`);
      await polymarket.cancelAllOrders();
      return null;
    }
  } else {
    console.log(`\n📄 PAPER TRADE (simulated)`);
  }
  
  const trade = {
    id: Date.now(),
    timestamp,
    market: opportunity.question,
    slug: opportunity.slug,
    yesPrice: opportunity.yesPrice,
    noPrice: opportunity.noPrice,
    total: opportunity.total,
    positionSize,
    status: 'OPEN',
    entryTime: Date.now(),
    mode: isLive ? 'LIVE' : 'PAPER'
  };
  
  state.positions.push(trade);
  state.tradesToday++;
  
  console.log(`Market: ${opportunity.question}`);
  console.log(`YES: $${opportunity.yesPrice} | NO: $${opportunity.noPrice}`);
  console.log(`Total: $${opportunity.total.toFixed(3)} (gap: ${(opportunity.inefficiency * 100).toFixed(2)}%)`);
  console.log(`Size: $${positionSize} each side | Mode: ${isLive ? '🔴 LIVE' : '📄 PAPER'}\n`);
  
  saveState();
  return trade;
}

// Check if position should close
function checkPositionClose(position, currentMarket) {
  if (!currentMarket || !currentMarket.outcomes) return false;
  
  const yesPrice = parseFloat(currentMarket.outcomes[0]) || 0;
  const noPrice = parseFloat(currentMarket.outcomes[1]) || 0;
  const total = yesPrice + noPrice;
  
  // Close if efficiency restored (total > 0.99)
  if (total > (1 - CONFIG.targetProfit)) {
    const profit = (position.positionSize * 2) * (total - position.total);
    return {
      shouldClose: true,
      profit,
      total,
      reason: 'Efficiency restored'
    };
  }
  
  // Close if held too long (10 min max)
  const holdTime = (Date.now() - position.entryTime) / 1000 / 60; // minutes
  if (holdTime > 10) {
    const profit = (position.positionSize * 2) * (total - position.total);
    return {
      shouldClose: true,
      profit,
      total,
      reason: 'Time limit (10 min)'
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
  console.log(`Market: ${position.market}`);
  console.log(`Profit: $${profit.toFixed(2)}`);
  console.log(`Reason: ${closeData.reason}`);
  console.log(`Daily P&L: $${state.dailyPnl.toFixed(2)}\n`);
  
  // Remove from active positions
  state.positions = state.positions.filter(p => p.id !== position.id);
  saveState();
}

// Check daily limits
function checkDailyLimits() {
  if (state.dailyPnl <= -CONFIG.dailyLossLimit) {
    console.log(`\n🛑 DAILY LOSS LIMIT HIT: $${state.dailyPnl.toFixed(2)}`);
    console.log('Stopping for today. Come back tomorrow.\n');
    return false;
  }
  
  if (state.dailyPnl >= CONFIG.dailyProfitTarget) {
    console.log(`\n🎯 DAILY PROFIT TARGET HIT: $${state.dailyPnl.toFixed(2)}`);
    console.log('Great day! Taking profits and stopping.\n');
    return false;
  }
  
  return true;
}

// Print status
function printStatus() {
  const isLive = polymarket.hasCredentials();
  
  console.log('\n═══════════════════════════════════════');
  console.log(`${isLive ? '🔴 LIVE' : '📄 PAPER'} MICRO-ARBITRAGE BOT`);
  console.log('═══════════════════════════════════════');
  console.log(`Capital: $${CONFIG.capital} | Risk: ${CONFIG.riskPercent * 100}% ($${calculatePositionSize()})`);
  console.log(`Daily P&L: $${state.dailyPnl.toFixed(2)}`);
  console.log(`Trades Today: ${state.tradesToday}`);
  console.log(`Active Positions: ${state.positions.length}`);
  console.log(`Win/Loss: ${state.dailyStats.wins}/${state.dailyStats.losses}`);
  console.log(`Mode: ${isLive ? '🔴 LIVE TRADING' : '📄 PAPER TRADING (Add API keys for live)'}`);
  console.log('═══════════════════════════════════════\n');
}

// Main loop
async function main() {
  const isLive = polymarket.hasCredentials();
  
  console.log('\n🦞 MICRO-ARBITRAGE BOT STARTING');
  console.log(`Mode: ${isLive ? '🔴 LIVE TRADING' : '📄 PAPER TRADING'}`);
  console.log(`Capital: $${CONFIG.capital} | Strategy: Inefficiency Scalping\n`);
  
  if (!isLive) {
    console.log('⚠️  PAPER MODE: No API credentials found');
    console.log('   Set POLYMARKET_API_KEY and POLYMARKET_PRIVATE_KEY for live trading\n');
  }
  
  loadState();
  
  // Check daily limits at start
  if (!checkDailyLimits()) {
    console.log('Daily limits already hit. Exiting.');
    return;
  }
  
  // Main loop
  setInterval(async () => {
    try {
      // Check limits
      if (!checkDailyLimits()) {
        process.exit(0);
      }
      
      // Get markets
      const markets = await get5MinMarkets();
      
      // Check existing positions for close
      for (const position of state.positions) {
        const currentMarket = markets.find(m => m.slug === position.slug);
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
          console.log(`Best: ${best.question} (${(best.inefficiency * 100).toFixed(2)}% gap)`);
          
          // Execute trade (paper or live)
          await executeTrade(best);
          printStatus();
        }
      }
      
    } catch (error) {
      console.error('Error in main loop:', error.message);
    }
  }, CONFIG.checkInterval);
  
  // Print status every minute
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
