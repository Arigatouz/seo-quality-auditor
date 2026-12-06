import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startDemoSiteServer } from './demo-site-server.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROMO_ROOT = path.resolve(__dirname, '..');
const EXT_ROOT = path.resolve(PROMO_ROOT, '..');
const OUT_DIR = path.join(PROMO_ROOT, 'public', 'recordings');

const CHROME_BINARY =
  '/Users/alig/Library/Caches/ms-playwright/chromium-1254/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';

const FPS = 30;

// Exact chapter durations matching promo-video/src/voiceManifest.ts (sceneDurationFrames / 30)
const CHAPTER_DURATIONS_SEC = {
  '01-intro': 716 / FPS,
  '02-install': 688 / FPS,
  '03-f01-scorecards': 758 / FPS,
  '04-f02-voice': 903 / FPS,
  '05-f03-workbench': 892 / FPS,
  '06-f04-spotlight': 712 / FPS,
  '07-f05-socratic': 783 / FPS,
  '08-f06-ai-critic': 821 / FPS,
  '09-f07-site-scanner': 815 / FPS,
  '10-f08-deep-audit': 908 / FPS,
  '11-f09-link-gaps': 660 / FPS,
  '12-f10-history': 780 / FPS,
  '13-f11-cwv': 777 / FPS,
  '14a-f12-themes-docs': 617 / FPS,
  '14b-f12-interactive-guide': 953 / FPS
};

const COPY_ITEMS = [
  'manifest.json',
  'service-worker.js',
  'icons',
  'shared',
  'content',
  'sidepanel',
  'docs'
];

async function prepareTempExtension() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'seo-auditor-rec-ext-'));
  for (const item of COPY_ITEMS) {
    await fs.cp(path.join(EXT_ROOT, item), path.join(tmpDir, item), { recursive: true });
  }
  const manifestPath = path.join(tmpDir, 'manifest.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  // Recording-only localhost host permission so headless/automated captures never block on OS dialogs.
  // Production /Users/alig/SEO/manifest.json stays 100% untouched.
  manifest.host_permissions = Array.from(
    new Set([...(manifest.host_permissions || []), 'http://127.0.0.1/*'])
  );
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  return tmpDir;
}

const CURSOR_OVERLAY_SCRIPT = `(() => {
  if (window.__recCursorInstalled) return;
  window.__recCursorInstalled = true;

  function mountCursor() {
    if (document.getElementById('__rec-cursor')) return;
    const style = document.createElement('style');
    style.id = '__rec-cursor-style';
    style.textContent = \`
      #__rec-cursor {
        position: fixed;
        left: -100px;
        top: -100px;
        width: 24px;
        height: 24px;
        pointer-events: none;
        z-index: 2147483647;
        transform: translate(-2px, -2px);
        filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.75)) drop-shadow(0 0 8px rgba(0, 243, 255, 0.55));
        transition: opacity 0.15s ease;
      }
      .__rec-ripple {
        position: fixed;
        width: 34px;
        height: 34px;
        margin-left: -17px;
        margin-top: -17px;
        border-radius: 50%;
        border: 2.5px solid #00f3ff;
        background: rgba(0, 243, 255, 0.22);
        pointer-events: none;
        z-index: 2147483646;
        animation: __rec-ripple-pop 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      @keyframes __rec-ripple-pop {
        0% { transform: scale(0.35); opacity: 0.95; }
        100% { transform: scale(1.9); opacity: 0; }
      }
    \`;
    (document.head || document.documentElement).appendChild(style);

    const cursor = document.createElement('div');
    cursor.id = '__rec-cursor';
    cursor.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 2 L4 19 L9.2 14.4 L12.8 21.5 L15.4 20.2 L11.8 13.1 L18.5 13.1 Z" fill="#00f3ff" stroke="#060811" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    (document.body || document.documentElement).appendChild(cursor);
  }

  document.addEventListener('DOMContentLoaded', mountCursor);
  if (document.readyState !== 'loading') mountCursor();

  window.addEventListener('mousemove', (e) => {
    mountCursor();
    const el = document.getElementById('__rec-cursor');
    if (!el) return;
    el.style.opacity = '1';
    el.style.left = e.clientX + 'px';
    el.style.top = e.clientY + 'px';
  }, true);

  window.addEventListener('mousedown', (e) => {
    mountCursor();
    const r = document.createElement('div');
    r.className = '__rec-ripple';
    r.style.left = e.clientX + 'px';
    r.style.top = e.clientY + 'px';
    (document.body || document.documentElement).appendChild(r);
    setTimeout(() => r.remove(), 480);
  }, true);
})();`;

function buildPanelBridgeScript(demoOrigin) {
  return `(() => {
    const DEMO_ORIGIN = ${JSON.stringify(demoOrigin)};

    // Recording-only bridge so sidepanel.html targets the live local demo tab even when opened
    // side-by-side in a dedicated recording viewport. Production sidepanel.js stays untouched.
    if (globalThis.chrome && chrome.tabs && typeof chrome.tabs.query === 'function') {
      const origQuery = chrome.tabs.query.bind(chrome.tabs);
      chrome.tabs.query = function(queryInfo, callback) {
        const isSelfActiveLookup =
          queryInfo && queryInfo.active === true && queryInfo.currentWindow === true;
        if (!isSelfActiveLookup) {
          return origQuery(queryInfo, callback);
        }
        const promise = origQuery({}).then((allTabs) => {
          const demoTabs = allTabs.filter((t) => typeof t.url === 'string' && t.url.startsWith(DEMO_ORIGIN));
          const chosen = demoTabs[demoTabs.length - 1] || allTabs.find((t) => /^https?:\\/\\//.test(t.url || ''));
          return chosen ? [chosen] : [];
        });
        if (typeof callback === 'function') {
          promise.then(callback);
          return undefined;
        }
        return promise;
      };
    }

    // Ensure Copy button feedback never fails when automated window lacks OS clipboard focus
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      const origWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = async (text) => {
        try {
          await origWrite(text);
        } catch {
          window.__lastCopiedText = String(text || '');
        }
      };
    }
  })();`;
}

class ScreencastTrack {
  constructor(page, name, framesDir) {
    this.page = page;
    this.name = name;
    this.framesDir = framesDir;
    this.cdp = null;
    this.frames = [];
    this.recording = false;
    this.startTimeMs = 0;
    this.heartbeatTimer = null;
    this.writePromises = [];
  }

  async start() {
    await fs.mkdir(this.framesDir, { recursive: true });
    this.cdp = await this.page.context().newCDPSession(this.page);
    this.frames = [];
    this.writePromises = [];
    this.recording = true;
    this.startTimeMs = performance.now();

    // Capture frame 0 immediately so clip never starts blank
    try {
      const snap = await this.cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 94
      });
      this._pushFrame(snap.data, 0);
    } catch {
      // Ignore if page is transitioning
    }

    this.cdp.on('Page.screencastFrame', async (event) => {
      try {
        await this.cdp.send('Page.screencastFrameAck', { sessionId: event.sessionId });
      } catch {
        // Ignore ack error on stop
      }
      if (!this.recording) return;
      const elapsedSec = Math.max(0.001, (performance.now() - this.startTimeMs) / 1000);
      this._pushFrame(event.data, elapsedSec);
    });

    await this.cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 94,
      maxWidth: 2400,
      maxHeight: 1800,
      everyNthFrame: 1
    });

    // Lightweight compositor heartbeat so animations & timers keep pushing crisp frames smoothly
    this.heartbeatTimer = setInterval(async () => {
      if (!this.recording) return;
      try {
        await this.page.evaluate(() => {
          document.documentElement.dataset.recTick = String((Number(document.documentElement.dataset.recTick || 0) + 1) % 2);
        });
      } catch {
        // Ignore during navigation
      }
    }, 100);
  }

  _pushFrame(base64Data, timeSec) {
    const idx = this.frames.length;
    const filename = `frame_${String(idx).padStart(5, '0')}.jpg`;
    const filePath = path.join(this.framesDir, filename);
    this.frames.push({ filePath, filename, timeSec });
    const p = fs.writeFile(filePath, Buffer.from(base64Data, 'base64'));
    this.writePromises.push(p);
  }

  async stopAndEncode(outputMp4Path, targetDurationSec) {
    const stopElapsedSec = (performance.now() - this.startTimeMs) / 1000;
    // Capture one final crisp frame right at stop
    try {
      const snap = await this.cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 94
      });
      this._pushFrame(snap.data, Math.max(stopElapsedSec, (this.frames.at(-1)?.timeSec || 0) + 0.033));
    } catch {
      // Ignore
    }

    this.recording = false;
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    try {
      await this.cdp.send('Page.stopScreencast');
    } catch {
      // Ignore
    }
    try {
      await this.cdp.detach();
    } catch {
      // Ignore
    }

    await Promise.all(this.writePromises);

    if (this.frames.length === 0) {
      throw new Error(`No frames captured for ${this.name}`);
    }

    // Build FFmpeg concat file with exact wall-clock durations padded to targetDurationSec
    const finalDur = Math.max(targetDurationSec, this.frames.at(-1).timeSec + 0.033);
    const lines = ['ffconcat version 1.0'];
    for (let i = 0; i < this.frames.length; i++) {
      const curr = this.frames[i];
      const nextTime = i < this.frames.length - 1 ? this.frames[i + 1].timeSec : finalDur;
      const dur = Math.max(0.016, nextTime - curr.timeSec);
      lines.push(`file '${curr.filename}'`);
      lines.push(`duration ${dur.toFixed(4)}`);
    }
    // Repeat final frame per FFmpeg concat demuxer spec so its duration is honored
    lines.push(`file '${this.frames.at(-1).filename}'`);

    const concatPath = path.join(this.framesDir, 'frames.ffconcat');
    await fs.writeFile(concatPath, lines.join('\n') + '\n', 'utf8');

    await fs.mkdir(path.dirname(outputMp4Path), { recursive: true });
    await execFileAsync('ffmpeg', [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatPath,
      '-vf',
      'scale=trunc(iw/2)*2:trunc(ih/2)*2,tpad=stop_mode=clone:stop_duration=35',
      '-r',
      String(FPS),
      '-fps_mode',
      'cfr',
      '-t',
      targetDurationSec.toFixed(3),
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-preset',
      'veryfast',
      '-g',
      '15',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-an',
      outputMp4Path
    ]);

    return this.frames.length;
  }
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function sleepUntil(t0, sec) {
  const remaining = t0 + sec * 1000 - performance.now();
  if (remaining > 5) {
    await sleep(remaining);
  }
}

async function moveTo(page, locatorOrSelector, { steps = 16 } = {}) {
  const loc = typeof locatorOrSelector === 'string' ? page.locator(locatorOrSelector).first() : locatorOrSelector;
  await loc.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
  const box = await loc.boundingBox({ timeout: 5000 });
  if (!box) return null;
  const x = box.x + box.width * 0.5;
  const y = box.y + box.height * 0.5;
  await page.mouse.move(x, y, { steps });
  return { x, y };
}

async function moveAndClick(page, locatorOrSelector, { steps = 16, pauseBeforeMs = 180, pauseAfterMs = 150 } = {}) {
  const pos = await moveTo(page, locatorOrSelector, { steps });
  if (!pos) return false;
  await sleep(pauseBeforeMs);
  await page.mouse.down();
  await sleep(75);
  await page.mouse.up();
  await sleep(pauseAfterMs);
  return true;
}

async function smoothScroll(page, deltaY, steps = 14, stepMs = 45) {
  const perStep = deltaY / steps;
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, perStep);
    await sleep(stepMs);
  }
}

async function hideCursor(page) {
  await page.mouse.move(-100, -100, { steps: 1 }).catch(() => {});
}

async function resetPanelTop(panel) {
  await panel.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const main = document.getElementById('main-panels');
    if (main) main.scrollTop = 0;
  });
}

async function ensureDarkTheme(panel) {
  await panel.evaluate(async () => {
    document.documentElement.dataset.theme = 'dark';
    const btn = document.getElementById('btn-theme');
    if (btn) btn.textContent = 'Theme: Dark';
    if (globalThis.chrome?.storage?.local) {
      await chrome.storage.local.set({ theme: 'dark' });
    }
  });
}

async function waitForAuditComplete(panel) {
  await panel.waitForSelector('#checks-list details.check-card', { state: 'attached', timeout: 10000 });
  await sleep(150);
}

async function ensureCheckCardOpen(panel, containerSelector, textFragment) {
  const details = panel
    .locator(`${containerSelector} details.check-card`)
    .filter({ hasText: textFragment })
    .first();
  if ((await details.count()) === 0) return false;
  const summary = details.locator('> summary').first();
  const isOpen = await details.evaluate((el) => el.hasAttribute('open'));
  if (!isOpen) {
    await moveAndClick(panel, summary);
  } else {
    await moveTo(panel, summary);
  }
  return true;
}

async function main() {
  const args = process.argv.slice(2);
  const onlyArg = args.find((a) => a.startsWith('--chapter='));
  const onlyChapters = onlyArg ? new Set(onlyArg.slice('--chapter='.length).split(',')) : null;

  const shouldRun = (id) => !onlyChapters || onlyChapters.has(id);

  const demoServer = await startDemoSiteServer({ port: 0 });
  const extDir = await prepareTempExtension();
  const profileDir = await fs.mkdtemp(path.join(os.tmpdir(), 'seo-auditor-rec-profile-'));
  const framesRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'seo-auditor-rec-frames-'));

  console.log(`Demo blog server: ${demoServer.origin}`);
  console.log(`Temp extension:   ${extDir}`);

  let context;
  try {
    context = await chromium.launchPersistentContext(profileDir, {
      executablePath: CHROME_BINARY,
      headless: false,
      viewport: { width: 1168, height: 870 },
      deviceScaleFactor: 2,
      args: [
        '--headless=new',
        `--disable-extensions-except=${extDir}`,
        `--load-extension=${extDir}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-popup-blocking',
        '--window-size=1440,960'
      ]
    });

    // Discover loaded MV3 extension ID from its service worker
    let [sw] = context.serviceWorkers();
    if (!sw) {
      sw = await context.waitForEvent('serviceworker', { timeout: 15000 });
    }
    const extId = new URL(sw.url()).host;
    const panelUrl = `chrome-extension://${extId}/sidepanel/sidepanel.html`;
    console.log(`Loaded extension ID: ${extId}`);

    // Create dedicated recording pages matched 1:1 to our 1824x870 LiveBrowserStage panes:
    // 1) Webpage target (1168x870 @ 2x DPR = 2336x1740 crisp, exact left pane aspect ratio)
    const page = context.pages()[0] || (await context.newPage());
    await page.setViewportSize({ width: 1168, height: 870 });
    await page.addInitScript(CURSOR_OVERLAY_SCRIPT);

    // 2) Live Side Panel target (470x626 @ 2x DPR = 940x1252 crisp -> exact 654x870 right pane aspect ratio + 39% larger legible UI!)
    const panel = await context.newPage();
    await panel.setViewportSize({ width: 470, height: 626 });
    await panel.addInitScript(buildPanelBridgeScript(demoServer.origin));
    await panel.addInitScript(CURSOR_OVERLAY_SCRIPT);

    await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
    await panel.goto(panelUrl, { waitUntil: 'networkidle' });
    await ensureDarkTheme(panel);
    await sleep(500);

    async function recordDual(chapterId, fn, durationOverrideSec = null) {
      const durSec = durationOverrideSec ?? CHAPTER_DURATIONS_SEC[chapterId];
      console.log(`\n[REC DUAL] ${chapterId} (${durSec.toFixed(2)}s)...`);
      await hideCursor(page);
      await hideCursor(panel);
      const pageRec = new ScreencastTrack(page, `${chapterId}-page`, path.join(framesRoot, `${chapterId}-page`));
      const panelRec = new ScreencastTrack(panel, `${chapterId}-panel`, path.join(framesRoot, `${chapterId}-panel`));

      await Promise.all([pageRec.start(), panelRec.start()]);
      const t0 = performance.now();
      await fn({ waitUntil: (s) => sleepUntil(t0, s) });
      await sleepUntil(t0, durSec);

      const [pf, sf] = await Promise.all([
        pageRec.stopAndEncode(path.join(OUT_DIR, `${chapterId}-page.mp4`), durSec),
        panelRec.stopAndEncode(path.join(OUT_DIR, `${chapterId}-panel.mp4`), durSec)
      ]);
      console.log(`  Encoded ${chapterId}: page=${pf} frames, panel=${sf} frames`);
    }

    async function recordSingle(targetPage, outName, durSec, fn) {
      console.log(`\n[REC FULL] ${outName} (${durSec.toFixed(2)}s)...`);
      await hideCursor(targetPage);
      const rec = new ScreencastTrack(targetPage, outName, path.join(framesRoot, outName));
      await rec.start();
      const t0 = performance.now();
      await fn({ waitUntil: (s) => sleepUntil(t0, s) });
      await sleepUntil(t0, durSec);
      const n = await rec.stopAndEncode(path.join(OUT_DIR, `${outName}.mp4`), durSec);
      console.log(`  Encoded ${outName}: ${n} frames`);
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 01: Intro (Live Side Panel Before/After Slop Gap Preview)
     * ------------------------------------------------------------------------ */
    if (shouldRun('01-intro')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('01-intro', async ({ waitUntil }) => {
        await waitUntil(1.2);
        await moveAndClick(panel, '#btn-audit');
        await waitUntil(5.5);
        await moveTo(panel, '#voice-score-value', { steps: 18 });
        await waitUntil(8.5);
        await moveAndClick(panel, '#tab-voice');
        await waitUntil(12.0);
        // Switch live page to real Builder post and re-audit so viewer sees live Slop Gap close!
        await page.goto(`${demoServer.origin}/post/chain-angular-resources`, { waitUntil: 'networkidle' });
        await waitUntil(13.5);
        await moveAndClick(panel, '#btn-audit');
        await waitUntil(16.5);
        await moveTo(panel, '#voice-score-value', { steps: 18 });
        await waitUntil(19.5);
        await moveAndClick(panel, '#tab-all');
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 02: Quick Start (chrome://extensions + Live First Audit)
     * ------------------------------------------------------------------------ */
    if (shouldRun('02-install')) {
      // Part A (8.5s): Real chrome://extensions showing SEO Quality & Anti-Slop Auditor v1.1.0 loaded
      const extPage = await context.newPage();
      await extPage.setViewportSize({ width: 1360, height: 648 });
      await extPage.addInitScript(CURSOR_OVERLAY_SCRIPT);
      await extPage.goto('chrome://extensions/', { waitUntil: 'domcontentloaded' });
      await sleep(800);

      await recordSingle(extPage, '02-install-ext', 8.5, async ({ waitUntil }) => {
        await waitUntil(1.0);
        await extPage.mouse.move(460, 260, { steps: 20 });
        await waitUntil(3.5);
        await extPage.mouse.move(540, 310, { steps: 18 });
        await waitUntil(6.0);
        await extPage.mouse.move(1140, 115, { steps: 20 });
      });
      await extPage.close();

      // Part B (15.0s): Live blog post + fresh Side Panel clicking Audit
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual(
        '02-install',
        async ({ waitUntil }) => {
          await waitUntil(1.2);
          await moveTo(page, 'h1', { steps: 18 });
          await waitUntil(3.8);
          await hideCursor(page);
          await moveTo(panel, '#empty-onboarding', { steps: 16 });
          await waitUntil(6.2);
          await moveAndClick(panel, '#btn-audit');
          await waitUntil(9.5);
          await moveTo(panel, '#pillars-grid', { steps: 18 });
          await waitUntil(12.0);
          await smoothScroll(panel, 280, 10, 45);
        },
        15.0
      );
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 03: Feature 01 - Dual Scorecards (Search SEO 16 + Human Voice 6)
     * ------------------------------------------------------------------------ */
    if (shouldRun('03-f01-scorecards')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('03-f01-scorecards', async ({ waitUntil }) => {
        await waitUntil(2.0);
        await moveAndClick(panel, '#btn-audit');
        await waitUntil(6.0);
        await moveTo(panel, '#score-value', { steps: 18 });
        await waitUntil(9.0);
        await moveTo(panel, '#voice-score-value', { steps: 16 });
        await waitUntil(11.8);
        await moveTo(panel, '#pillars-grid', { steps: 16 });
        await waitUntil(14.5);
        await moveAndClick(panel, '#tab-issues');
        await waitUntil(16.8);
        await ensureCheckCardOpen(panel, '#checks-list', 'AI Filler');
        await waitUntil(20.5);
        await moveAndClick(panel, '#tab-voice');
        await waitUntil(22.5);
        await smoothScroll(panel, 220, 10, 45);
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 04: Feature 02 - 6-Rule Human Voice & Anti-Slop Detector
     * ------------------------------------------------------------------------ */
    if (shouldRun('04-f02-voice')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await panel.click('#btn-audit');
      await waitForAuditComplete(panel);
      await panel.click('#tab-voice');
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('04-f02-voice', async ({ waitUntil }) => {
        await waitUntil(1.5);
        await moveTo(panel, '#tab-voice', { steps: 16 });
        await waitUntil(3.5);
        await ensureCheckCardOpen(panel, '#voice-checks-list', 'Clich');
        await waitUntil(7.0);
        await smoothScroll(panel, 360, 12, 45);
        await waitUntil(10.0);
        await ensureCheckCardOpen(panel, '#voice-checks-list', 'Outline');
        await waitUntil(13.5);
        await smoothScroll(panel, 360, 12, 45);
        await waitUntil(16.0);
        await resetPanelTop(panel);
        await moveTo(panel, '#voice-mode-banner', { steps: 16 });
        await waitUntil(18.5);
        await moveAndClick(panel, '#btn-open-settings');
        await waitUntil(20.5);
        await moveTo(panel, '#opt-voice-profile', { steps: 16 });
        await panel.selectOption('#opt-voice-profile', 'builder');
        await waitUntil(22.5);
        await panel.selectOption('#opt-voice-profile', 'editorial');
        await waitUntil(24.5);
        await panel.selectOption('#opt-voice-profile', 'reference');
        await waitUntil(26.5);
        await panel.selectOption('#opt-voice-profile', 'auto');
        await moveAndClick(panel, '#settings-dialog button[value="cancel"]');
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 05: Feature 03 - Authoring Workbench (600px SERP + <5ms Re-Scorer)
     * ------------------------------------------------------------------------ */
    if (shouldRun('05-f03-workbench')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await panel.click('#btn-audit');
      await panel.waitForSelector('#checks-list details.check-card', { timeout: 10000 });
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('05-f03-workbench', async ({ waitUntil }) => {
        await waitUntil(1.8);
        await moveAndClick(panel, '#tab-workbench');
        await waitUntil(4.5);
        await moveTo(panel, '#wb-title-meter', { steps: 16 });
        await waitUntil(7.5);
        // Edit title live -> red >600px meter drops to green <=600px & live score updates!
        await moveAndClick(panel, '#wb-title');
        await panel.fill('#wb-title', '');
        await panel.type('#wb-title', 'Chain Angular httpResource calls without losing 404s', { delay: 42 });
        await waitUntil(12.5);
        await moveTo(panel, '#wb-live-scores', { steps: 14 });
        await waitUntil(14.5);
        // Edit meta description live -> drops from 185 chars to crisp 142 chars
        await moveAndClick(panel, '#wb-desc');
        await panel.fill('#wb-desc', '');
        await panel.type(
          '#wb-desc',
          'Recover upstream HTTP 404 status codes when chaining Angular httpResource calls by unwrapping error.cause cleanly.',
          { delay: 22 }
        );
        await waitUntil(19.5);
        await smoothScroll(panel, 460, 14, 45);
        await waitUntil(21.5);
        await moveAndClick(panel, '#btn-wb-toggle-code');
        await waitUntil(24.0);
        await smoothScroll(panel, 320, 12, 45);
        await waitUntil(26.2);
        await moveAndClick(panel, '#btn-wb-copy-head');
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 06: Feature 04 - Single-Element Spotlight & Live Page Highlights
     * ------------------------------------------------------------------------ */
    if (shouldRun('06-f04-spotlight')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await panel.click('#btn-audit');
      await waitForAuditComplete(panel);
      await panel.click('#tab-voice');
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('06-f04-spotlight', async ({ waitUntil }) => {
        await waitUntil(1.5);
        await ensureCheckCardOpen(panel, '#voice-checks-list', 'Outline');
        await waitUntil(4.2);
        const outlineSpot = panel
          .locator('#voice-checks-list details.check-card')
          .filter({ hasText: 'Outline' })
          .locator('button')
          .filter({ hasText: 'Spotlight' })
          .first();
        await moveAndClick(panel, outlineSpot);
        await waitUntil(8.8);
        await ensureCheckCardOpen(panel, '#voice-checks-list', 'Brochure');
        await waitUntil(10.8);
        const hypeSpot = panel
          .locator('#voice-checks-list details.check-card')
          .filter({ hasText: 'Brochure' })
          .locator('button')
          .filter({ hasText: 'Spotlight' })
          .first();
        await moveAndClick(panel, hypeSpot);
        await waitUntil(14.5);
        await moveAndClick(panel, '#tab-all');
        await waitUntil(15.8);
        await ensureCheckCardOpen(panel, '#checks-list', 'Image Alt');
        await waitUntil(17.5);
        const imgSpot = panel
          .locator('#checks-list details.check-card')
          .filter({ hasText: 'Image Alt' })
          .locator('button')
          .filter({ hasText: 'Spotlight' })
          .first();
        await moveAndClick(panel, imgSpot);
        await waitUntil(21.0);
        await moveAndClick(panel, '#btn-clear-highlights');
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 07: Feature 05 - Fluff-Cut & Socratic [YOUR_TAKE] Prompts
     * ------------------------------------------------------------------------ */
    if (shouldRun('07-f05-socratic')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await panel.click('#btn-audit');
      await waitForAuditComplete(panel);
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('07-f05-socratic', async ({ waitUntil }) => {
        await waitUntil(1.8);
        await moveAndClick(panel, '#tab-voice');
        await waitUntil(4.2);
        await moveTo(panel, '#voice-socratic-box', { steps: 18 });
        await waitUntil(7.5);
        await smoothScroll(panel, 260, 12, 45);
        await waitUntil(11.0);
        await resetPanelTop(panel);
        await moveAndClick(panel, '#btn-copy-socratic');
        await waitUntil(14.5);
        await ensureCheckCardOpen(panel, '#voice-checks-list', 'Brochure');
        await waitUntil(18.0);
        await smoothScroll(panel, 360, 14, 45);
        await waitUntil(22.0);
        await moveTo(panel, '#voice-checks-list details.check-card[open] .finding-box', { steps: 18 });
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 08: Feature 06 - Quote-Verified AI Critic (Live Progress + Verifier)
     * ------------------------------------------------------------------------ */
    if (shouldRun('08-f06-ai-critic')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await panel.click('#btn-audit');
      await panel.waitForSelector('#checks-list details.check-card', { timeout: 10000 });
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('08-f06-ai-critic', async ({ waitUntil }) => {
        await waitUntil(1.2);
        await moveAndClick(panel, '#btn-open-settings');
        await waitUntil(2.6);
        await panel.selectOption('#opt-theme', 'dark');
        // Scroll inside settings dialog to AI Critic section
        await panel.locator('#opt-ai-provider').scrollIntoViewIfNeeded();
        await waitUntil(3.8);
        for (const p of ['chrome-ai', 'gemini', 'deepseek', 'zai', 'claude', 'opper', 'openai']) {
          await panel.selectOption('#opt-ai-provider', p);
          await sleep(500);
        }
        await waitUntil(8.5);
        await panel.fill('#opt-ai-key', 'demo-local-session-key');
        await moveAndClick(panel, '#opt-ai-session-only');
        await panel.fill('#opt-ai-endpoint', `${demoServer.origin}/v1/chat/completions`);
        await waitUntil(10.5);
        await moveAndClick(panel, '#btn-test-ai');
        await waitUntil(12.2);
        await moveAndClick(panel, '#settings-dialog button[value="save"]');
        await waitUntil(13.5);
        // Click AI Review -> click the real privacy consent button -> watch live AI Working timer (0.0s -> 3.2s) + Cancel button!
        await moveAndClick(panel, '#btn-ai-review');
        await waitUntil(15.2);
        const consentBtn = panel
          .locator('#permission-prompt-card button, #status-banner button, button')
          .filter({ hasText: /Continue & Send/i })
          .first();
        if ((await consentBtn.count()) > 0 && (await consentBtn.isVisible())) {
          await moveAndClick(panel, consentBtn);
        }
        await waitUntil(17.4);
        await moveTo(panel, '#ai-progress-timer', { steps: 14 });
        await waitUntil(20.6);
        // AI Review card appears with verified verbatim quotes + dropped hallucinated quote!
        await moveTo(panel, '#ai-review-card', { steps: 16 });
        await waitUntil(22.5);
        await smoothScroll(panel, 300, 12, 45);
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 09: Feature 07 - Site Feed & Sitemap Scanner (Migration-Aware)
     * ------------------------------------------------------------------------ */
    if (shouldRun('09-f07-site-scanner')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await panel.click('#btn-audit');
      await panel.waitForSelector('#checks-list details.check-card', { timeout: 10000 });
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('09-f07-site-scanner', async ({ waitUntil }) => {
        await waitUntil(2.2);
        await moveAndClick(panel, '#tab-site');
        await waitUntil(5.2);
        await moveAndClick(panel, '#btn-scan-site');
        await waitUntil(9.5);
        await moveTo(panel, '#site-results', { steps: 18 });
        await waitUntil(13.5);
        await smoothScroll(panel, 280, 12, 50);
        await waitUntil(19.0);
        await smoothScroll(panel, 220, 10, 50);
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 10: Feature 08 - Multi-Post Deep Audit & Backlog Exports
     * ------------------------------------------------------------------------ */
    if (shouldRun('10-f08-deep-audit')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await panel.click('#btn-audit');
      await panel.waitForSelector('#checks-list details.check-card', { timeout: 10000 });
      await panel.click('#tab-site');
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('10-f08-deep-audit', async ({ waitUntil }) => {
        await waitUntil(2.0);
        await moveTo(panel, '#site-limit-select', { steps: 16 });
        await panel.selectOption('#site-limit-select', '10');
        await waitUntil(4.0);
        await panel.selectOption('#site-limit-select', 'all');
        await waitUntil(5.8);
        await moveAndClick(panel, '#btn-deep-audit');
        await waitUntil(11.0);
        await moveTo(panel, '#deep-audit-results', { steps: 16 });
        await waitUntil(13.5);
        await smoothScroll(panel, 440, 14, 50);
        await waitUntil(18.5);
        await smoothScroll(panel, 360, 12, 50);
        await waitUntil(21.5);
        await resetPanelTop(panel);
        await moveAndClick(panel, '#btn-copy-backlog');
        await waitUntil(24.0);
        await moveAndClick(panel, '#btn-copy-csv');
        await waitUntil(26.5);
        await moveAndClick(panel, '#btn-copy-json');
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 11: Feature 09 - Internal Link Gaps & Keyword Cannibalization
     * ------------------------------------------------------------------------ */
    if (shouldRun('11-f09-link-gaps')) {
      await page.goto(`${demoServer.origin}/post/angular-signals-guide-2026`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await panel.click('#btn-audit');
      await panel.waitForSelector('#checks-list details.check-card', { timeout: 10000 });
      await panel.click('#tab-site');
      await panel.click('#btn-deep-audit');
      await panel.waitForSelector('#internal-links-results .info-card, #internal-links-results .finding-box', {
        timeout: 15000
      });
      await resetPanelTop(panel);
      await sleep(400);

      await recordDual('11-f09-link-gaps', async ({ waitUntil }) => {
        await waitUntil(1.5);
        await panel.locator('#internal-links-results').scrollIntoViewIfNeeded();
        await waitUntil(3.8);
        await moveTo(panel, '#internal-links-results', { steps: 18 });
        await waitUntil(9.5);
        await smoothScroll(panel, 320, 14, 50);
        await waitUntil(15.5);
        await smoothScroll(panel, 260, 12, 50);
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 12: Feature 10 - Dual History & Clean Re-Audit
     * ------------------------------------------------------------------------ */
    if (shouldRun('12-f10-history')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      // Clear history cleanly so Run #1 -> Run #2 delta is crystal clear
      await panel.evaluate(async () => {
        if (globalThis.chrome?.storage?.local) {
          await chrome.storage.local.remove('auditHistory');
        }
      });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await panel.click('#btn-audit');
      await panel.waitForSelector('#checks-list details.check-card', { timeout: 10000 });
      await resetPanelTop(panel);
      await sleep(400);

      await recordDual('12-f10-history', async ({ waitUntil }) => {
        await waitUntil(1.8);
        await moveTo(panel, '#scorecard', { steps: 16 });
        await waitUntil(4.5);
        // Apply real editorial edits in-place on the SAME URL so History records Run #2 (+SEO / +Voice)!
        await page.evaluate(() => window.__switchToPolishedDraft && window.__switchToPolishedDraft());
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
        await waitUntil(7.2);
        await moveAndClick(panel, '#btn-audit');
        await waitUntil(10.5);
        await moveTo(panel, '#voice-score-delta', { steps: 16 });
        await waitUntil(13.5);
        await moveAndClick(panel, '#tab-history');
        await waitUntil(16.5);
        await moveTo(panel, '#history-list', { steps: 16 });
        await waitUntil(20.0);
        await moveAndClick(panel, '#btn-clear-reaudit');
        await waitUntil(23.0);
        await moveTo(panel, '#scorecard', { steps: 14 });
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 13: Feature 11 - Core Web Vitals & Technical UX Guardrails
     * ------------------------------------------------------------------------ */
    if (shouldRun('13-f11-cwv')) {
      await page.goto(`${demoServer.origin}/post/reactive-revolution?broken=1`, { waitUntil: 'networkidle' });
      await panel.reload({ waitUntil: 'networkidle' });
      await ensureDarkTheme(panel);
      await resetPanelTop(panel);
      await sleep(400);

      await recordDual('13-f11-cwv', async ({ waitUntil }) => {
        await waitUntil(1.6);
        // Click once inside webpage so browser records real INP responsiveness!
        await moveAndClick(page, 'article h1');
        await hideCursor(page);
        await waitUntil(4.5);
        await moveAndClick(panel, '#btn-audit');
        await waitUntil(7.5);
        await ensureCheckCardOpen(panel, '#checks-list', 'Core Web Vitals');
        await waitUntil(12.0);
        await smoothScroll(panel, 260, 10, 45);
        await waitUntil(14.5);
        await ensureCheckCardOpen(panel, '#checks-list', 'Canonical');
        await waitUntil(18.0);
        await ensureCheckCardOpen(panel, '#checks-list', 'Image Alt');
        await waitUntil(20.0);
        const brokenSpot = panel
          .locator('#checks-list details.check-card')
          .filter({ hasText: 'Image Alt' })
          .locator('button')
          .filter({ hasText: 'Spotlight' })
          .last();
        await moveAndClick(panel, brokenSpot);
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 14A: Feature 12A - Copy MD, Dark/Light Themes & 2026 Docs Tab
     * Exact Whisper voice cues (+0.33s lead-in):
     *   5.8s "Click Copy MD" | 10.6s "Dark and High-Contrast Light" | 14.0s "open the 2026 Docs tab"
     * ------------------------------------------------------------------------ */
    if (shouldRun('14a-f12-themes-docs')) {
      await page.goto(`${demoServer.origin}/post/chain-angular-resources`, { waitUntil: 'networkidle' });
      await panel.emulateMedia({ colorScheme: 'dark' });
      await panel.reload({ waitUntil: 'networkidle' });
      // Ensure Side Panel settings.theme is genuinely saved as 'dark' so 1 click -> 'light' and 1 click -> 'auto' (dark)!
      for (let tries = 0; tries < 4; tries++) {
        const label = (await panel.locator('#btn-theme').textContent()) || '';
        if (/Dark/i.test(label)) break;
        await panel.click('#btn-theme');
        await sleep(120);
      }
      await panel.click('#btn-audit');
      await panel.waitForSelector('#checks-list details.check-card', { timeout: 10000 });
      await resetPanelTop(panel);
      await sleep(300);

      await recordDual('14a-f12-themes-docs', async ({ waitUntil }) => {
        await waitUntil(1.4);
        await moveTo(panel, '#scorecard', { steps: 16 });
        await waitUntil(4.8);
        await moveTo(panel, '#btn-export', { steps: 14 });
        await waitUntil(5.6);
        await moveAndClick(panel, '#btn-export');
        await waitUntil(9.3);
        await moveTo(panel, '#btn-theme', { steps: 14 });
        await waitUntil(10.6);
        // Single crisp click: Dark -> High-Contrast Light right as Ali says "High-Contrast Light themes"
        await moveAndClick(panel, '#btn-theme');
        await waitUntil(13.2);
        // Single crisp click: Light -> Auto (Neon-Noir Dark) right before opening 2026 Docs tab
        await moveAndClick(panel, '#btn-theme');
        await waitUntil(13.9);
        await moveAndClick(panel, '#tab-docs');
        await waitUntil(15.4);
        await smoothScroll(panel, 300, 12, 45);
        await waitUntil(17.5);
        await smoothScroll(panel, 280, 12, 45);
        await waitUntil(19.2);
        await moveTo(panel, '#btn-open-guide', { steps: 14 });
      });
    }

    /* ------------------------------------------------------------------------
     * CHAPTER 14B: Feature 12B - Interactive Guide (Visual Tour, Mindmap, Pipeline & Agent Spec)
     * Exact Whisper voice cues (+0.33s lead-in):
     *   0.4s "click Guide... 3 playbooks" | 7.4s "Start in the Visual Tour" | 9.6s "dual rings & highlights"
     *   12.9s "SEO Mindmap" | 16.0s "every rule and official quote" | 19.1s "Mermaid Execution Pipeline"
     *   23.5s "switch to Agent Spec" | 25.8s "Markdown or JSON"
     * ------------------------------------------------------------------------ */
    if (shouldRun('14b-f12-interactive-guide')) {
      const docsPage = await context.newPage();
      await docsPage.setViewportSize({ width: 1360, height: 648 });
      await docsPage.emulateMedia({ colorScheme: 'dark' });
      await docsPage.addInitScript(() => {
        document.documentElement.dataset.theme = 'dark';
      });
      await docsPage.addInitScript(CURSOR_OVERLAY_SCRIPT);
      await docsPage.goto(`chrome-extension://${extId}/docs/features.html`, { waitUntil: 'networkidle' });
      await sleep(500);

      await recordSingle(
        docsPage,
        '14b-f12-interactive-guide',
        CHAPTER_DURATIONS_SEC['14b-f12-interactive-guide'],
        async ({ waitUntil }) => {
          // 0s..7s: Show the 3 offline playbook links & hero of Visual Tour (Neon-Noir Dark!)
          await waitUntil(1.8);
          await docsPage.mouse.move(460, 42, { steps: 18 });
          await waitUntil(4.2);
          await docsPage.mouse.move(740, 220, { steps: 18 });

          // 7.4s..12.6s: Visual Tour Stage 01 (Dual Rings) -> Stage 02 (Highlights side by side)
          await waitUntil(7.3);
          const stage0 = docsPage.locator('button.stage-pill[data-stage="0"]').first();
          if ((await stage0.count()) > 0) {
            await moveAndClick(docsPage, stage0);
          }
          await waitUntil(9.5);
          const stage1 = docsPage.locator('button.stage-pill[data-stage="1"]').first();
          if ((await stage1.count()) > 0) {
            await moveAndClick(docsPage, stage1);
          }
          await waitUntil(11.0);
          await docsPage.mouse.move(860, 380, { steps: 16 });

          // 12.8s..18.8s: Jump to SEO Mindmap (docs/guide.html) -> Zoom in -> Click rule -> Scroll to Google Quote
          await waitUntil(12.8);
          await docsPage.goto(`chrome-extension://${extId}/docs/guide.html`, { waitUntil: 'networkidle' });
          await waitUntil(14.3);
          await moveAndClick(docsPage, '#btn-zoom-in');
          await waitUntil(15.6);
          const mapNode = docsPage.locator('#board-nodes button, #board-nodes .mind-node').nth(2);
          if ((await mapNode.count()) > 0) {
            await moveAndClick(docsPage, mapNode);
          }
          await waitUntil(16.9);
          await moveTo(docsPage, '#inspector-drawer', { steps: 12 });
          await docsPage.evaluate(() => {
            const el = document.getElementById('inspector-drawer');
            if (el) el.scrollTo({ top: 320, behavior: 'smooth' });
          });

          // 19.0s..23.3s: Step through Mermaid Execution Pipeline (docs/pipeline.html) -> Next -> Flowchart
          await waitUntil(19.0);
          await docsPage.goto(`chrome-extension://${extId}/docs/pipeline.html`, { waitUntil: 'networkidle' });
          await waitUntil(20.2);
          await moveAndClick(docsPage, '#btn-next');
          await waitUntil(21.6);
          await moveAndClick(docsPage, '#tab-flowchart');

          // 23.5s..31.5s: Switch to Agent Spec (docs/features.html) -> Copy Markdown & JSON
          await waitUntil(23.4);
          await docsPage.goto(`chrome-extension://${extId}/docs/features.html`, { waitUntil: 'networkidle' });
          await waitUntil(24.1);
          await moveAndClick(docsPage, '#btn-mode-agent');
          await waitUntil(26.0);
          await moveAndClick(docsPage, '#btn-copy-agent-md');
          await waitUntil(27.8);
          await moveAndClick(docsPage, '#btn-copy-agent-json');
          await waitUntil(29.2);
          await smoothScroll(docsPage, 240, 10, 45);
        }
      );
      await docsPage.close();
    }

    console.log('\nAll requested live recordings completed!');
  } finally {
    if (context) await context.close().catch(() => {});
    await demoServer.close().catch(() => {});
    await fs.rm(extDir, { recursive: true, force: true }).catch(() => {});
    await fs.rm(profileDir, { recursive: true, force: true }).catch(() => {});
    await fs.rm(framesRoot, { recursive: true, force: true }).catch(() => {});
  }
}

await main();
