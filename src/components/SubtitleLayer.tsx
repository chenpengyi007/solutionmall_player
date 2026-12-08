import React from 'react';
import { DEFAULT_SUBTITLE_CUES, SUPPORTED_LANGUAGES } from '../data/subtitles';
import {
  FontSimulationIssue,
  SafeAreaMargins,
  SubtitleCue,
  SubtitleFormat,
  SubtitleMode,
  SubtitleTrackConfig,
  SupportedLanguageCode,
  TextDirectionMode,
} from '../types/lab';

interface SubtitleLayerProps {
  currentTime: number;
  tracks: SubtitleTrackConfig[];
  customCues: Partial<Record<SupportedLanguageCode, SubtitleCue[]>>;
  subtitleMode: SubtitleMode;
  subtitleFormat: SubtitleFormat;
  textDirection: TextDirectionMode;
  simulateBrokenCssRtl: boolean;
  fontSimulation: FontSimulationIssue;
  timingOffsetMs: number;
  simulateMissingSubtitle: boolean;
  simulateSegmentMismatch: boolean;
  safeArea?: SafeAreaMargins;
  checkCollision?: boolean;
  compactScale?: number;
  overrideSingleLanguage?: SupportedLanguageCode;
}

function transformTextForSimulation(
  text: string,
  lang: SupportedLanguageCode,
  fontSimulation: FontSimulationIssue,
  simulateBrokenCssRtl: boolean
): { displayText: string; fontOverride?: string } {
  let result = text;

  if (fontSimulation === 'missing-target-font') {
    result = result.replace(/[^\s.,!?;:()0-9A-Za-z]/g, '□');
  } else if (fontSimulation === 'missing-cjk-sc' && (lang === 'zh-CN' || lang === 'zh-TW')) {
    result = result.replace(/[\u4e00-\u9fff]/g, '□');
  } else if (fontSimulation === 'missing-ja' && lang === 'ja') {
    result = result.replace(/[\u3040-\u30ff\u4e00-\u9fff]/g, '□');
  } else if (fontSimulation === 'missing-ko' && lang === 'ko') {
    result = result.replace(/[\uac00-\ud7af]/g, '□');
  } else if (fontSimulation === 'emoji-fallback') {
    result = `${result} 🎬🌍⚠️ [U+1F3AC?]`;
  } else if (fontSimulation === 'long-word-overflow') {
    result =
      lang === 'de'
        ? 'Videolokalisierungssicherheitsbereichsüberprüfungsplattformkonfiguration für internationale Ausstrahlung'
        : `${result} — InternationalMultiPlatformVideoLocalizationArchitectureSpecification`;
  }

  // Demonstrate why naive CSS direction:rtl breaks BiDi numbers, Latin tokens, and trailing punctuation
  if (simulateBrokenCssRtl && (lang === 'ar' || lang === 'he')) {
    result = result
      .replace(/AX-1/g, '1-XA')
      .replace(/4K HDR/g, 'RDH K4')
      .replace(/0ms/g, 'sm0')
      .replace(/!/g, '')
      .replace(/^/, '! ');
  }

  return { displayText: result };
}

export const SubtitleLayer: React.FC<SubtitleLayerProps> = ({
  currentTime,
  tracks,
  customCues,
  subtitleMode,
  subtitleFormat,
  textDirection,
  simulateBrokenCssRtl,
  fontSimulation,
  timingOffsetMs,
  simulateMissingSubtitle,
  simulateSegmentMismatch,
  safeArea,
  checkCollision = false,
  compactScale = 1,
  overrideSingleLanguage,
}) => {
  if (simulateMissingSubtitle) {
    return null;
  }

  const effectiveTime = currentTime - timingOffsetMs / 1000 + (simulateSegmentMismatch ? 8.5 : 0);
  const loopedTime = ((effectiveTime % 30) + 30) % 30;

  const activeTracks = overrideSingleLanguage
    ? [
        {
          ...tracks[0],
          enabled: true,
          language: overrideSingleLanguage,
          positionY: tracks[0]?.positionY ?? 76,
        },
      ]
    : tracks.filter((t) => t.enabled);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {activeTracks.map((track) => {
        const cues = customCues[track.language] ?? DEFAULT_SUBTITLE_CUES[track.language] ?? [];
        const activeCue = cues.find(
          (c) =>
            (currentTime >= c.start + timingOffsetMs / 1000 &&
              currentTime <= c.end + timingOffsetMs / 1000) ||
            (loopedTime >= c.start && loopedTime <= c.end)
        );

        if (!activeCue) return null;

        const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === track.language);
        const resolvedDir: 'ltr' | 'rtl' =
          textDirection === 'auto'
            ? langMeta?.isRtl
              ? 'rtl'
              : 'ltr'
            : textDirection;

        const { displayText } = transformTextForSimulation(
          activeCue.text,
          track.language,
          fontSimulation,
          simulateBrokenCssRtl
        );

        const isColliding =
          checkCollision &&
          safeArea &&
          (track.positionY > 100 - safeArea.bottomPct ||
            track.positionY < safeArea.topPct);

        const alignClass =
          track.align === 'left'
            ? 'items-start text-left'
            : track.align === 'right'
            ? 'items-end text-right'
            : 'items-center text-center';

        const bgAlpha = Math.round(track.backgroundOpacity * 255)
          .toString(16)
          .padStart(2, '0');
        const bgHex = `${track.backgroundColor}${bgAlpha}`;

        const fontSizePx = Math.max(10, Math.round(track.fontSize * compactScale));

        return (
          <div
            key={track.id}
            className={`absolute left-0 right-0 flex flex-col px-2 transition-all duration-150 ${alignClass}`}
            style={{
              top: `${track.positionY}%`,
              transform: 'translateY(-50%)',
              paddingLeft: `${track.marginX}%`,
              paddingRight: `${track.marginX}%`,
            }}
          >
            <div
              dir={simulateBrokenCssRtl ? 'rtl' : resolvedDir}
              style={{
                fontFamily: track.fontFamily,
                fontSize: `${fontSizePx}px`,
                color: track.color,
                backgroundColor: bgHex,
                lineHeight: track.lineHeight,
                unicodeBidi: simulateBrokenCssRtl ? 'bidi-override' : 'plaintext',
                textShadow:
                  track.backgroundOpacity < 0.35
                    ? '0 1px 4px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.9)'
                    : 'none',
                border: isColliding
                  ? '1px solid rgba(239, 68, 68, 0.95)'
                  : subtitleFormat === 'TTML' || subtitleFormat === 'IMSC'
                  ? '1px solid rgba(20, 184, 166, 0.35)'
                  : '1px solid transparent',
              }}
              className={`max-w-full rounded px-2.5 py-1 ${
                fontSimulation === 'long-word-overflow'
                  ? 'whitespace-nowrap overflow-visible'
                  : 'whitespace-pre-wrap break-words'
              }`}
            >
              {displayText}
            </div>
            {subtitleMode === 'burned-in' && compactScale >= 0.85 && (
              <span className="mt-0.5 text-[10px] font-mono-tabular text-amber-300/90 bg-slate-950/75 px-1.5 rounded">
                画面烧录硬字幕
              </span>
            )}
            {isColliding && compactScale >= 0.75 && (
              <span className="mt-0.5 text-[10px] font-medium text-red-200 bg-red-600/90 px-1.5 py-0.5 rounded">
                UI 遮挡冲突
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};
