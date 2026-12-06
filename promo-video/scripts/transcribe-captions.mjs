import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROMO_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PROMO_ROOT, '..');
const MODEL_PATH = path.join(os.homedir(), '.cache', 'whisper', 'ggml-base.en.bin');
const FPS = 30;

// Ground-truth scripts used to generate the 16 AliG ElevenLabs clips.
// Whisper extracts exact acoustic millisecond timings from each MP3; we then align
// ground-truth punctuation & technical spelling onto those real acoustic timings.
const CHAPTER_SCRIPTS = {
  '01-intro':
    'Passing technical SEO tags can still hide lifeless AI slop. You can score 96 on metadata and schema, yet drop to 54 on human voice. Meet SEO Quality and Anti-Slop Auditor, a local-first Chrome Side Panel extension that checks 16 Search SEO rules alongside 6 human voice craft rules, with zero tracking.',
  '02-install':
    'Getting started takes ten seconds. Step one: install the extension in Chrome and pin the neon lens icon to your toolbar. Step two: open any blog post, docs page, or localhost preview, and click the icon. Step three: hit Audit. Everything runs locally in under five milliseconds with least-privilege activeTab permissions.',
  '03-f01-scorecards':
    'Feature one is Dual Scorecards. Open any webpage and click Audit in the top bar. You immediately see two rings side by side: Search SEO across 16 rules, and Human Voice across 6 craft rules, plus four Pillar bars. Switch to the Issues or Voice tabs to inspect exact measured values against official thresholds.',
  '04-f02-voice':
    'Feature two is the six-rule Human Voice and Anti-Slop detector. Click the Voice tab to check for AI clichés, Roman-numeral textbook outlines, vendor hype, flat rhythm, and weak specificity. Check the auto-detected Voice Mode badge at the top, or open Settings to switch between Builder, Neutral Editorial, and Reference profiles. Non-English pages pause English heuristics automatically.',
  '05-f03-workbench':
    'Feature three is the live Authoring Workbench. Switch to the Workbench tab and your title, H1, meta description, and prose prefill automatically. Edit any field to watch the desktop 600-pixel SERP meter and live SEO and Voice deltas update in under five milliseconds. Below that, copy auto-measured image dimension tags and safe BlogPosting JSON-LD in one click.',
  '06-f04-spotlight':
    'Feature four is Single-Element Spotlight and batch highlighting. Expand any SEO or Voice check card to view its verified findings, then click Spotlight on any row. The active browser tab smoothly scrolls to that exact heading, paragraph, link, or image with a floating diagnostic badge. Responsive fill images and scroll-reveal animations are filtered out automatically.',
  '07-f05-socratic':
    'Feature five is Fluff-Cut and Socratic [YOUR_TAKE] prompts. Open the Voice tab to see exact brochure and outline phrases marked for removal. Click Copy [YOUR_TAKE] Prompt to strip hollow intro fluff and drop in two sharp reflection questions. Answer them in your own words to add real engineering judgment without letting an LLM invent fake war stories.',
  '08-f06-ai-critic':
    'Feature six is the optional Quote-Verified AI Critic. Open Settings and pick Chrome Built-in AI for zero-key on-device Gemini Nano, or connect Gemini, OpenAI, DeepSeek, Z.ai, Claude, or Opper with optional session-only key storage. Click AI Review in the toolbar to watch the live progress card and timer, cancel anytime, and know every quoted slop flag is verified verbatim against your page.',
  '09-f07-site-scanner':
    'Feature seven is the migration-aware Site Feed and Sitemap Scanner. Open any page on your domain, switch to Site and Links, and click Scan Feed. It auto-discovers alternate RSS links, WordPress feeds, robots.txt sitemaps, and multi-child sitemap indexes under a strict same-origin guard, while recognizing one-time CMS batch imports without false spam alerts.',
  '10-f08-deep-audit':
    'Feature eight is Multi-Post Deep Audit and backlog exports. Inside Site and Links, choose 10, 25, or All posts, then click Deep Audit. A bounded five-worker pool runs the exact static HTML parity engine across your site and ranks every URL weakest-first across SEO and Voice. Export the prioritized fix list as Markdown, formula-safe CSV, or JSON.',
  '11-f09-link-gaps':
    'Feature nine is Internal Link Gaps and Cannibalization detection. Right below your Deep Audit table, the extension surfaces topically related posts that share zero cross-links with your current article. It also flags title pairs with 45 percent or higher overlap so you can differentiate scopes or merge competing posts before they split search traffic.',
  '12-f10-history':
    'Feature ten is Dual Score History and clean re-audits. Every audit saves up to ten local snapshots per URL inside Chrome storage. After editing a draft, click Re-audit to see separate plus-SEO and plus-Voice delta pills right under the rings. Use Clear and Re-audit anytime to wipe older runs for that URL and capture a fresh baseline.',
  '13-f11-cwv':
    'Feature eleven covers Core Web Vitals and Technical UX guardrails. Load your page, click once if you want to measure INP responsiveness, and expand the Core Web Vitals card to check buffered LCP, INP, CLS, and TTFB timings. The engine also inspects HTTP X-Robots-Tag headers, mobile viewport settings, broken images, and mixed-content assets.',
  '14a-f12-themes-docs':
    'Feature twelve starts with Markdown export, themes, and verified 2026 Search docs. Click Copy MD in the toolbar to export a full dual-score report, toggle smoothly between Dark and High-Contrast Light themes, or open the 2026 Docs tab to inspect verbatim Google Search Central citations.',
  '14b-f12-interactive-guide':
    'Then click Guide to explore three interactive offline playbooks bundled inside the extension. Start in the Visual Tour to test dual rings and highlights side by side. Jump into the pan-and-zoom SEO Mindmap to inspect every rule and official quote. Step through the Mermaid Execution Pipeline to trace the local data flow, or switch to Agent Spec to copy the entire handbook in Markdown or JSON for AI coding agents.',
  '15-outro':
    'Sixteen Search SEO checks, six Human Voice craft rules, local Chrome Built-in AI plus six cloud APIs, and 50 passing automated tests, all open source under MIT with zero telemetry. Install SEO Quality and Anti-Slop Auditor, built by AliDevHub, and publish work that actually sounds human.'
};

function loadVoiceManifest() {
  const raw = execFileSync(
    'node',
    [
      '--input-type=module',
      '-e',
      `import fs from 'node:fs'; const txt = fs.readFileSync('${path.join(PROMO_ROOT, 'src', 'voiceManifest.ts')}', 'utf8'); const m = txt.match(/VOICE_CHAPTERS[^=]*=\\s*(\\[[\\s\\S]*?\\])\\s*as const/); console.log(m[1]);`
    ],
    { encoding: 'utf8' }
  );
  return JSON.parse(raw);
}

function parseWhisperTokenWords(jsonData, maxMs) {
  const words = [];
  for (const seg of jsonData.transcription || []) {
    for (const tok of seg.tokens || []) {
      const text = String(tok.text || '');
      if (!text || text.startsWith('[_') || tok.id >= 50257) continue;

      const fromMs = Math.max(0, Math.round(tok.offsets?.from ?? 0));
      const toMs = Math.min(maxMs, Math.max(fromMs + 20, Math.round(tok.offsets?.to ?? fromMs + 80)));

      // BPE subword continuation (no leading space) merges into the previous word
      if (words.length > 0 && !text.startsWith(' ')) {
        const prev = words.at(-1);
        prev.text += text;
        prev.endMs = Math.max(prev.endMs, toMs);
        continue;
      }

      const trimmed = text.trim();
      if (!trimmed) continue;
      words.push({ text: trimmed, startMs: fromMs, endMs: toMs });
    }
  }
  return words;
}

function normToken(s) {
  const map = {
    zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
    six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
    sixteen: '16', twenty: '20', forty: '40', fifty: '50'
  };
  const clean = String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return map[clean] || clean;
}

function wordSim(a, b) {
  const na = normToken(a);
  const nb = normToken(b);
  if (!na || !nb) return -1;
  if (na === nb) return 4;
  if (na.startsWith(nb) || nb.startsWith(na)) return 2.5;
  // Cheap prefix/overlap check for hyphenated or technical words
  const minLen = Math.min(na.length, nb.length);
  let common = 0;
  for (let i = 0; i < minLen; i++) {
    if (na[i] === nb[i]) common++;
    else break;
  }
  return common >= 3 ? 1.5 : -2;
}

/**
 * Aligns exact ground-truth script words onto Whisper's real millisecond acoustic timeline
 * using Needleman-Wunsch sequence alignment, then smoothly interpolates any multi-word spans
 * (like hyphenated terms Whisper split or merged) inside their exact bounding timestamps.
 */
function alignScriptToWhisper(scriptText, whisperWords, maxMs) {
  const truth = scriptText.trim().split(/\s+/).filter(Boolean);
  const m = truth.length;
  const n = whisperWords.length;

  if (n === 0) {
    const step = maxMs / Math.max(1, m);
    return truth.map((word, i) => ({
      text: i === 0 ? word : ` ${word}`,
      startMs: Math.round(i * step),
      endMs: Math.round((i + 1) * step),
      timestampMs: Math.round((i + 0.5) * step),
      confidence: null
    }));
  }

  // DP matrix
  const dp = Array.from({ length: m + 1 }, () => new Float32Array(n + 1));
  const bt = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1)); // 1=diag, 2=up(truth skip), 3=left(whisper skip)
  const GAP = -1.5;

  for (let i = 1; i <= m; i++) {
    dp[i][0] = i * GAP;
    bt[i][0] = 2;
  }
  for (let j = 1; j <= n; j++) {
    dp[0][j] = j * GAP;
    bt[0][j] = 3;
  }

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const diag = dp[i - 1][j - 1] + wordSim(truth[i - 1], whisperWords[j - 1].text);
      const up = dp[i - 1][j] + GAP;
      const left = dp[i][j - 1] + GAP;
      if (diag >= up && diag >= left) {
        dp[i][j] = diag;
        bt[i][j] = 1;
      } else if (up >= left) {
        dp[i][j] = up;
        bt[i][j] = 2;
      } else {
        dp[i][j] = left;
        bt[i][j] = 3;
      }
    }
  }

  // Backtrack: map each ground-truth word index -> matched whisper anchor (if any)
  const anchors = new Array(m).fill(null);
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    const dir = bt[i][j];
    if (i > 0 && j > 0 && dir === 1) {
      if (wordSim(truth[i - 1], whisperWords[j - 1].text) > 0) {
        anchors[i - 1] = { startMs: whisperWords[j - 1].startMs, endMs: whisperWords[j - 1].endMs };
      }
      i--;
      j--;
    } else if (i > 0 && (j === 0 || dir === 2)) {
      i--;
    } else {
      j--;
    }
  }

  // Fill any unanchored truth words smoothly by interpolating proportionally by character length
  // between the previous and next real Whisper acoustic anchors.
  const out = new Array(m);
  let cursor = 0;
  while (cursor < m) {
    if (anchors[cursor]) {
      out[cursor] = { ...anchors[cursor] };
      cursor++;
      continue;
    }
    let endRun = cursor;
    while (endRun < m && !anchors[endRun]) endRun++;

    const prevEnd = cursor > 0 && out[cursor - 1] ? out[cursor - 1].endMs : whisperWords[0].startMs;
    const nextStart = endRun < m && anchors[endRun] ? anchors[endRun].startMs : whisperWords[n - 1].endMs;
    const spanMs = Math.max(40 * (endRun - cursor), nextStart - prevEnd);

    const weights = [];
    let totalW = 0;
    for (let k = cursor; k < endRun; k++) {
      const w = Math.max(2, truth[k].replace(/[^a-zA-Z0-9]/g, '').length);
      weights.push(w);
      totalW += w;
    }
    let acc = prevEnd;
    for (let k = cursor; k < endRun; k++) {
      const slice = (spanMs * weights[k - cursor]) / totalW;
      out[k] = {
        startMs: Math.round(acc),
        endMs: Math.round(Math.min(maxMs, acc + slice))
      };
      acc += slice;
    }
    cursor = endRun;
  }

  // Guarantee strictly monotonic non-overlapping timing & valid Remotion Caption shape
  return truth.map((word, idx) => {
    const startMs = Math.max(idx > 0 ? out[idx - 1].startMs + 10 : 0, Math.min(maxMs - 30, out[idx].startMs));
    const endMs = Math.max(startMs + 30, Math.min(maxMs, out[idx].endMs));
    return {
      text: idx === 0 ? word : ` ${word}`,
      startMs,
      endMs,
      timestampMs: Math.round((startMs + endMs) / 2),
      confidence: null
    };
  });
}

function groupWordsIntoSentences(words) {
  const sentences = [];
  let buf = [];

  for (const w of words) {
    buf.push(w);
    const trimmed = w.text.trim();
    const endsSentence = /[.!?]$/.test(trimmed);
    if (endsSentence || buf.length >= 24) {
      sentences.push({
        startMs: buf[0].startMs,
        endMs: buf.at(-1).endMs,
        text: buf.map((x) => x.text).join('').trim()
      });
      buf = [];
    }
  }
  if (buf.length > 0) {
    sentences.push({
      startMs: buf[0].startMs,
      endMs: buf.at(-1).endMs,
      text: buf.map((x) => x.text).join('').trim()
    });
  }
  return sentences;
}

function formatVttTime(totalMs) {
  const ms = Math.max(0, Math.round(totalMs));
  const hours = Math.floor(ms / 3_600_000);
  const mins = Math.floor((ms % 3_600_000) / 60_000);
  const secs = Math.floor((ms % 60_000) / 1000);
  const rem = ms % 1000;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(rem).padStart(3, '0')}`;
}

function formatClock(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

async function main() {
  const chapters = loadVoiceManifest();
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'seo-whisper-'));
  const captionsByChapter = {};
  const transcriptChapters = [];
  const vttCues = ['WEBVTT', ''];

  try {
    for (const ch of chapters) {
      const mp3Path = path.join(PROMO_ROOT, 'public', ch.audioFile);
      const outPrefix = path.join(tmpDir, ch.id);
      const maxMs = Math.round(ch.audioDurationSec * 1000);

      execFileSync(
        'whisper-cli',
        ['-m', MODEL_PATH, '-f', mp3Path, '-l', 'en', '-ojf', '-of', outPrefix],
        { stdio: ['ignore', 'pipe', 'pipe'] }
      );

      const jsonRaw = JSON.parse(await fs.readFile(`${outPrefix}.json`, 'utf8'));
      const whisperWords = parseWhisperTokenWords(jsonRaw, maxMs);
      const aligned = alignScriptToWhisper(CHAPTER_SCRIPTS[ch.id], whisperWords, maxMs);
      captionsByChapter[ch.id] = aligned;

      const chapterAudioOffsetMs = Math.round(((ch.startFrame + ch.audioStartOffsetFrames) / FPS) * 1000);
      const sentences = groupWordsIntoSentences(aligned);

      const timedLines = sentences.map((s) => {
        const absStartMs = chapterAudioOffsetMs + s.startMs;
        const absEndMs = chapterAudioOffsetMs + s.endMs;
        vttCues.push(`${formatVttTime(absStartMs)} --> ${formatVttTime(absEndMs)}`);
        vttCues.push(s.text);
        vttCues.push('');
        return {
          startSec: Number((absStartMs / 1000).toFixed(2)),
          endSec: Number((absEndMs / 1000).toFixed(2)),
          timeLabel: formatClock(absStartMs / 1000),
          text: s.text
        };
      });

      transcriptChapters.push({
        id: ch.id,
        label: ch.label,
        startSec: Number((ch.startFrame / FPS).toFixed(2)),
        timeLabel: formatClock(ch.startFrame / FPS),
        lines: timedLines
      });

      console.log(
        `Aligned ${ch.id.padEnd(20)} whisper=${String(whisperWords.length).padStart(2)}w -> truth=${String(aligned.length).padStart(2)}w (${sentences.length} lines, 0.0s..${(aligned.at(-1).endMs / 1000).toFixed(1)}s)`
      );
    }

    // 1) Write Remotion source-relative @remotion/captions data
    const remotionOutPath = path.join(PROMO_ROOT, 'src', 'captionsData.ts');
    const remotionTs = [
      'import type { Caption } from "@remotion/captions";',
      '',
      '// Auto-generated via local whisper-cli acoustic token timing + ground-truth script alignment.',
      '// Timestamps are relative to the start of each chapter audio file (0ms .. audioDurationMs).',
      `export const CHAPTER_CAPTIONS: Record<string, readonly Caption[]> = ${JSON.stringify(captionsByChapter, null, 2)};`,
      ''
    ].join('\n');
    await fs.writeFile(remotionOutPath, remotionTs, 'utf8');

    // 2) Write Astro website WebVTT captions file
    const vttOutPath = path.join(REPO_ROOT, 'website', 'public', 'media', 'walkthrough-captions.vtt');
    await fs.writeFile(vttOutPath, vttCues.join('\n'), 'utf8');

    // 3) Write Astro website interactive transcript data
    const transcriptTsPath = path.join(REPO_ROOT, 'website', 'src', 'data', 'transcript.ts');
    const transcriptTs = [
      'export type TranscriptLine = {',
      '  readonly startSec: number;',
      '  readonly endSec: number;',
      '  readonly timeLabel: string;',
      '  readonly text: string;',
      '};',
      '',
      'export type TranscriptChapter = {',
      '  readonly id: string;',
      '  readonly label: string;',
      '  readonly startSec: number;',
      '  readonly timeLabel: string;',
      '  readonly lines: readonly TranscriptLine[];',
      '};',
      '',
      `export const TRANSCRIPT_CHAPTERS: readonly TranscriptChapter[] = ${JSON.stringify(transcriptChapters, null, 2)} as const;`,
      ''
    ].join('\n');
    await fs.writeFile(transcriptTsPath, transcriptTs, 'utf8');

    console.log(`\nDone! All ${chapters.length} chapters aligned cleanly.`);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

await main();
