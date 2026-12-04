#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV_PATH = path.join(ROOT, ".env");
const OUT_DIR = path.join(ROOT, "public", "voice");
const MANIFEST_PATH = path.join(ROOT, "src", "voiceManifest.ts");
const FPS = 30;
const TRANSITION_FRAMES = 15;

function loadDotEnv(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    vars[k] = v;
  }
  return vars;
}

const fileEnv = loadDotEnv(ENV_PATH);
const API_KEY = process.env.ELEVENLABS_API_KEY || fileEnv.ELEVENLABS_API_KEY || "";
let VOICE_ID = process.env.ELEVENLABS_VOICE_ID || fileEnv.ELEVENLABS_VOICE_ID || "";
const MODEL_ID = process.env.ELEVENLABS_MODEL_ID || fileEnv.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";
const LIST_ONLY = process.argv.includes("--list-voices");
const FORCE_REGEN = process.argv.includes("--force");

export const VOICE_SCRIPTS = [
  {
    id: "01-intro",
    label: "Intro: The Slop Gap",
    text: "Passing technical SEO tags can still hide lifeless AI slop. You can score 96 on metadata and schema, yet drop to 54 on human voice. Meet SEO Quality and Anti-Slop Auditor, a local-first Chrome Side Panel extension that checks 16 Search SEO rules alongside 6 human voice craft rules, with zero tracking.",
  },
  {
    id: "02-install",
    label: "Quick Start (3 Steps)",
    text: "Getting started takes ten seconds. Step one: install the extension in Chrome and pin the neon lens icon to your toolbar. Step two: open any blog post, docs page, or localhost preview, and click the icon. Step three: hit Audit. Everything runs locally in under five milliseconds with least-privilege activeTab permissions.",
  },
  {
    id: "03-f01-scorecards",
    label: "01 / 12 · Dual Scorecards",
    text: "Feature one is Dual Scorecards. Open any webpage and click Audit in the top bar. You immediately see two rings side by side: Search SEO across 16 rules, and Human Voice across 6 craft rules, plus four Pillar bars. Switch to Issues or Voice to inspect exact measured values against official thresholds.",
  },
  {
    id: "04-f02-voice",
    label: "02 / 12 · 6-Rule Human Voice",
    text: "Feature two is the six-rule Human Voice and Anti-Slop detector. Click the Voice tab to check for AI clichés, Roman-numeral textbook outlines, vendor hype, flat rhythm, and weak specificity. Check the auto-detected Voice Mode badge, or open Settings to switch between Builder, Neutral Editorial, and Reference profiles. Non-English pages pause English heuristics automatically.",
  },
  {
    id: "05-f03-workbench",
    label: "03 / 12 · Authoring Workbench",
    text: "Feature three is the live Authoring Workbench. Switch to the Workbench tab and your title, H1, meta description, and prose prefill automatically. Edit any field to watch the 600-pixel desktop SERP meter and live SEO and Voice deltas update in under five milliseconds. Below that, copy auto-measured image tags and safe BlogPosting JSON-LD in one click.",
  },
  {
    id: "06-f04-spotlight",
    label: "04 / 12 · Spotlight & Highlighter",
    text: "Feature four is Single-Element Spotlight and batch highlighting. Expand any SEO or Voice check card to view its verified findings, then click Spotlight on any row. The live browser tab smoothly scrolls to that exact heading, paragraph, link, or image with a floating diagnostic badge. Responsive fill images and scroll-reveal animations are ignored automatically.",
  },
  {
    id: "07-f05-socratic",
    label: "05 / 12 · Fluff-Cut & [YOUR_TAKE]",
    text: "Feature five is Fluff-Cut and Socratic YOUR_TAKE prompts. Open the Voice tab to see exact brochure and outline phrases marked for removal. Click Copy YOUR_TAKE Prompt to strip hollow intro fluff and drop in two sharp reflection questions. Answer them in your own words to add real engineering judgment without letting an LLM invent fake war stories.",
  },
  {
    id: "08-f06-ai-critic",
    label: "06 / 12 · Quote-Verified AI Critic",
    text: "Feature six is the optional Quote-Verified AI Critic. Open Settings and pick Chrome Built-in AI for zero-key on-device Gemini Nano, or connect Gemini, OpenAI, DeepSeek, Z.ai, Claude, or Opper with optional session-only key storage. Click AI Review to see the live progress card and timer, cancel anytime, and know every flagged quote is verified verbatim against your page.",
  },
  {
    id: "09-f07-site-scanner",
    label: "07 / 12 · Site Feed & Sitemap Scanner",
    text: "Feature seven is the migration-aware Site Feed and Sitemap Scanner. Open any page on your domain, switch to Site and Links, and click Scan Feed. It auto-discovers alternate RSS links, WordPress feeds, robots.txt sitemaps, and multi-child sitemap indexes under a strict same-origin guard, while recognizing one-time CMS batch imports without false spam alerts.",
  },
  {
    id: "10-f08-deep-audit",
    label: "08 / 12 · Deep Audit & Exports",
    text: "Feature eight is Multi-Post Deep Audit and backlog exports. Inside Site and Links, choose 10, 25, or All posts, then click Deep Audit. A bounded five-worker pool runs the exact static HTML parity engine across your site and ranks every URL weakest-first across SEO and Voice. Export the fix list as Markdown, formula-safe CSV, or JSON.",
  },
  {
    id: "11-f09-link-gaps",
    label: "09 / 12 · Link Gaps & Cannibalization",
    text: "Feature nine is Internal Link Gaps and Cannibalization detection. Right below your Deep Audit table, the extension surfaces related posts that share zero cross-links with your current article. It also flags title pairs with 45 percent or higher overlap so you can differentiate scopes or merge competing posts before they split search traffic.",
  },
  {
    id: "12-f10-history",
    label: "10 / 12 · Dual History & Re-Audit",
    text: "Feature ten is Dual Score History and clean re-audits. Every audit saves up to ten local snapshots per URL inside Chrome storage. After editing a draft, click Re-audit to see separate plus-SEO and plus-Voice delta pills right under the rings. Use Clear and Re-audit anytime to wipe older runs for that URL and start fresh.",
  },
  {
    id: "13-f11-cwv",
    label: "11 / 12 · Core Web Vitals & UX",
    text: "Feature eleven covers Core Web Vitals and Technical UX guardrails. Load your page, click once if you want to measure INP responsiveness, and expand the Core Web Vitals card to inspect buffered LCP, INP, CLS, and TTFB timings. The engine also checks HTTP X-Robots-Tag headers, mobile viewport settings, broken images, and mixed-content assets.",
  },
  {
    id: "14-f12-docs-tour",
    label: "12 / 12 · Visual Tour, Mindmap & 2026 Docs",
    text: "Feature twelve brings together Markdown export, themes, and 26 verified Google Search Central docs. Click Copy MD to export a full dual-score report, or switch between Auto, Dark, and High-Contrast Light themes. Click Guide or any Mindmap link to explore the Visual Tour, pan-and-zoom SEO Mindmap, Step-by-Step Pipeline, or copy the full Agent Spec.",
  },
  {
    id: "15-outro",
    label: "Summary & Get Started",
    text: "Sixteen Search SEO checks, six Human Voice craft rules, local Chrome Built-in AI plus six cloud APIs, and 50 passing automated tests, all open source under MIT with zero telemetry. Install SEO Quality and Anti-Slop Auditor, built by AliDevHub, and publish work that actually sounds human.",
  },
];

function probeDuration(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf8" },
  ).trim();
  return Number.parseFloat(out);
}

async function fetchVoices() {
  const res = await fetch("https://api.elevenlabs.io/v1/voices", {
    headers: { "xi-api-key": API_KEY },
  });
  if (!res.ok) {
    throw new Error(`ElevenLabs /v1/voices HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const data = await res.json();
  return data.voices || [];
}

async function synthesizeClip(voiceId, text, outPath) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": API_KEY,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: MODEL_ID,
      voice_settings: {
        stability: 0.48,
        similarity_boost: 0.78,
        style: 0.15,
        use_speaker_boost: true,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`ElevenLabs TTS HTTP ${res.status}: ${(await res.text()).slice(0, 240)}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
}

async function main() {
  if (!API_KEY || API_KEY === "your_elevenlabs_api_key_here") {
    console.error("Missing ELEVENLABS_API_KEY. Add it to promo-video/.env first.");
    process.exit(1);
  }

  if (LIST_ONLY || !VOICE_ID) {
    const voices = await fetchVoices();
    const personal = voices.filter((v) => v.category && v.category !== "premade");
    console.log("Personal / Cloned Voices in your ElevenLabs account:");
    for (const v of personal) {
      console.log(`  - ${v.name}  [category: ${v.category}]  id=${v.voice_id}`);
    }
    if (LIST_ONLY) return;
    if (personal.length === 1) {
      VOICE_ID = personal[0].voice_id;
      console.log(`\nAuto-selected your personal voice: ${personal[0].name} (${VOICE_ID})`);
    } else if (personal.length > 1) {
      console.error("\nMultiple personal voices found. Set ELEVENLABS_VOICE_ID in promo-video/.env and re-run.");
      process.exit(1);
    } else {
      console.error("\nNo personal/cloned voice found. Set ELEVENLABS_VOICE_ID in promo-video/.env.");
      process.exit(1);
    }
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const entries = [];
  let cursor = 0;

  for (let idx = 0; idx < VOICE_SCRIPTS.length; idx++) {
    const ch = VOICE_SCRIPTS[idx];
    const outPath = path.join(OUT_DIR, `${ch.id}.mp3`);
    if (FORCE_REGEN || !fs.existsSync(outPath) || fs.statSync(outPath).size < 2000) {
      await synthesizeClip(VOICE_ID, ch.text, outPath);
    }
    const audioSec = probeDuration(outPath);
    const audioFrames = Math.ceil(audioSec * FPS);
    const padAfter = idx === VOICE_SCRIPTS.length - 1 ? 1.8 : 1.45;
    const sceneFrames = Math.ceil((0.35 + audioSec + padAfter) * FPS);
    console.log(`✓ ${ch.id}.mp3 (${audioSec.toFixed(2)}s -> scene ${sceneFrames}f)`);

    entries.push({
      id: ch.id,
      label: ch.label,
      audioFile: `voice/${ch.id}.mp3`,
      audioStartOffsetFrames: 10,
      audioDurationFrames: audioFrames,
      audioDurationSec: Number(audioSec.toFixed(3)),
      sceneDurationFrames: sceneFrames,
      startFrame: cursor,
    });
    cursor += sceneFrames - (idx < VOICE_SCRIPTS.length - 1 ? TRANSITION_FRAMES : 0);
  }

  const totalFrames = cursor;
  const totalSec = totalFrames / FPS;
  console.log(`\nTOTAL VIDEO DURATION: ${totalFrames} frames = ${totalSec.toFixed(2)}s (${Math.floor(totalSec / 60)}m ${String(Math.floor(totalSec % 60)).padStart(2, "0")}s)`);

  const ts = [
    "// Auto-generated from ElevenLabs voiceover audio durations (exact frame-locked sync)",
    "export type VoiceChapterTiming = {",
    "  readonly id: string;",
    "  readonly label: string;",
    "  readonly audioFile: string;",
    "  readonly audioStartOffsetFrames: number;",
    "  readonly audioDurationFrames: number;",
    "  readonly audioDurationSec: number;",
    "  readonly sceneDurationFrames: number;",
    "  readonly startFrame: number;",
    "};",
    "",
    `export const VOICE_TOTAL_FRAMES = ${totalFrames};`,
    "",
    `export const VOICE_CHAPTERS: readonly VoiceChapterTiming[] = ${JSON.stringify(entries, null, 2)} as const;`,
    "",
  ].join("\n");

  fs.writeFileSync(MANIFEST_PATH, ts, "utf8");
  console.log(`Wrote ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
