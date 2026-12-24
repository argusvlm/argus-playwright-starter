import { chromium } from 'playwright';

const ARGUS_API_KEY = process.env.ARGUS_API_KEY;
const TARGET_URL = process.env.TARGET_URL || 'https://example.com';
const PROMPT = process.env.ARGUS_PROMPT || 'Select all tiles matching the target object';

if (!ARGUS_API_KEY) {
  console.error('Missing ARGUS_API_KEY env var. Get 40 free Credits at https://dashboard.argusvlm.com/login?mode=register');
  process.exit(1);
}

async function solveGridSelect(locator, prompt, { rows = 3, cols = 3 } = {}) {
  const png = await locator.screenshot({ type: 'png' });
  if (png.length < 1500) {
    console.log('Skipped blank frame before calling API.');
    return [];
  }

  const resp = await fetch('https://api.argusvlm.com/v1/solve', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ARGUS_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'argus',
      task: 'grid-select',
      prompt,
      hints: { rows, cols },
      imageBase64: `data:image/png;base64,${png.toString('base64')}`
    })
  });

  const data = await resp.json();
  console.log('Argus response:', data);

  if (!data.ok || Number(data.confidence || 0) < 0.75) {
    console.log('Miss or low confidence (billed $0):', data.reason || 'low_confidence');
    return [];
  }

  const ans = data.answer || data;
  return Array.isArray(ans.cells) ? ans.cells : [];
}

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.goto(TARGET_URL, { waitUntil: 'networkidle' });
  const gridLocator = page.locator('.grid, canvas').first();
  const cells = await solveGridSelect(gridLocator, PROMPT, { rows: 3, cols: 3 });
  console.log('Selected cells:', cells);
} finally {
  await browser.close();
}
