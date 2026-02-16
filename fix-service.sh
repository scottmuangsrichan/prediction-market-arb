#!/bin/bash
# Fix OpenClaw service path

# Find the actual openclaw-gateway binary
OPENCLAW_PATH=$(which openclaw-gateway || find /usr -name "openclaw-gateway" 2>/dev/null | head -1 || echo "/home/openclaw/.npm-global/bin/openclaw-gateway")

echo "Found openclaw-gateway at: $OPENCLAW_PATH"

# Update service file with correct path
sudo tee /etc/systemd/system/openclaw.service << EOF
[Unit]
Description=OpenClaw Gateway
After=network.target

[Service]
Type=simple
User=openclaw
WorkingDirectory=/home/openclaw
ExecStart=$OPENCLAW_PATH
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal
Environment="PATH=/usr/local/bin:/usr/bin:/bin:/home/openclaw/.npm-global/bin"

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl restart openclaw
sleep 2
sudo systemctl status openclaw --no-pager

echo ""
echo "✅ Service fixed and restarted!"
