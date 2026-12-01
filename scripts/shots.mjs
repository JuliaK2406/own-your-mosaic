// Screenshots and browser checks through Playwright. Run after npm run build (npm run shots).
// Serves dist/ under /own-your-mosaic/ (the path of the GitHub Pages preview).
//
// Two sets of screenshots:
//   skeleton (default, PROMPT 01): 360/390/834/1440 full pages, hero at 390 and 1440,
//                                  the Process and Pricing blocks at 390 and 1440
//   design (--set design, PROMPT 02): full pages and hero at 390 and 1440, the Promise,
//                                  Meet your mentor and closing blocks at 390 and 1440,
//                                  Meet your mentor at 1280; 360 and 834 are checked only
//   design2 (--set design2, PROMPT 02b): as design, with the seam of Practical details and
//                                  the closing band (seam) instead of the closing block
//   calendly (--set calendly, PROMPT 03b): hero, pricing and closing at 390 and 1440, the
//                                  top bar at 900 and 1280, 360 whole; the buttons are checked
//   feedback (--set feedback, PROMPT 04): full pages and every block at 390 and 1440, the first
//                                  screen in both tile variants (hero-detached from dist/,
//                                  hero-none from a temporary build); 360, 834 and 1280 checked
//   roadmap (--set roadmap, PROMPT 04b): the Problem and Promise blocks at 390 and 1440
//   hand (--set hand, PROMPT 04d): the first screen at 390, 900 and 1440, 360 and 1440 whole
//   buttons (--set buttons, 16 Nov): the first screen, the top bar at 900 and 1280 and every block
//                                  with a quote or a deposit button at 390 and 1440 (the summary
//                                  lists the address of every button)
//   big (--set big, PROMPT 04e): the first screen at every width up to 1920, 360 and 1440 whole,
//                                  1440 without tiles from a temporary build; the summary gives
//                                  the photo size, the title-to-button height and the line lengths
//   group (--set group, PROMPT 04c): the approach cards with their photo at 390 and 1440, the band
//                                  with the group photo (end of the cards to the start of Practical
//                                  details) at 390, 1440 and 1920, 360 and 1440 whole
//   review17 (--set review17, 17 Nov, Julia's corrections): full pages at 360, 390 and 1440, the
//                                  first screen, Is this you, The shift, the bridge quote, What's
//                                  included, the prices, Practical details and the closing band at
//                                  390 and 1440, the top bar at 900; 834 and 1280 checked only
//   fixes17 (--set fixes17, 17 Nov, the three fixes): The shift, What's included and the prices at
//                                  390 and 1440, The shift at 900 and 1280 as well
//   prices18 (--set prices18, 18 Nov): Who it is for and the prices at 390 and 1440, the prices at 900
//   nov29 (--set nov29, 29 Nov, Julia's slides and the plans table): full pages, the first screen and
//                                  every block that mentions the weeks, the Method, the Roadmap and
//                                  the plans at 390 and 1440, the Method and the plans at 900 as well
//   dec1 (--set dec1, 1 Dec): the plans and the closing band at 390 and 1440
//   dec2 (--set dec2, 2 Dec): the plans at 390, 900 and 1440
//   cohort (--set cohort, 16 Nov, Julia's document): full pages at 360, 390 and 1440, the first
//                                  screen and every changed block (Problem, Roadmap, Method,
//                                  What's included, Pricing, Meet your mentor, the approach cards,
//                                  Practical details, Good to know, the closing band) at 390 and
//                                  1440, the top bar at 900; 834 and 1280 checked only
// Checks on the way: no horizontal overflow (scrollWidth equals clientWidth), Lora and Inter
// loaded from the site itself, not one request to another origin, every photo loaded
// (naturalWidth above zero), on the phone the title and subtitle are on the first screen and
// the button within two screens, the TODO and draft tags are present, the weight of the
// first load at 390 (all files, and the pictures on their own), the computed font sizes,
// the height difference of the Meet your mentor columns, and the size of the inline mosaics.
//
// Options: --out <dir> (default ../screenshots 01 - каркас/, or SHOTS_DIR),
// --live <url> opens that address instead of the local server and takes live-390-hero.png
// and live-1440-hero.png with the same checks.

import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import { ROOT } from '../src/check.mjs';
import { build } from '../src/build.mjs';
import { startServer, PREVIEW_BASE, DIST } from './serve.mjs';

const DEFAULT_OUT_DIR = process.env.SHOTS_DIR || path.resolve(ROOT, '..', 'screenshots 01 - каркас');
export const VIEWPORTS = {
  360: { width: 360, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  390: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true, weigh: true },
  834: { width: 834, height: 1194, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  900: { width: 900, height: 700, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  1280: { width: 1280, height: 800, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  1440: { width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false, weigh: true },
  1920: { width: 1920, height: 1080, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
};
export const SETS = {
  skeleton: { 360: ['full'], 390: ['full', 'hero', 'process', 'pricing'], 834: ['full'], 1440: ['full', 'hero', 'process', 'pricing'] },
  design: { 360: [], 390: ['full', 'hero', 'promise', 'mentor', 'closing'], 834: [], 1280: ['mentor'], 1440: ['full', 'hero', 'promise', 'mentor', 'closing'] },
  design2: { 360: [], 390: ['full', 'hero', 'promise', 'mentor', 'seam'], 834: [], 1280: ['mentor'], 1440: ['full', 'hero', 'promise', 'mentor', 'seam'] },
  calendly: { 360: ['full'], 390: ['hero', 'pricing', 'closing'], 834: [], 900: ['topbar'], 1280: ['topbar'], 1440: ['hero', 'pricing', 'closing'] },
  feedback: { 360: [], 390: ['full', 'hero-detached', 'who', 'shift', 'problem', 'promise', 'method', 'package', 'pricing', 'mentor', 'bring', 'logistics', 'closing'], 834: [], 1280: [], 1440: ['full', 'hero-detached', 'who', 'shift', 'problem', 'promise', 'method', 'package', 'pricing', 'mentor', 'bring', 'logistics', 'closing'] },
  roadmap: { 360: [], 390: ['problem', 'promise'], 834: [], 1280: [], 1440: ['problem', 'promise'] },
  group: { 360: ['full'], 390: ['bring', 'group'], 834: [], 1280: [], 1440: ['full', 'bring', 'group'], 1920: ['group'] },
  hand: { 360: ['full'], 390: ['hero'], 834: [], 900: ['hero'], 1280: [], 1440: ['full', 'hero'] },
  big: { 360: ['full'], 390: ['hero'], 834: ['hero'], 900: ['hero'], 1280: ['hero'], 1440: ['full', 'hero'], 1920: ['hero'] },
  buttons: { 360: ['full'], 390: ['hero', 'shift', 'promise', 'method', 'package', 'pricing', 'logistics', 'closing'], 834: [], 900: ['topbar'], 1280: ['topbar'], 1440: ['full', 'hero', 'shift', 'promise', 'method', 'package', 'pricing', 'logistics', 'closing'] },
  cohort: { 360: ['full'], 390: ['full', 'hero', 'problem', 'promise', 'method', 'package', 'pricing', 'mentor', 'approach', 'logistics', 'faq', 'closing'], 834: [], 900: ['topbar'], 1280: [], 1440: ['full', 'hero', 'problem', 'promise', 'method', 'package', 'pricing', 'mentor', 'approach', 'logistics', 'faq', 'closing'] },
  review17: { 360: ['full'], 390: ['full', 'hero', 'who', 'shift', 'bridge', 'method', 'package', 'pricing', 'logistics', 'closing'], 834: [], 900: ['topbar'], 1280: [], 1440: ['full', 'hero', 'who', 'shift', 'bridge', 'method', 'package', 'pricing', 'logistics', 'closing'] },
  fixes17: { 360: [], 390: ['shift', 'package', 'pricing'], 834: [], 900: ['shift'], 1280: ['shift'], 1440: ['shift', 'package', 'pricing'] },
  prices18: { 360: [], 390: ['who', 'pricing'], 834: [], 900: ['pricing'], 1280: [], 1440: ['who', 'pricing'] },
  nov29: { 360: ['full'], 390: ['full', 'hero', 'shift', 'promise', 'method', 'package', 'pricing', 'logistics', 'faq'], 834: [], 900: ['method', 'pricing'], 1280: [], 1440: ['full', 'hero', 'shift', 'promise', 'method', 'package', 'pricing', 'logistics', 'faq'] },
  dec1: { 360: [], 390: ['pricing', 'closing'], 834: [], 900: [], 1280: [], 1440: ['pricing', 'closing'] },
  dec2: { 360: [], 390: ['pricing'], 834: [], 900: ['pricing'], 1280: [], 1440: ['pricing'] },
  live: { 390: ['hero'], 1440: ['hero', 'group'] },
};
const BLOCKS = { topbar: '.topbar', who: '.who', shift: '.shift', problem: '.bridge', bridge: '.bridge', promise: '.promise', method: '.process', process: '.process', package: '.package', pricing: '.pricing', mentor: '.proof', bring: '.approach', approach: '.approach', logistics: '.logistics', faq: '.faq', closing: '.closing' };

// Scrolls through the page so the lazy photos load, then back to the top. The page scrolls
// smoothly for people, so the script scrolls instantly, or the lazy photo is never reached.
// A photo that still has not loaded after eight seconds is left to the photo check.
async function loadEverything(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    const pending = [...document.images].filter((img) => !img.complete).map((img) => new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; }));
    await Promise.race([Promise.all(pending), new Promise((resolve) => setTimeout(resolve, 8000))]);
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
}

function facts(page) {
  return page.evaluate(() => {
    const loadedFont = (family) => [...document.fonts].some((f) => f.family.replace(/"/g, '') === family && f.status === 'loaded');
    const rect = (selector) => {
      const node = document.querySelector(selector);
      if (!node) return null;
      const box = node.getBoundingClientRect();
      return { top: Math.round(box.top + window.scrollY), bottom: Math.round(box.bottom + window.scrollY), left: Math.round(box.left), right: Math.round(box.right) };
    };
    const size = (selector) => {
      const node = document.querySelector(selector);
      return node ? Math.round(parseFloat(getComputedStyle(node).fontSize) * 10) / 10 : null;
    };
    const h1 = document.querySelector('h1');
    const photos = document.querySelector('.proof__photos');
    const lastParagraph = [...document.querySelectorAll('.proof__copy p')].pop();
    const boxes = (selector) => [...document.querySelectorAll(selector)].map((node) => node.getBoundingClientRect());
    const intersects = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    // no tile of any mosaic may sit on a text box (the tiles of the Promise diagram carry
    // their own labels and are html, not svg, so they are not tiles here)
    const textBoxes = boxes('main p, main h1, main h2, main h3, main li, main dt, main dd, main figcaption, main blockquote, main .btn, main .tag, main img').filter((b) => b.width > 0 && b.height > 0);
    const tileBoxes = [];
    for (const svgNode of document.querySelectorAll('svg.mosaic')) {
      const box = svgNode.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const use = svgNode.querySelector('use');
      if (use) {
        // a band drawing shown through <use>, at its own size: each tile of the symbol, mirrored on the right
        const symbol = document.querySelector(use.getAttribute('href'));
        const viewWidth = Number(svgNode.getAttribute('viewBox').split(' ')[2]);
        const mirrored = use.hasAttribute('transform');
        for (const r of symbol.querySelectorAll('rect')) {
          const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((name) => Number(r.getAttribute(name)));
          const left = box.left + (mirrored ? viewWidth - x - w : x);
          tileBoxes.push({ left, right: left + w, top: box.top + y, bottom: box.top + y + h, width: w, height: h });
        }
      } else {
        for (const r of svgNode.querySelectorAll('rect')) {
          const b = r.getBoundingClientRect();
          if (b.width && b.height) tileBoxes.push(b);
        }
      }
    }
    const tilesOverText = tileBoxes.filter((t) => textBoxes.some((b) => intersects(t, b))).length;
    const field = boxes('.hero__field');
    const heroText = boxes('.hero__head, .hero__body');
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      lora: document.fonts.check('500 16px Lora') && loadedFont('Lora'),
      inter: document.fonts.check('400 16px Inter') && loadedFont('Inter'),
      images: [...document.images].map((img) => ({ src: img.currentSrc, ok: img.naturalWidth > 0 })),
      title: rect('h1'),
      subtitle: rect('.hero__lines'),
      button: rect('.hero .btn'),
      buttons: document.querySelectorAll('a.btn').length,
      // every button: its address, how it opens, its size (one line or two, nothing cut)
      buttonLinks: [...document.querySelectorAll('a.btn')].map((a) => ({ href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel'), text: a.textContent.trim(), height: Math.round(a.getBoundingClientRect().height), cut: a.scrollWidth > a.clientWidth + 1 })),
      topbar: (() => {
        const brand = document.querySelector('.brand');
        const button = document.querySelector('.topbar .btn');
        if (!brand || !button || !button.getBoundingClientRect().width) return null;
        return { gap: Math.round(button.getBoundingClientRect().left - brand.getBoundingClientRect().right), height: Math.round(button.getBoundingClientRect().height) };
      })(),
      todoTags: document.querySelectorAll('.tag--todo').length,
      draftTags: document.querySelectorAll('.tag--draft').length,
      fonts: { h1: size('h1'), h2: size('h2'), h3: size('h3'), heroParagraph: size('.hero__body p'), body: size('.faq__a'), lines: size('.hero__lines'), caps: size('.hero__positioning'), price: size('.tier__amount'), quote: size('.quote__text') },
      h1Lines: h1 ? Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)) : null,
      mentor: photos && lastParagraph && getComputedStyle(photos).display !== 'contents' ? { photosBottom: Math.round(photos.getBoundingClientRect().bottom + window.scrollY), textBottom: Math.round(lastParagraph.getBoundingClientRect().bottom + window.scrollY), sticky: getComputedStyle(photos).position } : null,
      heroFieldOverlapsText: field.some((f) => heroText.some((t) => intersects(f, t))),
      tilesOverText,
      tiles: tileBoxes.length,
      mosaics: document.querySelectorAll('svg.mosaic').length,
      // the first screen from 900 px: the photo size and position, the title-to-button height,
      // the characters per full line of the paragraphs (the last line of a paragraph does not count)
      heroLayout: (() => {
        const img = document.querySelector('.hero__photo img');
        const h1 = document.querySelector('h1');
        const button = document.querySelector('.hero .btn');
        if (!img || !h1 || !button) return null;
        const r = (node) => { const b = node.getBoundingClientRect(); return { top: Math.round(b.top + window.scrollY), bottom: Math.round(b.bottom + window.scrollY), left: Math.round(b.left), right: Math.round(b.right), width: Math.round(b.width), height: Math.round(b.height) }; };
        const lines = [];
        for (const p of document.querySelectorAll('.hero__body p')) {
          const range = document.createRange();
          const perLine = new Map();
          const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            for (let i = 0; i < node.length; i += 1) {
              range.setStart(node, i);
              range.setEnd(node, i + 1);
              const rect = range.getClientRects()[0];
              if (!rect || rect.width === 0) continue;
              const key = Math.round(rect.top);
              perLine.set(key, (perLine.get(key) || 0) + 1);
            }
          }
          const counts = [...perLine.values()];
          lines.push(...counts.slice(0, -1));
        }
        return { photo: r(img), h1Top: r(h1).top, buttonBottom: r(button).bottom, textWidth: Math.round(document.querySelector('.hero__body').getBoundingClientRect().width), lineMin: lines.length ? Math.min(...lines) : null, lineMean: lines.length ? Math.round(lines.reduce((n, c) => n + c, 0) / lines.length) : null, windowRight: Math.round(document.documentElement.clientWidth - img.getBoundingClientRect().right) };
      })(),
      // the first-screen tiles must keep 48 px from the photo (Julia: tiles away from the photo)
      heroTilesToPhoto: (() => {
        const photo = document.querySelector('.hero__photo img');
        const boxesOfTiles = [...document.querySelectorAll('.hero__tiles svg.mosaic rect')].map((node) => node.getBoundingClientRect()).filter((b) => b.width > 0 && b.height > 0);
        if (!photo || !boxesOfTiles.length) return null;
        const p = photo.getBoundingClientRect();
        const gap = (b) => Math.hypot(Math.max(0, p.left - b.right, b.left - p.right), Math.max(0, p.top - b.bottom, b.top - p.bottom));
        return Math.round(Math.min(...boxesOfTiles.map(gap)));
      })(),
      closingTop: (() => { const node = document.querySelector('.closing'); return node ? Math.round(node.getBoundingClientRect().top + window.scrollY) : null; })(),
      groupBand: (() => { const node = document.querySelector('.group-photo'); if (!node) return null; const b = node.getBoundingClientRect(); return { top: Math.round(b.top + window.scrollY), bottom: Math.round(b.bottom + window.scrollY), height: Math.round(b.height) }; })(),
      // the band drawings hang 200 px above the band; they must never reach below its bottom edge
      bandOverflow: (() => {
        const band = document.querySelector('.closing');
        if (!band) return 0;
        const bottom = band.getBoundingClientRect().bottom;
        return Math.max(0, ...[...document.querySelectorAll('.closing svg.mosaic--band')].map((node) => node.getBoundingClientRect()).filter((b) => b.height > 0).map((b) => Math.round(b.bottom - bottom)));
      })(),
    };
  });
}

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

// Bytes of the inline mosaics in the page (the <svg class="mosaic ..."> elements).
export function mosaicBytes(html) {
  return (html.match(/<svg class="mosaic[^]*?<\/svg>/g) || []).reduce((n, svg) => n + Buffer.byteLength(svg), 0);
}

export async function takeShots({ outDir = DEFAULT_OUT_DIR, liveUrl = '', set = 'skeleton' } = {}) {
  await mkdir(outDir, { recursive: true });
  const local = liveUrl ? null : await startServer(0);
  const base = liveUrl ? liveUrl.replace(/\/?$/, '/') : `${local.url}${PREVIEW_BASE}/`;
  const origin = new URL(base).origin;
  const plan = liveUrl ? SETS.live : SETS[set];
  if (!plan) throw new Error(`unknown set "${set}": ${Object.keys(SETS).join(', ')}`);
  const browser = await chromium.launch();
  const problems = [];
  const summary = [];
  try {
    const html = liveUrl ? await (await fetch(base)).text() : await readFile(path.join(DIST, 'index.html'), 'utf8');
    summary.push(`inline mosaics: ${kb(mosaicBytes(html))} (${Buffer.byteLength(html) ? mosaicBytes(html) : 0} bytes) in a page of ${kb(Buffer.byteLength(html))}`);
    for (const [name, shots] of Object.entries(plan)) {
      const vp = VIEWPORTS[name];
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.deviceScaleFactor,
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
      });
      const page = await context.newPage();
      const foreign = [];
      const bodies = [];
      page.on('request', (request) => {
        if (new URL(request.url()).origin !== origin) foreign.push(request.url());
      });
      page.on('response', (response) => {
        bodies.push(response.body().then((buffer) => ({ url: response.url(), type: (response.headers()['content-type'] || '').split(';')[0], bytes: buffer.length })).catch(() => null));
      });
      await page.goto(base, { waitUntil: 'networkidle' });
      const firstLoad = bodies.length;
      await loadEverything(page);
      const f = await facts(page);
      const prefix = liveUrl ? `live-${name}` : name;
      const flags = [];
      if (f.scrollWidth !== f.clientWidth) flags.push(`horizontal overflow ${f.scrollWidth} > ${f.clientWidth}`);
      if (!f.lora || !f.inter) flags.push('fonts not loaded');
      if (foreign.length) flags.push(`requests to other origins: ${[...new Set(foreign)].join(', ')}`);
      const broken = f.images.filter((img) => !img.ok);
      if (broken.length) flags.push(`photos not loaded: ${broken.map((img) => img.src).join(', ')}`);
      if (f.heroFieldOverlapsText) flags.push('the tile field of the first screen overlaps the text');
      if (f.tilesOverText) flags.push(`${f.tilesOverText} tile(s) sit on a text box`);
      if (f.heroTilesToPhoto !== null && f.heroTilesToPhoto < 48) flags.push(`the first-screen tiles come within ${f.heroTilesToPhoto} px of the photo`);
      if (f.heroLayout && vp.width >= 900) {
        if (f.heroLayout.windowRight < 24) flags.push(`the first-screen photo comes within ${f.heroLayout.windowRight} px of the window edge`);
        if (vp.width >= 1280 && f.heroLayout.lineMin !== null && f.heroLayout.lineMin < 55) flags.push(`a full line of the first-screen paragraphs has only ${f.heroLayout.lineMin} characters`);
        if (f.heroLayout.photo.top < f.heroLayout.h1Top - 2) flags.push(`the first-screen photo starts ${f.heroLayout.h1Top - f.heroLayout.photo.top} px above the title`);
      }
      for (const link of f.buttonLinks) {
        if (link.cut) flags.push(`the button "${link.text}" is cut off`);
        if (link.height > 92) flags.push(`the button "${link.text}" takes more than two lines (${link.height} px)`);
      }
      if (f.topbar && (f.topbar.gap < 16 || f.topbar.height > 48)) flags.push(`the top bar button ${f.topbar.gap < 16 ? `is ${f.topbar.gap} px from the site sign` : `wraps (${f.topbar.height} px)`}`);
      if (f.bandOverflow > 0) flags.push(`the band drawing reaches ${f.bandOverflow} px below the closing band`);
      if (vp.width < 500) {
        if (!f.title || f.title.bottom > vp.height) flags.push('the title is not on the first screen');
        if (!f.subtitle || f.subtitle.bottom > vp.height) flags.push('the lines under the title are not on the first screen');
        // the rule of PROMPT 01 is set at 390 x 844: the button within two screens
        if (vp.width === 390 && (!f.button || f.button.bottom > 2 * vp.height)) flags.push(`the button is below the second screen (${f.button && f.button.bottom} px)`);
        if (f.h1Lines > 3) flags.push(`the title takes ${f.h1Lines} lines`);
      }
      summary.push(`${prefix}: ${f.buttons} buttons, ${f.todoTags} TODO tags, ${f.draftTags} draft tags, ${f.images.length} photos, ${f.mosaics} mosaics with ${f.tiles} visible tiles (${f.tilesOverText} on text${f.heroTilesToPhoto !== null ? `, first-screen tiles ${f.heroTilesToPhoto} px from the photo` : ''}), fonts ${f.lora && f.inter ? 'from the site' : 'MISSING'}, width ${f.scrollWidth}/${f.clientWidth}${f.button ? `, hero button bottom at ${f.button.bottom} px` : ''}, h1 on ${f.h1Lines} line(s)`);
      summary.push(`${prefix}: font sizes px: ${Object.entries(f.fonts).map(([k, v]) => `${k} ${v}`).join(', ')}`);
      summary.push(`${prefix}: buttons: ${f.buttonLinks.map((link) => `${link.height} px ${link.target || 'same tab'} ${link.rel || ''} ${link.href}`).join(' | ')}${f.topbar ? `; top bar button ${f.topbar.gap} px from the sign, ${f.topbar.height} px high` : ''}`);
      if (f.groupBand) summary.push(`${prefix}: the group band is ${f.groupBand.height} px high`);
      if (f.heroLayout && vp.width >= 900) summary.push(`${prefix}: first-screen photo ${f.heroLayout.photo.width} x ${f.heroLayout.photo.height} px at y ${f.heroLayout.photo.top}-${f.heroLayout.photo.bottom}, ${f.heroLayout.windowRight} px from the window edge; title top ${f.heroLayout.h1Top}, button bottom ${f.heroLayout.buttonBottom} (${f.heroLayout.buttonBottom - f.heroLayout.h1Top} px); text column ${f.heroLayout.textWidth} px, full lines ${f.heroLayout.lineMin} to ${f.heroLayout.lineMean} characters (min, mean)`);
      if (f.mentor) summary.push(`${prefix}: Meet your mentor: photos end at ${f.mentor.photosBottom}, text ends at ${f.mentor.textBottom}, difference ${f.mentor.textBottom - f.mentor.photosBottom} px, photo column position ${f.mentor.sticky}`);
      if (vp.weigh || liveUrl) {
        const loaded = (await Promise.all(bodies)).filter(Boolean);
        const first = loaded.slice(0, firstLoad);
        const sum = (list, test = () => true) => list.filter(test).reduce((n, r) => n + r.bytes, 0);
        const isPicture = (r) => /^image\/(jpeg|webp|png)$/.test(r.type);
        const isFont = (r) => /woff2/.test(r.type) || /\.woff2$/.test(r.url);
        summary.push(`${prefix}: first load ${kb(sum(first))} in ${first.length} files (pictures ${kb(sum(first, isPicture))}, fonts ${kb(sum(first, isFont))}); whole page ${kb(sum(loaded))} in ${loaded.length} files (pictures ${kb(sum(loaded, isPicture))})`);
        for (const r of loaded) summary.push(`  ${kb(r.bytes).padStart(7)}  ${r.url.replace(base, '') || 'index.html'}  ${r.type}${loaded.indexOf(r) >= firstLoad ? '  (after scrolling)' : ''}`);
      }
      for (const kind of shots) {
        const file = path.join(outDir, `${prefix}-${kind}.png`);
        if (kind === 'full') await page.screenshot({ path: file, fullPage: true });
        else if (kind === 'hero' || kind === 'hero-detached') await page.screenshot({ path: file });
        else if (kind === 'seam') await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y: Math.max(0, f.closingTop - 260), width: vp.width, height: 560 } });
        else if (kind === 'group') await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y: Math.max(0, f.groupBand.top - 200), width: vp.width, height: f.groupBand.height + 400 } });
        else await page.locator(BLOCKS[kind]).screenshot({ path: file });
        console.log(path.basename(file));
      }
      console.log(`${prefix}  ${flags.length ? `PROBLEM: ${flags.join('; ')}` : 'ok'}`);
      if (flags.length) problems.push(`${prefix}: ${flags.join('; ')}`);
      await context.close();
    }
    const NONE_SHOTS = { feedback: { names: ['390', '1440'], suffix: 'hero-none' }, big: { names: ['1440'], suffix: 'hero-tiles-none' } };
    if (!liveUrl && NONE_SHOTS[set]) {
      const dir = await mkdtemp(path.join(os.tmpdir(), 'own-your-mosaic-hero-none-'));
      const bare = await startServer(0, dir);
      try {
        await build({ distDir: dir, quiet: true, heroTiles: 'none' });
        for (const name of NONE_SHOTS[set].names) {
          const vp = VIEWPORTS[name];
          const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
          const page = await context.newPage();
          await page.goto(`${bare.url}${PREVIEW_BASE}/`, { waitUntil: 'networkidle' });
          await page.evaluate(() => document.fonts.ready);
          const tiles = await page.evaluate(() => document.querySelectorAll('.hero svg.mosaic').length);
          const file = path.join(outDir, `${name}-${NONE_SHOTS[set].suffix}.png`);
          await page.screenshot({ path: file });
          console.log(`${path.basename(file)}  ${tiles === 0 ? 'ok' : `PROBLEM: ${tiles} mosaic(s) on the first screen`}`);
          if (tiles) problems.push(`${name}-hero-none: ${tiles} mosaic(s) on the first screen`);
          await context.close();
        }
      } finally {
        bare.server.close();
        await rm(dir, { recursive: true, force: true });
      }
    }
  } finally {
    await browser.close();
    if (local) local.server.close();
  }
  return { problems, summary };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const option = (flag) => (args.indexOf(flag) >= 0 ? args[args.indexOf(flag) + 1] : '');
  const liveUrl = option('--live');
  if (args.includes('--live') && !liveUrl) throw new Error('--live needs the address of the page');
  const { problems, summary } = await takeShots({ liveUrl, set: option('--set') || 'skeleton', outDir: option('--out') ? path.resolve(option('--out')) : undefined });
  console.log(`\n${summary.join('\n')}`);
  if (problems.length) {
    console.error(`\n${problems.length} problem(s):\n${problems.join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log('\nAll screenshots taken, no problems found.');
  }
}
