#!/bin/bash

# Run tests with coverage
echo "Running tests with coverage..."
npm run test:coverage

# Display test summary
echo -e "\n==== Test Summary ===="
echo "Tests completed. Results available in coverage/lcov-report/index.html"
echo "Open the HTML report to see detailed coverage information."

# On Windows, you can open the report with
echo "To open the report on Windows, run: start coverage/lcov-report/index.html" 