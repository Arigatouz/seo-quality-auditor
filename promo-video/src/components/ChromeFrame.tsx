import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COLORS, FONTS } from "../theme";

export const BrandLogoMark: React.FC<{ readonly size?: number }> = ({
  size = 64,
}) => (
  <svg
    viewBox="0 0 48 48"
    width={size}
    height={size}
    style={{ display: "block", flexShrink: 0 }}
  >
    <path
      d="M 8 3 L 36 3 L 45 12 L 45 40 Q 45 45 40 45 L 8 45 Q 3 45 3 40 L 3 8 Q 3 3 8 3 Z"
      fill="#0c0c16"
      stroke="#2d324c"
      strokeWidth="1.8"
    />
    <line
      x1="29.5"
      y1="29.5"
      x2="37.5"
      y2="37.5"
      stroke="#ff00ff"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M 12.4 27.0 A 10.5 10.5 0 1 1 31.3 19.2"
      fill="none"
      stroke="#00f3ff"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
    <path
      d="M 30.7 24.9 A 10.5 10.5 0 0 1 17.1 30.7"
      fill="none"
      stroke="#ff00ff"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
    <path
      d="M 16.2 21.2 L 19.7 24.7 L 26.5 17.6"
      fill="none"
      stroke="#05ffa1"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const CyberBackdrop: React.FC<{
  readonly accent?: string;
  readonly children: React.ReactNode;
}> = ({ accent = COLORS.cyan, children }) => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgCanvas,
        color: COLORS.textPrimary,
        fontFamily: FONTS.body,
        overflow: "hidden",
      }}
    >
      {/* Subtle neon dot matrix */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `radial-gradient(circle, ${COLORS.border} 1.4px, transparent 1.4px)`,
          backgroundSize: "38px 38px",
          opacity: 0.45,
        }}
      />
      {/* Top-left accent radial glow */}
      <div
        style={{
          position: "absolute",
          top: -220,
          left: -180,
          width: 780,
          height: 780,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${accent}22 0%, transparent 66%)`,
        }}
      />
      {/* Bottom-right magenta radial glow */}
      <div
        style={{
          position: "absolute",
          bottom: -260,
          right: -180,
          width: 820,
          height: 820,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${COLORS.magenta}1c 0%, transparent 68%)`,
        }}
      />
      {/* Top neon accent hairline */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 5,
          background: `linear-gradient(90deg, ${COLORS.cyan}, ${COLORS.magenta}, ${COLORS.mint})`,
        }}
      />
      {children}
    </AbsoluteFill>
  );
};

export const AnimatedScoreRing: React.FC<{
  readonly targetScore: number;
  readonly startScore?: number;
  readonly startFrame?: number;
  readonly duration?: number;
  readonly label: string;
  readonly color: string;
  readonly size?: number;
}> = ({
  targetScore,
  startScore = 0,
  startFrame = 10,
  duration = 32,
  label,
  color,
  size = 180,
}) => {
  const frame = useCurrentFrame();
  const radius = 66;
  const circumference = 2 * Math.PI * radius;
  const currentScore = interpolate(
    frame,
    [startFrame, startFrame + duration],
    [startScore, targetScore],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    },
  );
  const clamped = Math.max(0, Math.min(100, currentScore));
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
      }}
    >
      <div
        style={{
          position: "relative",
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 160 160"
          style={{ rotate: "-90deg" }}
        >
          <circle
            cx={80}
            cy={80}
            r={radius}
            fill="none"
            stroke={COLORS.border}
            strokeWidth={12}
          />
          <circle
            cx={80}
            cy={80}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={12}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            fontFamily: FONTS.display,
            fontSize: Math.round(size * 0.31),
            fontWeight: 800,
            color,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {Math.round(clamped)}
        </div>
      </div>
      <div
        style={{
          fontFamily: FONTS.mono,
          fontSize: 19,
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: COLORS.textSecondary,
        }}
      >
        {label}
      </div>
    </div>
  );
};

export const PillBadge: React.FC<{
  readonly text: string;
  readonly tone?: "pass" | "warn" | "fail" | "info" | "neutral";
  readonly fontSize?: number;
}> = ({ text, tone = "info", fontSize = 18 }) => {
  const palette = {
    pass: { fg: COLORS.mint, bg: COLORS.passBg, border: COLORS.passBorder },
    warn: { fg: COLORS.yellow, bg: COLORS.warnBg, border: COLORS.warnBorder },
    fail: { fg: COLORS.crimson, bg: COLORS.failBg, border: COLORS.failBorder },
    info: { fg: COLORS.cyan, bg: COLORS.infoBg, border: COLORS.infoBorder },
    neutral: {
      fg: COLORS.textSecondary,
      bg: COLORS.bgCard,
      border: COLORS.border,
    },
  }[tone];

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "6px 14px",
        borderRadius: 8,
        fontFamily: FONTS.mono,
        fontSize,
        fontWeight: 700,
        color: palette.fg,
        backgroundColor: palette.bg,
        border: `1.5px solid ${palette.border}`,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </span>
  );
};
