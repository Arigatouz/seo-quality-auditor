import { auditPageSnapshot, buildEnhancementPrompt } from '../shared/audit-engine.js';
import { GOOGLE_DOCS, TIMELINE_2026 } from '../shared/google-docs.js';
import {
  scanSiteOrigin,
  deepAuditPosts,
  analyzeInternalLinksAndCannibalization
} from '../shared/site-scanner.js';
import {
  getProviderConfig,
  runSemanticReview,
  testProviderConnection
} from '../shared/ai-reviewer.js';
import {
  loadSettings,
  saveSettings,
  recordAuditResult,
  getAllHistory,
  clearHistoryForUrl,
  clearAllHistory,
  normalizeUrlKey
} from '../shared/history-store.js';

const activeUrlEl = document.getElementById('active-url');
const btnAudit = document.getElementById('btn-audit');
const btnOpenGuide = document.getElementById('btn-open-guide');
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

const statusBanner = document.getElementById('status-banner');
const scorecardEl = document.getElementById('scorecard');
const scoreValueEl = document.getElementById('score-value');
const scoreDeltaEl = document.getElementById('score-delta');
const riskBadgeEl = document.getElementById('risk-badge');
const pageTypeBadgeEl = document.getElementById('page-type-badge');
const riskSummaryEl = document.getElementById('risk-summary');
const quickMetricsEl = document.getElementById('quick-metrics');
const issuesCountEl = document.getElementById('issues-count');

const aiReviewCard = document.getElementById('ai-review-card');
const checksListEl = document.getElementById('checks-list');
const btnToggleAll = document.getElementById('btn-toggle-all');

const panelChecks = document.getElementById('panel-checks');
const panelSite = document.getElementById('panel-site');
const panelHistory = document.getElementById('panel-history');
const panelDocs = document.getElementById('panel-docs');

const btnScanSite = document.getElementById('btn-scan-site');
const btnDeepAudit = document.getElementById('btn-deep-audit');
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
const optTheme = document.getElementById('opt-theme');
const optTone = document.getElementById('opt-tone');
const optIncludeContent = document.getElementById('opt-include-content');
const optMaxChars = document.getElementById('opt-max-chars');
const optAiProvider = document.getElementById('opt-ai-provider');
const optAiModel = document.getElementById('opt-ai-model');
const optAiKey = document.getElementById('opt-ai-key');
const optAiEndpoint = document.getElementById('opt-ai-endpoint');
const btnToggleKey = document.getElementById('btn-toggle-key');
const btnClearAiKey = document.getElementById('btn-clear-ai-key');
const btnTestAi = document.getElementById('btn-test-ai');
const aiTestStatus = document.getElementById('ai-test-status');

const tabButtons = Array.from(document.querySelectorAll('[role="tab"]'));

let currentAudit = null;
let currentSnapshot = null;
let currentTabId = null;
let currentTabUrl = '';
let activeTab = 'all';
let settings = null;
let cachedSiteScan = null;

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
  'cwv-page-experience': 'cwv-page-experience'
};

function applyTheme(theme) {
  const mode = theme || 'auto';
  document.documentElement.dataset.theme = mode;
  btnTheme.textContent = `Theme: ${mode[0].toUpperCase()}${mode.slice(1)}`;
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
  return /^https?:\/\//i.test(url || '');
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
  currentAudit = null;
  currentSnapshot = null;

  scorecardEl.hidden = true;
  scoreDeltaEl.hidden = true;
  scoreValueEl.textContent = '--';
  riskSummaryEl.textContent = '';
  quickMetricsEl.replaceChildren();
  aiReviewCard.hidden = true;
  aiReviewCard.replaceChildren();
  checksListEl.replaceChildren();
  issuesCountEl.textContent = '0';
  syncToggleAllButton();

  btnExport.disabled = true;
  btnCopyAllPrompt.disabled = true;
  btnAiReview.disabled = true;
  btnClearAudit.disabled = true;
  btnClearReaudit.disabled = true;
  btnAudit.textContent = 'Audit';

  if (clearSite) {
    cachedSiteScan = null;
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

async function runPageAudit({ clearPreviousHistory = false } = {}) {
  btnAudit.disabled = true;
  btnClearAudit.disabled = true;
  btnClearReaudit.disabled = true;
  btnAudit.textContent = clearPreviousHistory ? 'Re-auditing...' : 'Auditing...';

  try {
    const tab = await getActiveTab();
    if (!tab) {
      await clearCurrentAudit({ clearHighlights: false, clearSite: clearPreviousHistory });
      setStatusNotice('No active browser tab found.', true);
      return;
    }

    currentTabId = tab.id;
    currentTabUrl = tab.url || '';
    activeUrlEl.textContent = currentTabUrl || 'Unknown URL';

    if (!isInspectableUrl(currentTabUrl)) {
      await clearCurrentAudit({ clearHighlights: false, clearSite: true });
      setStatusNotice('Open an http:// or https:// webpage (such as blog.alidevhub.com) to audit it.', false);
      return;
    }

    await clearCurrentAudit({
      clearHighlights: true,
      clearSite: clearPreviousHistory,
      clearUrlHistory: clearPreviousHistory
    });

    await ensureExtractorInjected(tab.id);
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => globalThis.__seoSlopAuditor.extractPageSnapshot()
    });

    const snapshot = results?.[0]?.result;
    if (!snapshot) {
      setStatusNotice('Could not read DOM content from this page.', true);
      return;
    }

    currentSnapshot = snapshot;
    currentAudit = auditPageSnapshot(snapshot);

    const { diff } = await recordAuditResult(currentAudit, snapshot.title);
    renderAudit(currentAudit, diff);
    await renderHistoryTab();

    btnExport.disabled = false;
    btnCopyAllPrompt.disabled = false;
    btnAiReview.disabled = false;
    btnClearAudit.disabled = false;
    btnClearReaudit.disabled = false;
  } catch (err) {
    console.error('Audit failed:', err);
    setStatusNotice(`Could not audit this tab: ${err.message}`, true);
  } finally {
    btnAudit.disabled = false;
    btnAudit.textContent = currentAudit ? 'Re-audit' : 'Audit';
    const hasAudit = Boolean(currentAudit);
    btnClearAudit.disabled = !hasAudit;
    btnClearReaudit.disabled = !hasAudit;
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

function renderAudit(audit, diff = null) {
  scorecardEl.hidden = false;
  scoreValueEl.textContent = `${audit.overallScore}`;

  if (diff && diff.scoreDelta !== 0) {
    scoreDeltaEl.hidden = false;
    const sign = diff.scoreDelta > 0 ? '+' : '';
    scoreDeltaEl.textContent = `${sign}${diff.scoreDelta} pts`;
    scoreDeltaEl.className = `score-delta ${diff.scoreDelta > 0 ? 'delta-up' : 'delta-down'}`;
  } else {
    scoreDeltaEl.hidden = true;
  }

  const riskBadgeMap = {
    low: { icon: '✓', label: audit.riskLabel, cls: 'badge-pass' },
    medium: { icon: '⚠', label: audit.riskLabel, cls: 'badge-warn' },
    high: { icon: '✕', label: audit.riskLabel, cls: 'badge-fail' }
  };
  const rm = riskBadgeMap[audit.riskLevel] || riskBadgeMap.medium;
  riskBadgeEl.className = `badge ${rm.cls}`;
  riskBadgeEl.textContent = `${rm.icon} ${rm.label}`;

  const typeLabels = { article: 'Article / Post', index: 'Listing / Index', page: 'Web Page' };
  pageTypeBadgeEl.textContent = typeLabels[audit.pageType] || 'Page';
  riskSummaryEl.textContent = audit.riskSummary;

  quickMetricsEl.replaceChildren();
  const lcpLabel = audit.metrics.lcpMs !== null ? `LCP ${(audit.metrics.lcpMs / 1000).toFixed(1)}s` : 'LCP n/a';
  const clsLabel = audit.metrics.cls !== null ? `CLS ${audit.metrics.cls}` : 'CLS n/a';
  const chips = [
    `${audit.metrics.proseWords} prose words`,
    `${audit.metrics.codeBlocks} code`,
    `${audit.metrics.externalLinks} ext refs`,
    lcpLabel,
    clsLabel,
    `${audit.counts.pass}✓ ${audit.counts.warn}⚠ ${audit.counts.fail}✕`
  ];
  for (const c of chips) {
    const el = document.createElement('span');
    el.className = 'metric-chip';
    el.textContent = c;
    quickMetricsEl.appendChild(el);
  }

  issuesCountEl.textContent = String(audit.counts.warn + audit.counts.fail);
  renderFilteredChecks();
}

function getPromptOptions(checkIds = null) {
  return {
    checkIds,
    audienceTone: settings?.promptTone || 'technical',
    includeContent: settings?.promptIncludeContent ?? true,
    maxContentChars: Number(settings?.promptMaxChars || 6000)
  };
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
    empty.textContent = 'No issues flagged in this view—great work!';
    checksListEl.appendChild(empty);
    syncToggleAllButton();
    return;
  }

  const order = { fail: 0, warn: 1, info: 2, pass: 3 };
  const sorted = [...filtered].sort((a, b) => order[a.status] - order[b.status]);

  for (const check of sorted) {
    const details = document.createElement('details');
    details.className = 'check-card';
    if (check.status === 'fail' || (activeTab === 'issues' && check.status === 'warn')) {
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

    const evLabel = document.createElement('p');
    evLabel.className = 'block-label';
    evLabel.textContent = 'Detected on this page';
    const evList = document.createElement('ul');
    evList.className = 'evidence-list';
    for (const line of check.evidence) {
      const li = document.createElement('li');
      li.textContent = line;
      evList.appendChild(li);
    }
    body.append(evLabel, evList);

    const hasHighlights = check.highlightIds && check.highlightIds.length > 0;
    const isIssue = check.status === 'fail' || check.status === 'warn';
    if (hasHighlights || isIssue) {
      const actions = document.createElement('div');
      actions.className = 'card-actions';

      if (hasHighlights) {
        const hlBtn = document.createElement('button');
        hlBtn.type = 'button';
        hlBtn.className = 'btn-ghost';
        hlBtn.textContent = `Highlight ${check.highlightIds.length} item(s) on page`;
        hlBtn.addEventListener('click', () => {
          highlightIdsOnPage(check.highlightIds, check.title, check.status === 'fail' ? 'fail' : 'true');
        });
        actions.appendChild(hlBtn);
      }

      if (isIssue) {
        const promptBtn = document.createElement('button');
        promptBtn.type = 'button';
        promptBtn.className = 'btn-ghost';
        promptBtn.textContent = 'Copy Prompt for Enhancement';
        promptBtn.addEventListener('click', async () => {
          try {
            const promptText = buildEnhancementPrompt(currentAudit, currentSnapshot, getPromptOptions([check.id]));
            await navigator.clipboard.writeText(promptText);
            const prev = promptBtn.textContent;
            promptBtn.textContent = 'Copied Prompt!';
            setTimeout(() => {
              promptBtn.textContent = prev;
            }, 1800);
          } catch (err) {
            setStatusNotice(`Clipboard copy failed: ${err.message}`, true);
          }
        });
        actions.appendChild(promptBtn);
      }

      body.appendChild(actions);
    }

    const whyLabel = document.createElement('p');
    whyLabel.className = 'block-label';
    whyLabel.textContent = 'Why Google checks this';
    const whyCopy = document.createElement('p');
    whyCopy.className = 'body-copy';
    whyCopy.textContent = check.whyItMatters;
    body.append(whyLabel, whyCopy);

    const fixLabel = document.createElement('p');
    fixLabel.className = 'block-label';
    fixLabel.textContent = 'How to improve & humanize';
    const fixCopy = document.createElement('p');
    fixCopy.className = 'body-copy';
    fixCopy.textContent = check.howToHumanize;
    body.append(fixLabel, fixCopy);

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
    guideLink.textContent = 'Visual Guide ↗';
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

    details.append(summary, body);
    checksListEl.appendChild(details);
  }

  syncToggleAllButton();
}

async function handleRunAiReview() {
  if (!currentAudit || !currentSnapshot) return;
  const provider = settings?.aiProvider || 'gemini';
  const cfg = getProviderConfig(provider);
  const apiKey = settings?.aiKeysByProvider?.[provider] ?? (settings?.aiProvider === provider ? settings?.aiApiKey || '' : '');
  if (!apiKey) {
    setStatusNotice(`Enter an API key for ${cfg.label} in Settings (⚙) to run AI Semantic Review.`);
    syncSettingsFormUI();
    settingsDialog.showModal();
    return;
  }

  btnAiReview.disabled = true;
  btnAiReview.textContent = 'Reviewing...';
  setStatusNotice('');

  try {
    const savedModel = settings?.aiModelsByProvider?.[provider];
    const savedEndpoint = settings?.aiEndpointsByProvider?.[provider];
    const review = await runSemanticReview({
      provider,
      apiKey,
      model: savedModel || cfg.defaultModel,
      endpointOverride: savedEndpoint ?? (settings?.aiProvider === provider ? settings?.aiEndpointOverride || '' : ''),
      audit: currentAudit,
      snapshot: currentSnapshot
    });
    renderAiReviewCard(review);
    switchTab('all');
  } catch (err) {
    setStatusNotice(`AI Review error: ${err.message}`, true);
  } finally {
    btnAiReview.disabled = false;
    btnAiReview.textContent = 'AI Review';
  }
}

function renderAiReviewCard(review) {
  aiReviewCard.hidden = false;
  aiReviewCard.replaceChildren();

  const header = document.createElement('div');
  header.className = 'summary-top';
  const title = document.createElement('strong');
  title.textContent = `AI Semantic Information Gain (${review.provider}/${review.model})`;
  const scoreBadge = createBadge(
    review.informationGainScore >= 75 ? STATUS_META.pass : STATUS_META.warn,
    `${review.informationGainScore}/100`
  );
  header.append(title, scoreBadge);

  const verdict = document.createElement('p');
  verdict.className = 'body-copy';
  verdict.textContent = review.verdict || '';
  aiReviewCard.append(header, verdict);

  if (review.aiSlopFlags?.length) {
    const lbl = document.createElement('p');
    lbl.className = 'block-label';
    lbl.textContent = 'AI Slop / Generic Claims Flagged';
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const f of review.aiSlopFlags) {
      const li = document.createElement('li');
      li.textContent = f;
      ul.appendChild(li);
    }
    aiReviewCard.append(lbl, ul);
  }

  if (review.rewriteSuggestions?.length) {
    const lbl = document.createElement('p');
    lbl.className = 'block-label';
    lbl.textContent = 'Suggested Humanized Rewrites';
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const s of review.rewriteSuggestions) {
      const li = document.createElement('li');
      li.textContent = typeof s === 'string'
        ? s
        : [s?.target, s?.suggestion].filter(Boolean).join(' -> ');
      ul.appendChild(li);
    }
    aiReviewCard.append(lbl, ul);
  }
}

async function runSiteScan(runDeep = false) {
  btnScanSite.disabled = true;
  btnDeepAudit.disabled = true;
  if (runDeep) btnDeepAudit.textContent = 'Auditing 10 Posts...';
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
    const result = await scanSiteOrigin(origin);
    cachedSiteScan = result;

    const summaryCard = document.createElement('div');
    summaryCard.className = 'info-card';
    const header = document.createElement('div');
    header.className = 'summary-top';
    const title = document.createElement('strong');
    title.textContent = `Feed/Sitemap: ${result.sampledCount} of ${result.totalDiscovered} URL(s)`;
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
      ok.textContent = 'No publishing spikes, duplicate titles, or repetitive title templates detected.';
      summaryCard.appendChild(ok);
    }

    siteResultsEl.appendChild(summaryCard);

    if (currentSnapshot && result.recentPosts.length > 0) {
      const linkAnalysis = analyzeInternalLinksAndCannibalization(currentSnapshot, result.recentPosts);
      renderInternalLinksCard(linkAnalysis);
    }

    if (runDeep && result.recentPosts.length > 0) {
      const deep = await deepAuditPosts(result.recentPosts, 10);
      renderDeepAuditTable(deep);
    }
  } catch (err) {
    const errCard = document.createElement('div');
    errCard.className = 'info-card';
    errCard.textContent = `Site scan error: ${err.message}`;
    siteResultsEl.appendChild(errCard);
  } finally {
    btnScanSite.disabled = false;
    btnDeepAudit.disabled = false;
    btnScanSite.textContent = 'Scan Feed';
    btnDeepAudit.textContent = 'Deep Audit (10 Posts)';
  }
}

function renderDeepAuditTable(deep) {
  deepAuditResultsEl.replaceChildren();
  if (!deep.audited.length) {
    const empty = document.createElement('div');
    empty.className = 'info-card';
    empty.textContent = 'Could not fetch posts for deep audit.';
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
  caption.textContent = `Deep Post Ranking (${deep.audited.length} posts, weakest first)`;

  const thead = document.createElement('thead');
  const hrow = document.createElement('tr');
  for (const label of ['Post', 'Score', 'Top Gaps']) {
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
    const a = document.createElement('a');
    a.href = post.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = post.title;
    th.appendChild(a);

    const tdScore = document.createElement('td');
    const statusKey = post.riskLevel === 'high' ? 'fail' : post.riskLevel === 'medium' ? 'warn' : 'pass';
    tdScore.appendChild(createBadge(STATUS_META[statusKey], `${post.overallScore}`));

    const tdGaps = document.createElement('td');
    tdGaps.textContent = post.topIssues.length ? post.topIssues.join('; ') : 'Clean';

    tr.append(th, tdScore, tdGaps);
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
  title.textContent = 'Internal Linking & Cannibalization Check (for current tab)';
  card.appendChild(title);

  if (analysis.cannibalizationRisks.length > 0) {
    const lbl = document.createElement('p');
    lbl.className = 'block-label';
    lbl.textContent = 'Potential Keyword Cannibalization';
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const r of analysis.cannibalizationRisks) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = r.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = r.title;
      li.append(a, ` (${r.overlapPct}% overlap: ${r.sharedTerms.join(', ')})`);
      ul.appendChild(li);
    }
    card.append(lbl, ul);
  }

  const sugLbl = document.createElement('p');
  sugLbl.className = 'block-label';
  sugLbl.textContent = 'Suggested Internal Links Not Yet Present';
  card.appendChild(sugLbl);

  if (analysis.suggestions.length === 0) {
    const p = document.createElement('p');
    p.className = 'body-copy';
    p.textContent = 'No unlinked related posts found in the sampled feed.';
    card.appendChild(p);
  } else {
    const ul = document.createElement('ul');
    ul.className = 'evidence-list';
    for (const s of analysis.suggestions) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = s.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = s.title;
      li.append(a, ` (shared topics: ${s.sharedTerms.join(', ')})`);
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
    empty.textContent = 'No saved audit history yet. Audit any page to start tracking before/after scores.';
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
    const titleLink = document.createElement('a');
    titleLink.href = latest.url;
    titleLink.target = '_blank';
    titleLink.rel = 'noopener noreferrer';
    titleLink.textContent = latest.title || urlKey;

    const statusKey = latest.riskLevel === 'high' ? 'fail' : latest.riskLevel === 'medium' ? 'warn' : 'pass';
    const deltaText = prev ? ` (${latest.overallScore - prev.overallScore >= 0 ? '+' : ''}${latest.overallScore - prev.overallScore})` : '';
    const badge = createBadge(STATUS_META[statusKey], `${latest.overallScore}/100${deltaText}`);
    top.append(titleLink, badge);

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
    link.textContent = `${doc.docTitle} — ${doc.section} ↗`;

    const quote = document.createElement('p');
    quote.className = 'doc-quote';
    quote.textContent = `"${doc.quote}"`;

    const meta = document.createElement('span');
    meta.className = 'doc-meta';
    meta.textContent = `Updated: ${doc.lastModified}`;

    card.append(link, quote, meta);
    docsCatalogListEl.appendChild(card);
  }
}

function switchTab(tabName) {
  activeTab = tabName;
  for (const btn of tabButtons) {
    const isSel = btn.dataset.tab === tabName;
    btn.setAttribute('aria-selected', String(isSel));
    if (isSel) {
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  const showChecks = tabName === 'all' || tabName === 'issues';
  panelChecks.hidden = !showChecks;
  panelSite.hidden = tabName !== 'site';
  panelHistory.hidden = tabName !== 'history';
  panelDocs.hidden = tabName !== 'docs';

  if (showChecks) {
    panelChecks.setAttribute('aria-labelledby', tabName === 'issues' ? 'tab-issues' : 'tab-all');
    renderFilteredChecks();
  }
}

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
    `# Google Quality & Anti-Slop Audit`,
    `- **URL:** ${audit.url}`,
    `- **Score:** ${audit.overallScore}/100 (${audit.riskLabel})`,
    `- **Detected Type:** ${audit.pageType}`,
    `- **Summary:** ${audit.riskSummary}`,
    ''
  ];

  for (const c of audit.checks) {
    lines.push(`## [${c.status.toUpperCase()}] ${c.title} (${c.score}/100)`);
    lines.push(`- **Finding:** ${c.summary}`);
    lines.push(`- **How to improve:** ${c.howToHumanize}`);
    lines.push(`- **Google Reference:** [${c.docRef.docTitle} — ${c.docRef.section}](${c.docRef.url})`);
    lines.push('');
  }
  return lines.join('\n');
}

let draftProvider = 'gemini';

function loadProviderInputs(providerId) {
  const cfg = getProviderConfig(providerId);
  draftProvider = cfg.id;
  const keys = settings?.aiKeysByProvider || {};
  const models = settings?.aiModelsByProvider || {};
  const endpoints = settings?.aiEndpointsByProvider || {};

  optAiModel.placeholder = cfg.defaultModel;
  optAiModel.value = models[cfg.id] || (settings?.aiProvider === cfg.id ? settings?.aiModel : '') || cfg.defaultModel;
  optAiKey.placeholder = cfg.keyPlaceholder;
  optAiKey.value = keys[cfg.id] ?? (settings?.aiProvider === cfg.id ? settings?.aiApiKey || '' : '');
  optAiEndpoint.value = endpoints[cfg.id] ?? (settings?.aiProvider === cfg.id ? settings?.aiEndpointOverride || '' : '');
  aiTestStatus.hidden = true;
}

function stashDraftProviderInputs() {
  if (!settings) return;
  settings.aiKeysByProvider = { ...(settings.aiKeysByProvider || {}), [draftProvider]: optAiKey.value.trim() };
  settings.aiModelsByProvider = { ...(settings.aiModelsByProvider || {}), [draftProvider]: optAiModel.value.trim() };
  settings.aiEndpointsByProvider = { ...(settings.aiEndpointsByProvider || {}), [draftProvider]: optAiEndpoint.value.trim() };
}

function syncSettingsFormUI() {
  optAutoAudit.checked = Boolean(settings.autoAudit);
  optTheme.value = settings.theme || 'auto';
  optTone.value = settings.promptTone || 'technical';
  optIncludeContent.checked = Boolean(settings.promptIncludeContent);
  optMaxChars.value = String(settings.promptMaxChars || 6000);
  optAiProvider.value = settings.aiProvider || 'gemini';
  loadProviderInputs(optAiProvider.value);
}

btnAudit.addEventListener('click', () => runPageAudit());
btnClearAudit.addEventListener('click', () => {
  void clearCurrentAudit({
    clearHighlights: true,
    clearSite: true,
    statusMessage: 'Audit cleared. Click Audit to run a fresh check.'
  });
});
btnClearReaudit.addEventListener('click', () => runPageAudit({ clearPreviousHistory: true }));
btnClearHighlights.addEventListener('click', clearPageHighlights);
btnScanSite.addEventListener('click', () => runSiteScan(false));
btnDeepAudit.addEventListener('click', () => runSiteScan(true));
btnAiReview.addEventListener('click', handleRunAiReview);

btnOpenGuide.addEventListener('click', () => openVisualGuide());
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
  const nextKeys = { ...(settings.aiKeysByProvider || {}), [pid]: '' };
  settings = await saveSettings({ aiApiKey: '', aiKeysByProvider: nextKeys });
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
    const res = await testProviderConnection({
      provider: pid,
      apiKey: optAiKey.value.trim(),
      model: optAiModel.value.trim() || cfg.defaultModel,
      endpointOverride: optAiEndpoint.value.trim()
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
  stashDraftProviderInputs();
  const pid = optAiProvider.value;
  const cfg = getProviderConfig(pid);
  settings = await saveSettings({
    autoAudit: optAutoAudit.checked,
    theme: optTheme.value,
    promptTone: optTone.value,
    promptIncludeContent: optIncludeContent.checked,
    promptMaxChars: Number(optMaxChars.value),
    aiProvider: pid,
    aiModel: optAiModel.value.trim() || cfg.defaultModel,
    aiApiKey: optAiKey.value.trim(),
    aiEndpointOverride: optAiEndpoint.value.trim(),
    aiKeysByProvider: settings.aiKeysByProvider,
    aiModelsByProvider: settings.aiModelsByProvider,
    aiEndpointsByProvider: settings.aiEndpointsByProvider
  });
  applyTheme(settings.theme);
});

btnExport.addEventListener('click', async () => {
  if (!currentAudit) return;
  try {
    await navigator.clipboard.writeText(buildMarkdownReport(currentAudit));
    const prev = btnExport.textContent;
    btnExport.textContent = 'Copied!';
    setTimeout(() => {
      btnExport.textContent = prev;
    }, 1800);
  } catch (err) {
    setStatusNotice(`Clipboard copy failed: ${err.message}`, true);
  }
});

btnCopyAllPrompt.addEventListener('click', async () => {
  if (!currentAudit) return;
  try {
    const promptText = buildEnhancementPrompt(currentAudit, currentSnapshot, getPromptOptions(null));
    await navigator.clipboard.writeText(promptText);
    const prev = btnCopyAllPrompt.textContent;
    btnCopyAllPrompt.textContent = 'Copied!';
    setTimeout(() => {
      btnCopyAllPrompt.textContent = prev;
    }, 1800);
  } catch (err) {
    setStatusNotice(`Clipboard copy failed: ${err.message}`, true);
  }
});

btnClearHistory.addEventListener('click', async () => {
  await clearAllHistory();
  await renderHistoryTab();
});

for (const btn of tabButtons) {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
}

async function handleTabContextChanged(message) {
  currentTabId = message.tabId;
  currentTabUrl = message.url || '';
  activeUrlEl.textContent = currentTabUrl || 'Waiting for active tab...';
  btnClearHighlights.hidden = true;

  if (message.autoAudit && isInspectableUrl(currentTabUrl)) {
    await runPageAudit();
    return;
  }

  if (currentAudit && normalizeUrlKey(currentTabUrl) !== normalizeUrlKey(currentAudit.url)) {
    await clearCurrentAudit({
      clearHighlights: false,
      clearSite: true,
      statusMessage: isInspectableUrl(currentTabUrl)
        ? 'Tab changed. Click Audit to inspect this page.'
        : ''
    });
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'TAB_CONTEXT_CHANGED') {
    void handleTabContextChanged(message);
  }
});

async function init() {
  settings = await loadSettings();
  applyTheme(settings.theme);
  renderDocsCatalog();
  await renderHistoryTab();
  await runPageAudit();
}

init();
