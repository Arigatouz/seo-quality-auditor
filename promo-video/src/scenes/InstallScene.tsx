import React from "react";
import { Sequence, useVideoConfig } from "remotion";
import { FullBrowserStage, LiveBrowserStage } from "../components/LiveBrowserStage";
import { COLORS } from "../theme";

export const InstallScene: React.FC = () => {
  const { fps, durationInFrames } = useVideoConfig();
  const splitAt = Math.round(8.2 * fps);

  return (
    <>
      <Sequence durationInFrames={splitAt} layout="none">
        <FullBrowserStage
          indexLabel="QUICK START · STEP 1"
          title="Install in Chrome & Pin the Neon Lens Icon"
          where="chrome://extensions · Toolbar Pin"
          addressUrl="chrome://extensions"
          accent={COLORS.mint}
          videoClip="recordings/02-install-ext.mp4"
          showSidePanelIndicator={false}
          pulseToolbarIcon
          cues={[
            { startSec: 0, stepNum: "01", label: "Load SEO Quality & Anti-Slop Auditor v1.1.0 in Chrome" },
            { startSec: 4.5, stepNum: "01", label: "Pin the neon lens icon to your Chrome toolbar" },
          ]}
        />
      </Sequence>

      <Sequence
        from={splitAt}
        durationInFrames={Math.max(1, durationInFrames - splitAt)}
        layout="none"
      >
        <LiveBrowserStage
          indexLabel="QUICK START · STEPS 2 & 3"
          title="Open Any Page, Click the Icon & Hit Audit"
          where="Toolbar Icon -> Side Panel -> Audit"
          addressUrl="https://alidevhub.dev/post/reactive-revolution"
          accent={COLORS.mint}
          pageClip="recordings/02-install-page.mp4"
          panelClip="recordings/02-install-panel.mp4"
          highlightToolbarIcon
          focusWindows={[
            { startSec: 5.8, endSec: 13.8, target: "panel", zoom: 1.1 },
          ]}
          cues={[
            { startSec: 0, stepNum: "02", label: "Open any article, docs page, or local preview" },
            { startSec: 5.2, stepNum: "03", label: "Click Audit (<5ms local engine with activeTab)" },
            { startSec: 9.2, stepNum: "DONE", label: "Dual Search SEO + Human Voice scorecards appear" },
          ]}
        />
      </Sequence>
    </>
  );
};
