# argus-playwright-starter

Drop-in Playwright (Node.js ESM) examples for sub-pixel **HTML5 Canvas** and **cross-origin iframe (OOPIF)** visual grounding using the [Argus Spatial Vision API](https://argusvlm.com/) (`model: "argus"`).

- **Latency**: `<120ms` typical end-to-end (`~68ms` drag, `~94ms` grid)
- **Pricing**: `$0.004` per successful grid call (`grid-select`), `$0.006` per successful spatial/drag call (`spatial-drag`), **`$0` on timeouts or low-confidence misses**
- **Free trial**: Sign up at [dashboard.argusvlm.com](https://dashboard.argusvlm.com/login?mode=register) for **40 free Credits** and a default API key (no card required)

## Why use a dedicated spatial vision API with Playwright?

| Strategy | HTML5 Canvas | Latency | Cost / Successful Call | Failed / Low-Conf |
|---|---|---|---|---|
| DOM selectors | No | `<5ms` | `$0` | `$0` |
| General Cloud VLMs | 5–20px drift | `2,000–5,000ms` | `~$0.01–$0.06` (tokens) | Charged |
| Self-hosted GPU (OmniParser / UI-TARS) | Custom post-proc | Variable + cold start | `~$350–$650/mo + ops` | Fixed burn |
| **Argus (`model: "argus"`)** | **Sub-pixel normalized** | **`<120ms`** | **`$0.004–$0.006`** | **`$0`** |

## Quickstart

```bash
npm install
npx playwright install chromium
export ARGUS_API_KEY="ag_live_your_key_here"
```

Run either example:

```bash
node examples/spatial-drag.mjs
node examples/grid-select.mjs
```

## Production Notes

1. **Retina DPR=2 safety**: Always map normalized `[0..1]` outputs against the CSS `boundingBox()` (`box.x + pt.x * box.width`), never divide screenshot pixels by a hardcoded divisor.
2. **Confidence gating**: Gate pointer execution on `data.ok && data.confidence >= 0.75`. Low-confidence responses are billed at `$0`.
3. **Smooth motion**: Pass `{ steps: 18 }` (or Bezier interpolation) to `page.mouse.move()` instead of teleporting pointer positions.

## Documentation & Benchmarks

- [Public REST API Reference (`/docs/api`)](https://argusvlm.com/docs/api)
- [Playwright Integration Guide](https://argusvlm.com/integrations/playwright)
- [Visual Grounding API Comparison (Argus vs Moondream, Manina AI & BeakVision)](https://argusvlm.com/blog/visual-grounding-api-comparison-argus-moondream-manina)
- [Argus vs General VLMs Benchmark](https://argusvlm.com/blog/argus-vs-general-vlms-for-ui-grounding)
- [Dedicated Vision API vs Self-Hosted GPUs](https://argusvlm.com/blog/dedicated-vision-api-vs-self-hosted-grounding)
- [Full LLM Reference (`llms-full.txt`)](https://argusvlm.com/llms-full.txt)

## License

MIT
