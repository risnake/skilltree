#!/bin/bash
set -e

echo "Setting up Skill Tree..."

# Create data directory
mkdir -p data

# Install dependencies
echo "Installing dependencies..."
bun install

# Build database package
echo "Building database package..."
bun run --filter '@skilltree/db' build

# Run migrations
echo "Running migrations..."
bun run db:migrate

# Seed data
echo "Seeding data..."
bun run db:seed

echo ""
echo "Setup complete!"
echo ""
echo "Run 'bun run dev' to start the development servers."
echo "  - API: http://localhost:3100"
echo "  - Web: http://localhost:5173"
