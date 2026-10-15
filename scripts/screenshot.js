const puppeteer = require('puppeteer-core');
const path = require('path');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const URL = 'https://jutu-ai.surge.sh';
const OUT = path.join(__dirname, '..', 'screenshots');

const pages = [
  { navText: '首页', file: 'dashboard_new.png' },
  { navText: '选题推荐', file: 'topic_new.png' },
  { navText: '申报书', file: 'proposal_new.png' },
  { navText: '文献检索', file: 'literature_new.png' },
  { navText: 'AI助手', file: 'ai_new.png' },
  { navText: '个人中心', file: 'profile_new.png' },
];

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: EDGE,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  console.log('Loading website...');
  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 3000));

  for (const p of pages) {
    try {
      console.log('Capturing: ' + p.navText);
      const clicked = await page.evaluate((text) => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const btn = buttons.find(b => b.textContent.trim().includes(text));
        if (btn) { btn.click(); return true; }
        return false;
      }, p.navText);

      if (clicked) {
        await new Promise(r => setTimeout(r, 2000));
      }

      const filePath = path.join(OUT, p.file);
      await page.screenshot({ path: filePath, fullPage: false });
      console.log('  OK: ' + p.file);
    } catch (e) {
      console.log('  ERR: ' + e.message);
    }
  }

  await browser.close();
  console.log('All done!');
})().catch(e => { console.error(e.message); process.exit(1); });