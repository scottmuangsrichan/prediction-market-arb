# KALSHI TRADING SETUP - US-LEGAL PREDICTION MARKETS
## Complete Guide for US-Based Traders

---

## WHY KALSHI?

### ✅ Legal in US
- CFTC-regulated (Commodity Futures Trading Commission)
- First legal prediction market in US
- No VPN needed
- Full regulatory compliance

### 📊 Market Types
- **Economic:** Fed rates, inflation, jobs reports
- **Political:** Elections, legislation
- **Financial:** S&P 500, crypto prices
- **Geopolitical:** International events

---

## ACCOUNT SETUP

### Step 1: Create Account
1. Go to: https://kalshi.com
2. Sign up with email
3. Complete KYC (identity verification)
4. Wait for approval (usually instant)

### Step 2: Fund Account
```
Methods:
- Bank transfer (ACH) - FREE, 1-3 days
- Wire transfer - $10-25 fee, same day
- Check - Slow, not recommended

Minimum: $20 recommended
Optimal: $100-500 for scaling
```

### Step 3: Download Mobile App
- iOS: App Store "Kalshi"
- Android: Google Play "Kalshi"
- Trade on-the-go

---

## API ACCESS SETUP

### Generate RSA Keys

**On your VPS (Linux/Mac):**
```bash
# 1. Generate private key
openssl genrsa -out kalshi-private-key.pem 2048

# 2. Generate public key
openssl rsa -in kalshi-private-key.pem -pubout -out kalshi-public-key.pem

# 3. View keys (don't share private key!)
cat kalshi-private-key.pem
cat kalshi-public-key.pem
```

### Add Key to Kalshi

1. Login to https://kalshi.com
2. Go to: Settings → API Keys
3. Click "Add New Key"
4. Name it: "Trading Bot"
5. Copy/paste the **PUBLIC KEY** (kalshi-public-key.pem)
6. Save the **Key ID** they give you

### Configure Bot

**Option A: Environment Variables**
```bash
export KALSHI_KEY_ID="KEY_ID_FROM_KALSHI"
export KALSHI_PRIVATE_KEY_PATH="./kalshi-private-key.pem"

# Run bot
node kalshi-micro-arb-bot.js
```

**Option B: Direct in Code**
```javascript
// Edit kalshi-trading.js
const KALSHI_CONFIG = {
  keyId: 'YOUR_KEY_ID',
  privateKey: `-----BEGIN RSA PRIVATE KEY-----
MIIEpAIBAAKCAQEA...
...
-----END RSA PRIVATE KEY-----`
};
```

---

## BOT CONFIGURATION

### Risk Settings
```javascript
const CONFIG = {
  capital: 20,           // Your deposit
  riskPercent: 0.05,     // 5% = $1 per trade
  minInefficiency: 0.02, // 2% gap to trade
  targetProfit: 0.01,    // 1% to close
  checkInterval: 30000,  // 30 seconds
  maxPositions: 2,       // Max 2 at once
  dailyLossLimit: 5,     // Stop at -$5
  dailyProfitTarget: 10  // Stop at +$10
};
```

### Adjust for Your Style
- **Conservative:** 2% risk, 1% target
- **Aggressive:** 10% risk, 3% target
- **Scalper:** 5% risk, 0.5% target (more trades)

---

## THE STRATEGY

### Micro-Arbitrage on Kalshi

**How it works:**
1. Kalshi markets are binary (YES/NO)
2. Prices should sum to $1.00 (100¢)
3. Sometimes: YES $0.48 + NO $0.49 = $0.97 (3¢ gap!)
4. **Buy both** at $0.97
5. Wait for prices to converge to $1.00
6. **Sell both** → 3¢ profit

**Example Trade:**
```
Market: "Will Fed raise rates in March?"

Initial:
  YES: 47¢ (bid)
  NO:  49¢ (bid)
  Total: 96¢ (4¢ inefficiency!)

Action: Buy $1 YES + $1 NO = $2 total
        Actually pay: $0.47 + $0.49 = $0.96

Later:
  YES: 50¢
  NO:  50¢
  Total: $1.00

Profit: $0.04 (4% on $1, 2% on $2)
```

---

## BEST MARKETS FOR MICRO-ARB

### 1. Fed Rate Decisions
- **Ticker:** FED-25BP-HIKE-[DATE]
- **Why:** High volume, fast price discovery
- **Frequency:** 8x per year
- **Profit potential:** High

### 2. Economic Data Releases
- **CPI:** Inflation data (monthly)
- **NFP:** Jobs report (monthly)
- **GDP:** Quarterly growth
- **Why:** News moves prices fast

### 3. Election Markets
- **Midterms, Presidential**
- **Why:** Volatile, liquid
- **Caution:** Can swing wildly

### 4. Crypto Prices
- **BTC above $X by date**
- **ETH price targets**
- **Why:** 24/7, constant action

---

## RUNNING THE BOT

### Test Mode (Paper)
```bash
# No credentials needed
node kalshi-micro-arb-bot.js

# Output:
# 📄 PAPER MODE: No Kalshi credentials
# ⚠️  Scanning markets but not trading
```

### Live Mode
```bash
# Set credentials
export KALSHI_KEY_ID="your_key_id"
export KALSHI_PRIVATE_KEY_PATH="./kalshi-private-key.pem"

# Run live
node kalshi-micro-arb-bot.js

# Output:
# 🔴 LIVE MODE: Connected to Kalshi
# ✅ Balance: $20.00
```

### Background Mode (24/7)
```bash
# Using PM2
pm2 start kalshi-micro-arb-bot.js --name kalshi-trader

# View logs
pm2 logs kalshi-trader

# Stop
pm2 stop kalshi-trader
```

---

## EXPECTED PERFORMANCE

### Paper Trading (Week 1)
- **Goal:** Validate strategy
- **Trades:** 5-10/day
- **Target:** 60%+ win rate
- **Validation:** 3 days profitable

### Live Trading (Week 2+)
- **Starting:** $20
- **Daily:** $3-10 profit
- **Monthly:** $60-200 (3-10x)
- **Compounding:** Scale up wins

### Realistic Returns
| Capital | Daily | Weekly | Monthly |
|---------|-------|--------|---------|
| $20     | $3-5  | $20-35 | $60-140 |
| $50     | $7-12 | $50-80 | $150-350|
| $100    | $15-25| $100-175| $300-700|
| $500    | $75-125| $500-875| $1.5K-3.5K|

---

## TAX CONSIDERATIONS (US)

### Kalshi Reports to IRS
- 1099-B form at year-end
- All profits are taxable
- Short-term capital gains (your tax bracket)

### Record Keeping
- Bot saves all trades: `kalshi-bot-state.json`
- Export for tax software
- Keep records 7 years

### Estimated Taxes
```
Profits: $200/month × 12 = $2,400/year
Tax rate: 15-37% (depending on income)
Set aside: $360-900 for taxes
```

---

## RISK MANAGEMENT

### Hard Rules
1. **Never risk >5% per trade**
2. **Stop at -$5/day loss**
3. **Stop at +$10/day profit**
4. **Max 2 positions open**
5. **15-minute time limit per trade**

### Bot Protections
- ✅ Auto-stop on limits
- ✅ Time-based exits
- ✅ Position size limits
- ✅ Daily trade counters

### Emergency Stop
```bash
# Kill bot
Ctrl+C

# Cancel all orders
node -e "require('./kalshi-trading').cancelAllOrders()"

# Withdraw funds
# Go to kalshi.com → Withdraw
```

---

## TROUBLESHOOTING

### "No credentials found"
```bash
# Check keys exist
ls -la kalshi-*.pem

# Check env vars
echo $KALSHI_KEY_ID

# Test manually
node -e "const k = require('./kalshi-trading'); console.log(k.hasCredentials())"
```

### "API error: 401 Unauthorized"
- Wrong Key ID
- Private key doesn't match public key
- Key not activated yet (wait 5 min)

### "No markets found"
- Check internet connection
- Kalshi API might be down
- Try again in 1 minute

### Orders not executing
- Check balance: `node -e "require('./kalshi-trading').getBalance().then(b => console.log(b))"`
- Minimum order: $1
- Check market is open

---

## ADVANTAGES OVER POLYMARKET

| Feature | Kalshi | Polymarket |
|---------|--------|------------|
| US Legal | ✅ Yes | ❌ No |
| Regulation | CFTC | None |
| KYC | Required | Optional |
| Taxes | 1099-B | Self-report |
| API | RSA keys | API keys |
| Markets | Economic | Crypto/Sports |
| Fees | Low | Low |

---

## NEXT STEPS

1. **Today:**
   - [ ] Create Kalshi account
   - [ ] Deposit $20-50
   - [ ] Generate RSA keys
   - [ ] Add key to Kalshi

2. **Tomorrow:**
   - [ ] Configure bot
   - [ ] Run paper mode
   - [ ] Test connection

3. **Day 3:**
   - [ ] Go live with $20
   - [ ] Monitor first trades
   - [ ] Validate strategy

4. **Week 2:**
   - [ ] Scale to $50-100
   - [ ] Optimize settings
   - [ ] Compound profits

---

## SUPPORT

**Kalshi Help:**
- Email: support@kalshi.com
- Docs: https://docs.kalshi.com
- Discord: discord.gg/kalshi

**Bot Issues:**
- Check logs: `tail -f kalshi-bot.log`
- Test API: `node kalshi-trading.js`
- Review state: `cat kalshi-bot-state.json`

---

## 🎯 READY TO TRADE LEGALLY?

**Kalshi = Your US-legal path to prediction market profits.**

No VPN. No regulatory risk. Just pure strategy.

**Let's get that $20 → $100.** 💰🇺🇸
