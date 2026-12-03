# moutrades-logger
Every 10 minutes during US market hours, opens https://mtfchartlive.netlify.app on the Day Ideas tab so the app logs alerts while your phone is closed.
- Manual test: Actions tab > "MouTrades alert logger" > Run workflow (ignores market hours).
- Holidays are hard-coded in log-bot.js for 2026-12-25 to 2027-12-24: update them each year.
- No secrets are stored in this repo.
