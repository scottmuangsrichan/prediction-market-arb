/**
 * Kalshi Orchestrator Assignment
 * Updated for US-legal trading
 */

const Orchestrator = require('./orchestrator');
const o = new Orchestrator();

// Spawn Kalshi Trader
const trader = o.spawnEmployee({
  name: 'Larry-Kalshi-Trader',
  role: 'trader',
  specialization: 'kalshi-micro-arbitrage',
  capital: 20,
  strategy: 'conservative',
  riskLevel: 'low',
  platform: 'KALSHI',
  location: 'US'
});

console.log('\n✅ Kalshi Trader Spawned:', trader.id);

// Create Assignment
const assignment = o.createAssignment(trader.id, {
  task: 'Execute micro-arbitrage on Kalshi prediction markets',
  objective: 'Generate $5-10 profit through YES/NO inefficiency scalping on CFTC-regulated markets',
  deadline: '2026-02-16T23:59:59Z',
  resources: [
    'kalshi-micro-arb-bot.js',
    '$20 USD capital',
    'Kalshi API (RSA auth)',
    'Kalshi mobile app'
  ],
  constraints: [
    'Max $1 risk per trade (5% of capital)',
    'Max 2 concurrent positions',
    'Stop at -$5 daily loss',
    'Stop at +$10 daily profit',
    'US tax compliance (1099-B)'
  ],
  successCriteria: [
    'Execute 3+ trades',
    'Net positive P&L',
    'No rule violations',
    'Submit hourly reports'
  ],
  priority: 'HIGH',
  platform: 'KALSHI'
});

console.log('📋 Assignment Created:', assignment.id);

// Show dashboard
o.printDashboard();

console.log('\n🎯 NEXT STEPS:');
console.log('1. Create Kalshi account: https://kalshi.com');
console.log('2. Deposit $20 USD');
console.log('3. Generate RSA keys:');
console.log('   openssl genrsa -out kalshi-private-key.pem 2048');
console.log('   openssl rsa -in kalshi-private-key.pem -pubout -out kalshi-public-key.pem');
console.log('4. Add public key to Kalshi (Settings > API Keys)');
console.log('5. Set environment variables:');
console.log('   export KALSHI_KEY_ID=your_key_id');
console.log('   export KALSHI_PRIVATE_KEY_PATH=./kalshi-private-key.pem');
console.log('6. Run bot: node kalshi-micro-arb-bot.js');
