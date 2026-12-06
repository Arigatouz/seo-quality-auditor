import React from "react";
import { Audio } from "@remotion/media";
import { Composition, Folder, Sequence, staticFile } from "remotion";
import { SeoAuditorGuideVideo } from "./SeoAuditorGuideVideo";
import { IntroScene } from "./scenes/IntroScene";
import { InstallScene } from "./scenes/InstallScene";
import {
  Feature01Scene,
  Feature03Scene,
  Feature04Scene,
  Feature06Scene,
} from "./scenes/FeatureDemosPart1";
import { Feature12AScene, Feature12BScene } from "./scenes/FeatureDemosPart2";
import { OutroScene } from "./scenes/OutroScene";
import { FPS, HEIGHT, WIDTH } from "./theme";
import { VOICE_CHAPTERS, VOICE_TOTAL_FRAMES } from "./voiceManifest";
import { CHAPTER_CAPTIONS } from "./captionsData";
import { NeonCaptionsOverlay } from "./components/NeonCaptionsOverlay";

function withChapterVoice(Scene: React.FC, chapterIdx: number): React.FC {
  const ch = VOICE_CHAPTERS[chapterIdx];
  const useLeftStage =
    ch.id !== "01-intro" &&
    ch.id !== "02-install" &&
    ch.id !== "14b-f12-interactive-guide" &&
    ch.id !== "15-outro";
  const VoicedChapter: React.FC = () => (
    <>
      <Scene />
      <Sequence
        name={`AliG Voice & Captions: ${ch.label}`}
        from={ch.audioStartOffsetFrames}
        durationInFrames={ch.audioDurationFrames + 10}
        layout="none"
      >
        <Audio src={staticFile(ch.audioFile)} volume={1} />
        <NeonCaptionsOverlay
          captions={CHAPTER_CAPTIONS[ch.id] || []}
          align={useLeftStage ? "left-stage" : "center"}
        />
      </Sequence>
    </>
  );
  return VoicedChapter;
}

const IntroVoiced = withChapterVoice(IntroScene, 0);
const QuickStartVoiced = withChapterVoice(InstallScene, 1);
const Feature01Voiced = withChapterVoice(Feature01Scene, 2);
const Feature03Voiced = withChapterVoice(Feature03Scene, 4);
const Feature04Voiced = withChapterVoice(Feature04Scene, 5);
const Feature06Voiced = withChapterVoice(Feature06Scene, 7);
const Feature12AVoiced = withChapterVoice(Feature12AScene, 13);
const Feature12BVoiced = withChapterVoice(Feature12BScene, 14);
const OutroVoiced = withChapterVoice(OutroScene, 15);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SeoAuditorCompleteGuide"
        component={SeoAuditorGuideVideo}
        durationInFrames={VOICE_TOTAL_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Folder name="Chapters">
        <Composition
          id="Intro"
          component={IntroVoiced}
          durationInFrames={VOICE_CHAPTERS[0].sceneDurationFrames}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="QuickStart"
          component={QuickStartVoiced}
          durationInFrames={VOICE_CHAPTERS[1].sceneDurationFrames}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="Feature01DualScorecards"
          component={Feature01Voiced}
          durationInFrames={VOICE_CHAPTERS[2].sceneDurationFrames}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="Feature03Workbench"
          component={Feature03Voiced}
          durationInFrames={VOICE_CHAPTERS[4].sceneDurationFrames}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="Feature04Spotlight"
          component={Feature04Voiced}
          durationInFrames={VOICE_CHAPTERS[5].sceneDurationFrames}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="Feature06AiCritic"
          component={Feature06Voiced}
          durationInFrames={VOICE_CHAPTERS[7].sceneDurationFrames}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="Feature12AThemesDocs"
          component={Feature12AVoiced}
          durationInFrames={VOICE_CHAPTERS[13].sceneDurationFrames}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="Feature12BInteractiveGuide"
          component={Feature12BVoiced}
          durationInFrames={VOICE_CHAPTERS[14].sceneDurationFrames}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
        <Composition
          id="Outro"
          component={OutroVoiced}
          durationInFrames={VOICE_CHAPTERS[15].sceneDurationFrames}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
        />
      </Folder>
    </>
  );
};
