import { auditPageSnapshot, buildEnhancementPrompt } from '../shared/audit-engine.js';
import { buildSocraticHumanizerPrompt } from '../shared/voice-engine.js';
import { GOOGLE_DOCS, TIMELINE_2026 } from '../shared/google-docs.js';
import {
  scanSiteOrigin,
  deepAuditPosts,
  analyzeInternalLinksAndCannibalization,
  buildSiteBacklogMarkdown,
  buildSiteBacklogCsv,
  buildSiteBacklogJson
} from '../shared/site-scanner.js';
import {
  reScoreDraft,
  buildImageFixSnippets,
  generateCleanHeadAndSchema
} from '../shared/workbench.js';
import {
  getProviderConfig,
  resolveProviderEndpoint,
  runSemanticReview,
  testProviderConnection
} from '../shared/ai-reviewer.js';
import { isSafeHttpUrl } from '../shared/url-safety.js';
import {
  loadSettings,
  saveSettings,
  recordAuditResult,
  getAllHistory,
  clearHistoryForUrl,
  clearAllHistory,
  normalizeUrlKey
} from '../shared/history-store.js';

const RING_CIRCUMFERENCE = 2 * Math.PI * 27; // r=27 -> ~169.65

const activeUrlEl = document.getElementById('active-url');
const btnAudit = document.getElementById('btn-audit');
const btnOpenGuide = document.getElementById('btn-open-guide');
const btnOpenPipeline = document.getElementById('btn-open-pipeline');
const btnOpenFeatures = document.getElementById('btn-open-features');
const btnOpenSettings = document.getElementById('btn-open-settings');
const btnTheme = document.getElementById('btn-theme');
const btnClearAudit = document.getElementById('btn-clear-audit');
const btnClearHighlights = document.getElementById('btn-clear-highlights');
const btnExport = document.getElementById('btn-export');
const btnCopyAllPrompt = document.getElementById('btn-copy-all-prompt');
const btnAiReview = document.getElementById('btn-ai-review');
const btnClearReaudit = document.getElementById('btn-clear-reaudit');
const caveatGuideLink = document.getElementById('caveat-guide-link');

const mainPanelsEl = document.getElementById('main-panels');
const statusBanner = document.getElementById('status-banner');
const permissionPromptCard = document.getElementById('permission-prompt-card');
const aiProgressCard = document.getElementById('ai-progress-card');
const aiProgressModelEl = document.getElementById('ai-progress-model');
const aiProgressTimerEl = document.getElementById('ai-progress-timer');
const aiProgressStageTextEl = document.getElementById('ai-progress-stage-text');
const aiProgressHintEl = document.getElementById('ai-progress-hint');
const aiProgressStepItems = Array.from(document.querySelectorAll('#ai-progress-steps li[data-ai-step]'));
const btnAiCancel = document.getElementById('btn-ai-cancel');
const emptyOnboardingEl = document.getElementById('empty-onboarding');
const btnOnboardingFeatures = document.getElementById('btn-onboarding-features');
const btnOnboardingGuide = document.getElementById('btn-onboarding-guide');
const scorecardEl = document.getElementById('scorecard');
const seoRingArc = document.getElementById('seo-ring-arc');
const voiceRingArc = document.getElementById('voice-ring-arc');
const scoreValueEl = document.getElementById('score-value');
const voiceScoreValueEl = document.getElementById('voice-score-value');
const scoreDeltaEl = document.getElementById('score-delta');
const voiceScoreDeltaEl = document.getElementById('voice-score-delta');
const riskBadgeEl = document.getElementById('risk-badge');
const voiceBadgeEl = document.getElementById('voice-badge');
const pageTypeBadgeEl = document.getElementById('page-type-badge');
const riskSummaryEl = document.getElementById('risk-summary');
const pillarsGridEl = document.getElementById('pillars-grid');
const quickMetricsEl = document.getElementById('quick-metrics');
const seoChecksCountEl = document.getElementById('seo-checks-count');
const issuesCountEl = document.getElementById('issues-count');
const voiceIssuesCountEl = document.getElementById('voice-issues-count');

const aiReviewCard = document.getElementById('ai-review-card');
const checksListEl = document.getElementById('checks-list');
const btnToggleAll = document.getElementById('btn-toggle-all');

const panelChecks = document.getElementById('panel-checks');
const panelVoice = document.getElementById('panel-voice');
const panelWorkbench = document.getElementById('panel-workbench');
const panelSite = document.getElementById('panel-site');
const panelHistory = document.getElementById('panel-history');
const panelDocs = document.getElementById('panel-docs');

const btnCopySocratic = document.getElementById('btn-copy-socratic');
const voiceModeBannerEl = document.getElementById('voice-mode-banner');
const voiceSocraticBoxEl = document.getElementById('voice-socratic-box');
const voiceChecksListEl = document.getElementById('voice-checks-list');

// Workbench elements
const btnWbReset = document.getElementById('btn-wb-reset');
const serpBreadcrumbEl = document.getElementById('serp-breadcrumb');
const serpTitleEl = document.getElementById('serp-title');
const serpDescEl = document.getElementById('serp-desc');
const wbLiveScoresEl = document.getElementById('wb-live-scores');
const wbTitleInput = document.getElementById('wb-title');
const wbH1Input = document.getElementById('wb-h1');
const wbDescInput = document.getElementById('wb-desc');
const wbDraftBodyInput = document.getElementById('wb-draft-body');
const wbTitleMeter = document.getElementById('wb-title-meter');
const wbDescMeter = document.getElementById('wb-desc-meter');
const btnWbCopyHead = document.getElementById('btn-wb-copy-head');
const btnWbToggleCode = document.getElementById('btn-wb-toggle-code');
const wbCodePreviewEl = document.getElementById('wb-code-preview');
const wbImageFixesEl = document.getElementById('wb-image-fixes');

// Site & Links elements
const siteLimitSelect = document.getElementById('site-limit-select');
const btnScanSite = document.getElementById('btn-scan-site');
const btnDeepAudit = document.getElementById('btn-deep-audit');
const btnCopyBacklog = document.getElementById('btn-copy-backlog');
const btnCopyCsv = document.getElementById('btn-copy-csv');
const btnCopyJson = document.getElementById('btn-copy-json');
const siteResultsEl = document.getElementById('site-results');
const deepAuditResultsEl = document.getElementById('deep-audit-results');
const internalLinksResultsEl = document.getElementById('internal-links-results');

const historyListEl = document.getElementById('history-list');
const btnClearHistory = document.getElementById('btn-clear-history');

const timelineListEl = document.getElementById('timeline-list');
const docsCatalogListEl = document.getElementById('docs-catalog-list');

const settingsDialog = document.getElementById('settings-dialog');
const settingsForm = document.getElementById('settings-form');
const optAutoAudit = document.getElementById('opt-auto-audit');
const optVoiceProfile = document.getElementById('opt-voice-profile');
const optTheme = document.getElementById('opt-theme');
const optTone = document.getElementById('opt-tone');
const optIncludeContent = document.getElementById('opt-include-content');
const optMaxChars = document.getElementById('opt-max-chars');
const optAiProvider = document.getElementById('opt-ai-provider');
const optAiModel = document.getElementById('opt-ai-model');
const optAiKey = document.getElementById('opt-ai-key');
const optAiSessionOnly = document.getElementById('opt-ai-session-only');
const optAiEndpoint = document.getElementById('opt-ai-endpoint');
const aiKeyField = document.getElementById('ai-key-field');
const aiSessionField = document.getElementById('ai-session-field');
const aiEndpointField = document.getElementById('ai-endpoint-field');
const btnToggleKey = document.getElementById('btn-toggle-key');
const btnClearAiKey = document.getElementById('btn-clear-ai-key');
const btnTestAi = document.getElementById('btn-test-ai');
const aiTestStatus = document.getElementById('ai-test-status');

const tablistEl = document.querySelector('[role="tablist"]');
const tabButtons = Array.from(document.querySelectorAll('[role="tab"]'));

let currentAudit = null;
let currentSnapshot = null;
let currentTabId = null;
let currentTabUrl = '';
let currentWindowId = null;
let auditRunSeq = 0;
let aiReviewSeq = 0;
let activeAiAbortController = null;
let aiProgressTimerId = null;
let activeTab = 'all';
let settings = null;
let cachedSiteScan = null;
let cachedDeepResult = null;
let cachedLinkAnalysis = null;

const STATUS_META = {
  pass: { icon: '✓', label: 'Pass', cls: 'badge-pass' },
  warn: { icon: '⚠', label: 'Polish', cls: 'badge-warn' },
  fail: { icon: '✕', label: 'Risk', cls: 'badge-fail' },
  info: { icon: 'ℹ', label: 'Info', cls: 'badge-info' }
};

const GUIDE_MAP = {
  'content-depth': 'scorecard',
  'ai-cliche-density': 'ai-cliche-density',
  'human-readability': 'human-readability',
  'information-gain': 'information-gain',
  'template-repetition': 'site-deep-audit',
  'author-identity': 'author-identity',
  'dates-transparency': 'author-identity',
  'source-citations': 'information-gain',
  'site-trust-pages': 'author-identity',
  'title-h1-alignment': 'title-h1-alignment',
  'meta-description': 'title-h1-alignment',
  'image-alt-hygiene': 'title-h1-alignment',
  'structured-data-match': 'title-h1-alignment',
  'canonical-indexability': 'title-h1-alignment',
  'keyword-hidden-spam': 'ai-cliche-density',
  'cwv-page-experience': 'cwv-page-experience',
  'voice-cliche-antithesis': 'ai-cliche-density',
  'voice-outline-scaffolding': 'voice-outline-scaffolding',
  'voice-brochure-vs-friction': 'voice-brochure-vs-friction',
  'voice-rhythm-hooks': 'voice-reader-reflection',
  'voice-reader-reflection': 'voice-reader-reflection',
  'voice-specificity-grounding': 'pillar-voice'
};

function applyTheme(theme) {
  const mode = theme || 'auto';
  document.documentElement.dataset.theme = mode;
  btnTheme.textContent = `Theme: ${mode[0].toUpperCase()}${mode.slice(1)}`;
}

function setRingProgress(circleEl, score) {
  if (!circleEl) return;
  const pct = Math.max(0, Math.min(100, Number(score) || 0)) / 100;
  circleEl.style.strokeDashoffset = String((RING_CIRCUMFERENCE * (1 - pct)).toFixed(2));
}

async function copyWithButtonFeedback(text, btn, tempLabel = 'Copied!') {
  try {
    await navigator.clipboard.writeText(text);
    const prev = btn.textContent;
    btn.textContent = tempLabel;
    setTimeout(() => {
      btn.textContent = prev;
    }, 1700);
  } catch (err) {
    setStatusNotice(`Clipboard copy failed: ${err.message}`, true);
  }
}

async function openVisualGuide(featureId = '') {
  const base = chrome.runtime.getURL('docs/guide.html');
  const url = featureId ? `${base}#${encodeURIComponent(featureId)}` : base;
  await chrome.tabs.create({ url });
}

function setStatusNotice(message, isError = false) {
  if (!message) {
    statusBanner.hidden = true;
    statusBanner.textContent = '';
    return;
  }
  statusBanner.hidden = false;
  statusBanner.className = isError ? 'notice notice-error' : 'notice';
  statusBanner.textContent = message;
}

function isInspectableUrl(url) {
  return isSafeHttpUrl(url);
}

function hidePermissionCard() {
  if (!permissionPromptCard) return;
  permissionPromptCard.hidden = true;
  permissionPromptCard.replaceChildren();
}

function setEmptyOnboardingVisible(visible) {
  if (!emptyOnboardingEl) return;
  emptyOnboardingEl.hidden = !visible;
}

function createSafeLink(rawUrl, labelText, className = '') {
  if (!isSafeHttpUrl(rawUrl)) {
    const span = document.createElement('span');
    if (className) span.className = className;
    span.textContent = labelText;
    return span;
  }
  const a = document.createElement('a');
  if (className) a.className = className;
  a.href = rawUrl;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = labelText;
  return a;
}

function isHostPermissionError(err) {
  const msg = String(err?.message || err || '');
  return /cannot access contents of url|missing host permission|must request permission|cannot access a chrome/i.test(msg);
}

async function hasHostPermission(origins) {
  if (!globalThis.chrome?.permissions?.contains) return true;
  try {
    return await chrome.permissions.contains({ origins });
  } catch {
    return false;
  }
}

async function requestHostPermission(origins) {
  if (!globalThis.chrome?.permissions?.request) return true;
  try {
    return await chrome.permissions.request({ origins });
  } catch {
    return false;
  }
}

function showHostPermissionPrompt(origin, actionLabel, onGranted) {
  if (!permissionPromptCard) return;
  const host = (() => {
    try {
      return new URL(origin).host;
    } catch {
      return origin;
    }
  })();

  permissionPromptCard.hidden = false;
  permissionPromptCard.replaceChildren();

  const title = document.createElement('strong');
  title.textContent = `Site access needed for ${host}`;
  const desc = document.createElement('p');
  desc.className = 'body-copy';
  desc.textContent =
    'To minimize install permissions, this extension only asks for access to the specific site you choose to audit or scan.';

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const grantBtn = document.createElement('button');
  grantBtn.type = 'button';
  grantBtn.className = 'btn-primary';
  grantBtn.textContent = `Grant access to ${host} & ${actionLabel}`;
  grantBtn.addEventListener('click', async () => {
    const granted = await requestHostPermission([`${origin}/*`]);
    if (granted) {
      hidePermissionCard();
      await onGranted();
    } else {
      setStatusNotice(`Access to ${host} was not granted. Click the toolbar icon on that tab to use temporary activeTab access.`, false);
    }
  });

  const dismissBtn = document.createElement('button');
  dismissBtn.type = 'button';
  dismissBtn.className = 'btn-ghost';
  dismissBtn.textContent = 'Dismiss';
  dismissBtn.addEventListener('click', hidePermissionCard);

  actions.append(grantBtn, dismissBtn);
  permissionPromptCard.append(title, desc, actions);
}

async function fetchXRobotsHeader(url, origin) {
  try {
    const allowed = await hasHostPermission([`${origin}/*`]);
    if (!allowed) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(url, { method: 'HEAD', credentials: 'omit', signal: controller.signal });
      const xRobotsTag = res.headers?.get?.('x-robots-tag') || '';
      return xRobotsTag ? { xRobotsTag } : null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab || null;
}

async function ensureExtractorInjected(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content/page-extractor.js']
  });
}

async function clearCurrentAudit({
  clearHighlights = true,
  clearSite = false,
  clearUrlHistory = false,
  statusMessage = ''
} = {}) {
  cancelActiveAiReview(true);
  currentAudit = null;
  currentSnapshot = null;

  hidePermissionCard();
  scorecardEl.hidden = true;
  scoreDeltaEl.hidden = true;
  voiceScoreDeltaEl.hidden = true;
  scoreValueEl.textContent = '--';
  voiceScoreValueEl.textContent = '--';
  setRingProgress(seoRingArc, 0);
  setRingProgress(voiceRingArc, 0);
  riskSummaryEl.textContent = '';
  pillarsGridEl.replaceChildren();
  quickMetricsEl.replaceChildren();
  aiReviewCard.hidden = true;
  aiReviewCard.replaceChildren();
  checksListEl.replaceChildren();
  voiceSocraticBoxEl.replaceChildren();
  voiceChecksListEl.replaceChildren();
  issuesCountEl.textContent = '0';
  voiceIssuesCountEl.textContent = '0';
  syncToggleAllButton();
  syncWorkbenchFromSnapshot();

  btnExport.disabled = true;
  btnCopyAllPrompt.disabled = true;
  btnCopySocratic.disabled = true;
  btnAiReview.disabled = true;
  btnClearAudit.disabled = true;
  btnClearReaudit.disabled = true;
  btnAudit.textContent = 'Audit';

  if (clearSite) {
    cachedSiteScan = null;
    cachedDeepResult = null;
    cachedLinkAnalysis = null;
    btnCopyBacklog.disabled = true;
    if (btnCopyCsv) btnCopyCsv.disabled = true;
    if (btnCopyJson) btnCopyJson.disabled = true;
    siteResultsEl.replaceChildren();
    deepAuditResultsEl.replaceChildren();
    internalLinksResultsEl.replaceChildren();
  }

  if (clearHighlights) {
    await clearPageHighlights();
  } else {
    btnClearHighlights.hidden = true;
  }

  if (clearUrlHistory && currentTabUrl) {
    await clearHistoryForUrl(currentTabUrl);
    await renderHistoryTab();
  }

  setStatusNotice(statusMessage);
}

async function runPageAudit({ clearPreviousHistory = false, allowPermissionPrompt = false } = {}) {
  cancelActiveAiReview(true);
  const runId = ++auditRunSeq;
  btnAudit.disabled = true;
  btnClearAudit.disabled = true;
  btnClearReaudit.disabled = true;
  btnAudit.textContent = clearPreviousHistory ? 'Re-auditing...' : 'Auditing...';

  try {
    const tab = await getActiveTab();
    if (runId !== auditRunSeq) return;
    if (!tab) {
      await clearCurrentAudit({ clearHighlights: false, clearSite: clearPreviousHistory });
      setEmptyOnboardingVisible(true);
      setStatusNotice('No active browser tab found.', true);
      return;
    }

    currentTabId = tab.id;
    currentTabUrl = tab.url || '';
    activeUrlEl.textContent = currentTabUrl || 'New Tab / Browser Page';

    if (!isInspectableUrl(currentTabUrl)) {
      await clearCurrentAudit({ clearHighlights: false, clearSite: true });
      setEmptyOnboardingVisible(true);
      setStatusNotice('', false);
      return;
    }

    setEmptyOnboardingVisible(false);
    const origin = new URL(currentTabUrl).origin;

    await clearCurrentAudit({
      clearHighlights: true,
      clearSite: clearPreviousHistory,
      clearUrlHistory: clearPreviousHistory
    });
    if (runId !== auditRunSeq) return;

    try {
      await ensureExtractorInjected(tab.id);
    } catch (injectErr) {
      if (isHostPermissionError(injectErr)) {
        if (allowPermissionPrompt) {
          const granted = await requestHostPermission([`${origin}/*`]);
          if (runId !== auditRunSeq) return;
          if (granted) {
            await ensureExtractorInjected(tab.id);
          } else {
            showHostPermissionPrompt(origin, 'Audit', () => runPageAudit({ clearPreviousHistory, allowPermissionPrompt: false }));
            return;
          }
        } else {
          showHostPermissionPrompt(origin, 'Audit', () => runPageAudit({ clearPreviousHistory, allowPermissionPrompt: false }));
          return;
        }
      } else {
        throw injectErr;
      }
    }

    if (runId !== auditRunSeq) return;
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => globalThis.__seoSlopAuditor.extractPageSnapshot()
    });
    if (runId !== auditRunSeq) return;

    const snapshot = results?.[0]?.result;
    if (!snapshot) {
      setStatusNotice('Could not read DOM content from this page.', true);
      return;
    }

    const httpHeaders = await fetchXRobotsHeader(currentTabUrl, origin);
    if (runId !== auditRunSeq) return;
    if (httpHeaders) {
      snapshot.httpHeaders = httpHeaders;
    }

    currentSnapshot = snapshot;
    currentAudit = auditPageSnapshot(snapshot, { voiceProfile: settings?.voiceProfile || 'auto' });

    const { diff } = await recordAuditResult(currentAudit, snapshot.title);
    if (runId !== auditRunSeq) return;

    renderAudit(currentAudit, diff);
    syncWorkbenchFromSnapshot();
    await renderHistoryTab();

    btnExport.disabled = false;
    btnCopyAllPrompt.disabled = false;
    btnCopySocratic.disabled = false;
    btnAiReview.disabled = false;
    btnClearAudit.disabled = false;
    btnClearReaudit.disabled = false;
  } catch (err) {
    if (runId !== auditRunSeq) return;
    console.error('Audit failed:', err);
    setStatusNotice(`Could not audit this tab: ${err.message}`, true);
  } finally {
    if (runId === auditRunSeq) {
      btnAudit.disabled = false;
      btnAudit.textContent = currentAudit ? 'Re-audit' : 'Audit';
      const hasAudit = Boolean(currentAudit);
      btnClearAudit.disabled = !hasAudit;
      btnClearReaudit.disabled = !hasAudit;
    }
  }
}

async function highlightIdsOnPage(auditIds, label, severity) {
  if (!currentTabId || !isInspectableUrl(currentTabUrl)) return;
  try {
    await ensureExtractorInjected(currentTabId);
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: currentTabId },
      func: (ids, lbl, sev) => globalThis.__seoSlopAuditor.highlightElements(ids, lbl, sev),
      args: [auditIds, label, severity]
    });
    if (result?.highlighted > 0) {
      btnClearHighlights.hidden = false;
    }
  } catch (err) {
    setStatusNotice(`Unable to highlight elements: ${err.message}`, true);
  }
}

async function spotlightSingleOnPage(auditId, note, severity) {
  if (!auditId || !currentTabId || !isInspectableUrl(currentTabUrl)) return;
  try {
    await ensureExtractorInjected(currentTabId);
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: currentTabId },
      func: (id, msg, sev) => globalThis.__seoSlopAuditor.spotlightElement(id, msg, sev),
      args: [auditId, note, severity]
    });
    if (result?.highlighted > 0) {
      btnClearHighlights.hidden = false;
    }
  } catch (err) {
    setStatusNotice(`Spotlight failed: ${err.message}`, true);
  }
}

async function clearPageHighlights() {
  if (!currentTabId || !isInspectableUrl(currentTabUrl)) return;
  try {
    await ensureExtractorInjected(currentTabId);
    await chrome.scripting.executeScript({
      target: { tabId: currentTabId },
      func: () => globalThis.__seoSlopAuditor.clearHighlights()
    });
    btnClearHighlights.hidden = true;
  } catch (err) {
    console.warn('Clear highlights failed:', err);
  }
}

function createBadge(meta, extraText = '') {
  const span = document.createElement('span');
  span.className = `badge ${meta.cls}`;
  const icon = document.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = meta.icon;
  const label = document.createElement('span');
  label.textContent = extraText ? `${meta.label} · ${extraText}` : meta.label;
  span.append(icon, label);
  return span;
}

function renderDeltaPill(el, delta) {
  if (typeof delta === 'number' && delta !== 0) {
    el.hidden = false;
    const sign = delta > 0 ? '+' : '';
    el.textContent = `${sign}${delta} pts`;
    el.className = `score-delta ${delta > 0 ? 'delta-up' : 'delta-down'}`;
  } else {
    el.hidden = true;
  }
}

function renderAudit(audit, diff = null) {
  scorecardEl.hidden = false;
  scoreValueEl.textContent = `${audit.overallScore}`;
  voiceScoreValueEl.textContent = `${audit.voiceScore}`;
  setRingProgress(seoRingArc, audit.overallScore);
  setRingProgress(voiceRingArc, audit.voiceScore);

  renderDeltaPill(scoreDeltaEl, diff?.scoreDelta);
  renderDeltaPill(voiceScoreDeltaEl, diff?.voiceDelta);

  const riskBadgeMap = {
    low: { icon: '✓', label: audit.riskLabel, cls: 'badge-pass' },
    medium: { icon: '⚠', label: audit.riskLabel, cls: 'badge-warn' },
    high: { icon: '✕', label: audit.riskLabel, cls: 'badge-fail' }
  };
  const rm = riskBadgeMap[audit.riskLevel] || riskBadgeMap.medium;
  riskBadgeEl.className = `badge ${rm.cls}`;
  riskBadgeEl.textContent = `${rm.icon} ${rm.label}`;

  const voiceBadgeMap = {
    authentic: { icon: '✓', cls: 'badge-pass' },
    mixed: { icon: '⚠', cls: 'badge-warn' },
    slop: { icon: '✕', cls: 'badge-fail' },
    info: { icon: 'ℹ', cls: 'badge-info' }
  };
  const vm = voiceBadgeMap[audit.voiceTier] || voiceBadgeMap.mixed;
  voiceBadgeEl.className = `badge ${vm.cls}`;
  voiceBadgeEl.textContent = `${vm.icon} ${audit.voiceLabel}`;

  const typeLabels = {
    article: 'Article / Post',
    index: 'Listing / Index',
    profile: 'Profile / Portfolio',
    page: 'Web Page'
  };
  pageTypeBadgeEl.textContent = typeLabels[audit.pageType] || 'Page';
  riskSummaryEl.textContent = `${audit.riskSummary} ${audit.voiceSummary}`;

  // Render 4 Pillar sub-score bars
  pillarsGridEl.replaceChildren();
  for (const p of audit.pillars || []) {
    const item = document.createElement('div');
    item.className = 'pillar-item';
    const top = document.createElement('div');
    top.className = 'pillar-top';
    const name = document.createElement('span');
    name.className = 'pillar-name';
    name.textContent = p.title;
    const sc = document.createElement('strong');
    sc.textContent = `${p.score}`;
    top.append(name, sc);

    const bar = document.createElement('div');
    bar.className = 'pillar-bar';
    const fill = document.createElement('div');
    fill.className = 'pillar-fill';
    fill.style.width = `${p.score}%`;
    bar.appendChild(fill);

    item.append(top, bar);
    pillarsGridEl.appendChild(item);
  }

  quickMetricsEl.replaceChildren();
  const lcpLabel = audit.metrics.lcpMs !== null ? `LCP ${(audit.metrics.lcpMs / 1000).toFixed(1)}s` : 'LCP n/a';
  const inpLabel = audit.metrics.inpMs !== null ? `INP ${audit.metrics.inpMs}ms` : null;
  const clsLabel = audit.metrics.cls !== null ? `CLS ${audit.metrics.cls}` : 'CLS n/a';
  const chips = [
    `${audit.metrics.proseWords}w prose`,
    `${audit.metrics.codeBlocks} code`,
    `${audit.metrics.externalLinks} refs`,
    lcpLabel,
    ...(inpLabel ? [inpLabel] : []),
    clsLabel
  ];
  for (const c of chips) {
    const el = document.createElement('span');
    el.className = 'metric-chip';
    el.textContent = c;
    quickMetricsEl.appendChild(el);
  }

  seoChecksCountEl.textContent = String(audit.checks.length);
  issuesCountEl.textContent = String(audit.counts.warn + audit.counts.fail);
  const voiceFlags = (audit.voice?.counts?.warn || 0) + (audit.voice?.counts?.fail || 0);
  voiceIssuesCountEl.textContent = String(voiceFlags);

  renderFilteredChecks();
  renderVoicePanel();
}

function getPromptOptions(checkIds = null) {
  return {
    checkIds,
    audienceTone: settings?.promptTone || 'technical',
    includeContent: settings?.promptIncludeContent ?? true,
    maxContentChars: Number(settings?.promptMaxChars || 6000)
  };
}

function buildCheckCardElement(check, autoOpenWarn = false) {
  const details = document.createElement('details');
  details.className = 'check-card';
  if (check.status === 'fail' || (autoOpenWarn && check.status === 'warn')) {
    details.open = true;
  }

  const summary = document.createElement('summary');
  const summaryMain = document.createElement('div');
  summaryMain.className = 'summary-main';

  const summaryTop = document.createElement('div');
  summaryTop.className = 'summary-top';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'check-title';
  titleSpan.textContent = check.title;

  const meta = STATUS_META[check.status] || STATUS_META.info;
  const badge = createBadge(meta, `${check.score}/100`);
  summaryTop.append(titleSpan, badge);

  const sub = document.createElement('div');
  sub.className = 'check-subtitle';
  sub.textContent = check.summary;

  summaryMain.append(summaryTop, sub);
  summary.appendChild(summaryMain);

  const body = document.createElement('div');
  body.className = 'card-body';

  // Render structured verified findings if present
  if (check.findings && check.findings.length > 0) {
    for (const f of check.findings.slice(0, 5)) {
      const box = document.createElement('div');
      box.className = 'finding-box';

      const head = document.createElement('div');
      head.className = 'finding-head';
      const mSpan = document.createElement('strong');
      mSpan.textContent = `${f.measured}`;
      head.appendChild(mSpan);

      if (f.auditId) {
        const spotBtn = document.createElement('button');
        spotBtn.type = 'button';
        spotBtn.className = 'btn-ghost';
        spotBtn.textContent = 'Spotlight ↗';
        spotBtn.addEventListener('click', () => {
          spotlightSingleOnPage(f.auditId, `${f.measured}: ${f.fix}`, check.status === 'fail' ? 'fail' : 'true');
        });
        head.appendChild(spotBtn);
      }
      box.appendChild(head);

      if (f.snippet) {
        const snip = document.createElement('p');
        snip.className = 'finding-snippet';
        snip.textContent = `Target: ${f.snippet} (Expected: ${f.expected})`;
        box.appendChild(snip);
      }

      const fixP = document.createElement('p');
      fixP.className = 'finding-fix';
      fixP.textContent = `Fix: ${f.fix}`;
      box.appendChild(fixP);
      body.appendChild(box);
    }
  } else if (check.evidence?.length) {
    const evList = document.createElement('ul');
    evList.className = 'evidence-list';
    for (const line of check.evidence) {
      const li = document.createElement('li');
      li.textContent = line;
      evList.appendChild(li);
    }
    body.appendChild(evList);
  }

  const hasHighlights = check.highlightIds && check.highlightIds.length > 0;
  const isIssue = check.status === 'fail' || check.status === 'warn';
  if (hasHighlights || isIssue) {
    const actions = document.createElement('div');
    actions.className = 'card-actions';

    if (hasHighlights) {
      const hlBtn = document.createElement('button');
      hlBtn.type = 'button';
      hlBtn.className = 'btn-ghost';
      hlBtn.textContent = `Highlight all (${check.highlightIds.length})`;
      hlBtn.addEventListener('click', () => {
        highlightIdsOnPage(check.highlightIds, check.title, check.status === 'fail' ? 'fail' : 'true');
      });
      actions.appendChild(hlBtn);
    }

    if (isIssue) {
      const promptBtn = document.createElement('button');
      promptBtn.type = 'button';
      promptBtn.className = 'btn-ghost';
      promptBtn.textContent = 'Copy Fix Prompt';
      promptBtn.addEventListener('click', async () => {
        const promptText = buildEnhancementPrompt(currentAudit, currentSnapshot, getPromptOptions([check.id]));
        await copyWithButtonFeedback(promptText, promptBtn, 'Copied!');
      });
      actions.appendChild(promptBtn);
    }

    body.appendChild(actions);
  }

  const whyCopy = document.createElement('p');
  whyCopy.className = 'body-copy';
  whyCopy.textContent = `${check.whyItMatters} (${check.confidence === 'deterministic' ? 'Deterministic check' : 'Heuristic craft signal'})`;
  body.appendChild(whyCopy);

  if (check.docRef) {
    const docBox = document.createElement('div');
    docBox.className = 'doc-box';

    const linksRow = document.createElement('div');
    linksRow.className = 'doc-links-row';

    const docLink = document.createElement('a');
    docLink.className = 'doc-link';
    docLink.href = check.docRef.url;
    docLink.target = '_blank';
    docLink.rel = 'noopener noreferrer';
    docLink.textContent = `Google Doc: ${check.docRef.section} ↗`;

    const guideLink = document.createElement('a');
    guideLink.className = 'guide-inline-link';
    guideLink.href = '#';
    guideLink.textContent = 'Mindmap ↗';
    guideLink.addEventListener('click', (e) => {
      e.preventDefault();
      openVisualGuide(GUIDE_MAP[check.id] || 'scorecard');
    });

    linksRow.append(docLink, guideLink);

    const docQuote = document.createElement('p');
    docQuote.className = 'doc-quote';
    docQuote.textContent = `"${check.docRef.quote}"`;

    const docMeta = document.createElement('span');
    docMeta.className = 'doc-meta';
    docMeta.textContent = `${check.docRef.docTitle} · Updated: ${check.docRef.lastModified}`;

    docBox.append(linksRow, docQuote, docMeta);
    body.appendChild(docBox);
  }

  details.append(summary, body);
  return details;
}

function renderFilteredChecks() {
  checksListEl.replaceChildren();
  if (!currentAudit) return;

  let filtered = currentAudit.checks;
  if (activeTab === 'issues') {
    filtered = filtered.filter((c) => c.status === 'fail' || c.status === 'warn');
  }

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'info-card';
    empty.textContent = '0 Google SEO issues flagged on this page.';
    checksListEl.appendChild(empty);
    syncToggleAllButton();
    return;
  }

  const order = { fail: 0, warn: 1, info: 2, pass: 3 };
  const sorted = [...filtered].sort((a, b) => order[a.status] - order[b.status]);

  for (const check of sorted) {
    checksListEl.appendChild(buildCheckCardElement(check, activeTab === 'issues'));
  }

  syncToggleAllButton();
}

function renderVoicePanel() {
  voiceSocraticBoxEl.replaceChildren();
  voiceChecksListEl.replaceChildren();
  if (!currentAudit?.voice) return;

  const v = currentAudit.voice;
  voiceModeBannerEl.textContent = `Mode: ${v.voiceMode} · Score: ${v.voiceScore}/100 (${v.voiceLabel}). ${v.voiceSummary}`;

  if (v.fluffCuts?.length > 0) {
    const cutCard = document.createElement('div');
    cutCard.className = 'info-card';
    const strong = document.createElement('strong');
    strong.textContent = 'Immediate Brochure / Outline Fluff to Cut';
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const c of v.fluffCuts) {
      const li = document.createElement('li');
      li.textContent = c;
      ul.appendChild(li);
    }
    cutCard.append(strong, ul);
    voiceSocraticBoxEl.appendChild(cutCard);
  }

  if (v.socraticQuestions?.length > 0) {
    const socCard = document.createElement('div');
    socCard.className = 'info-card socratic-card';
    const strong = document.createElement('strong');
    strong.textContent = 'Socratic Reflection Questions ([YOUR_TAKE] Slots)';
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const q of v.socraticQuestions) {
      const li = document.createElement('li');
      li.textContent = q;
      ul.appendChild(li);
    }
    socCard.append(strong, ul);
    voiceSocraticBoxEl.appendChild(socCard);
  }

  const order = { fail: 0, warn: 1, info: 2, pass: 3 };
  const sorted = [...v.checks].sort((a, b) => order[a.status] - order[b.status]);
  for (const check of sorted) {
    voiceChecksListEl.appendChild(buildCheckCardElement(check, true));
  }
}

// Workbench Live Sync & Re-Scoring
function syncWorkbenchFromSnapshot() {
  wbTitleInput.value = currentSnapshot?.title || '';
  wbH1Input.value = currentSnapshot?.allH1s?.[0]?.text || '';
  wbDescInput.value = currentSnapshot?.metaDescription || '';
  wbDraftBodyInput.value = '';
  wbCodePreviewEl.hidden = true;
  updateWorkbenchLive();
  renderWorkbenchImageFixes();
}

function getWorkbenchOverrides() {
  return {
    title: wbTitleInput.value,
    h1: wbH1Input.value,
    metaDescription: wbDescInput.value,
    draftBody: wbDraftBodyInput.value
  };
}

function updateWorkbenchLive() {
  const overrides = getWorkbenchOverrides();
  const { audit, serp, seoDelta, voiceDelta } = reScoreDraft(currentSnapshot, overrides, {
    voiceProfile: settings?.voiceProfile || 'auto'
  });

  serpBreadcrumbEl.textContent = serp.breadcrumb;
  serpTitleEl.textContent = serp.titlePreview;
  serpDescEl.textContent = serp.descPreview;

  wbTitleMeter.textContent = `${serp.titleChars} chars · ${serp.titlePx} / ${serp.titleMaxPx}px${serp.titleTruncates ? ' (truncates)' : ''}`;
  wbTitleMeter.className = `meter-pill ${serp.titleStatus !== 'pass' ? 'is-warn' : ''}`;

  wbDescMeter.textContent = `${serp.descChars} chars · ${serp.descPx} / ${serp.descMaxPx}px${serp.descTruncates ? ' (truncates)' : ''}`;
  wbDescMeter.className = `meter-pill ${serp.descStatus !== 'pass' ? 'is-warn' : ''}`;

  wbLiveScoresEl.replaceChildren();
  const seoSign = seoDelta >= 0 ? `+${seoDelta}` : `${seoDelta}`;
  const voiceSign = voiceDelta >= 0 ? `+${voiceDelta}` : `${voiceDelta}`;

  wbLiveScoresEl.append(
    createBadge(
      audit.overallScore >= 82 ? STATUS_META.pass : STATUS_META.warn,
      `Draft SEO: ${audit.overallScore}/100${currentSnapshot && seoDelta !== 0 ? ` (${seoSign})` : ''}`
    ),
    createBadge(
      audit.voiceScore >= 82 ? STATUS_META.pass : audit.voiceScore >= 62 ? STATUS_META.warn : STATUS_META.fail,
      `Draft Voice: ${audit.voiceScore}/100${currentSnapshot && voiceDelta !== 0 ? ` (${voiceSign})` : ''}`
    )
  );

  if (!wbCodePreviewEl.hidden) {
    const generated = generateCleanHeadAndSchema(currentSnapshot, overrides);
    wbCodePreviewEl.textContent = generated.combinedSnippet;
  }
}

function renderWorkbenchImageFixes() {
  wbImageFixesEl.replaceChildren();
  if (!currentSnapshot) {
    const info = document.createElement('div');
    info.className = 'info-card';
    info.textContent = 'Audit a live tab to list auto-measured <img width="..." height="..."> fix snippets.';
    wbImageFixesEl.appendChild(info);
    return;
  }

  const fixes = buildImageFixSnippets(currentSnapshot);
  if (fixes.length === 0) {
    const ok = document.createElement('div');
    ok.className = 'info-card';
    ok.textContent = '✓ All content images on this page already have valid alt text and layout-safe dimensions.';
    wbImageFixesEl.appendChild(ok);
    return;
  }

  for (const fx of fixes) {
    const card = document.createElement('div');
    card.className = 'finding-box';
    const head = document.createElement('div');
    head.className = 'finding-head';
    const title = document.createElement('strong');
    title.textContent = `${fx.filename} (${fx.reasons.join(', ')})`;
    head.appendChild(title);

    const btnRow = document.createElement('div');
    btnRow.className = 'card-actions';

    if (fx.auditId) {
      const spot = document.createElement('button');
      spot.type = 'button';
      spot.className = 'btn-ghost';
      spot.textContent = 'Spotlight ↗';
      spot.addEventListener('click', () => {
        spotlightSingleOnPage(fx.auditId, `${fx.filename}: ${fx.reasons.join(', ')}`, 'fail');
      });
      btnRow.appendChild(spot);
    }

    const copyImg = document.createElement('button');
    copyImg.type = 'button';
    copyImg.className = 'btn-ghost';
    copyImg.textContent = 'Copy <img> Tag';
    copyImg.addEventListener('click', () => {
      void copyWithButtonFeedback(fx.snippetHtml, copyImg, 'Copied <img>!');
    });
    btnRow.appendChild(copyImg);

    const code = document.createElement('p');
    code.className = 'finding-snippet';
    code.textContent = fx.snippetHtml;

    card.append(head, code, btnRow);
    wbImageFixesEl.appendChild(card);
  }
}

function setAiProgressStep(activeIdx) {
  for (const li of aiProgressStepItems) {
    const stepNum = Number(li.dataset.aiStep);
    li.classList.toggle('is-done', stepNum < activeIdx);
    li.classList.toggle('is-active', stepNum === activeIdx);
  }
}

function stopAiProgressUI() {
  if (aiProgressTimerId) {
    clearInterval(aiProgressTimerId);
    aiProgressTimerId = null;
  }
  activeAiAbortController = null;
  if (aiProgressCard) {
    aiProgressCard.hidden = true;
    aiProgressCard.setAttribute('aria-busy', 'false');
  }
  btnAiReview.classList.remove('is-working');
  btnAiReview.disabled = !currentAudit;
  btnAiReview.textContent = 'AI Review';
}

function cancelActiveAiReview(silent = false) {
  const hadActive = Boolean(activeAiAbortController || (aiProgressCard && !aiProgressCard.hidden));
  aiReviewSeq += 1;
  if (activeAiAbortController) {
    try {
      activeAiAbortController.abort();
    } catch {
      // Ignore abort errors
    }
  }
  stopAiProgressUI();
  if (hadActive && !silent) {
    setStatusNotice('AI Review cancelled.');
  }
}

function startAiProgressUI({ cfg, model, resolvedEndpoint }) {
  if (aiProgressTimerId) {
    clearInterval(aiProgressTimerId);
    aiProgressTimerId = null;
  }
  const startedAt = Date.now();
  const isLocal = cfg.requiresApiKey === false;
  const hostNote = isLocal ? 'On-Device, 0 network calls' : resolvedEndpoint?.hostname || 'Cloud API';

  btnAiReview.disabled = true;
  btnAiReview.classList.add('is-working');
  btnAiReview.textContent = 'AI Working...';
  aiReviewCard.hidden = true;
  aiReviewCard.classList.remove('is-fresh');

  if (aiProgressModelEl) {
    aiProgressModelEl.textContent = `${cfg.label} · ${model} (${hostNote})`;
  }
  if (aiProgressTimerEl) {
    aiProgressTimerEl.textContent = '0.0s';
  }
  if (aiProgressStageTextEl) {
    aiProgressStageTextEl.textContent = isLocal
      ? 'Running local Gemini Nano on your device...'
      : `Waiting for ${cfg.label} response...`;
  }
  if (aiProgressHintEl) {
    aiProgressHintEl.textContent = isLocal
      ? 'Running 100% locally in Chrome with zero data sent externally. Cancel anytime.'
      : 'Reasoning and critique models can take 5 to 30 seconds. You can keep reading or cancel anytime.';
  }
  setAiProgressStep(1);

  if (aiProgressCard) {
    aiProgressCard.hidden = false;
    aiProgressCard.setAttribute('aria-busy', 'true');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    aiProgressCard.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
  }

  aiProgressTimerId = setInterval(() => {
    const secs = (Date.now() - startedAt) / 1000;
    if (aiProgressTimerEl) {
      aiProgressTimerEl.textContent = `${secs.toFixed(1)}s`;
    }
    if (aiProgressStageTextEl) {
      if (secs >= 12) {
        aiProgressStageTextEl.textContent = 'Still analyzing... reasoning models take a few extra seconds';
      } else if (secs >= 3.5) {
        aiProgressStageTextEl.textContent = 'Evaluating Information Gain & Human Voice authenticity...';
      }
    }
  }, 100);
}

async function executeAiReviewRequest({ provider, cfg, apiKey, model, endpointOverride, resolvedEndpoint }) {
  cancelActiveAiReview(true);
  const reqId = ++aiReviewSeq;
  const controller = new AbortController();
  activeAiAbortController = controller;

  setStatusNotice('');
  hidePermissionCard();
  startAiProgressUI({ cfg, model, resolvedEndpoint });

  try {
    const review = await runSemanticReview({
      provider,
      apiKey,
      model,
      endpointOverride,
      audit: currentAudit,
      snapshot: currentSnapshot,
      signal: controller.signal
    });
    if (reqId !== aiReviewSeq) return;
    setAiProgressStep(3);
    stopAiProgressUI();
    renderAiReviewCard(review);
    aiReviewCard.classList.add('is-fresh');
    switchTab('all');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    aiReviewCard.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
  } catch (err) {
    if (reqId !== aiReviewSeq || err?.isUserAbort) return;
    stopAiProgressUI();
    setStatusNotice(`AI Review error: ${err.message}`, true);
  }
}

async function handleRunAiReview() {
  if (!currentAudit || !currentSnapshot) return;
  const provider = settings?.aiProvider || 'gemini';
  const cfg = getProviderConfig(provider);
  const apiKey =
    cfg.requiresApiKey === false
      ? ''
      : settings?.aiKeysByProvider?.[provider] ?? (settings?.aiProvider === provider ? settings?.aiApiKey || '' : '');

  if (cfg.requiresApiKey !== false && !apiKey) {
    setStatusNotice(`Enter an API key for ${cfg.label} (or switch to Chrome Built-in AI) in Settings (⚙).`);
    syncSettingsFormUI();
    settingsDialog.showModal();
    return;
  }

  const savedModel = settings?.aiModelsByProvider?.[provider] || cfg.defaultModel;
  const savedEndpoint =
    settings?.aiEndpointsByProvider?.[provider] ?? (settings?.aiProvider === provider ? settings?.aiEndpointOverride || '' : '');

  let resolvedEndpoint;
  try {
    resolvedEndpoint = resolveProviderEndpoint({
      provider,
      model: savedModel,
      endpointOverride: savedEndpoint
    });
  } catch (err) {
    setStatusNotice(`AI endpoint error: ${err.message}`, true);
    return;
  }

  if (cfg.requiresApiKey !== false && !settings?.aiCloudConsentConfirmed) {
    permissionPromptCard.hidden = false;
    permissionPromptCard.replaceChildren();

    const title = document.createElement('strong');
    title.textContent = `Send page excerpt to ${cfg.label} (${resolvedEndpoint.hostname})?`;
    const body = document.createElement('p');
    body.className = 'body-copy';
    body.textContent =
      'Cloud AI Review sends this tab\'s URL, headings, and up to 4,800 characters of prose directly to your selected provider. For 100% on-device review with zero network transfer, switch to Chrome Built-in AI in Settings.';

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'btn-primary';
    confirmBtn.textContent = `Continue & Send to ${cfg.label}`;
    confirmBtn.addEventListener('click', async () => {
      if (resolvedEndpoint.originPattern) {
        const granted = await requestHostPermission([resolvedEndpoint.originPattern]);
        if (!granted) {
          setStatusNotice(`Network permission for ${resolvedEndpoint.hostname} was not granted.`, true);
          return;
        }
      }
      settings = await saveSettings({ aiCloudConsentConfirmed: true });
      await executeAiReviewRequest({
        provider,
        cfg,
        apiKey,
        model: savedModel,
        endpointOverride: savedEndpoint,
        resolvedEndpoint
      });
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn-ghost';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', hidePermissionCard);

    actions.append(confirmBtn, cancelBtn);
    permissionPromptCard.append(title, body, actions);
    return;
  }

  if (cfg.requiresApiKey !== false && resolvedEndpoint.originPattern) {
    const alreadyGranted = await hasHostPermission([resolvedEndpoint.originPattern]);
    if (!alreadyGranted) {
      const granted = await requestHostPermission([resolvedEndpoint.originPattern]);
      if (!granted) {
        setStatusNotice(`Network permission for ${resolvedEndpoint.hostname} was not granted.`, true);
        return;
      }
    }
  }

  await executeAiReviewRequest({
    provider,
    cfg,
    apiKey,
    model: savedModel,
    endpointOverride: savedEndpoint,
    resolvedEndpoint
  });
}

function renderAiReviewCard(review) {
  aiReviewCard.hidden = false;
  aiReviewCard.replaceChildren();

  const header = document.createElement('div');
  header.className = 'summary-top';
  const title = document.createElement('strong');
  title.textContent = `AI Critique (${review.provider}/${review.model})`;

  const badgesWrap = document.createElement('div');
  badgesWrap.className = 'card-actions';
  badgesWrap.appendChild(
    createBadge(
      review.informationGainScore >= 75 ? STATUS_META.pass : STATUS_META.warn,
      `Info Gain ${review.informationGainScore}`
    )
  );
  if (typeof review.voiceAuthenticityScore === 'number') {
    badgesWrap.appendChild(
      createBadge(
        review.voiceAuthenticityScore >= 75 ? STATUS_META.pass : STATUS_META.warn,
        `Voice ${review.voiceAuthenticityScore}`
      )
    );
  }
  header.append(title, badgesWrap);

  const verdict = document.createElement('p');
  verdict.className = 'body-copy';
  verdict.textContent = review.verdict || '';
  aiReviewCard.append(header, verdict);

  if (review.droppedUnverifiedFlags > 0) {
    const guardNote = document.createElement('span');
    guardNote.className = 'doc-meta';
    guardNote.textContent = `✓ Quote Verifier dropped ${review.droppedUnverifiedFlags} non-verbatim LLM flag(s).`;
    aiReviewCard.appendChild(guardNote);
  }

  if (review.aiSlopFlags?.length) {
    const lbl = document.createElement('p');
    lbl.className = 'block-label';
    lbl.textContent = 'Verbatim-Verified Slop / Flat Passages';
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const f of review.aiSlopFlags) {
      const li = document.createElement('li');
      li.textContent = f;
      ul.appendChild(li);
    }
    aiReviewCard.append(lbl, ul);
  }

  if (review.socraticQuestions?.length) {
    const lbl = document.createElement('p');
    lbl.className = 'block-label';
    lbl.textContent = 'Socratic [YOUR_TAKE] Reflection Questions';
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const q of review.socraticQuestions) {
      const li = document.createElement('li');
      li.textContent = q;
      ul.appendChild(li);
    }
    aiReviewCard.append(lbl, ul);
  }

  if (review.rewriteSuggestions?.length) {
    const lbl = document.createElement('p');
    lbl.className = 'block-label';
    lbl.textContent = 'Suggested Fluff-Cuts & Tightenings';
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const s of review.rewriteSuggestions) {
      const li = document.createElement('li');
      li.textContent = typeof s === 'string' ? s : [s?.target, s?.suggestion].filter(Boolean).join(' -> ');
      ul.appendChild(li);
    }
    aiReviewCard.append(lbl, ul);
  }
}

async function runSiteScan(runDeep = false) {
  btnScanSite.disabled = true;
  btnDeepAudit.disabled = true;
  btnCopyBacklog.disabled = true;
  if (btnCopyCsv) btnCopyCsv.disabled = true;
  if (btnCopyJson) btnCopyJson.disabled = true;
  if (runDeep) btnDeepAudit.textContent = 'Auditing...';
  else btnScanSite.textContent = 'Scanning...';

  siteResultsEl.replaceChildren();
  if (runDeep) deepAuditResultsEl.replaceChildren();
  internalLinksResultsEl.replaceChildren();

  try {
    const tab = await getActiveTab();
    if (!tab || !isInspectableUrl(tab.url)) {
      const msg = document.createElement('div');
      msg.className = 'info-card';
      msg.textContent = 'Navigate to an http:// or https:// website first.';
      siteResultsEl.appendChild(msg);
      return;
    }

    const origin = new URL(tab.url).origin;
    const alreadyAllowed = await hasHostPermission([`${origin}/*`]);
    if (!alreadyAllowed) {
      const granted = await requestHostPermission([`${origin}/*`]);
      if (!granted) {
        const msg = document.createElement('div');
        msg.className = 'info-card';
        msg.textContent = `Site permission for ${new URL(origin).host} is required to fetch its feed or sitemap.`;
        siteResultsEl.appendChild(msg);
        return;
      }
    }

    const discoveredFeeds = currentSnapshot?.origin === origin ? currentSnapshot.feedLinks || [] : [];
    const result = await scanSiteOrigin(origin, { discoveredFeeds });
    cachedSiteScan = result;

    const summaryCard = document.createElement('div');
    summaryCard.className = 'info-card';
    const header = document.createElement('div');
    header.className = 'summary-top';
    const title = document.createElement('strong');
    title.textContent = `${result.sourceKind === 'sitemap' ? 'Sitemap' : 'Feed'}: ${result.sampledCount} of ${result.totalDiscovered} URL(s)`;
    const badge = createBadge(STATUS_META[result.status] || STATUS_META.info);
    header.append(title, badge);

    const src = document.createElement('p');
    src.className = 'doc-meta';
    src.textContent = `Source: ${result.sourceUrl}`;
    summaryCard.append(header, src);

    if (result.warnings.length > 0) {
      const ul = document.createElement('ul');
      ul.className = 'evidence-list';
      for (const w of result.warnings) {
        const li = document.createElement('li');
        li.textContent = w;
        ul.appendChild(li);
      }
      summaryCard.appendChild(ul);
    } else {
      const ok = document.createElement('p');
      ok.className = 'body-copy';
      ok.textContent = '0 scaled-content spikes, duplicate titles, or repetitive title templates.';
      summaryCard.appendChild(ok);
    }

    if (result.migrationNotes?.length > 0) {
      for (const note of result.migrationNotes) {
        const p = document.createElement('p');
        p.className = 'doc-meta';
        p.textContent = `ℹ ${note}`;
        summaryCard.appendChild(p);
      }
    }

    siteResultsEl.appendChild(summaryCard);

    if (currentSnapshot && result.recentPosts.length > 0) {
      cachedLinkAnalysis = analyzeInternalLinksAndCannibalization(currentSnapshot, result.recentPosts);
      renderInternalLinksCard(cachedLinkAnalysis);
    }

    if (runDeep && result.recentPosts.length > 0) {
      const limitVal = siteLimitSelect?.value || '25';
      cachedDeepResult = await deepAuditPosts(result.recentPosts, limitVal === 'all' ? 'all' : Number(limitVal), origin);
      renderDeepAuditTable(cachedDeepResult);

      if (currentSnapshot && cachedDeepResult.audited.length > 0 && result.sourceKind === 'sitemap') {
        const hydratedPosts = cachedDeepResult.audited.map((row) => ({
          title: row.title,
          link: row.url,
          fromSitemap: false
        }));
        cachedLinkAnalysis = analyzeInternalLinksAndCannibalization(currentSnapshot, hydratedPosts);
        renderInternalLinksCard(cachedLinkAnalysis);
      }
    }

    btnCopyBacklog.disabled = false;
    if (btnCopyJson) btnCopyJson.disabled = false;
    if (btnCopyCsv) btnCopyCsv.disabled = !(cachedDeepResult?.audited?.length > 0);
  } catch (err) {
    const errCard = document.createElement('div');
    errCard.className = 'info-card';
    errCard.textContent = `Site scan error: ${err.message}`;
    siteResultsEl.appendChild(errCard);
  } finally {
    btnScanSite.disabled = false;
    btnDeepAudit.disabled = false;
    btnScanSite.textContent = 'Scan Feed';
    btnDeepAudit.textContent = 'Deep Audit';
  }
}

function renderDeepAuditTable(deep) {
  deepAuditResultsEl.replaceChildren();
  if (!deep.audited.length) {
    const empty = document.createElement('div');
    empty.className = 'info-card';
    empty.textContent = 'Could not fetch pages for deep audit.';
    deepAuditResultsEl.appendChild(empty);
    return;
  }

  const wrap = document.createElement('div');
  wrap.className = 'table-wrapper';
  wrap.tabIndex = 0;
  wrap.setAttribute('role', 'region');
  wrap.setAttribute('aria-labelledby', 'deep-table-caption');

  const table = document.createElement('table');
  table.className = 'audit-table';

  const caption = document.createElement('caption');
  caption.id = 'deep-table-caption';
  caption.textContent = `Deep Site Ranking (${deep.audited.length} pages, weakest SEO/Voice first)`;

  const thead = document.createElement('thead');
  const hrow = document.createElement('tr');
  for (const label of ['Page', 'SEO', 'Voice', 'Top Verified Gaps']) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    hrow.appendChild(th);
  }
  thead.appendChild(hrow);

  const tbody = document.createElement('tbody');
  for (const post of deep.audited) {
    const tr = document.createElement('tr');

    const th = document.createElement('th');
    th.scope = 'row';
    th.appendChild(createSafeLink(post.url, post.title));

    const tdSeo = document.createElement('td');
    const seoKey = post.riskLevel === 'high' ? 'fail' : post.riskLevel === 'medium' ? 'warn' : 'pass';
    tdSeo.appendChild(createBadge(STATUS_META[seoKey], `${post.overallScore}`));

    const tdVoice = document.createElement('td');
    const vKey = post.voiceScore < 62 ? 'fail' : post.voiceScore < 82 ? 'warn' : 'pass';
    tdVoice.appendChild(createBadge(STATUS_META[vKey], `${post.voiceScore}`));

    const tdGaps = document.createElement('td');
    tdGaps.textContent = post.topIssues.length ? post.topIssues.join('; ') : 'Clean';

    tr.append(th, tdSeo, tdVoice, tdGaps);
    tbody.appendChild(tr);
  }

  table.append(caption, thead, tbody);
  wrap.appendChild(table);
  deepAuditResultsEl.appendChild(wrap);
}

function renderInternalLinksCard(analysis) {
  internalLinksResultsEl.replaceChildren();
  const card = document.createElement('div');
  card.className = 'info-card';

  const title = document.createElement('strong');
  title.textContent = 'Internal Linking & Cannibalization (Active Tab)';
  card.appendChild(title);

  if (analysis.cannibalizationRisks.length > 0) {
    const lbl = document.createElement('p');
    lbl.className = 'block-label';
    lbl.textContent = 'Potential Keyword Cannibalization';
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const r of analysis.cannibalizationRisks) {
      const li = document.createElement('li');
      li.append(createSafeLink(r.url, r.title), ` (${r.overlapPct}% overlap: ${r.sharedTerms.join(', ')})`);
      ul.appendChild(li);
    }
    card.append(lbl, ul);
  }

  const sugLbl = document.createElement('p');
  sugLbl.className = 'block-label';
  sugLbl.textContent = 'Unlinked Related Posts';
  card.appendChild(sugLbl);

  if (analysis.suggestions.length === 0) {
    const p = document.createElement('p');
    p.className = 'body-copy';
    p.textContent = 'No unlinked related posts found in feed.';
    card.appendChild(p);
  } else {
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const s of analysis.suggestions) {
      const li = document.createElement('li');
      li.append(createSafeLink(s.url, s.title), ` (topics: ${s.sharedTerms.join(', ')})`);
      ul.appendChild(li);
    }
    card.appendChild(ul);
  }

  internalLinksResultsEl.appendChild(card);
}

async function renderHistoryTab() {
  historyListEl.replaceChildren();
  const entries = await getAllHistory();
  if (entries.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'info-card';
    empty.textContent = 'No saved audit history yet. Audit any page to track SEO & Human Voice deltas.';
    historyListEl.appendChild(empty);
    return;
  }

  for (const { urlKey, revisions } of entries) {
    const latest = revisions[0];
    const prev = revisions[1];
    const card = document.createElement('div');
    card.className = 'info-card';

    const top = document.createElement('div');
    top.className = 'summary-top';
    const titleLink = createSafeLink(latest.url, latest.title || urlKey);

    const badges = document.createElement('div');
    badges.className = 'card-actions';

    const statusKey = latest.riskLevel === 'high' ? 'fail' : latest.riskLevel === 'medium' ? 'warn' : 'pass';
    const deltaText = prev
      ? ` (${latest.overallScore - prev.overallScore >= 0 ? '+' : ''}${latest.overallScore - prev.overallScore})`
      : '';
    badges.appendChild(createBadge(STATUS_META[statusKey], `SEO ${latest.overallScore}${deltaText}`));

    if (typeof latest.voiceScore === 'number') {
      const vKey = latest.voiceScore < 62 ? 'fail' : latest.voiceScore < 82 ? 'warn' : 'pass';
      badges.appendChild(createBadge(STATUS_META[vKey], `Voice ${latest.voiceScore}`));
    }

    top.append(titleLink, badges);

    const meta = document.createElement('span');
    meta.className = 'doc-meta';
    meta.textContent = `${revisions.length} snapshot(s) · Latest: ${latest.capturedAt.slice(0, 16).replace('T', ' ')} · ${latest.counts.fail} risk, ${latest.counts.warn} polish`;

    card.append(top, meta);
    historyListEl.appendChild(card);
  }
}

function renderDocsCatalog() {
  timelineListEl.replaceChildren();
  for (const item of TIMELINE_2026) {
    const card = document.createElement('div');
    card.className = 'info-card';

    const top = document.createElement('div');
    top.className = 'summary-top';
    const title = document.createElement('strong');
    title.textContent = item.title;
    const dateBadge = document.createElement('span');
    dateBadge.className = 'badge badge-info';
    dateBadge.textContent = item.date;
    top.append(title, dateBadge);

    const summary = document.createElement('p');
    summary.className = 'body-copy';
    summary.textContent = item.summary;

    const link = document.createElement('a');
    link.className = 'doc-link';
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Open official Google page ↗';

    card.append(top, summary, link);
    timelineListEl.appendChild(card);
  }

  docsCatalogListEl.replaceChildren();
  for (const doc of Object.values(GOOGLE_DOCS)) {
    const card = document.createElement('div');
    card.className = 'doc-box';

    const link = document.createElement('a');
    link.className = 'doc-link';
    link.href = doc.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = `${doc.docTitle}: ${doc.section} ↗`;

    const quote = document.createElement('p');
    quote.className = 'doc-quote';
    quote.textContent = `"${doc.quote}"`;

    const meta = document.createElement('span');
    meta.className = 'doc-meta';
    meta.textContent = `Updated: ${doc.lastModified}${doc.verbatim ? ' · Verbatim verified' : ''}`;

    card.append(link, quote, meta);
    docsCatalogListEl.appendChild(card);
  }
}

function setPanelHidden(panelEl, shouldShow) {
  if (!panelEl) return;
  if (shouldShow) {
    panelEl.hidden = false;
    panelEl.tabIndex = 0;
  } else {
    panelEl.hidden = 'until-found';
    panelEl.removeAttribute('tabindex');
  }
}

function switchTab(tabName, moveFocus = false) {
  activeTab = tabName;
  for (const btn of tabButtons) {
    const isSel = btn.dataset.tab === tabName;
    btn.setAttribute('aria-selected', String(isSel));
    btn.tabIndex = isSel ? 0 : -1;
    if (isSel) {
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (moveFocus) btn.focus();
    }
  }

  const showChecks = tabName === 'all' || tabName === 'issues';
  setPanelHidden(panelChecks, showChecks);
  setPanelHidden(panelVoice, tabName === 'voice');
  setPanelHidden(panelWorkbench, tabName === 'workbench');
  setPanelHidden(panelSite, tabName === 'site');
  setPanelHidden(panelHistory, tabName === 'history');
  setPanelHidden(panelDocs, tabName === 'docs');

  if (showChecks) {
    panelChecks.setAttribute('aria-labelledby', tabName === 'issues' ? 'tab-issues' : 'tab-all');
    renderFilteredChecks();
  }
}

// Keyboard Roving Tabindex on [role="tablist"] (Selection Follows Focus)
tablistEl.addEventListener('keydown', (e) => {
  const curIdx = tabButtons.findIndex((b) => b.dataset.tab === activeTab);
  if (curIdx === -1) return;
  let nextIdx = -1;
  if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % tabButtons.length;
  else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + tabButtons.length) % tabButtons.length;
  else if (e.key === 'Home') nextIdx = 0;
  else if (e.key === 'End') nextIdx = tabButtons.length - 1;

  if (nextIdx !== -1) {
    e.preventDefault();
    switchTab(tabButtons[nextIdx].dataset.tab, true);
  }
});

// Sync tab selection when Chrome Find-in-Page reveals a hidden="until-found" panel
mainPanelsEl.addEventListener('beforematch', (e) => {
  const panel = e.target.closest('[role="tabpanel"]');
  if (!panel) return;
  const panelMap = {
    'panel-checks': 'all',
    'panel-voice': 'voice',
    'panel-workbench': 'workbench',
    'panel-site': 'site',
    'panel-history': 'history',
    'panel-docs': 'docs'
  };
  const targetTab = panelMap[panel.id];
  if (targetTab) switchTab(targetTab, false);
});

function toggleAllChecks(expand) {
  for (const details of checksListEl.querySelectorAll(':scope > details')) {
    details.open = expand;
  }
  syncToggleAllButton();
}

function syncToggleAllButton() {
  const items = Array.from(checksListEl.querySelectorAll(':scope > details'));
  const allOpen = items.length > 0 && items.every((d) => d.open);
  btnToggleAll.setAttribute('aria-expanded', String(allOpen));
}

document.addEventListener(
  'command',
  (event) => {
    if (event.command !== '--toggle-all') return;
    const expand = event.source.getAttribute('aria-expanded') !== 'true';
    toggleAllChecks(expand);
  },
  { capture: true }
);

if (!Object.hasOwn(HTMLButtonElement.prototype, 'commandForElement')) {
  btnToggleAll.addEventListener('click', () => {
    const expand = btnToggleAll.getAttribute('aria-expanded') !== 'true';
    toggleAllChecks(expand);
  });
}

checksListEl.addEventListener(
  'toggle',
  (event) => {
    if (!event.target.matches('#checks-list > details')) return;
    syncToggleAllButton();
  },
  { capture: true }
);

function buildMarkdownReport(audit) {
  const lines = [
    `# SEO Quality & Human Voice Audit`,
    `- **URL:** ${audit.url}`,
    `- **Search SEO & Quality Score:** ${audit.overallScore}/100 (${audit.riskLabel})`,
    `- **Human Voice & Anti-Slop Score:** ${audit.voiceScore}/100 (${audit.voiceLabel})`,
    `- **Page Type:** ${audit.pageType}`,
    ''
  ];

  const flaggedSeo = audit.checks.filter((c) => c.status === 'fail' || c.status === 'warn');
  lines.push(`## Flagged Search SEO Checks (${flaggedSeo.length})`);
  if (!flaggedSeo.length) {
    lines.push('- ✓ All 16 Search quality & technical checks passed.', '');
  } else {
    for (const c of flaggedSeo) {
      lines.push(`### [${c.status.toUpperCase()}] ${c.title} (${c.score}/100)`);
      for (const f of c.findings || []) {
        lines.push(`- **${f.measured}** (Expected: ${f.expected}). Fix: ${f.fix}`);
      }
      lines.push(`- **Google Doc:** [${c.docRef.docTitle}: ${c.docRef.section}](${c.docRef.url})`, '');
    }
  }

  const flaggedVoice = (audit.voice?.checks || []).filter((c) => c.status === 'fail' || c.status === 'warn');
  lines.push(`## Flagged Human Voice & Anti-Slop Checks (${flaggedVoice.length})`);
  if (!flaggedVoice.length) {
    lines.push('- ✓ Authentic human voice verified.', '');
  } else {
    for (const c of flaggedVoice) {
      lines.push(`### [${c.status.toUpperCase()}] ${c.title} (${c.score}/100)`);
      lines.push(`- ${c.summary}`);
      for (const f of c.findings || []) {
        lines.push(`  - Target: ${f.snippet} -> Fix: ${f.fix}`);
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}

let draftProvider = 'gemini';
let dialogDraft = { keys: {}, models: {}, endpoints: {} };

function resetKeyVisibility() {
  optAiKey.type = 'password';
  btnToggleKey.setAttribute('aria-pressed', 'false');
  btnToggleKey.textContent = 'Show';
}

function loadProviderInputs(providerId) {
  const cfg = getProviderConfig(providerId);
  draftProvider = cfg.id;

  const keyless = cfg.requiresApiKey === false;
  aiKeyField.hidden = keyless;
  if (aiSessionField) aiSessionField.hidden = keyless;
  aiEndpointField.hidden = keyless;
  btnClearAiKey.hidden = keyless;

  resetKeyVisibility();
  optAiModel.placeholder = cfg.defaultModel;
  optAiModel.value =
    dialogDraft.models[cfg.id] ??
    (settings?.aiProvider === cfg.id ? settings?.aiModel : '') ??
    cfg.defaultModel;
  if (!optAiModel.value) optAiModel.value = cfg.defaultModel;
  optAiKey.placeholder = cfg.keyPlaceholder;
  optAiKey.value =
    dialogDraft.keys[cfg.id] ?? (settings?.aiProvider === cfg.id ? settings?.aiApiKey || '' : '');
  optAiEndpoint.value =
    dialogDraft.endpoints[cfg.id] ?? (settings?.aiProvider === cfg.id ? settings?.aiEndpointOverride || '' : '');
  aiTestStatus.hidden = true;
}

function stashDraftProviderInputs() {
  dialogDraft.keys[draftProvider] = optAiKey.value.trim();
  dialogDraft.models[draftProvider] = optAiModel.value.trim();
  dialogDraft.endpoints[draftProvider] = optAiEndpoint.value.trim();
}

function syncSettingsFormUI() {
  dialogDraft = {
    keys: { ...(settings?.aiKeysByProvider || {}) },
    models: { ...(settings?.aiModelsByProvider || {}) },
    endpoints: { ...(settings?.aiEndpointsByProvider || {}) }
  };
  optAutoAudit.checked = Boolean(settings.autoAudit);
  optVoiceProfile.value = settings.voiceProfile || 'auto';
  optTheme.value = settings.theme || 'auto';
  optTone.value = settings.promptTone || 'technical';
  optIncludeContent.checked = Boolean(settings.promptIncludeContent);
  optMaxChars.value = String(settings.promptMaxChars || 6000);
  if (optAiSessionOnly) optAiSessionOnly.checked = Boolean(settings.aiSessionOnly);
  optAiProvider.value = settings.aiProvider || 'gemini';
  loadProviderInputs(optAiProvider.value);
}

settingsDialog.addEventListener('close', () => {
  settingsDialog.returnValue = '';
  resetKeyVisibility();
});

// Backdrop click fallback for Chromium builds older than closedby="any"
settingsDialog.addEventListener('click', (e) => {
  if (e.target === settingsDialog) {
    settingsDialog.close('cancel');
  }
});

btnAudit.addEventListener('click', () => runPageAudit({ allowPermissionPrompt: true }));
btnClearAudit.addEventListener('click', () => {
  void clearCurrentAudit({
    clearHighlights: true,
    clearSite: true,
    statusMessage: 'Audit cleared. Click Audit to run a fresh check.'
  });
});
btnClearReaudit.addEventListener('click', () => runPageAudit({ clearPreviousHistory: true, allowPermissionPrompt: true }));
btnClearHighlights.addEventListener('click', clearPageHighlights);
btnScanSite.addEventListener('click', () => runSiteScan(false));
btnDeepAudit.addEventListener('click', () => runSiteScan(true));
btnAiReview.addEventListener('click', handleRunAiReview);

btnCopyBacklog.addEventListener('click', async () => {
  if (!cachedSiteScan) return;
  const md = buildSiteBacklogMarkdown(cachedSiteScan, cachedDeepResult, cachedLinkAnalysis);
  await copyWithButtonFeedback(md, btnCopyBacklog, 'Copied MD!');
});

if (btnCopyCsv) {
  btnCopyCsv.addEventListener('click', async () => {
    if (!cachedDeepResult?.audited?.length) return;
    const csv = buildSiteBacklogCsv(cachedDeepResult);
    await copyWithButtonFeedback(csv, btnCopyCsv, 'Copied CSV!');
  });
}

if (btnCopyJson) {
  btnCopyJson.addEventListener('click', async () => {
    if (!cachedSiteScan) return;
    const json = buildSiteBacklogJson(cachedSiteScan, cachedDeepResult, cachedLinkAnalysis);
    await copyWithButtonFeedback(json, btnCopyJson, 'Copied JSON!');
  });
}

btnCopySocratic.addEventListener('click', async () => {
  if (!currentAudit?.voice) return;
  const text = buildSocraticHumanizerPrompt(currentAudit.voice, currentSnapshot);
  await copyWithButtonFeedback(text, btnCopySocratic, 'Copied [YOUR_TAKE]!');
});

// Workbench event listeners (debounce long Markdown body edits)
let wbDraftTimer = null;
for (const inputEl of [wbTitleInput, wbH1Input, wbDescInput]) {
  inputEl.addEventListener('input', updateWorkbenchLive);
}
wbDraftBodyInput.addEventListener('input', () => {
  clearTimeout(wbDraftTimer);
  wbDraftTimer = setTimeout(updateWorkbenchLive, 150);
});
btnWbReset.addEventListener('click', syncWorkbenchFromSnapshot);
btnWbCopyHead.addEventListener('click', async () => {
  const generated = generateCleanHeadAndSchema(currentSnapshot, getWorkbenchOverrides());
  await copyWithButtonFeedback(generated.combinedSnippet, btnWbCopyHead, 'Copied <head> + JSON-LD!');
});
btnWbToggleCode.addEventListener('click', () => {
  wbCodePreviewEl.hidden = !wbCodePreviewEl.hidden;
  btnWbToggleCode.textContent = wbCodePreviewEl.hidden ? 'Preview Generated Markup' : 'Hide Generated Markup';
  if (!wbCodePreviewEl.hidden) {
    wbCodePreviewEl.textContent = generateCleanHeadAndSchema(currentSnapshot, getWorkbenchOverrides()).combinedSnippet;
  }
});

btnOpenGuide.addEventListener('click', () => openVisualGuide());
if (btnOnboardingGuide) {
  btnOnboardingGuide.addEventListener('click', () => openVisualGuide());
}
if (btnOnboardingFeatures) {
  btnOnboardingFeatures.addEventListener('click', async () => {
    await chrome.tabs.create({ url: chrome.runtime.getURL('docs/features.html') });
  });
}
if (btnOpenPipeline) {
  btnOpenPipeline.addEventListener('click', async () => {
    await chrome.tabs.create({ url: chrome.runtime.getURL('docs/pipeline.html') });
  });
}
if (btnOpenFeatures) {
  btnOpenFeatures.addEventListener('click', async () => {
    await chrome.tabs.create({ url: chrome.runtime.getURL('docs/features.html') });
  });
}
caveatGuideLink.addEventListener('click', (e) => {
  e.preventDefault();
  openVisualGuide('scorecard');
});

btnOpenSettings.addEventListener('click', () => {
  syncSettingsFormUI();
  settingsDialog.showModal();
});

btnTheme.addEventListener('click', async () => {
  const order = ['auto', 'dark', 'light'];
  const next = order[(order.indexOf(settings.theme || 'auto') + 1) % order.length];
  settings = await saveSettings({ theme: next });
  applyTheme(settings.theme);
});

btnToggleKey.addEventListener('click', () => {
  const show = optAiKey.type === 'password';
  optAiKey.type = show ? 'text' : 'password';
  btnToggleKey.setAttribute('aria-pressed', String(show));
  btnToggleKey.textContent = show ? 'Hide' : 'Show';
});

btnClearAiKey.addEventListener('click', async () => {
  optAiKey.value = '';
  const pid = optAiProvider.value;
  dialogDraft.keys[pid] = '';
  const nextKeys = { ...(settings.aiKeysByProvider || {}), [pid]: '' };
  const activeKeyUpdate = settings.aiProvider === pid ? { aiApiKey: '' } : {};
  settings = await saveSettings({ ...activeKeyUpdate, aiKeysByProvider: nextKeys });
  aiTestStatus.hidden = false;
  aiTestStatus.className = 'notice';
  aiTestStatus.textContent = `Cleared API key for ${getProviderConfig(pid).label}.`;
});

btnTestAi.addEventListener('click', async () => {
  const pid = optAiProvider.value;
  const cfg = getProviderConfig(pid);
  btnTestAi.disabled = true;
  btnTestAi.textContent = 'Testing...';
  aiTestStatus.hidden = false;
  aiTestStatus.className = 'notice';
  aiTestStatus.textContent = `Testing ${cfg.label}...`;

  try {
    const model = optAiModel.value.trim() || cfg.defaultModel;
    const endpointOverride = optAiEndpoint.value.trim();
    const resolved = resolveProviderEndpoint({ provider: pid, model, endpointOverride });
    if (cfg.requiresApiKey !== false && resolved.originPattern) {
      const allowed = await hasHostPermission([resolved.originPattern]);
      if (!allowed) {
        const granted = await requestHostPermission([resolved.originPattern]);
        if (!granted) {
          throw new Error(`Permission denied for ${resolved.hostname}.`);
        }
      }
    }
    const res = await testProviderConnection({
      provider: pid,
      apiKey: optAiKey.value.trim(),
      model,
      endpointOverride
    });
    aiTestStatus.className = 'notice';
    aiTestStatus.textContent = `✓ Connected to ${cfg.label} (${res.model}) in ${res.latencyMs}ms.`;
  } catch (err) {
    aiTestStatus.className = 'notice notice-error';
    aiTestStatus.textContent = `✕ ${err.message}`;
  } finally {
    btnTestAi.disabled = false;
    btnTestAi.textContent = 'Test Connection';
  }
});

optAiProvider.addEventListener('change', () => {
  stashDraftProviderInputs();
  loadProviderInputs(optAiProvider.value);
});

settingsForm.addEventListener('submit', async (event) => {
  if (event.submitter?.value === 'cancel') return;
  event.preventDefault();
  stashDraftProviderInputs();
  const pid = optAiProvider.value;
  const cfg = getProviderConfig(pid);
  const endpointOverride = optAiEndpoint.value.trim();

  // Validate custom endpoint URL before saving
  if (cfg.requiresApiKey !== false && endpointOverride) {
    try {
      resolveProviderEndpoint({
        provider: pid,
        model: optAiModel.value.trim() || cfg.defaultModel,
        endpointOverride
      });
    } catch (err) {
      aiTestStatus.hidden = false;
      aiTestStatus.className = 'notice notice-error';
      aiTestStatus.textContent = `✕ ${err.message}`;
      return;
    }
  }

  // If user newly enabled Auto-Audit, offer all-sites optional permission (gracefully optional)
  if (optAutoAudit.checked && !settings.autoAudit) {
    const alreadyAll = await hasHostPermission(['https://*/*', 'http://*/*']);
    if (!alreadyAll) {
      await requestHostPermission(['https://*/*', 'http://*/*']);
    }
  }

  const prevProfile = settings.voiceProfile;
  settings = await saveSettings({
    autoAudit: optAutoAudit.checked,
    voiceProfile: optVoiceProfile.value,
    theme: optTheme.value,
    promptTone: optTone.value,
    promptIncludeContent: optIncludeContent.checked,
    promptMaxChars: Number(optMaxChars.value),
    aiProvider: pid,
    aiModel: optAiModel.value.trim() || cfg.defaultModel,
    aiApiKey: optAiKey.value.trim(),
    aiEndpointOverride: endpointOverride,
    aiSessionOnly: Boolean(optAiSessionOnly?.checked),
    aiKeysByProvider: { ...dialogDraft.keys },
    aiModelsByProvider: { ...dialogDraft.models },
    aiEndpointsByProvider: { ...dialogDraft.endpoints }
  });
  applyTheme(settings.theme);
  settingsDialog.close('save');
  if (currentSnapshot && prevProfile !== settings.voiceProfile) {
    currentAudit = auditPageSnapshot(currentSnapshot, { voiceProfile: settings.voiceProfile });
    renderAudit(currentAudit, null);
    updateWorkbenchLive();
  }
});

btnExport.addEventListener('click', async () => {
  if (!currentAudit) return;
  await copyWithButtonFeedback(buildMarkdownReport(currentAudit), btnExport, 'Copied!');
});

btnCopyAllPrompt.addEventListener('click', async () => {
  if (!currentAudit) return;
  const promptText = buildEnhancementPrompt(currentAudit, currentSnapshot, getPromptOptions(null));
  await copyWithButtonFeedback(promptText, btnCopyAllPrompt, 'Copied!');
});

if (btnAiCancel) {
  btnAiCancel.addEventListener('click', () => cancelActiveAiReview(false));
}

btnClearHistory.addEventListener('click', async () => {
  await clearAllHistory();
  await renderHistoryTab();
});

for (const btn of tabButtons) {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
}

async function handleTabContextChanged(message) {
  if (currentWindowId != null && message.windowId != null && message.windowId !== currentWindowId) {
    return;
  }
  currentTabId = message.tabId;
  currentTabUrl = message.url || '';
  activeUrlEl.textContent = currentTabUrl || 'Waiting for active tab...';
  btnClearHighlights.hidden = true;

  if (!isInspectableUrl(currentTabUrl)) {
    await clearCurrentAudit({ clearHighlights: false, clearSite: true });
    setEmptyOnboardingVisible(true);
    return;
  }

  setEmptyOnboardingVisible(false);

  if (message.autoAudit) {
    await runPageAudit({ allowPermissionPrompt: false });
    return;
  }

  if (currentAudit && normalizeUrlKey(currentTabUrl) !== normalizeUrlKey(currentAudit.url)) {
    await clearCurrentAudit({
      clearHighlights: false,
      clearSite: true,
      statusMessage: 'Tab changed. Click Audit to inspect this page.'
    });
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'TAB_CONTEXT_CHANGED') {
    void handleTabContextChanged(message);
  }
});

async function init() {
  try {
    const win = await chrome.windows?.getCurrent?.();
    currentWindowId = win?.id ?? null;
  } catch {
    currentWindowId = null;
  }
  settings = await loadSettings();
  applyTheme(settings.theme);
  renderDocsCatalog();
  syncWorkbenchFromSnapshot();
  await renderHistoryTab();
  await runPageAudit({ allowPermissionPrompt: false });
}

init();
