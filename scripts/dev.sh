#!/bin/bash

echo "Starting Skill Tree development servers..."

# Build DB package first
bun run --filter '@skilltree/db' build 2>/dev/null

# Start both servers in parallel
echo "Starting API server on port 3100..."
echo "Starting web server on port 5173..."
echo ""

bunx concurrently \
  --names "api,web" \
  --prefix-colors "blue,green" \
  "bun run --filter '@skilltree/server' dev" \
  "bun run --filter '@skilltree/web' dev"
