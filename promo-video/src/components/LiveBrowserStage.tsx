import React from "react";
import { Video } from "@remotion/media";
import {
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS } from "../theme";
import { BrandLogoMark, CyberBackdrop, PillBadge } from "./ChromeFrame";

export type StepCue = {
  readonly startSec: number;
  readonly stepNum: string;
  readonly label: string;
  readonly url?: string;
};

export type CameraFocusWindow = {
  readonly startSec: number;
  readonly endSec: number;
  readonly target: "panel" | "page";
  readonly zoom?: number;
};

export type LiveBrowserStageProps = {
  readonly indexLabel: string;
  readonly title: string;
  readonly where: string;
  readonly addressUrl: string;
  readonly accent?: string;
  readonly pageClip: string;
  readonly panelClip: string;
  readonly pageStartFrame?: number;
  readonly panelStartFrame?: number;
  readonly cues: readonly StepCue[];
  readonly focusWindows?: readonly CameraFocusWindow[];
  readonly highlightToolbarIcon?: boolean;
};

const CameraMotionWrapper: React.FC<{
  readonly focusWindows?: readonly CameraFocusWindow[];
  readonly children: React.ReactNode;
}> = ({ focusWindows = [], children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  let activeScale = 1;
  let origin = "center center";

  for (const w of focusWindows) {
    const ramp = 0.55;
    if (sec >= w.startSec - ramp && sec <= w.endSec + ramp) {
      const enter = interpolate(sec, [w.startSec - ramp, w.startSec], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      });
      const exit = interpolate(sec, [w.endSec, w.endSec + ramp], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      });
      const strength = Math.min(enter, exit);
      const targetZoom = Math.min(w.zoom ?? 1.07, 1.08);
      activeScale = 1 + (targetZoom - 1) * strength;
      origin = w.target === "panel" ? "right top" : "left top";
      break;
    }
  }

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        transformOrigin: origin,
        scale: String(activeScale),
      }}
    >
      {children}
    </div>
  );
};

const FloatingStepCueBar: React.FC<{
  readonly cues: readonly StepCue[];
  readonly accent: string;
}> = ({ cues, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  let activeIdx = 0;
  for (let i = 0; i < cues.length; i++) {
    if (sec >= cues[i].startSec) activeIdx = i;
  }

  const cue = cues[activeIdx];
  if (!cue) return null;

  const cueLocalFrames = Math.max(0, frame - Math.round(cue.startSec * fps));

  return (
    <div
      style={{
        height: 44,
        flexShrink: 0,
        padding: "0 18px",
        backgroundColor: "#0c0f1d",
        borderTop: `1.5px solid ${COLORS.border}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          opacity: interpolate(cueLocalFrames, [0, 10], [0.35, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(cueLocalFrames, [0, 12], ["0px 6px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <span
          style={{
            padding: "3px 10px",
            borderRadius: 6,
            backgroundColor: accent,
            color: "#060811",
            fontFamily: FONTS.mono,
            fontSize: 15,
            fontWeight: 900,
            letterSpacing: "0.05em",
          }}
        >
          STEP {cue.stepNum}
        </span>
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: 21,
            fontWeight: 700,
            color: COLORS.textPrimary,
          }}
        >
          {cue.label}
        </span>
      </div>

      {/* Step progress dots */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {cues.map((c, idx) => (
          <span
            key={`${c.stepNum}-${idx}`}
            style={{
              width: idx === activeIdx ? 22 : 8,
              height: 8,
              borderRadius: 99,
              backgroundColor: idx === activeIdx ? accent : idx < activeIdx ? COLORS.mint : COLORS.borderBright,
            }}
          />
        ))}
      </div>
    </div>
  );
};

export const ChromeWindowHeaderBar: React.FC<{
  readonly addressUrl: string;
  readonly accent?: string;
  readonly showSidePanelIndicator?: boolean;
  readonly pulseToolbarIcon?: boolean;
}> = ({
  addressUrl,
  accent = COLORS.cyan,
  showSidePanelIndicator = true,
  pulseToolbarIcon = false,
}) => {
  const frame = useCurrentFrame();
  const pulse = pulseToolbarIcon
    ? 0.55 + 0.45 * Math.sin((frame / 10) * Math.PI)
    : 1;

  return (
    <div
      style={{
        height: 44,
        flexShrink: 0,
        padding: "0 16px",
        backgroundColor: "#0e1120",
        borderBottom: `1.5px solid ${COLORS.border}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
      }}
    >
      {/* Window traffic lights */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: COLORS.crimson }} />
        <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: COLORS.yellow }} />
        <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: COLORS.mint }} />
      </div>

      {/* Omnibox URL pill */}
      <div
        style={{
          flex: 1,
          maxWidth: 980,
          height: 30,
          padding: "0 14px",
          borderRadius: 8,
          backgroundColor: "#070912",
          border: `1px solid ${COLORS.border}`,
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontFamily: FONTS.mono,
          fontSize: 15,
          color: COLORS.textSecondary,
        }}
      >
        <span style={{ color: COLORS.mint, fontWeight: 700 }}>●</span>
        <span style={{ color: COLORS.textPrimary }}>{addressUrl}</span>
      </div>

      {/* Pinned extension toolbar icon */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "4px 10px",
            borderRadius: 8,
            backgroundColor: showSidePanelIndicator ? `${accent}1c` : COLORS.bgCard,
            border: `1.5px solid ${showSidePanelIndicator ? accent : COLORS.border}`,
            boxShadow: pulseToolbarIcon ? `0 0 ${Math.round(18 * pulse)}px ${accent}` : "none",
          }}
        >
          <BrandLogoMark size={22} />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 14,
              fontWeight: 700,
              color: showSidePanelIndicator ? accent : COLORS.textSecondary,
            }}
          >
            {showSidePanelIndicator ? "Side Panel Open" : "Extension Pinned"}
          </span>
        </div>
      </div>
    </div>
  );
};

export const LiveBrowserStage: React.FC<LiveBrowserStageProps> = ({
  indexLabel,
  title,
  where,
  addressUrl,
  accent = COLORS.cyan,
  pageClip,
  panelClip,
  cues,
  focusWindows = [],
  highlightToolbarIcon = false,
}) => {
  const frame = useCurrentFrame();

  return (
    <CyberBackdrop accent={accent}>
      <div
        style={{
          position: "absolute",
          inset: "24px 48px 72px 48px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {/* Compact single-row Chapter Identity Header */}
        <div
          style={{
            height: 52,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            opacity: interpolate(frame, [0, 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 900,
                padding: "6px 13px",
                borderRadius: 8,
                backgroundColor: accent,
                color: "#060811",
                letterSpacing: "0.05em",
                flexShrink: 0,
              }}
            >
              {indexLabel}
            </span>
            <h2
              style={{
                margin: 0,
                fontFamily: FONTS.display,
                fontSize: 30,
                fontWeight: 800,
                color: COLORS.textPrimary,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <div
              style={{
                padding: "6px 13px",
                borderRadius: 8,
                backgroundColor: COLORS.bgCard,
                border: `1px solid ${COLORS.borderBright}`,
                fontFamily: FONTS.mono,
                fontSize: 16,
                color: COLORS.cyan,
              }}
            >
              <span style={{ color: COLORS.textMuted }}>WHERE: </span>
              <span>{where}</span>
            </div>
            <PillBadge text="● LIVE EXTENSION" tone="pass" fontSize={15} />
          </div>
        </div>

        {/* Full Live Split-Browser Window (1824 x 914) */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            borderRadius: 16,
            overflow: "hidden",
            border: `2px solid ${COLORS.borderBright}`,
            boxShadow: `0 18px 50px rgba(0, 0, 0, 0.65), 0 0 36px ${accent}1a`,
            backgroundColor: "#070912",
            position: "relative",
          }}
        >
          <ChromeWindowHeaderBar
            addressUrl={addressUrl}
            accent={accent}
            showSidePanelIndicator
            pulseToolbarIcon={highlightToolbarIcon}
          />

          <div
            style={{
              flex: 1,
              position: "relative",
              overflow: "hidden",
              backgroundColor: "#070912",
            }}
          >
            <CameraMotionWrapper focusWindows={focusWindows}>
              {/* Left: Real Live Webpage Recording (1168 x 870 exact ratio) */}
              <div
                style={{
                  width: 1168,
                  height: "100%",
                  flexShrink: 0,
                  overflow: "hidden",
                  backgroundColor: "#080912",
                }}
              >
                <Video
                  src={staticFile(pageClip)}
                  muted
                  objectFit="cover"
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                />
              </div>

              {/* Crisp Neon Chrome Side Panel Divider */}
              <div
                style={{
                  width: 2,
                  height: "100%",
                  flexShrink: 0,
                  background: `linear-gradient(180deg, ${accent}, ${COLORS.borderBright})`,
                }}
              />

              {/* Right: Real Live Extension Side Panel Recording (654 x 870 exact ratio) */}
              <div
                style={{
                  flex: 1,
                  height: "100%",
                  overflow: "hidden",
                  backgroundColor: "#0c0d17",
                }}
              >
                <Video
                  src={staticFile(panelClip)}
                  muted
                  objectFit="cover"
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                />
              </div>
            </CameraMotionWrapper>
          </div>

          <FloatingStepCueBar cues={cues} accent={accent} />
        </div>
      </div>
    </CyberBackdrop>
  );
};

export const FullBrowserStage: React.FC<{
  readonly indexLabel: string;
  readonly title: string;
  readonly where: string;
  readonly addressUrl: string;
  readonly accent?: string;
  readonly videoClip: string;
  readonly cues: readonly StepCue[];
  readonly showSidePanelIndicator?: boolean;
  readonly pulseToolbarIcon?: boolean;
}> = ({
  indexLabel,
  title,
  where,
  addressUrl,
  accent = COLORS.cyan,
  videoClip,
  cues,
  showSidePanelIndicator = false,
  pulseToolbarIcon = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  let activeUrl = addressUrl;
  for (const cue of cues) {
    if (sec >= cue.startSec && cue.url) {
      activeUrl = cue.url;
    }
  }

  return (
    <CyberBackdrop accent={accent}>
      <div
        style={{
          position: "absolute",
          inset: "24px 48px 72px 48px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div
          style={{
            height: 52,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            opacity: interpolate(frame, [0, 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 900,
                padding: "6px 13px",
                borderRadius: 8,
                backgroundColor: accent,
                color: "#060811",
                letterSpacing: "0.05em",
                flexShrink: 0,
              }}
            >
              {indexLabel}
            </span>
            <h2
              style={{
                margin: 0,
                fontFamily: FONTS.display,
                fontSize: 30,
                fontWeight: 800,
                color: COLORS.textPrimary,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <div
              style={{
                padding: "6px 13px",
                borderRadius: 8,
                backgroundColor: COLORS.bgCard,
                border: `1px solid ${COLORS.borderBright}`,
                fontFamily: FONTS.mono,
                fontSize: 16,
                color: COLORS.cyan,
              }}
            >
              <span style={{ color: COLORS.textMuted }}>WHERE: </span>
              <span>{where}</span>
            </div>
            <PillBadge text="● LIVE EXTENSION" tone="pass" fontSize={15} />
          </div>
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            borderRadius: 16,
            overflow: "hidden",
            border: `2px solid ${COLORS.borderBright}`,
            boxShadow: `0 18px 50px rgba(0, 0, 0, 0.65), 0 0 36px ${accent}1a`,
            backgroundColor: "#070912",
            position: "relative",
          }}
        >
          <ChromeWindowHeaderBar
            addressUrl={activeUrl}
            accent={accent}
            showSidePanelIndicator={showSidePanelIndicator}
            pulseToolbarIcon={pulseToolbarIcon}
          />
          <div style={{ flex: 1, position: "relative", overflow: "hidden", backgroundColor: "#080912" }}>
            <Video
              src={staticFile(videoClip)}
              muted
              objectFit="contain"
              style={{
                width: "100%",
                height: "100%",
              }}
            />
          </div>

          <FloatingStepCueBar cues={cues} accent={accent} />
        </div>
      </div>
    </CyberBackdrop>
  );
};
