#!/bin/bash
# OpenClaw 24/7 Bulletproof Setup Script
# Run with: sudo bash install-24-7.sh

set -e

echo "🦞 Setting up OpenClaw for 24/7 operation..."

# 1. Install systemd service
echo "Installing systemd service..."
cp /home/openclaw/.openclaw/workspace/openclaw.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable openclaw

# 2. Stop current process and start with systemd
echo "Starting OpenClaw with systemd..."
pkill -f openclaw-gateway || true
sleep 2
systemctl start openclaw

# 3. Setup heartbeat cron
echo "Setting up heartbeat cron job..."
chmod +x /home/openclaw/.openclaw/workspace/heartbeat.sh

# Add cron job if not exists
CRON_LINE="*/5 * * * * /home/openclaw/.openclaw/workspace/heartbeat.sh"
if ! crontab -l 2>/dev/null | grep -q "$CRON_LINE"; then
    (crontab -l 2>/dev/null; echo "$CRON_LINE") | crontab -
fi

echo ""
echo "✅ OpenClaw is now BULLETPROOF:"
echo "   • Auto-starts on VPS boot"
echo "   • Auto-restarts if it crashes"
echo "   • Heartbeat keeps session alive every 5 minutes"
echo ""
echo "🖥️  Status check:"
systemctl status openclaw --no-pager
echo ""
echo "🕐 Cron jobs:"
crontab -l
echo ""
echo "🦾 Close your laptop. Larry ain't going nowhere."
