import React from "react";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  Track,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS, TRANSITION_FRAMES } from "./theme";
import { VOICE_CHAPTERS } from "./voiceManifest";
import { CHAPTER_CAPTIONS } from "./captionsData";
import { NeonCaptionsOverlay } from "./components/NeonCaptionsOverlay";
import { IntroScene } from "./scenes/IntroScene";
import { InstallScene } from "./scenes/InstallScene";
import {
  Feature01Scene,
  Feature02Scene,
  Feature03Scene,
  Feature04Scene,
  Feature05Scene,
  Feature06Scene,
} from "./scenes/FeatureDemosPart1";
import {
  Feature07Scene,
  Feature08Scene,
  Feature09Scene,
  Feature10Scene,
  Feature11Scene,
  Feature12AScene,
  Feature12BScene,
} from "./scenes/FeatureDemosPart2";
import { OutroScene } from "./scenes/OutroScene";

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const ChapterProgressHud: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  let currentLabel = VOICE_CHAPTERS[0].label;
  for (const ch of VOICE_CHAPTERS) {
    if (frame >= ch.startFrame) {
      currentLabel = ch.label;
    }
  }

  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames - 1)) * 100);

  return (
    <div
      style={{
        position: "absolute",
        left: 84,
        right: 84,
        bottom: 24,
        height: 44,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        gap: 8,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: FONTS.mono,
          fontSize: 17,
          color: COLORS.textSecondary,
        }}
      >
        <span>
          <strong style={{ color: COLORS.cyan }}>SEO QUALITY &amp; ANTI-SLOP AUDITOR</strong>
          {" · "}
          <span style={{ color: COLORS.textPrimary }}>{currentLabel}</span>
        </span>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {formatClock(frame / fps)} / {formatClock(durationInFrames / fps)}
        </span>
      </div>
      <div
        style={{
          height: 5,
          borderRadius: 99,
          backgroundColor: COLORS.border,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: "100%",
            background: `linear-gradient(90deg, ${COLORS.cyan}, ${COLORS.magenta}, ${COLORS.mint})`,
          }}
        />
      </div>
    </div>
  );
};

export const SeoAuditorGuideVideo: React.FC = () => {
  const d = (idx: number) => VOICE_CHAPTERS[idx].sceneDurationFrames;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgCanvas }}>
      <TransitionSeries>
        <TransitionSeries.Sequence name="Intro: The Slop Gap" durationInFrames={d(0)}>
          <IntroScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Quick Start (3 Steps)" durationInFrames={d(1)}>
          <InstallScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 01: Dual Scorecards" durationInFrames={d(2)}>
          <Feature01Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 02: Human Voice Detector" durationInFrames={d(3)}>
          <Feature02Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 03: Authoring Workbench" durationInFrames={d(4)}>
          <Feature03Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 04: Spotlight & Highlighter" durationInFrames={d(5)}>
          <Feature04Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 05: Socratic Prompts" durationInFrames={d(6)}>
          <Feature05Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 06: Quote-Verified AI Critic" durationInFrames={d(7)}>
          <Feature06Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 07: Site Feed & Sitemap Scanner" durationInFrames={d(8)}>
          <Feature07Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 08: Multi-Post Deep Audit" durationInFrames={d(9)}>
          <Feature08Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 09: Link Gaps & Cannibalization" durationInFrames={d(10)}>
          <Feature09Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 10: Dual History & Re-Audit" durationInFrames={d(11)}>
          <Feature10Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 11: Core Web Vitals & UX" durationInFrames={d(12)}>
          <Feature11Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 12A: Copy MD, Themes & 2026 Docs" durationInFrames={d(13)}>
          <Feature12AScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Feature 12B: Visual Tour, Mindmap, Pipeline & Agent Spec" durationInFrames={d(14)}>
          <Feature12BScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence name="Outro: Summary & Get Started" durationInFrames={d(15)}>
          <OutroScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Frame-locked AliG ElevenLabs Voiceover + Neon-Noir Word Captions */}
      <Track name="AliG Voiceover & Captions">
        {VOICE_CHAPTERS.map((ch) => {
          const useLeftStage =
            ch.id !== "01-intro" &&
            ch.id !== "02-install" &&
            ch.id !== "14b-f12-interactive-guide" &&
            ch.id !== "15-outro";
          return (
            <Sequence
              key={ch.id}
              name={`Voice + Captions: ${ch.label}`}
              from={ch.startFrame + ch.audioStartOffsetFrames}
              durationInFrames={ch.audioDurationFrames + 10}
              layout="none"
            >
              <Audio src={staticFile(ch.audioFile)} volume={1} />
              <NeonCaptionsOverlay
                captions={CHAPTER_CAPTIONS[ch.id] || []}
                align={useLeftStage ? "left-stage" : "center"}
              />
            </Sequence>
          );
        })}
      </Track>

      {/* Subtle tactile SFX cues on chapter transitions */}
      <Track name="Chapter SFX">
        {VOICE_CHAPTERS.slice(1).map((ch, idx) => (
          <Sequence
            key={`sfx-${ch.id}`}
            from={ch.startFrame}
            durationInFrames={36}
            layout="none"
          >
            <Audio
              src={staticFile(
                idx === VOICE_CHAPTERS.length - 2
                  ? "sfx/ding.wav"
                  : idx % 2 === 0
                    ? "sfx/whoosh.wav"
                    : "sfx/switch.wav",
              )}
              volume={idx === VOICE_CHAPTERS.length - 2 ? 0.12 : 0.08}
            />
          </Sequence>
        ))}
      </Track>

      <ChapterProgressHud />
    </AbsoluteFill>
  );
};
