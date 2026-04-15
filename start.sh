#!/bin/bash
set -e

# Serve frontend static files from the api-server
# by having Express also serve the built React app
PORT=${PORT:-3000} node --enable-source-maps ./artifacts/api-server/dist/index.mjs
