import React, { useMemo } from "react";
import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import {
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS } from "../theme";

export type NeonCaptionsOverlayProps = {
  readonly captions: readonly Caption[];
  readonly align?: "left-stage" | "center";
};

export const NeonCaptionsOverlay: React.FC<NeonCaptionsOverlayProps> = ({
  captions,
  align = "center",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  const { pages } = useMemo(
    () =>
      createTikTokStyleCaptions({
        captions: captions.map((c) => ({
          ...c,
          pageBreakAfter: /[.!?]$/.test(c.text.trim()),
        })),
        combineTokensWithinMilliseconds: 2400,
      }),
    [captions],
  );

  const activePage = useMemo(() => {
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const nextPage = pages[i + 1];
      const pageEndMs = nextPage
        ? Math.min(nextPage.startMs, page.startMs + page.durationMs + 280)
        : page.startMs + page.durationMs + 350;
      if (currentMs >= page.startMs - 40 && currentMs <= pageEndMs) {
        return page;
      }
    }
    return null;
  }, [pages, currentMs]);

  if (!activePage) return null;

  const localFrames = Math.max(0, ((currentMs - activePage.startMs) / 1000) * fps);
  const enterOpacity = interpolate(localFrames, [0, 3], [0.78, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const enterTranslate = interpolate(localFrames, [0, 7], ["0px 8px", "0px 0px"], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const containerStyle: React.CSSProperties =
    align === "left-stage"
      ? {
          position: "absolute",
          left: 72,
          width: 1116,
          bottom: 172,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
          zIndex: 40,
        }
      : {
          position: "absolute",
          left: 160,
          right: 160,
          bottom: 158,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
          zIndex: 40,
        };

  return (
    <div style={containerStyle}>
      <div
        style={{
          position: "relative",
          maxWidth: 1080,
          padding: "13px 26px 14px",
          borderRadius: 14,
          backgroundColor: "rgba(8, 9, 18, 0.96)",
          border: `1.5px solid ${COLORS.infoBorder}`,
          boxShadow:
            "0 14px 36px rgba(0, 0, 0, 0.72), 0 0 24px rgba(0, 243, 255, 0.16)",
          overflow: "hidden",
          opacity: enterOpacity,
          translate: enterTranslate,
        }}
      >
        {/* Neon cyan -> magenta -> mint top accent hairline matching brand tokens */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, ${COLORS.cyan}, ${COLORS.magenta}, ${COLORS.mint})`,
          }}
        />

        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 30,
            fontWeight: 700,
            lineHeight: 1.32,
            letterSpacing: "0.01em",
            textAlign: "center",
            whiteSpace: "pre-wrap",
          }}
        >
          {activePage.tokens.map((token, idx) => {
            const isCurrent =
              currentMs >= token.fromMs - 30 && currentMs <= token.toMs + 60;
            const isSpoken = currentMs > token.toMs + 60;

            return (
              <span
                key={`${token.fromMs}-${idx}`}
                style={{
                  color: isCurrent
                    ? COLORS.cyan
                    : isSpoken
                      ? COLORS.textPrimary
                      : COLORS.textSecondary,
                  backgroundColor: isCurrent
                    ? "rgba(0, 243, 255, 0.14)"
                    : "transparent",
                  borderRadius: isCurrent ? 6 : 0,
                  padding: isCurrent ? "1px 4px" : 0,
                  textShadow: isCurrent
                    ? "0 0 14px rgba(0, 243, 255, 0.5)"
                    : "none",
                }}
              >
                {token.text}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
