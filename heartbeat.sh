#!/bin/bash
# OpenClaw Session Keepalive Heartbeat
# Pings the gateway to prevent session timeout

GATEWAY_URL="http://localhost:18789"
GATEWAY_TOKEN=$(cat ~/.openclaw/openclaw.json | grep -o '"token": "[^"]*"' | head -1 | cut -d'"' -f4)

# Send wake/ping request
curl -s -X POST \
  -H "Authorization: Bearer $GATEWAY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action": "wake"}' \
  "$GATEWAY_URL/api/v1/gateway" > /dev/null 2>&1

echo "$(date): Heartbeat sent" >> ~/.openclaw/heartbeat.log
