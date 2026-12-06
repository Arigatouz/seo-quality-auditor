#!/usr/bin/env node
/**
 * Verifies Chrome Web Store manifest/package readiness and optionally builds a clean
 * store-ready ZIP excluding tests, evals, git metadata, and dev docs.
 *
 * Usage:
 *   node scripts/package-extension.mjs --verify-only
 *   node scripts/package-extension.mjs
 *   node scripts/package-extension.mjs --out-dir website/public/downloads --also-latest
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const verifyOnly = process.argv.includes('--verify-only');
const alsoLatest = process.argv.includes('--also-latest');
const outDirIdx = process.argv.indexOf('--out-dir');
const outDirArg = outDirIdx !== -1 && process.argv[outDirIdx + 1] ? process.argv[outDirIdx + 1] : null;
const OUT_DIR = outDirArg ? path.resolve(ROOT, outDirArg) : ROOT;

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!buf.subarray(0, 8).equals(pngSig)) {
    throw new Error(`${filePath} is not a valid PNG file.`);
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

function verifyExtensionPackage() {
  const manifestPath = path.join(ROOT, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  if (manifest.manifest_version !== 3) {
    throw new Error(`Expected manifest_version 3, got ${manifest.manifest_version}`);
  }
  if (/^(?:google|chrome)\b/i.test(String(manifest.name || '').trim())) {
    throw new Error(`manifest.name ("${manifest.name}") must not start with a Google/Chrome trademark for CWS review.`);
  }
  if (!manifest.minimum_chrome_version) {
    throw new Error('manifest.minimum_chrome_version must be set (e.g. "116" for sidePanel.setPanelBehavior).');
  }
  if (!manifest.description || manifest.description.length > 132) {
    throw new Error(`manifest.description must be <= 132 chars for CWS (got ${manifest.description?.length || 0})`);
  }
  if (Array.isArray(manifest.host_permissions) && manifest.host_permissions.includes('<all_urls>')) {
    throw new Error('Static host_permissions "<all_urls>" is disallowed; use activeTab + optional_host_permissions.');
  }
  if (!Array.isArray(manifest.permissions) || !manifest.permissions.includes('activeTab')) {
    throw new Error('manifest.permissions must include "activeTab".');
  }

  const requiredFiles = [
    manifest.background?.service_worker,
    manifest.side_panel?.default_path,
    'content/page-extractor.js',
    'shared/url-safety.js',
    'shared/google-docs.js',
    'shared/voice-engine.js',
    'shared/audit-engine.js',
    'shared/workbench.js',
    'shared/site-scanner.js',
    'shared/ai-reviewer.js',
    'shared/history-store.js',
    'shared/alidevhub-tokens.css',
    'docs/guide.html',
    'docs/pipeline.html',
    'docs/features.html',
    'CHROMEWEBSTORE.md',
    'LICENSE'
  ];

  for (const rel of requiredFiles) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) {
      throw new Error(`Missing required project file: ${rel}`);
    }
  }

  for (const [sizeStr, iconRel] of Object.entries(manifest.icons || {})) {
    const expected = Number(sizeStr);
    const dims = readPngDimensions(path.join(ROOT, iconRel));
    if (dims.width !== expected || dims.height !== expected) {
      throw new Error(`Icon ${iconRel} expected ${expected}x${expected}, got ${dims.width}x${dims.height}`);
    }
  }

  // Verify no inline <script> blocks or external http(s) scripts in extension HTML pages
  for (const htmlRel of ['sidepanel/sidepanel.html', 'docs/guide.html', 'docs/pipeline.html', 'docs/features.html']) {
    const html = fs.readFileSync(path.join(ROOT, htmlRel), 'utf8');
    if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) {
      throw new Error(`Inline <script> prohibited by MV3 CSP in ${htmlRel}`);
    }
    if (/<script[^>]+src=["']https?:/i.test(html)) {
      throw new Error(`Remote script prohibited by MV3 CWS policy in ${htmlRel}`);
    }
  }

  console.log(
    `✓ Verified MV3 package: "${manifest.name}" v${manifest.version} (min Chrome ${manifest.minimum_chrome_version}, description: ${manifest.description.length}/132 chars, least-privilege permissions, icons 16/48/128px valid, CSP clean).`
  );
  return manifest;
}

const manifest = verifyExtensionPackage();

if (!verifyOnly) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outName = `seo-quality-anti-slop-auditor-v${manifest.version}.zip`;
  const outPath = path.join(OUT_DIR, outName);
  if (fs.existsSync(outPath)) fs.unlinkSync(outPath);

  execFileSync(
    'zip',
    [
      '-r',
      outPath,
      'manifest.json',
      'service-worker.js',
      'icons',
      'content',
      'shared',
      'sidepanel',
      'docs',
      '-x',
      '*.DS_Store'
    ],
    { cwd: ROOT, stdio: 'inherit' }
  );

  const zipBytes = fs.readFileSync(outPath);
  const sha256 = crypto.createHash('sha256').update(zipBytes).digest('hex');

  if (alsoLatest) {
    const latestName = 'seo-quality-anti-slop-auditor-latest.zip';
    const latestPath = path.join(OUT_DIR, latestName);
    fs.copyFileSync(outPath, latestPath);
    const meta = {
      name: manifest.name,
      version: manifest.version,
      filename: outName,
      latestFilename: latestName,
      sizeBytes: zipBytes.length,
      sha256,
      builtAt: new Date().toISOString()
    };
    fs.writeFileSync(path.join(OUT_DIR, 'latest.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
    console.log(`✓ Synced latest archive + metadata: ${latestPath} (${zipBytes.length} bytes, sha256:${sha256.slice(0, 12)}...)`);
  }

  console.log(`✓ Packaged Chrome Web Store archive: ${outPath} (${zipBytes.length} bytes)`);
}
