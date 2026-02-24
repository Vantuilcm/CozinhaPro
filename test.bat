@echo off
echo Running tests with coverage...
call npm run test:coverage

echo.
echo ==== Test Summary ====
echo Tests completed. Results available in coverage\lcov-report\index.html
echo Opening the HTML report to see detailed coverage information...

start coverage\lcov-report\index.html 