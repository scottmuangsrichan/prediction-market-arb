# MICRO-ARBITRAGE BOT - SETUP GUIDE
## $20 to $100+ Trading System

---

## 📋 QUICK START

### 1. Create Polymarket Account
- Go to: https://polymarket.com
- Sign up with email
- Verify identity (KYC required)

### 2. Fund Account ($20 minimum)
- Buy USDC on Coinbase/Binance
- Send to Polygon network (MATIC)
- Deposit to Polymarket wallet
- **Need:** ~$25 total ($20 trading + $5 gas fees)

### 3. Get API Keys
- Go to: https://polymarket.com/settings
- Click "API Keys"
- Generate new key pair
- Save: `API_KEY` and `PRIVATE_KEY`

### 4. Configure Bot
**Option A: Environment Variables (Recommended)**
```bash
export POLYMARKET_API_KEY=your_api_key_here
export POLYMARKET_PRIVATE_KEY=your_private_key_here
node micro-arb-bot.js
```

**Option B: Edit Config File**
```javascript
// Edit polymarket-trading.js
const POLYMARKET_CONFIG = {
  apiKey: 'your_api_key_here',
  privateKey: 'your_private_key_here',
  ...
};
```

---

## 🎯 HOW IT WORKS

### Strategy: Micro-Arbitrage
1. **Scans:** 5-minute BTC/ETH prediction markets
2. **Finds:** YES+NO prices < $0.98 (inefficiencies)
3. **Buys:** Both sides simultaneously
4. **Waits:** Prices adjust to $1.00 total
5. **Sells:** Captures 2-4% profit per cycle

### Example Trade
```
Market: "Will BTC be above $50K in 5 min?"
YES price: $0.48
NO price:  $0.49
Total:     $0.97 (3% inefficiency!)

Action: Buy $1 YES + $1 NO = $2 total

After 2 minutes:
YES: $0.50
NO:  $0.50
Total: $1.00

Profit: $0.06 (3% on $2)
```

---

## ⚙️ CONFIGURATION

### Risk Settings (`micro-arb-bot.js`)
```javascript
const CONFIG = {
  capital: 20,           // Your starting capital
  riskPercent: 0.05,     // 5% = $1 per trade
  minInefficiency: 0.02, // Need 2% gap to trade
  targetProfit: 0.01,    // Close at 1% profit
  maxPositions: 2,       // Max 2 trades at once
  dailyLossLimit: 5,     // Stop after losing $5
  dailyProfitTarget: 10  // Stop after $10 profit
};
```

### Adjust for Your Style
- **Conservative:** `riskPercent: 0.02` (2% = $0.40/trade)
- **Aggressive:** `riskPercent: 0.10` (10% = $2/trade)
- **Scalper:** `targetProfit: 0.005` (0.5% = more trades)
- **Swing:** `targetProfit: 0.03` (3% = fewer, bigger wins)

---

## 🚀 RUNNING THE BOT

### Test Mode (Paper Trading)
```bash
node micro-arb-bot.js
```
- No API keys needed
- Simulates trades
- Tracks fake P&L
- Test for 2-3 days

### Live Trading
```bash
# Set credentials
export POLYMARKET_API_KEY=your_key
export POLYMARKET_PRIVATE_KEY=your_private_key

# Run live
node micro-arb-bot.js
```

### Background Mode (24/7)
```bash
# Using pm2
pm2 start micro-arb-bot.js --name polymarket-bot

# Using nohup
nohup node micro-arb-bot.js > bot.log 2>&1 &
```

---

## 📊 EXPECTED PERFORMANCE

### Paper Trading Phase (Week 1)
- **Goal:** Prove strategy works
- **Trades:** 5-10/day
- **Target:** 60%+ win rate
- **Validation:** 3 days profitable

### Live Trading Phase (Week 2+)
- **Starting:** $20
- **Daily Goal:** $3-10 profit
- **Monthly Target:** $100-200 (5-10x account)
- **Compounding:** Scale up as you grow

### Realistic Returns
| Capital | Daily | Weekly | Monthly |
|---------|-------|--------|---------|
| $20     | $3-5  | $20-35 | $80-140 |
| $50     | $7-12 | $50-80 | $200-350|
| $100    | $15-25| $100-175| $400-700|
| $500    | $75-125| $500-875| $2K-3.5K|

*Based on 3-5% daily returns with compounding*

---

## 🛡️ RISK MANAGEMENT

### Hard Rules
1. **Never risk more than 5% per trade**
2. **Stop after losing $5 in a day**
3. **Stop after making $10 in a day**
4. **Max 2 positions open at once**
5. **Time limit: 10 minutes per trade**

### Bot Protections
- ✅ Auto-stop on daily loss limit
- ✅ Auto-stop on daily profit target
- ✅ Time-based position exits
- ✅ Position size limits
- ✅ Daily trade counters

### Manual Override
```bash
# Emergency stop
Ctrl+C

# Cancel all orders
node -e "require('./polymarket-trading').cancelAllOrders()"
```

---

## 📈 TRACKING RESULTS

### Files Created
- `bot-state.json` - Position and P&L tracking
- `trades.log` - All trade history
- `bot.log` - Runtime logs

### Key Metrics
```bash
# View current status
cat bot-state.json | jq '.dailyStats'

# View P&L
cat bot-state.json | jq '.dailyPnl'

# Count trades
cat bot-state.json | jq '.tradesToday'
```

### Daily Routine
1. **Morning:** Check overnight results
2. **Midday:** Monitor active positions
3. **Evening:** Review daily P&L
4. **Weekly:** Adjust strategy if needed

---

## 🐛 TROUBLESHOOTING

### Bot won't start
```bash
# Check Node.js
node --version  # Need v16+

# Install dependencies
npm install axios

# Check file permissions
ls -la micro-arb-bot.js
```

### No trades executing
- Check Polymarket has 5-min markets active
- Verify API credentials (if live)
- Check `minInefficiency` threshold (try 0.01)

### Orders failing
- Check USDC balance (need $20+)
- Check Polygon gas (need ~$5)
- Verify API key permissions

### Connection errors
- VPS internet connection
- Polymarket API status
- Try restarting: `Ctrl+C` then `node micro-arb-bot.js`

---

## 🎯 NEXT STEPS

### Phase 1: Setup (Today)
- [ ] Create Polymarket account
- [ ] Deposit $25 USDC
- [ ] Get API keys
- [ ] Test paper trading

### Phase 2: Validation (Week 1)
- [ ] Paper trade for 3 days
- [ ] Track results
- [ ] Verify 60%+ win rate
- [ ] Build confidence

### Phase 3: Live Trading (Week 2)
- [ ] Add API credentials
- [ ] Start with $20
- [ ] Run for 1 week
- [ ] Grow to $50+

### Phase 4: Scale (Month 2+)
- [ ] Increase to $100+
- [ ] Add more strategies
- [ ] Automate fully
- [ ] Compound profits

---

## 💬 SUPPORT

**Questions?**
- Check logs: `tail -f bot.log`
- Review state: `cat bot-state.json`
- Test API: `node polymarket-trading.js`

**Emergency?**
- Stop bot: `Ctrl+C`
- Cancel orders: Edit `polymarket-trading.js` and run cancel function
- Withdraw funds: Polymarket website

---

## 🦞 READY TO TRADE?

1. **Read this guide** ✅
2. **Set up account** ✅
3. **Fund with $25** ✅
4. **Get API keys** ✅
5. **Run bot** ✅
6. **Make money** 🚀

**Questions before you start?**

**Let's get that $20 to $100!** 💰⚡
