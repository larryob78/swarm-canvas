#!/bin/bash
# Double-click this file on Mac to start Swarm Canvas

# Get the directory this script lives in
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

echo ""
echo "╔══════════════════════════════════════╗"
echo "║     SWARM CANVAS — STARTING UP       ║"
echo "╚══════════════════════════════════════╝"
echo ""

# Check node
if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found. Install from https://nodejs.org"
  read -p "Press Enter to exit..."
  exit 1
fi

# Check pnpm, install if missing
if ! command -v pnpm &> /dev/null; then
  echo "📦 Installing pnpm..."
  npm install -g pnpm
fi

# Install dependencies if node_modules missing
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies (first run only — takes ~30 seconds)..."
  pnpm install
fi

echo ""
echo "🚀 Starting Swarm Canvas..."
echo "📺 Opening http://localhost:3000 in your browser..."
echo ""
echo "Press Ctrl+C to stop."
echo ""

# Open browser after 3 second delay
sleep 3 && open http://localhost:3000 &

# Start the app
pnpm dev
