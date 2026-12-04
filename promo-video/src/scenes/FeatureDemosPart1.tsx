import React from "react";
import { LiveBrowserStage } from "../components/LiveBrowserStage";
import { COLORS } from "../theme";

export const Feature01Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 01 / 12"
    title="Dual Scorecards: Search SEO (16) + Human Voice (6)"
    where="Top Bar -> Audit · SEO / Issues / Voice"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.cyan}
    pageClip="recordings/03-f01-scorecards-page.mp4"
    panelClip="recordings/03-f01-scorecards-panel.mp4"
    focusWindows={[
      { startSec: 4.8, endSec: 23.5, target: "panel", zoom: 1.12 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Click Audit in the top bar of the Side Panel" },
      { startSec: 5.5, stepNum: "02", label: "Compare Search SEO (16 rules) vs Human Voice (6 rules) + 4 Pillars" },
      { startSec: 14.0, stepNum: "03", label: "Open Issues & Voice tabs for measured vs expected proof" },
    ]}
  />
);

export const Feature02Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 02 / 12"
    title="6-Rule Human Voice & Anti-Slop Detector"
    where="Voice Tab · Settings (⚙) -> Voice Profile"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.magenta}
    pageClip="recordings/04-f02-voice-page.mp4"
    panelClip="recordings/04-f02-voice-panel.mp4"
    focusWindows={[
      { startSec: 2.0, endSec: 28.0, target: "panel", zoom: 1.13 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Inspect all 6 deterministic craft rules in the Voice tab" },
      { startSec: 9.5, stepNum: "02", label: "Spot clichés, Roman-numeral outlines, and brochure hype" },
      { startSec: 18.0, stepNum: "03", label: "Switch Auto, Builder, Editorial, or Reference profiles in Settings" },
    ]}
  />
);

export const Feature03Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 03 / 12"
    title="Live Authoring Workbench & <5ms SERP Pixel Meter"
    where="Tab -> Workbench"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.orange}
    pageClip="recordings/05-f03-workbench-page.mp4"
    panelClip="recordings/05-f03-workbench-panel.mp4"
    focusWindows={[
      { startSec: 2.2, endSec: 28.0, target: "panel", zoom: 1.15 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Open Workbench: title, H1, description, and prose prefill live" },
      { startSec: 7.2, stepNum: "02", label: "Edit Title & Meta to bring the 600px SERP meter from red to green" },
      { startSec: 20.5, stepNum: "03", label: "Copy auto-measured <img> tags and safe BlogPosting JSON-LD" },
    ]}
  />
);

export const Feature04Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 04 / 12"
    title="Single-Element Spotlight ↗ & Live Page Highlights"
    where="Finding Row -> Spotlight ↗ · Clear highlights"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.violet}
    pageClip="recordings/06-f04-spotlight-page.mp4"
    panelClip="recordings/06-f04-spotlight-panel.mp4"
    cues={[
      { startSec: 0, stepNum: "01", label: "Expand any failing SEO or Voice check card" },
      { startSec: 4.5, stepNum: "02", label: "Click Spotlight ↗: the live webpage scrolls & highlights that exact node" },
      { startSec: 15.0, stepNum: "03", label: "Spotlight un-dimensioned images, then click Clear highlights" },
    ]}
  />
);

export const Feature05Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 05 / 12"
    title="Fluff-Cut & Socratic [YOUR_TAKE] Humanizer Prompts"
    where="Voice Tab -> Copy [YOUR_TAKE] Prompt"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.cyan}
    pageClip="recordings/07-f05-socratic-page.mp4"
    panelClip="recordings/07-f05-socratic-panel.mp4"
    focusWindows={[
      { startSec: 2.0, endSec: 24.5, target: "panel", zoom: 1.14 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Review flagged brochure phrases marked for direct fluff-cut" },
      { startSec: 9.5, stepNum: "02", label: "Click Copy [YOUR_TAKE] Prompt for targeted reflection questions" },
      { startSec: 15.5, stepNum: "03", label: "Fill in real lived trade-offs without invented AI war stories" },
    ]}
  />
);

export const Feature06Scene: React.FC = () => (
  <LiveBrowserStage
    indexLabel="FEATURE 06 / 12"
    title="Quote-Verified AI Critic (Local + 6 APIs)"
    where="Settings (⚙) -> AI Provider · AI Review"
    addressUrl="https://alidevhub.dev/post/reactive-revolution"
    accent={COLORS.yellow}
    pageClip="recordings/08-f06-ai-critic-page.mp4"
    panelClip="recordings/08-f06-ai-critic-panel.mp4"
    focusWindows={[
      { startSec: 1.5, endSec: 26.0, target: "panel", zoom: 1.08 },
    ]}
    cues={[
      { startSec: 0, stepNum: "01", label: "Pick Chrome Built-in AI or 6 BYO-key APIs with session-only storage" },
      { startSec: 10.2, stepNum: "02", label: "Click Test Connection, save, and launch AI Review" },
      { startSec: 15.0, stepNum: "03", label: "Live timer & Cancel button; unverified quotes are auto-dropped" },
    ]}
  />
);
