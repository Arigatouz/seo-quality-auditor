import React from "react";
import { Video } from "@remotion/media";
import { Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import {
  BrandLogoMark,
  CyberBackdrop,
  PillBadge,
} from "../components/ChromeFrame";
import { COLORS, FONTS } from "../theme";

const PILLARS = [
  {
    stat: "16 + 6",
    label: "Dual Rulesets",
    sub: "Search SEO & CWV + Human Voice Anti-Slop",
    color: COLORS.cyan,
    activeStartSec: 0.3,
    activeEndSec: 4.6,
  },
  {
    stat: "0 Keys",
    label: "Chrome Built-in AI",
    sub: "Local Gemini Nano + 6 cloud APIs",
    color: COLORS.magenta,
    activeStartSec: 4.6,
    activeEndSec: 8.5,
  },
  {
    stat: "50 / 50",
    label: "Automated Tests",
    sub: "1:1 DOM/HTML parity + 26 verified Google docs",
    color: COLORS.mint,
    activeStartSec: 8.5,
    activeEndSec: 10.8,
  },
  {
    stat: "100%",
    label: "Local & Private",
    sub: "Zero telemetry · MIT Open Source",
    color: COLORS.yellow,
    activeStartSec: 10.8,
    activeEndSec: 14.1,
  },
] as const;

export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const ctaActive = sec >= 14.1;

  return (
    <CyberBackdrop accent={COLORS.cyan}>
      <div
        style={{
          position: "absolute",
          inset: "48px 84px 250px 84px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          gap: 28,
        }}
      >
        {/* Top Hero + Live Recording Montage Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 44,
          }}
        >
          <div
            style={{
              flex: "1 1 56%",
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 16,
              opacity: interpolate(frame, [0, 18], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <BrandLogoMark size={74} />
              <PillBadge text="OPEN SOURCE · MIT LICENSE · V1.1.0" tone="pass" fontSize={18} />
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: FONTS.display,
                fontSize: 66,
                fontWeight: 800,
                lineHeight: 1.08,
              }}
            >
              SEO Quality &amp; Anti-Slop Auditor
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 27,
                lineHeight: 1.4,
                color: COLORS.textSecondary,
                maxWidth: 820,
              }}
            >
              Publish technical writing that passes Search quality checks and still sounds like a real human engineer wrote it.
            </p>
          </div>

          {/* Live PiP Preview of Interactive Docs */}
          <div
            style={{
              flex: "0 0 640px",
              height: 315,
              borderRadius: 16,
              overflow: "hidden",
              border: `2px solid ${COLORS.cyan}`,
              boxShadow: `0 0 38px ${COLORS.cyan}24`,
              backgroundColor: "#0a0c16",
              opacity: interpolate(frame, [10, 26], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <Video
              src={staticFile("recordings/14b-f12-interactive-guide.mp4")}
              muted
              loop
              objectFit="cover"
              style={{
                width: "100%",
                height: "100%",
              }}
            />
          </div>
        </div>

        {/* 4 Summary Pillars */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 22,
            width: "100%",
          }}
        >
          {PILLARS.map((p, idx) => {
            const isHighlighted = sec >= p.activeStartSec && sec < p.activeEndSec;
            const enterOpacity = interpolate(frame, [10 + idx * 6, 24 + idx * 6], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <div
                key={p.label}
                style={{
                  padding: "22px 20px",
                  borderRadius: 16,
                  backgroundColor: isHighlighted ? `${p.color}16` : COLORS.bgSurface,
                  border: `2px solid ${isHighlighted ? p.color : `${p.color}55`}`,
                  boxShadow: isHighlighted
                    ? `0 0 34px ${p.color}44, inset 0 0 22px ${p.color}18`
                    : "none",
                  transform: isHighlighted ? "scale(1.045) translateY(-4px)" : "scale(1)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  gap: 8,
                  opacity: enterOpacity,
                  translate: interpolate(
                    frame,
                    [10 + idx * 6, 24 + idx * 6],
                    ["0px 20px", "0px 0px"],
                    {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: Easing.bezier(0.16, 1, 0.3, 1),
                    },
                  ),
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 44,
                    fontWeight: 800,
                    color: p.color,
                    textShadow: isHighlighted ? `0 0 18px ${p.color}88` : "none",
                  }}
                >
                  {p.stat}
                </div>
                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 24,
                    fontWeight: 700,
                  }}
                >
                  {p.label}
                </div>
                <div
                  style={{
                    fontSize: 18,
                    lineHeight: 1.35,
                    color: isHighlighted ? COLORS.textPrimary : COLORS.textSecondary,
                  }}
                >
                  {p.sub}
                </div>
              </div>
            );
          })}
        </div>

        {/* CTA Footer (glows in sync with "Install SEO Quality & Anti-Slop Auditor, built by AliDevHub") */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px 32px",
            borderRadius: 14,
            backgroundColor: ctaActive ? `${COLORS.cyan}1a` : COLORS.bgCard,
            border: `2px solid ${ctaActive ? COLORS.cyan : COLORS.borderBright}`,
            boxShadow: ctaActive
              ? `0 0 46px ${COLORS.cyan}55, inset 0 0 24px ${COLORS.cyan}1c`
              : `0 0 22px ${COLORS.cyan}1a`,
            transform: ctaActive ? "scale(1.02)" : "scale(1)",
            opacity: interpolate(frame, [30, 48], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 23,
              fontWeight: 700,
              color: ctaActive ? COLORS.textPrimary : COLORS.cyan,
            }}
          >
            Install Free · Built by <strong style={{ color: COLORS.cyan }}>AliDevHub</strong> · v1.1.0 · alidevhub.com
          </span>
        </div>
      </div>
    </CyberBackdrop>
  );
};
