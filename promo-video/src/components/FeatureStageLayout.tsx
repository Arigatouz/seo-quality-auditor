import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../theme";
import { CyberBackdrop, PillBadge } from "./ChromeFrame";

export type FeatureStageProps = {
  readonly indexLabel: string;
  readonly category: string;
  readonly title: string;
  readonly where: string;
  readonly tagline: string;
  readonly steps: readonly [string, string, string];
  readonly proTip: string;
  readonly accent?: string;
  readonly demo: React.ReactNode;
};

export const FeatureStageLayout: React.FC<FeatureStageProps> = ({
  indexLabel,
  category,
  title,
  where,
  tagline,
  steps,
  proTip,
  accent = COLORS.cyan,
  demo,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Divide the scene smoothly across the 3 how-to steps so each step lights up in sequence
  const step1At = Math.round(1.4 * fps);
  const step2At = Math.round(durationInFrames * 0.34);
  const step3At = Math.round(durationInFrames * 0.62);
  const tipAt = Math.round(durationInFrames * 0.76);

  const activeStep = frame >= step3At ? 2 : frame >= step2At ? 1 : 0;

  return (
    <CyberBackdrop accent={accent}>
      <div
        style={{
          position: "absolute",
          inset: "58px 84px 86px 84px",
          display: "flex",
          gap: 44,
          alignItems: "stretch",
        }}
      >
        {/* Left Column: Feature Identity + Exact Step-by-Step How to Use */}
        <div
          style={{
            flex: "0 0 43%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 20,
          }}
        >
          {/* Header block */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              opacity: interpolate(frame, [0, 14], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(frame, [0, 16], ["0px 18px", "0px 0px"], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              }),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 20,
                  fontWeight: 800,
                  padding: "6px 14px",
                  borderRadius: 8,
                  backgroundColor: accent,
                  color: "#060811",
                  letterSpacing: "0.06em",
                }}
              >
                {indexLabel}
              </span>
              <PillBadge text={category} tone="neutral" fontSize={18} />
            </div>

            <h2
              style={{
                margin: 0,
                fontFamily: FONTS.display,
                fontSize: 48,
                fontWeight: 800,
                lineHeight: 1.12,
                letterSpacing: "0.01em",
                color: COLORS.textPrimary,
              }}
            >
              {title}
            </h2>

            <p
              style={{
                margin: 0,
                fontSize: 24,
                lineHeight: 1.38,
                color: COLORS.textSecondary,
              }}
            >
              {tagline}
            </p>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "9px 14px",
                borderRadius: 10,
                backgroundColor: COLORS.bgCard,
                border: `1px solid ${COLORS.borderBright}`,
                fontFamily: FONTS.mono,
                fontSize: 18,
                color: COLORS.cyan,
                alignSelf: "flex-start",
              }}
            >
              <span style={{ color: COLORS.textMuted }}>WHERE:</span>
              <span>{where}</span>
            </div>
          </div>

          {/* Numbered How-to-Use Steps */}
          <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: accent,
              }}
            >
              HOW TO USE IT (STEP BY STEP)
            </div>

            {steps.map((stepText, idx) => {
              const appearFrame = idx === 0 ? step1At : idx === 1 ? step2At : step3At;
              const isCurrent = activeStep === idx;
              const isDone = activeStep > idx;
              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 14,
                    padding: "14px 18px",
                    borderRadius: 12,
                    backgroundColor: isCurrent ? `${accent}16` : COLORS.bgSurface,
                    border: `1.5px solid ${
                      isCurrent
                        ? accent
                        : isDone
                          ? COLORS.passBorder
                          : COLORS.border
                    }`,
                    opacity: interpolate(
                      frame,
                      [Math.max(0, appearFrame - 18), appearFrame],
                      [0.35, 1],
                      {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      },
                    ),
                    translate: interpolate(
                      frame,
                      [Math.max(0, appearFrame - 18), appearFrame],
                      ["-12px 0px", "0px 0px"],
                      {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                        easing: Easing.bezier(0.16, 1, 0.3, 1),
                      },
                    ),
                  }}
                >
                  <span
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: FONTS.mono,
                      fontSize: 18,
                      fontWeight: 800,
                      backgroundColor: isCurrent
                        ? accent
                        : isDone
                          ? COLORS.mint
                          : COLORS.bgCard,
                      color: isCurrent || isDone ? "#060811" : COLORS.textSecondary,
                    }}
                  >
                    {isDone ? "✓" : `0${idx + 1}`}
                  </span>
                  <span
                    style={{
                      fontSize: 23,
                      lineHeight: 1.35,
                      color: isCurrent ? COLORS.textPrimary : COLORS.textSecondary,
                      fontWeight: isCurrent ? 600 : 400,
                    }}
                  >
                    {stepText}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Pro Tip Banner */}
          <div
            style={{
              padding: "14px 18px",
              borderRadius: 12,
              backgroundColor: COLORS.infoBg,
              border: `1.5px solid ${COLORS.infoBorder}`,
              fontSize: 21,
              lineHeight: 1.35,
              color: COLORS.textPrimary,
              opacity: interpolate(frame, [tipAt - 12, tipAt + 6], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(
                frame,
                [tipAt - 12, tipAt + 6],
                ["0px 14px", "0px 0px"],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(0.16, 1, 0.3, 1),
                },
              ),
            }}
          >
            <strong style={{ color: COLORS.cyan }}>Pro Tip: </strong>
            {proTip}
          </div>
        </div>

        {/* Right Column: Live Animated Product Demo Stage */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            borderRadius: 20,
            backgroundColor: COLORS.bgSurface,
            border: `2px solid ${COLORS.borderBright}`,
            boxShadow: `0 0 42px ${accent}1a`,
            overflow: "hidden",
            opacity: interpolate(frame, [4, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            scale: interpolate(frame, [4, 24], [0.96, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({ damping: 200 }),
              output: "perceptual-scale",
            }),
          }}
        >
          {demo}
        </div>
      </div>
    </CyberBackdrop>
  );
};
