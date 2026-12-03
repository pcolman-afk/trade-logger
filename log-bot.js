// Opens the live MouTrades site in headless Chrome on the Day Ideas tab and lets the app run.
// The page already saves its alert log to the server (merged by id), so this only has to keep the page open.
const { chromium } = require('playwright-core');
const URL = process.env.BOT_URL || 'https://mtfchartlive.netlify.app/';
const FORCE = process.env.BOT_FORCE === '1';
const STAY_MS = +(process.env.BOT_STAY_MS || 80000);
const HOLIDAYS = new Set(['2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24']);
function ny() { const o = {}; for (const p of new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' }).formatToParts(new Date())) o[p.type] = p.value; return { day: o.year + '-' + o.month + '-' + o.day, m: (+o.hour % 24) * 60 + (+o.minute), wd: o.weekday }; }
async function count(base) { try { const r = await fetch(base + 'api/bars?mode=logget'); const j = await r.json(); return j && j.saved && j.saved.log ? j.saved.log.length : 0; } catch (e) { return -1; } }
(async () => {
  const t = ny();
  if (!FORCE) {
    if (t.wd === 'Sat' || t.wd === 'Sun' || HOLIDAYS.has(t.day)) { console.log('market closed today (' + t.day + ' ' + t.wd + ')'); return; }
    if (t.m < 9 * 60 + 25 || t.m > 16 * 60 + 5) { console.log('outside 9:25 to 16:05 ET, ET minute ' + t.m); return; }
  }
  const before = await count(URL);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } });
  if (process.env.BOT_LWC) await ctx.route('**/lightweight-charts*', r => r.fulfill({ path: process.env.BOT_LWC, contentType: 'application/javascript' }));   // test only
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await pg.goto(URL + '?bot=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await pg.waitForSelector('#tabs', { state: 'visible', timeout: 30000 });
  await pg.click('#tabs >> text=Day Ideas', { timeout: 15000 });
  await pg.waitForTimeout(STAY_MS);
  const txt = await pg.innerText('#idv').catch(() => '');
  await browser.close();
  const after = await count(URL);
  console.log('ET ' + t.day + ' min ' + t.m + ' | server log ' + before + ' -> ' + after + ' | page text ' + txt.length + ' chars | page errors ' + errs.length);
  errs.slice(0, 5).forEach(e => console.log('  ' + e));
  if (txt.length < 200) { console.error('Day Ideas tab looks empty'); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exit(1); });
