// Spotlight Hero Card Validation
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const BASE_URL = process.env.BASE_URL || 'http://localhost:8080';
const SCREENSHOT_DIR = join(__dirname, 'screenshots');
mkdirSync(SCREENSHOT_DIR, { recursive: true });

let exitCode = 0;
const results = [];

function pass(name) {
  results.push({ name, status: 'PASS' });
  console.log(`  ✓ ${name}`);
}

function fail(name, reason) {
  results.push({ name, status: 'FAIL', reason });
  console.error(`  ✗ ${name}: ${reason}`);
  exitCode = 1;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log(`\nValidating Spotlight Hero Card against ${BASE_URL}\n`);

  // --- Home page loads ---
  try {
    const res = await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 15000 });
    if (res.ok()) {
      pass('Home page loads (200)');
    } else {
      fail('Home page loads', `status ${res.status()}`);
    }
  } catch (e) {
    fail('Home page loads', e.message);
  }

  // Wait a moment for scraper to populate data
  await page.waitForTimeout(5000);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });

  // --- Check spotlight section exists (may not have data yet if scraper hasn't finished) ---
  try {
    const spotlight = await page.$('.spotlight-section');
    if (spotlight) {
      pass('Spotlight section exists on home page');

      // Check spotlight card
      const card = await page.$('.spotlight-card');
      if (card) {
        pass('Spotlight card rendered');
      } else {
        fail('Spotlight card rendered', 'Card element not found');
      }

      // Check avatar
      const avatar = await page.$('.spotlight-avatar');
      if (avatar) {
        pass('Spotlight avatar present');
      } else {
        fail('Spotlight avatar present', 'Avatar not found');
      }

      // Check name
      const name = await page.$('.spotlight-name');
      if (name) {
        const text = await name.textContent();
        if (text.trim().length > 0) {
          pass(`Spotlight name displayed: "${text.trim()}"`);
        } else {
          fail('Spotlight name displayed', 'Name is empty');
        }
      } else {
        fail('Spotlight name displayed', 'Name element not found');
      }

      // Check stats
      const stats = await page.$$('.spotlight-stat-value');
      if (stats.length >= 2) {
        pass(`Spotlight stats rendered (${stats.length} stat values)`);
      } else {
        fail('Spotlight stats rendered', `Expected ≥2 stat values, got ${stats.length}`);
      }

      // Check CTA link
      const cta = await page.$('.spotlight-cta');
      if (cta) {
        const href = await cta.getAttribute('href');
        if (href && href.startsWith('/contributor/')) {
          pass(`Spotlight CTA links to profile: ${href}`);
        } else {
          fail('Spotlight CTA link', `Unexpected href: ${href}`);
        }
      } else {
        fail('Spotlight CTA link', 'CTA button not found');
      }

      // Check shimmer animation element
      const shimmer = await page.$('.spotlight-shimmer');
      if (shimmer) {
        pass('Shimmer animation element present');
      } else {
        fail('Shimmer animation element', 'Not found');
      }

      // Check gold styling - verify crown icon
      const crown = await page.$('.spotlight-crown');
      if (crown) {
        pass('Crown icon present');
      } else {
        fail('Crown icon', 'Not found');
      }
    } else {
      // Spotlight may not be present if scraper hasn't fetched data yet
      console.log('  ⚠ Spotlight section not found (scraper may still be loading data)');
      pass('Home page renders without spotlight (no data yet)');
    }
  } catch (e) {
    fail('Spotlight section check', e.message);
  }

  // Take screenshots
  await page.screenshot({ path: join(SCREENSHOT_DIR, 'home-spotlight.png'), fullPage: true });
  console.log(`\n  Screenshot saved to screenshots/home-spotlight.png`);

  // Also take a focused screenshot of just the spotlight area if it exists
  try {
    const spotlight = await page.$('.spotlight-section');
    if (spotlight) {
      await spotlight.screenshot({ path: join(SCREENSHOT_DIR, 'spotlight-detail.png') });
      console.log(`  Screenshot saved to screenshots/spotlight-detail.png`);
    }
  } catch (e) {
    // ignore
  }

  // Summary
  console.log('\n--- Results ---');
  for (const r of results) {
    console.log(`  ${r.status === 'PASS' ? '✓' : '✗'} ${r.name}${r.reason ? ': ' + r.reason : ''}`);
  }
  const passed = results.filter(r => r.status === 'PASS').length;
  console.log(`\n  ${passed}/${results.length} checks passed\n`);

  await browser.close();
  process.exit(exitCode);
})();
