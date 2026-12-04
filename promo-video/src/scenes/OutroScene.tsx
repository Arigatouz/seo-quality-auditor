import React from "react";
import { Video } from "@remotion/media";
import { Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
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
  },
  {
    stat: "0 Keys",
    label: "Chrome Built-in AI",
    sub: "Local Gemini Nano + 6 BYO-key cloud providers",
    color: COLORS.magenta,
  },
  {
    stat: "50 / 50",
    label: "Automated Tests",
    sub: "1:1 DOM/HTML parity + 26 verified Google docs",
    color: COLORS.mint,
  },
  {
    stat: "100%",
    label: "Local & Private",
    sub: "Zero developer telemetry · MIT Open Source",
    color: COLORS.yellow,
  },
] as const;

export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <CyberBackdrop accent={COLORS.cyan}>
      <div
        style={{
          position: "absolute",
          inset: "58px 84px 86px 84px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 24,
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
              src={staticFile("recordings/14-f12-docs.mp4")}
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
          {PILLARS.map((p, idx) => (
            <div
              key={p.label}
              style={{
                padding: "24px 20px",
                borderRadius: 16,
                backgroundColor: COLORS.bgSurface,
                border: `1.5px solid ${p.color}66`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: 8,
                opacity: interpolate(frame, [18 + idx * 8, 34 + idx * 8], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                translate: interpolate(
                  frame,
                  [18 + idx * 8, 34 + idx * 8],
                  ["0px 22px", "0px 0px"],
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
                  color: COLORS.textSecondary,
                }}
              >
                {p.sub}
              </div>
            </div>
          ))}
        </div>

        {/* CTA Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px 32px",
            borderRadius: 14,
            backgroundColor: COLORS.bgCard,
            border: `2px solid ${COLORS.cyan}`,
            boxShadow: `0 0 36px ${COLORS.cyan}26`,
            opacity: interpolate(frame, [42, 64], [0, 1], {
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
              color: COLORS.cyan,
            }}
          >
            Built by AliDevHub · v1.1.0 · alidevhub.com
          </span>
        </div>
      </div>
    </CyberBackdrop>
  );
};
