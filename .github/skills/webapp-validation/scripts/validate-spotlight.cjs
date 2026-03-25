const {chromium} = require('playwright');
const {mkdirSync} = require('fs');
const {join} = require('path');

const SCREENSHOT_DIR = join(__dirname, 'screenshots');
mkdirSync(SCREENSHOT_DIR, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log('\nValidating Spotlight Hero Card against http://localhost:8080\n');

  // Load home page
  const res = await page.goto('http://localhost:8080', { timeout: 10000 });
  console.log('  Page status:', res.status());

  // Wait for possible data to load, then reload
  await page.waitForTimeout(5000);
  await page.reload({ timeout: 10000 });
  await page.waitForTimeout(1000);

  // Check spotlight section
  const spotlight = await page.$('.spotlight-section');
  if (spotlight) {
    console.log('  ✓ Spotlight section found');

    const card = await page.$('.spotlight-card');
    console.log('  ' + (card ? '✓' : '✗') + ' Spotlight card rendered');

    const avatar = await page.$('.spotlight-avatar');
    console.log('  ' + (avatar ? '✓' : '✗') + ' Avatar present');

    const nameEl = await page.$('.spotlight-name');
    if (nameEl) {
      const name = await nameEl.textContent();
      console.log('  ✓ Top contributor name:', name.trim());
    } else {
      console.log('  ✗ Name element not found');
    }

    const stats = await page.$$('.spotlight-stat-value');
    console.log('  ' + (stats.length >= 2 ? '✓' : '✗') + ' Stats rendered:', stats.length, 'values');

    const cta = await page.$('.spotlight-cta');
    if (cta) {
      const href = await cta.getAttribute('href');
      console.log('  ✓ CTA link:', href);
    }

    const shimmer = await page.$('.spotlight-shimmer');
    console.log('  ' + (shimmer ? '✓' : '✗') + ' Shimmer animation element');

    const crown = await page.$('.spotlight-crown');
    console.log('  ' + (crown ? '✓' : '✗') + ' Crown icon');

    // Take focused screenshot of spotlight
    await spotlight.screenshot({ path: join(SCREENSHOT_DIR, 'spotlight-detail.png') });
    console.log('\n  Spotlight detail screenshot saved');
  } else {
    console.log('  ⚠ Spotlight section not yet visible (scraper may still be loading)');
  }

  // Full page screenshot
  await page.screenshot({ path: join(SCREENSHOT_DIR, 'home-spotlight.png'), fullPage: true });
  console.log('  Full page screenshot saved');

  await browser.close();
  console.log('\n  Done!\n');
})();
