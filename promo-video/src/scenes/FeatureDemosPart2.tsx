import React from "react";
import { Sequence, useVideoConfig } from "remotion";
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

export const Feature12Scene: React.FC = () => {
  const { fps, durationInFrames } = useVideoConfig();
  const splitAt = Math.round(10.0 * fps);

  return (
    <>
      <Sequence durationInFrames={splitAt} layout="none">
        <LiveBrowserStage
          indexLabel="FEATURE 12 / 12"
          title="Markdown Export, Dark/Light Themes & Bundled Docs"
          where="Toolbar -> Copy MD · Theme · Guide ?"
          addressUrl="https://alidevhub.dev/post/chain-angular-resources"
          accent={COLORS.violet}
          pageClip="recordings/14-f12-panel-page.mp4"
          panelClip="recordings/14-f12-panel-panel.mp4"
          focusWindows={[
            { startSec: 1.0, endSec: 9.5, target: "panel", zoom: 1.14 },
          ]}
          cues={[
            { startSec: 0, stepNum: "01", label: "Click Copy MD to export a full Dual-Score Markdown report" },
            { startSec: 4.2, stepNum: "02", label: "Toggle Dark (Neon-Noir) and High-Contrast Light themes live" },
          ]}
        />
      </Sequence>

      <Sequence
        from={splitAt}
        durationInFrames={Math.max(1, durationInFrames - splitAt)}
        layout="none"
      >
        <FullBrowserStage
          indexLabel="FEATURE 12 / 12 · DOCS"
          title="Visual Tour, SEO Mindmap & Pipeline"
          where="features.html · guide.html · pipeline.html"
          addressUrl="chrome-extension://seo-quality-auditor/docs/features.html"
          accent={COLORS.violet}
          videoClip="recordings/14-f12-docs.mp4"
          showSidePanelIndicator={false}
          cues={[
            { startSec: 0, stepNum: "01", label: "Explore Visual Tour & copy the Agent Spec (llms.txt)" },
            { startSec: 5.5, stepNum: "02", label: "Pan & zoom the SEO Rules Mindmap with verbatim 2026 Google quotes" },
            { startSec: 11.4, stepNum: "03", label: "Step through the interactive Mermaid Execution Pipeline" },
          ]}
        />
      </Sequence>
    </>
  );
};
