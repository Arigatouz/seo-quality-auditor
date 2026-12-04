import React from "react";
import { Video } from "@remotion/media";
import {
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  BrandLogoMark,
  CyberBackdrop,
  PillBadge,
} from "../components/ChromeFrame";
import { COLORS, FONTS } from "../theme";

export const IntroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // Syncs cleanly with the live Side Panel clip switching from AI Brochure draft (~13s) to Builder post
  const flipFrame = Math.round(durationInFrames * 0.56);
  const fixPhase = frame >= flipFrame;

  return (
    <CyberBackdrop accent={COLORS.cyan}>
      <div
        style={{
          position: "absolute",
          inset: "54px 72px 84px 72px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 24,
        }}
      >
        {/* Top brand lockup */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: interpolate(frame, [0, 16], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <BrandLogoMark size={62} />
            <div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 17,
                  letterSpacing: "0.14em",
                  color: COLORS.cyan,
                  fontWeight: 700,
                }}
              >
                CHROME SIDE PANEL EXTENSION · MANIFEST V3 · V1.1
              </div>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 34,
                  fontWeight: 800,
                }}
              >
                SEO Quality &amp; Anti-Slop Auditor
              </div>
            </div>
          </div>
          <PillBadge
            text="Live Extension Walkthrough · Narrated by AliG"
            tone="info"
            fontSize={19}
          />
        </div>

        {/* Center Hero Split: Hook on Left + Live Extension Side Panel Recording on Right */}
        <div
          style={{
            display: "flex",
            alignItems: "stretch",
            gap: 48,
            flex: 1,
            minHeight: 0,
          }}
        >
          <div
            style={{
              flex: "1 1 56%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 24,
              opacity: interpolate(frame, [6, 24], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(frame, [6, 24], ["0px 24px", "0px 0px"], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              }),
            }}
          >
            <h1
              style={{
                margin: 0,
                fontFamily: FONTS.display,
                fontSize: 74,
                fontWeight: 800,
                lineHeight: 1.08,
                color: COLORS.textPrimary,
              }}
            >
              Passing SEO tags can still hide{" "}
              <span style={{ color: fixPhase ? COLORS.mint : COLORS.crimson }}>
                {fixPhase ? "authentic voice." : "lifeless AI slop."}
              </span>
            </h1>
            <p
              style={{
                margin: 0,
                fontSize: 28,
                lineHeight: 1.42,
                color: COLORS.textSecondary,
                maxWidth: 820,
              }}
            >
              Watch the real Chrome Side Panel extension audit pages, highlight flaws live, edit SERP snippets, and scan entire site feeds locally with zero tracking.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 4 }}>
              <PillBadge text="16 Search SEO Rules" tone="info" fontSize={19} />
              <PillBadge text="6 Human Voice Rules" tone="pass" fontSize={19} />
              <PillBadge text="Chrome Built-in AI + 6 APIs" tone="warn" fontSize={19} />
              <PillBadge text="100% Local & Free" tone="neutral" fontSize={19} />
            </div>
          </div>

          {/* Right: Real Live Extension Side Panel Recording */}
          <div
            style={{
              flex: "0 0 560px",
              display: "flex",
              flexDirection: "column",
              borderRadius: 20,
              overflow: "hidden",
              backgroundColor: "#0c0d17",
              border: `2px solid ${fixPhase ? COLORS.mint : COLORS.cyan}`,
              boxShadow: fixPhase
                ? `0 0 48px ${COLORS.mint}2a`
                : `0 0 48px ${COLORS.cyan}2a`,
              scale: interpolate(frame, [10, 32], [0.94, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.spring({ damping: 200 }),
                output: "perceptual-scale",
              }),
              opacity: interpolate(frame, [10, 26], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <div
              style={{
                padding: "10px 16px",
                backgroundColor: "#111425",
                borderBottom: `1px solid ${COLORS.border}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  color: COLORS.textSecondary,
                }}
              >
                LIVE CHROME SIDE PANEL
              </span>
              <PillBadge
                text={fixPhase ? "Builder Post · High Voice" : "AI Draft · Slop Gap"}
                tone={fixPhase ? "pass" : "fail"}
                fontSize={14}
              />
            </div>
            <div style={{ flex: 1, overflow: "hidden", backgroundColor: "#0c0d17" }}>
              <Video
                src={staticFile("recordings/01-intro-panel.mp4")}
                muted
                objectFit="cover"
                style={{
                  width: "100%",
                  height: "100%",
                }}
              />
            </div>
          </div>
        </div>

        {/* Bottom preview strip */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 22px",
            borderRadius: 12,
            backgroundColor: COLORS.bgSurface,
            border: `1px solid ${COLORS.border}`,
            fontFamily: FONTS.mono,
            fontSize: 18,
            color: COLORS.textSecondary,
          }}
        >
          <span>BUILT BY ALIDEVHUB</span>
          <span style={{ color: COLORS.cyan }}>
            Up Next: Live Chrome Setup + All 12 Extension Features Recorded In Action
          </span>
          <span>26 VERIFIED GOOGLE DOCS</span>
        </div>
      </div>
    </CyberBackdrop>
  );
};
