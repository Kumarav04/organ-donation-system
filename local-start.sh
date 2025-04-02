#!/bin/bash

# Change to the directory where the script is located
cd "$(dirname "$0")"

# Configure the oracle instant client env variable
export DYLD_LIBRARY_PATH=/Users/maskeenkaur/Downloads/Oracle_basic:$DYLD_LIBRARY_PATH

# Start Node application
exec node server.js
