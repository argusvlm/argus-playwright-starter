import { chromium } from 'playwright';

const ARGUS_API_KEY = process.env.ARGUS_API_KEY;
const TARGET_URL = process.env.TARGET_URL || 'https://example.com';
const PROMPT = process.env.ARGUS_PROMPT || 'Match the geometric piece to the target outline';

if (!ARGUS_API_KEY) {
  console.error('Missing ARGUS_API_KEY env var. Get 40 free Credits at https://dashboard.argusvlm.com/login?mode=register');
  process.exit(1);
}

function normPt(pt) {
  if (Array.isArray(pt) && pt.length >= 2) return { x: Number(pt[0]), y: Number(pt[1]) };
  if (pt && typeof pt.x === 'number' && typeof pt.y === 'number') return { x: pt.x, y: pt.y };
  return null;
}

async function solveSpatialDrag(page, locator, prompt) {
  const box = await locator.boundingBox();
  if (!box || box.width === 0 || box.height === 0) {
    throw new Error('Target element is not visible');
  }

  // locator.screenshot() aligns tightly with CSS boundingBox, avoiding Retina DPR=2 drift
  const png = await locator.screenshot({ type: 'png' });
  if (png.length < 1500) {
    console.log('Skipped blank frame before calling API.');
    return false;
  }

  const resp = await fetch('https://api.argusvlm.com/v1/solve', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ARGUS_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'argus',
      task: 'spatial-drag',
      prompt,
      imageBase64: `data:image/png;base64,${png.toString('base64')}`
    })
  });

  const data = await resp.json();
  console.log('Argus response:', data);

  if (!data.ok || Number(data.confidence || 0) < 0.75) {
    console.log('Skipped drag (low confidence or miss — billed $0).');
    return false;
  }

  const ans = data.answer || data;
  const from = normPt(ans.from);
  const to = normPt(ans.to);
  if (!from || !to) {
    console.log('Missing drag coordinates in response.');
    return false;
  }

  const toCss = (pt) => ({ x: box.x + pt.x * box.width, y: box.y + pt.y * box.height });
  const start = toCss(from);
  const end = toCss(to);
  const waypoints = Array.isArray(ans.curvePoints)
    ? ans.curvePoints.map(normPt).filter(Boolean).map(toCss)
    : [];

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  if (waypoints.length > 0) {
    for (const wp of [...waypoints, end]) {
      await page.mouse.move(wp.x, wp.y, { steps: 10 });
    }
  } else {
    await page.mouse.move(end.x, end.y, { steps: 18 });
  }
  await page.mouse.up();
  return true;
}

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.goto(TARGET_URL, { waitUntil: 'networkidle' });
  const target = page.locator('canvas').first();
  await solveSpatialDrag(page, target, PROMPT);
} finally {
  await browser.close();
}
