#!/bin/bash
set -e

echo "Installing dependencies..."
npm install -g pnpm
pnpm install --frozen-lockfile

echo "Building shared libraries..."
pnpm --filter @workspace/api-zod run build
pnpm --filter @workspace/api-client-react run build

echo "Building frontend (vpn-proxy)..."
pnpm --filter @workspace/vpn-proxy run build

echo "Building backend (api-server)..."
pnpm --filter @workspace/api-server run build

echo "Build complete!"
