#!/bin/bash
cd "$(dirname "$0")/web" && cat head.js common.js helpersMrA.js base_sets.js sets.js tail.js > main.js
