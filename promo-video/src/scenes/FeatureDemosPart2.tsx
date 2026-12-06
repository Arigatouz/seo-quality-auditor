import React from "react";
import { FullBrowserStage, LiveBrowserStage } from "../components/LiveBrowserStage";
import { COLORS } from "../theme";

export const Feature07Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 07 / 12"
    title="Site-Wide Feed & Sitemap Scanner (Migration-Aware)"
    where="Tab -> Site & Links -> Scan Feed"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.cyan}
    pageClip="recordings/09-f07-site-scanner-page.mp4"
    panelClip="recordings/09-f07-site-scanner-panel.mp4"
    focusWindows={[
      { startSec: 3.0, endSec: 25.5, target: "panel", zoom: 1.14 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Switch to Site & Links on any page of your domain" },
      { startSec: 5.0, stepNum: "02", label: "Click Scan Feed for same-origin RSS, sitemap, and robots.txt discovery" },
      { startSec: 11.5, stepNum: "03", label: "One-time CMS batch imports are recognized with zero false spam alerts" },
    ]}
  />
);

export const Feature08Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 08 / 12"
    title="Multi-Post Deep Audit & Markdown / CSV / JSON Exports"
    where="Site & Links -> Deep Audit (10 / 25 / All)"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.mint}
    pageClip="recordings/10-f08-deep-audit-page.mp4"
    panelClip="recordings/10-f08-deep-audit-panel.mp4"
    focusWindows={[
      { startSec: 2.5, endSec: 28.5, target: "panel", zoom: 1.15 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Select 10, 25, or All URLs and click Deep Audit" },
      { startSec: 6.5, stepNum: "02", label: "5-worker static HTML parity pool ranks every post weakest-first" },
      { startSec: 21.0, stepNum: "03", label: "Export prioritized backlog as Markdown, formula-safe CSV, or JSON" },
    ]}
  />
);

export const Feature09Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 09 / 12"
    title="Internal Link Gaps & Keyword Cannibalization"
    where="Site & Links (Below Deep Audit Table)"
    addressUrl="https://alidevhub.dev/post/angular-signals-guide-2026"
    accent={COLORS.magenta}
    pageClip="recordings/11-f09-link-gaps-page.mp4"
    panelClip="recordings/11-f09-link-gaps-panel.mp4"
    focusWindows={[
      { startSec: 1.5, endSec: 20.5, target: "panel", zoom: 1.15 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Scroll below Deep Audit to inspect Missing Internal Cross-Links" },
      { startSec: 10.5, stepNum: "02", label: "Spot 45%+ title overlaps flagged as Potential Keyword Cannibalization" },
    ]}
  />
);

export const Feature10Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 10 / 12"
    title="Dual Score History & Clean Re-Audit"
    where="History Tab · Toolbar -> Clear & Re-audit"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.mint}
    pageClip="recordings/12-f10-history-page.mp4"
    panelClip="recordings/12-f10-history-panel.mp4"
    focusWindows={[
      { startSec: 8.5, endSec: 24.0, target: "panel", zoom: 1.12 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Edit the draft, then click Re-audit on the same URL" },
      { startSec: 8.0, stepNum: "02", label: "Watch separate +SEO and +Voice delta pills appear live" },
      { startSec: 13.5, stepNum: "03", label: "Inspect 10 local runs in History or reset with Clear & Re-audit" },
    ]}
  />
);

export const Feature11Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 11 / 12"
    title="Core Web Vitals & Technical UX Guardrails"
    where="SEO Tab -> Core Web Vitals · Canonical · Image Alt"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.cyan}
    pageClip="recordings/13-f11-cwv-page.mp4"
    panelClip="recordings/13-f11-cwv-panel.mp4"
    cues={[
      { startSec: 0, stepNum: "01", label: "Click once on the page to sample INP, then click Audit" },
      { startSec: 7.2, stepNum: "02", label: "Expand Core Web Vitals for buffered LCP, INP, CLS & TTFB timings" },
      { startSec: 14.5, stepNum: "03", label: "Verify X-Robots-Tag headers, viewport, and Spotlight broken 404 images" },
    ]}
  />
);

export const Feature12AScene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 12A / 12"
    title="Markdown Export, Dark/Light Themes & 2026 Docs Tab"
    where="Toolbar -> Copy MD · Theme · 2026 Docs"
    addressUrl="https://alidevhub.dev/post/chain-angular-resources"
    accent={COLORS.violet}
    pageClip="recordings/14a-f12-themes-docs-page.mp4"
    panelClip="recordings/14a-f12-themes-docs-panel.mp4"
    focusWindows={[
      { startSec: 4.5, endSec: 19.8, target: "panel", zoom: 1.08 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Export Markdown, switch themes, and read verified 2026 docs" },
      { startSec: 5.6, stepNum: "02", label: "Click Copy MD in the toolbar for a full dual-score report" },
      { startSec: 9.7, stepNum: "03", label: "Toggle smoothly between Dark and High-Contrast Light themes" },
      { startSec: 13.5, stepNum: "04", label: "Open the 2026 Docs tab for verbatim Google Search Central quotes" },
    ]}
  />
);

export const Feature12BScene: React.FC = () => (
  <FullBrowserStage
    indexLabel="FEATURE 12B / 12 · GUIDE"
    title="Interactive Guide: Tour, Mindmap, Pipeline & Agent Spec"
    where="Toolbar -> Guide ? · 3 Offline Playbooks"
    addressUrl="chrome-extension://seo-quality-auditor/docs/features.html"
    accent={COLORS.cyan}
    videoClip="recordings/14b-f12-interactive-guide.mp4"
    showSidePanelIndicator={false}
    cues={[
      {
        startSec: 0,
        stepNum: "01",
        label: "Click Guide ? to open three interactive offline playbooks",
        url: "chrome-extension://seo-quality-auditor/docs/features.html",
      },
      {
        startSec: 7.2,
        stepNum: "02",
        label: "Test dual rings and highlights side by side in the Visual Tour",
        url: "chrome-extension://seo-quality-auditor/docs/features.html",
      },
      {
        startSec: 12.8,
        stepNum: "03",
        label: "Pan and zoom the SEO Mindmap to inspect every rule and official quote",
        url: "chrome-extension://seo-quality-auditor/docs/guide.html",
      },
      {
        startSec: 19.0,
        stepNum: "04",
        label: "Step through the Mermaid Execution Pipeline and local data flow",
        url: "chrome-extension://seo-quality-auditor/docs/pipeline.html",
      },
      {
        startSec: 23.4,
        stepNum: "05",
        label: "Switch to Agent Spec to copy Markdown (llms.txt) or JSON",
        url: "chrome-extension://seo-quality-auditor/docs/features.html#agent-spec",
      },
    ]}
  />
);
