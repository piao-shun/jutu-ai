const puppeteer = require('puppeteer-core');
const path = require('path');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const URL = 'https://jutu-ai.surge.sh';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: EDGE,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  const errors = [];
  const consoleMsgs = [];

  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
    consoleMsgs.push(`[${msg.type()}] ${msg.text()}`);
  });
  page.on('pageerror', err => errors.push('PAGE ERROR: ' + err.message));

  console.log('Loading website...');
  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 3000));

  const title = await page.title();
  const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 200));

  console.log('Title:', title);
  console.log('Body preview:', bodyText);
  console.log('Console errors:', errors.length);
  errors.forEach(e => console.log('  ERROR:', e));

  await browser.close();
  console.log('Done');
})().catch(e => { console.error(e.message); process.exit(1); });