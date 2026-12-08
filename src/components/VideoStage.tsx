import Hls from 'hls.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Loader2, Move, SlidersHorizontal } from 'lucide-react';
import { getPlacementProfile, getPlatformProfile, PLATFORM_PROFILES } from '../data/platforms';
import { SUPPORTED_LANGUAGES } from '../data/subtitles';
import { useLabStore } from '../store/useLabStore';
import {
  AspectRatioPresetId,
  DisplayFitMode,
  MultiPlatformSlot,
  MultiSlotQuickMode,
  PlatformId,
  SupportedLanguageCode,
} from '../types/lab';
import {
  computeAspectGeometry,
  getAspectNumericRatio,
  runLiveDiagnostics,
} from '../utils/diagnostics';
import { computeStreamingComplexity } from '../utils/streamingMetrics';
import { PlatformOverlay } from './PlatformOverlay';
import { SubtitleLayer } from './SubtitleLayer';

interface VideoStageProps {
  onOpenSnapshot?: () => void;
}

interface FittedVideoBoxProps {
  ratio: number;
  className?: string;
  style?: React.CSSProperties;
  onMouseDown?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onMouseMove?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onMouseUp?: () => void;
  onMouseLeave?: () => void;
  children: React.ReactNode;
}

const FittedVideoBox: React.FC<FittedVideoBoxProps> = ({
  ratio,
  className = '',
  style,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onMouseLeave,
  children,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [hostSize, setHostSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      setHostSize({ w: rect.width, h: rect.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const safeRatio = ratio > 0 ? ratio : 16 / 9;
  let boxStyle: React.CSSProperties;
  if (hostSize.w > 0 && hostSize.h > 0) {
    const hostRatio = hostSize.w / hostSize.h;
    if (hostRatio > safeRatio) {
      const h = Math.floor(hostSize.h);
      const w = Math.floor(h * safeRatio);
      boxStyle = { width: `${w}px`, height: `${h}px` };
    } else {
      const w = Math.floor(hostSize.w);
      const h = Math.floor(w / safeRatio);
      boxStyle = { width: `${w}px`, height: `${h}px` };
    }
  } else {
    boxStyle = {
      aspectRatio: `${safeRatio}`,
      width: safeRatio >= 1 ? '100%' : 'auto',
      height: safeRatio < 1 ? '100%' : 'auto',
      maxWidth: '100%',
      maxHeight: '100%',
    };
  }

  return (
    <div
      ref={hostRef}
      className="w-full h-full flex items-center justify-center min-h-0 min-w-0 overflow-hidden"
    >
      <div
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseLeave}
        className={className}
        style={{ ...boxStyle, ...style }}
      >
        {children}
      </div>
    </div>
  );
};

function getStreamingFilterStyle(
  resolution: string,
  colorStandard: string,
  toneMappingEnabled: boolean,
  networkCondition: string,
  effectiveBpp: number
): React.CSSProperties {
  const filters: string[] = [];

  if (resolution === '360p') {
    filters.push('blur(1.2px)');
  } else if (resolution === '480p') {
    filters.push('blur(0.55px)');
  }

  if (effectiveBpp < 0.036) {
    filters.push('blur(0.75px) contrast(1.08)');
  } else if (effectiveBpp < 0.068) {
    filters.push('blur(0.25px)');
  }

  if (colorStandard !== 'SDR (BT.709)' && !toneMappingEnabled) {
    // Conceptual simulation of un-tonemapped HDR PQ played on SDR panel
    filters.push('contrast(0.74) saturate(0.62) brightness(1.14)');
  } else if (colorStandard !== 'SDR (BT.709)' && toneMappingEnabled) {
    filters.push('contrast(1.06) saturate(1.12)');
  }

  if (networkCondition === 'packet-loss') {
    filters.push('contrast(1.15)');
  }

  return filters.length > 0 ? { filter: filters.join(' ') } : {};
}

export const VideoStage: React.FC<VideoStageProps> = () => {
  const state = useLabStore();
  const {
    activeLab,
    mediaSources,
    activeMediaId,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    volume,
    muted,
    aspect,
    platformId,
    placementId,
    overlay,
    multiPlatformCount,
    multiSlots,
    singlePlayerMode,
    subtitleMode,
    subtitleFormat,
    textDirection,
    simulateBrokenCssRtl,
    fontSimulation,
    subtitleTimingOffsetMs,
    simulateMissingSubtitle,
    simulateSegmentMismatch,
    tracks,
    customCues,
    audio,
    streaming,
    mediaError,
    fullscreenRequestCount,
    seekSeq,
    setCurrentTime,
    setDuration,
    setPlaybackPlaying,
    setPlaybackStateLabel,
    setMediaError,
    updateActiveMediaMetadata,
    updateAspect,
    updateMultiSlot,
    updateStreaming,
  } = state;

  const activeMedia = useMemo(
    () => mediaSources.find((m) => m.id === activeMediaId) ?? mediaSources[0],
    [mediaSources, activeMediaId]
  );

  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const masterVideoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [draggingCrop, setDraggingCrop] = useState(false);
  const [draggingSplit, setDraggingSplit] = useState(false);

  // Fullscreen handler
  useEffect(() => {
    if (fullscreenRequestCount === 0) return;
    const el = stageContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [fullscreenRequestCount]);

  // Seek sync for real HTML5 / HLS video
  useEffect(() => {
    if (seekSeq === 0) return;
    const video = masterVideoRef.current;
    if (video && activeMedia.kind !== 'preset') {
      video.currentTime = currentTime;
    }
  }, [seekSeq]);

  // Master HTML5 Video & HLS.js loader for local-file / url / hls
  useEffect(() => {
    const video = masterVideoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (activeMedia.kind === 'preset' || !activeMedia.url) {
      video.removeAttribute('src');
      video.load();
      return;
    }

    setMediaError(null);
    setPlaybackStateLabel('Buffering');

    if (activeMedia.kind === 'hls' || activeMedia.url.includes('.m3u8')) {
      if (Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true });
        hlsRef.current = hls;
        hls.loadSource(activeMedia.url);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (isPlaying) video.play().catch(() => {});
        });
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (data.fatal) {
            setMediaError(`HLS 流加载失败 (${data.details})，请检查 CORS 或流地址有效性。`);
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = activeMedia.url;
      } else {
        setMediaError('当前浏览器不支持 HLS (.m3u8) 媒体播放。');
      }
    } else {
      video.src = activeMedia.url;
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeMedia.id, activeMedia.kind, activeMedia.url]);

  // Sync play/pause, rate, volume, mute to real HTML5 <video>
  useEffect(() => {
    const video = masterVideoRef.current;
    if (!video || activeMedia.kind === 'preset') return;
    video.playbackRate = playbackRate;
    video.volume = volume;
    video.muted = muted;
    if (isPlaying) {
      video.play().catch(() => {
        setPlaybackPlaying(false);
      });
    } else {
      video.pause();
    }
  }, [activeMedia.kind, isPlaying, playbackRate, volume, muted]);

  // Master timeline loop for preset procedural video
  useEffect(() => {
    if (activeMedia.kind !== 'preset') return;
    if (!isPlaying) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      const store = useLabStore.getState();
      if (store.isPlaying) {
        const isStalled =
          store.streaming.networkCondition === 'cdn-failure' ||
          store.streaming.networkCondition === 'missing-segment';
        if (!isStalled) {
          const nextTime = (store.currentTime + dt * store.playbackRate) % store.duration;
          store.setCurrentTime(nextTime);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeMedia.kind, isPlaying]);

  // Simulated ABR bandwidth & buffer jitter when Streaming Lab network condition changes
  useEffect(() => {
    const net = streaming.networkCondition;
    if (net === 'excellent') {
      updateStreaming({ simulatedBandwidthMbps: 24.5, bufferHealthSec: 18.0 });
    } else if (net === 'limited-bandwidth') {
      updateStreaming({
        simulatedBandwidthMbps: 2.2,
        bufferHealthSec: 4.5,
        resolution: streaming.abrMode === 'automatic' ? '480p' : streaming.resolution,
        rebufferingCount: streaming.abrMode === 'manual' ? streaming.rebufferingCount + 1 : streaming.rebufferingCount,
      });
    } else if (net === 'high-latency') {
      updateStreaming({ simulatedBandwidthMbps: 8.4, bufferHealthSec: 6.2, streamLatencySec: 7.4 });
    } else if (net === 'packet-loss') {
      updateStreaming({ simulatedBandwidthMbps: 5.1, bufferHealthSec: 3.1, rebufferingCount: streaming.rebufferingCount + 1 });
    } else if (net === 'cdn-failure' || net === 'missing-segment') {
      updateStreaming({ simulatedBandwidthMbps: 0, bufferHealthSec: 0, rebufferingCount: streaming.rebufferingCount + 1 });
    }
  }, [streaming.networkCondition, streaming.abrMode]);

  const platform = getPlatformProfile(platformId);
  const placement = getPlacementProfile(platformId, placementId);
  const srcW = activeMedia.sourceWidth ?? 1920;
  const srcH = activeMedia.sourceHeight ?? 1080;
  const geom = computeAspectGeometry(srcW, srcH, aspect);
  const singlePlayerFindings = useMemo(() => {
    if (activeLab !== 'single-player') return [];
    return runLiveDiagnostics({
      media: activeMedia,
      platformId,
      placementId,
      aspect,
      overlay,
      subtitleMode,
      subtitleFormat,
      textDirection,
      simulateBrokenCssRtl,
      fontSimulation,
      subtitleTimingOffsetMs,
      tracks,
      audio,
      streaming,
    }).filter((f) => f.severity === 'Error' || f.severity === 'Warning');
  }, [
    activeLab,
    activeMedia,
    platformId,
    placementId,
    aspect,
    overlay,
    subtitleMode,
    subtitleFormat,
    textDirection,
    simulateBrokenCssRtl,
    fontSimulation,
    subtitleTimingOffsetMs,
    tracks,
    audio,
    streaming,
  ]);
  const streamingMetrics = useMemo(
    () =>
      computeStreamingComplexity(
        streaming,
        activeMedia.frameRate ?? 30,
        activeMedia.duration
      ),
    [streaming, activeMedia.frameRate, activeMedia.duration]
  );
  const filterStyle = getStreamingFilterStyle(
    streaming.resolution,
    streaming.colorStandard,
    streaming.toneMappingEnabled,
    streaming.networkCondition,
    streamingMetrics.effectiveBpp
  );

  // Helper to render the visual media surface (either live HTML5 <video> or procedural broadcast frame)
  const renderMediaFrame = (
    fitMode: DisplayFitMode,
    cropX: number,
    cropY: number,
    zoom: number,
    includeBurnedInSubs: boolean,
    isMasterSlot = false
  ) => {
    const objectFitClass =
      fitMode === 'contain' || fitMode === 'original'
        ? 'object-contain'
        : fitMode === 'stretch'
        ? 'object-fill'
        : 'object-cover';

    const objectPosition = `${cropX}% ${cropY}%`;
    const scaleTransform =
      fitMode === 'smart-crop' || fitMode === 'cover' ? `scale(${zoom})` : undefined;

    // Ken Burns subtle motion for procedural presets so the video feels alive
    const motionOffsetX =
      activeMedia.kind === 'preset' ? Math.sin(currentTime * 0.45) * 1.2 : 0;
    const motionScale =
      activeMedia.kind === 'preset' ? 1.02 + Math.sin(currentTime * 0.3) * 0.015 : 1;

    if (activeMedia.kind !== 'preset') {
      return (
        <div className="relative w-full h-full overflow-hidden" style={filterStyle}>
          {isMasterSlot ? (
            <video
              ref={masterVideoRef}
              playsInline
              className={`w-full h-full ${objectFitClass}`}
              style={{
                objectPosition,
                transform: scaleTransform,
                transformOrigin: objectPosition,
              }}
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                setDuration(v.duration || 30);
                setPlaybackStateLabel(isPlaying ? 'Playing' : 'Paused');
                const w = v.videoWidth || null;
                const h = v.videoHeight || null;
                const ratioLabel =
                  w && h
                    ? Math.abs(w / h - 16 / 9) < 0.05
                      ? '16:9'
                      : Math.abs(w / h - 9 / 16) < 0.05
                      ? '9:16'
                      : `${w}:${h}`
                    : 'Unknown';
                updateActiveMediaMetadata({
                  sourceWidth: w,
                  sourceHeight: h,
                  sourceAspectLabel: ratioLabel,
                  duration: v.duration || 30,
                });
              }}
              onTimeUpdate={(e) => {
                setCurrentTime(e.currentTarget.currentTime);
              }}
              onWaiting={() => setPlaybackStateLabel('Buffering')}
              onPlaying={() => setPlaybackStateLabel('Playing')}
              onError={() => {
                setMediaError('无法加载该媒体文件或 URL（编码不受浏览器支持或存在跨域限制）。');
              }}
            />
          ) : (
            // Synced lightweight canvas mirror for secondary multi-platform viewports
            <MirroredVideoCanvas
              sourceVideoRef={masterVideoRef}
              fitMode={fitMode}
              cropX={cropX}
              cropY={cropY}
              zoom={zoom}
            />
          )}
          {includeBurnedInSubs && subtitleMode === 'burned-in' && (
            <SubtitleLayer
              currentTime={currentTime}
              tracks={tracks}
              customCues={customCues}
              subtitleMode="burned-in"
              subtitleFormat={subtitleFormat}
              textDirection={textDirection}
              simulateBrokenCssRtl={simulateBrokenCssRtl}
              fontSimulation={fontSimulation}
              timingOffsetMs={subtitleTimingOffsetMs}
              simulateMissingSubtitle={simulateMissingSubtitle}
              simulateSegmentMismatch={simulateSegmentMismatch}
              compactScale={0.9}
            />
          )}
        </div>
      );
    }

    // Procedural Broadcast Preset Frame (16:9 native container scaled/cropped inside target)
    return (
      <div
        className="relative w-full h-full overflow-hidden select-none"
        style={{
          backgroundColor: aspect.containBgColor,
          ...filterStyle,
        }}
      >
        <div
          className="relative w-full h-full"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {activeMedia.imageUrl ? (
            <img
              src={activeMedia.imageUrl}
              alt={activeMedia.title}
              referrerPolicy="no-referrer"
              className={`w-full h-full ${objectFitClass} transition-transform duration-75`}
              style={{
                objectPosition: activeMedia.cropBottomForCleanFrame
                  ? `${cropX}% ${Math.min(82, cropY)}%`
                  : objectPosition,
                transform: `scale(${(fitMode === 'smart-crop' || fitMode === 'cover' ? zoom : 1) * (activeMedia.cropBottomForCleanFrame ? 1.14 : motionScale)}) translateX(${motionOffsetX}%)`,
                transformOrigin: objectPosition,
              }}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950" />
          )}
        </div>

        {/* Burned-in Subtitle rendered inside the source video frame BEFORE platform overlay */}
        {includeBurnedInSubs && subtitleMode === 'burned-in' && (
          <SubtitleLayer
            currentTime={currentTime}
            tracks={tracks}
            customCues={customCues}
            subtitleMode="burned-in"
            subtitleFormat={subtitleFormat}
            textDirection={textDirection}
            simulateBrokenCssRtl={simulateBrokenCssRtl}
            fontSimulation={fontSimulation}
            timingOffsetMs={subtitleTimingOffsetMs}
            simulateMissingSubtitle={simulateMissingSubtitle}
            simulateSegmentMismatch={simulateSegmentMismatch}
            compactScale={0.9}
          />
        )}

        {/* Broadcast Timecode Bug (top-left subtle) */}
        <div className="pointer-events-none absolute top-2 left-2 z-10 bg-black/55 px-1.5 py-0.5 rounded text-[10px] font-mono-tabular text-slate-200">
          源画幅 {activeMedia.sourceAspectLabel} · {Math.floor(currentTime).toString().padStart(2, '0')}s
        </div>
      </div>
    );
  };

  // Safe Area & Reference Guides Overlay (scales cleanly with any video container aspect ratio)
  const renderGuidesOverlay = (containerRatio: number, compact = false) => {
    const g = aspect.guides;
    const anyGuide =
      (!compact && g.showSourceBoundary) ||
      (!compact && g.showTargetBoundary) ||
      (!compact && g.showCropBoundary) ||
      g.showTitleSafe ||
      g.showActionSafe ||
      g.showSubtitleSafe ||
      g.showCenterGuide;

    if (!anyGuide) return null;

    const safeRatio = containerRatio > 0 ? containerRatio : 16 / 9;
    const vbH = 1000;
    const vbW = Math.max(100, Math.round(vbH * safeRatio));

    const actionInset = (100 - g.actionSafePercent) / 2;
    const titleInset = (100 - g.titleSafePercent) / 2;
    const subInset = (100 - g.subtitleSafePercent) / 2;

    const safeOpacity = g.safeAreaOpacity ?? 0.85;

    const ax = vbW * (actionInset / 100);
    const ay = vbH * (actionInset / 100);
    const aw = vbW - ax * 2;
    const ah = vbH - ay * 2;

    const tx = vbW * (titleInset / 100);
    const ty = vbH * (titleInset / 100);
    const tw = vbW - tx * 2;
    const th = vbH - ty * 2;

    const sx = vbW * (subInset / 100);
    const sy = vbH * (subInset / 100);
    const sw = vbW - sx * 2;
    const sh = vbH - sy * 2;

    const actionTick = Math.min(vbW, vbH) * 0.032;
    const titleTick = Math.min(vbW, vbH) * 0.026;

    return (
      <div className="pointer-events-none absolute inset-0 z-30">
        {!compact && g.showTargetBoundary && (
          <div
            className="absolute inset-0 border-2"
            style={{ borderColor: g.sourceColor }}
          >
            <span
              className="absolute top-1 right-1.5 text-[9px] font-mono-tabular px-1 rounded bg-slate-950/80"
              style={{ color: g.sourceColor }}
            >
              目标画幅 {aspect.targetPreset}
            </span>
          </div>
        )}

        {!compact &&
          g.showCropBoundary &&
          (aspect.fitMode === 'cover' || aspect.fitMode === 'smart-crop') && (
            <div
              className="absolute inset-0.5 border-2 border-dashed"
              style={{ borderColor: g.dangerColor }}
            >
              <span
                className="absolute bottom-1 right-1.5 text-[9px] font-mono-tabular px-1 rounded bg-slate-950/85"
                style={{ color: g.dangerColor }}
              >
                裁切边界 (-{geom.croppedAreaPct}%)
              </span>
            </div>
          )}

        {/* Vector SVG Title Safe, Action Safe, Subtitle Safe & Center Guides */}
        {(g.showActionSafe || g.showTitleSafe || g.showSubtitleSafe || g.showCenterGuide) && (
          <svg
            viewBox={`0 0 ${vbW} ${vbH}`}
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 w-full h-full"
            aria-label="标题安全区与动作安全区 SVG 叠加层"
          >
            {g.showActionSafe && (
              <g data-guide="action-safe" style={{ opacity: safeOpacity }}>
                <title>动作安全区 ({g.actionSafePercent}%)</title>
                {/* Outer overscan tint outside Action Safe boundary */}
                <path
                  d={`M0,0 H${vbW} V${vbH} H0 Z M${ax},${ay} V${ay + ah} H${ax + aw} V${ay} Z`}
                  fill={g.warningColor}
                  fillOpacity={0.08}
                  fillRule="evenodd"
                />
                <rect
                  x={ax}
                  y={ay}
                  width={aw}
                  height={ah}
                  fill="none"
                  stroke={g.warningColor}
                  strokeWidth={1.5}
                  strokeDasharray="8 6"
                  vectorEffect="non-scaling-stroke"
                />
                {/* Proportional corner registration ticks */}
                <path
                  d={`M${ax},${ay + actionTick} V${ay} H${ax + actionTick} M${ax + aw - actionTick},${ay} H${ax + aw} V${ay + actionTick} M${ax},${ay + ah - actionTick} V${ay + ah} H${ax + actionTick} M${ax + aw - actionTick},${ay + ah} H${ax + aw} V${ay + ah - actionTick}`}
                  fill="none"
                  stroke={g.warningColor}
                  strokeWidth={2.25}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}

            {g.showTitleSafe && (
              <g data-guide="title-safe" style={{ opacity: safeOpacity }}>
                <title>标题安全区 ({g.titleSafePercent}%)</title>
                {/* Margin tint outside Title Safe boundary */}
                <path
                  d={`M0,0 H${vbW} V${vbH} H0 Z M${tx},${ty} V${ty + th} H${tx + tw} V${ty} Z`}
                  fill={g.safeColor}
                  fillOpacity={0.07}
                  fillRule="evenodd"
                />
                <rect
                  x={tx}
                  y={ty}
                  width={tw}
                  height={th}
                  fill="none"
                  stroke={g.safeColor}
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                  vectorEffect="non-scaling-stroke"
                />
                {/* Proportional corner registration ticks */}
                <path
                  d={`M${tx},${ty + titleTick} V${ty} H${tx + titleTick} M${tx + tw - titleTick},${ty} H${tx + tw} V${ty + titleTick} M${tx},${ty + th - titleTick} V${ty + th} H${tx + titleTick} M${tx + tw - titleTick},${ty + th} H${tx + tw} V${ty + th - titleTick}`}
                  fill="none"
                  stroke={g.safeColor}
                  strokeWidth={2.25}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}

            {g.showSubtitleSafe && (
              <rect
                x={sx}
                y={sy}
                width={sw}
                height={sh}
                fill="none"
                stroke="#2DD4BF"
                strokeOpacity={0.75}
                strokeWidth={1.25}
                strokeDasharray="2 4"
                vectorEffect="non-scaling-stroke"
              />
            )}

            {g.showCenterGuide && (
              <g stroke="#CBD5E1" strokeOpacity={0.35} strokeWidth={1} vectorEffect="non-scaling-stroke">
                <line x1={vbW / 2} y1={0} x2={vbW / 2} y2={vbH} />
                <line x1={0} y1={vbH / 2} x2={vbW} y2={vbH / 2} />
                <circle cx={vbW / 2} cy={vbH / 2} r={Math.min(vbW, vbH) * 0.014} fill="none" />
              </g>
            )}
          </svg>
        )}

        {!compact && g.showActionSafe && (
          <span
            className="absolute text-[9px] font-mono-tabular px-1 rounded bg-slate-950/75 whitespace-nowrap"
            style={{
              top: `${actionInset}%`,
              left: `${actionInset}%`,
              color: g.warningColor,
              opacity: safeOpacity,
              transform: 'translate(4px, 3px)',
            }}
          >
            动作安全区 {g.actionSafePercent}%
          </span>
        )}

        {!compact && g.showTitleSafe && (
          <span
            className="absolute text-[9px] font-mono-tabular px-1 rounded bg-slate-950/75 whitespace-nowrap"
            style={{
              top: `${titleInset}%`,
              left: `${titleInset}%`,
              color: g.safeColor,
              opacity: safeOpacity,
              transform: 'translate(4px, 3px)',
            }}
          >
            标题安全区 {g.titleSafePercent}%
          </span>
        )}

        {!compact && g.showSubtitleSafe && (
          <span
            className="absolute text-[9px] font-mono-tabular px-1 rounded bg-slate-950/75 text-teal-300 whitespace-nowrap"
            style={{
              bottom: `${subInset}%`,
              left: `${subInset}%`,
              opacity: safeOpacity,
              transform: 'translate(4px, -3px)',
            }}
          >
            字幕安全区 {g.subtitleSafePercent}%
          </span>
        )}

        {/* Smart Crop focal crosshair */}
        {!compact && aspect.fitMode === 'smart-crop' && (
          <div
            className="absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-teal-400 bg-teal-400/20 flex items-center justify-center"
            style={{ left: `${aspect.cropX}%`, top: `${aspect.cropY}%` }}
          >
            <div className="w-1.5 h-1.5 rounded-full bg-teal-300" />
          </div>
        )}
      </div>
    );
  };

  // Drag handler for Smart Crop inside single stage
  const handleStageMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (aspect.fitMode !== 'smart-crop') return;
    setDraggingCrop(true);
    updateCropFromMouse(e);
  };

  const updateCropFromMouse = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(0, Math.min(100, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    updateAspect({ cropX: x, cropY: y });
  };

  // Network stall / error overlay for Streaming Lab
  const renderNetworkOverlay = () => {
    if (mediaError) {
      return (
        <div className="absolute inset-0 z-40 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-red-400 mb-2" />
          <p className="text-sm font-medium text-red-200">{mediaError}</p>
          <p className="text-xs text-slate-400 mt-1">可切换至左侧内置演示素材或检查流地址格式。</p>
        </div>
      );
    }

    if (
      streaming.networkCondition === 'cdn-failure' ||
      streaming.networkCondition === 'missing-segment'
    ) {
      return (
        <div className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-[1px] flex flex-col items-center justify-center p-4 text-center">
          <Loader2 className="w-8 h-8 text-amber-400 animate-spin mb-2" />
          <p className="text-sm font-medium text-amber-200">
            {streaming.networkCondition === 'cdn-failure'
              ? '模拟 CDN 边缘节点故障 (HTTP 503)'
              : '模拟媒体分片丢失 (HTTP 404)'}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            视觉模拟 · 缓冲已耗尽 ({streaming.bufferHealthSec.toFixed(1)}s)
          </p>
        </div>
      );
    }

    return null;
  };

  const fitModeLabelMap: Record<DisplayFitMode, string> = {
    contain: '含黑边',
    cover: '裁切铺满',
    stretch: '强制拉伸',
    original: '原始比例',
    'smart-crop': '智能裁切',
  };

  // Render Multi-Platform Sync Preview (disabled when in dedicated single-player mode)
  if (multiPlatformCount > 1 && activeLab !== 'single-player') {
    const visibleSlots = multiSlots.slice(0, multiPlatformCount);
    const gridCols =
      multiPlatformCount === 2
        ? 'grid-cols-2'
        : multiPlatformCount === 3
        ? 'grid-cols-3'
        : 'grid-cols-2 xl:grid-cols-4';

    return (
      <div
        ref={stageContainerRef}
        className="relative flex-1 flex flex-col bg-[#070B14] rounded-lg border border-slate-800/90 p-3 overflow-hidden"
      >
        <div className="flex items-center justify-between mb-2.5 px-1">
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <span className="font-semibold text-white">
              多平台同步对比预览 ({multiPlatformCount} 屏)
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">单解码源时间轴严格同步</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-tabular text-teal-400">
              {currentTime.toFixed(2)}s / {duration.toFixed(1)}s
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            视觉模拟 + 平台规格校验
          </span>
        </div>

        <div className={`grid ${gridCols} gap-3 flex-1 min-h-0 items-center`}>
          {visibleSlots.map((slot: MultiPlatformSlot, idx: number) => {
            const slotPlacement = getPlacementProfile(slot.platformId, slot.placementId);
            const slotPlatform = PLATFORM_PROFILES.find((p) => p.platformId === slot.platformId)!;
            const slotRatio = getAspectNumericRatio(slot.aspectPreset);

            return (
              <div
                key={slot.slotId}
                className="flex flex-col h-full bg-slate-900/75 border border-slate-800 rounded-lg p-2.5 min-h-0"
              >
                {/* Slot Header Controls */}
                <div className="flex items-center justify-between gap-1.5 mb-2">
                  <select
                    value={slot.platformId}
                    onChange={(e) => {
                      const nextPid = e.target.value as PlatformId;
                      const nextProf = PLATFORM_PROFILES.find((p) => p.platformId === nextPid)!;
                      const firstPl = nextProf.placements[0];
                      updateMultiSlot(slot.slotId, {
                        platformId: nextPid,
                        placementId: firstPl.placementId,
                        aspectPreset: firstPl.displayRatio,
                      });
                    }}
                    className="bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
                  >
                    {PLATFORM_PROFILES.map((p) => (
                      <option key={p.platformId} value={p.platformId}>
                        {p.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={slot.placementId}
                    onChange={(e) => {
                      const pl = getPlacementProfile(slot.platformId, e.target.value);
                      updateMultiSlot(slot.slotId, {
                        placementId: pl.placementId,
                        aspectPreset: pl.displayRatio,
                      });
                    }}
                    className="bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-[11px] text-slate-300 flex-1 min-w-0 truncate"
                  >
                    {slotPlatform.placements.map((pl) => (
                      <option key={pl.placementId} value={pl.placementId}>
                        {pl.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quick Mode Bar */}
                <div className="flex items-center justify-between gap-1 mb-2">
                  <div className="flex items-center bg-slate-950 rounded p-0.5 border border-slate-800">
                    {(['original', 'adapted', 'problem'] as MultiSlotQuickMode[]).map((qm) => (
                      <button
                        key={qm}
                        onClick={() => updateMultiSlot(slot.slotId, { quickMode: qm })}
                        className={`px-1.5 py-0.5 text-[10px] rounded transition-colors whitespace-nowrap ${
                          slot.quickMode === qm
                            ? qm === 'problem'
                              ? 'bg-red-600/80 text-white'
                              : 'bg-teal-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {qm === 'original' ? '原始' : qm === 'adapted' ? '已适配' : '问题'}
                      </button>
                    ))}
                  </div>

                  <select
                    value={slot.subtitleLanguage}
                    onChange={(e) =>
                      updateMultiSlot(slot.slotId, {
                        subtitleLanguage: e.target.value as SupportedLanguageCode,
                      })
                    }
                    className="bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-300"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.code}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Synced Viewport Box */}
                <div className="flex-1 flex items-center justify-center min-h-0 overflow-hidden bg-[#050811] rounded border border-slate-800/80 p-2">
                  <FittedVideoBox
                    ratio={slotRatio}
                    className="relative overflow-hidden rounded bg-black shadow-lg"
                  >
                    {renderMediaFrame(
                      slot.fitMode,
                      slot.fitMode === 'smart-crop' ? activeMedia.subjectFocalX : 50,
                      slot.fitMode === 'smart-crop' ? activeMedia.subjectFocalY : 50,
                      1,
                      slot.quickMode === 'problem',
                      idx === 0
                    )}

                    <SubtitleLayer
                      currentTime={currentTime}
                      tracks={tracks}
                      customCues={customCues}
                      subtitleMode={slot.quickMode === 'problem' ? 'burned-in' : 'soft'}
                      subtitleFormat={subtitleFormat}
                      textDirection={textDirection}
                      simulateBrokenCssRtl={simulateBrokenCssRtl}
                      fontSimulation={fontSimulation}
                      timingOffsetMs={subtitleTimingOffsetMs}
                      simulateMissingSubtitle={simulateMissingSubtitle}
                      simulateSegmentMismatch={simulateSegmentMismatch}
                      safeArea={slotPlacement.safeArea}
                      checkCollision={slot.showOverlay}
                      compactScale={0.72}
                      overrideSingleLanguage={slot.subtitleLanguage}
                    />

                    {slot.showOverlay && (
                      <PlatformOverlay
                        platformId={slot.platformId}
                        placementId={slot.placementId}
                        overlay={{ ...overlay, visible: true }}
                        muted={muted}
                        compact
                      />
                    )}

                    {renderGuidesOverlay(slotRatio, true)}
                  </FittedVideoBox>
                </div>

                {/* Slot footer controls */}
                <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <select
                      value={slot.aspectPreset}
                      onChange={(e) =>
                        updateMultiSlot(slot.slotId, {
                          aspectPreset: e.target.value as AspectRatioPresetId,
                        })
                      }
                      className="bg-slate-950 border border-slate-800 rounded px-1 py-0.5 text-slate-300 font-mono-tabular"
                    >
                      <option value="16:9">16:9</option>
                      <option value="9:16">9:16</option>
                      <option value="4:5">4:5</option>
                      <option value="4:3">4:3</option>
                      <option value="1:1">1:1</option>
                    </select>
                    <select
                      value={slot.fitMode}
                      onChange={(e) =>
                        updateMultiSlot(slot.slotId, {
                          fitMode: e.target.value as DisplayFitMode,
                        })
                      }
                      className="bg-slate-950 border border-slate-800 rounded px-1 py-0.5 text-slate-300"
                    >
                      <option value="smart-crop">智能裁切</option>
                      <option value="cover">裁切铺满</option>
                      <option value="contain">含黑边</option>
                      <option value="stretch">强制拉伸</option>
                    </select>
                  </div>

                  <button
                    onClick={() =>
                      updateMultiSlot(slot.slotId, { showOverlay: !slot.showOverlay })
                    }
                    className={`px-1.5 py-0.5 rounded border text-[10px] ${
                      slot.showOverlay
                        ? 'border-teal-500/50 text-teal-300 bg-teal-500/10'
                        : 'border-slate-700 text-slate-500'
                    }`}
                  >
                    界面{slot.showOverlay ? '开' : '关'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Single Viewport or Before / After Comparison Mode
  const targetRatio = getAspectNumericRatio(
    aspect.targetPreset,
    aspect.customWidth,
    aspect.customHeight
  );

  return (
    <div
      ref={stageContainerRef}
      className="relative flex-1 flex flex-col bg-[#070B14] rounded-lg border border-slate-800/90 p-3 overflow-hidden"
    >
      {/* Top Stage Header */}
      <div className="flex items-center justify-between mb-2 px-1 gap-4">
        <div className="flex items-center gap-2.5 text-xs text-slate-300 min-w-0">
          <span className="font-medium text-white truncate">{activeMedia.title}</span>
          {activeLab === 'single-player' && (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-slate-200 font-medium whitespace-nowrap">
                {platform.name} / {placement.name}
              </span>
            </>
          )}
          <span className="text-slate-600">·</span>
          <span className="font-mono-tabular text-teal-400">
            目标 {aspect.targetPreset} ({fitModeLabelMap[aspect.fitMode]})
          </span>
          {geom.croppedAreaPct > 0 && (
            <>
              <span className="text-slate-600">·</span>
              <span className="font-mono-tabular text-amber-300">
                裁切 {geom.croppedAreaPct}%
              </span>
            </>
          )}
          {geom.letterboxPct >= 30 && (
            <>
              <span className="text-slate-600">·</span>
              <span className="font-mono-tabular text-amber-300">
                黑边留白 {geom.letterboxPct}%
              </span>
            </>
          )}
          {geom.distortionPct > 0 && (
            <>
              <span className="text-slate-600">·</span>
              <span className="font-mono-tabular text-red-400">
                拉伸失真 +{geom.distortionPct}%
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0 text-[11px] text-slate-400">
          {activeLab === 'single-player' && (
            <span
              className={`font-medium ${
                singlePlayerFindings.length > 0
                  ? singlePlayerMode === 'problem'
                    ? 'text-red-400'
                    : 'text-amber-300'
                  : 'text-emerald-400'
              }`}
            >
              {singlePlayerMode === 'original'
                ? '原始效果'
                : singlePlayerMode === 'adapted'
                ? '适配效果'
                : '问题模拟'}
              {' · '}
              {singlePlayerFindings.length > 0
                ? `发现 ${singlePlayerFindings.length} 处问题（见右侧诊断提示）`
                : '未发现阻塞问题'}
            </span>
          )}
          {activeLab !== 'single-player' && aspect.fitMode === 'smart-crop' && (
            <span className="inline-flex items-center gap-1 text-teal-300">
              <Move className="w-3 h-3" /> 拖拽画面调整裁切焦点 ({aspect.cropX}%, {aspect.cropY}%)
            </span>
          )}
          {activeMedia.kind !== 'preset' && (
            <span className="text-emerald-400">真实播放测试</span>
          )}
          {activeMedia.kind === 'preset' && activeLab !== 'single-player' && (
            <span>视觉模拟演示</span>
          )}
        </div>
      </div>

      {/* Main Centered Video Canvas Container */}
      <div className="relative flex-1 flex items-center justify-center min-h-0 bg-[#04070E] rounded-md border border-slate-800/70 p-3 overflow-hidden">
        {activeLab !== 'single-player' && aspect.beforeAfterMode === 'side-by-side' ? (
          <div className="grid grid-cols-2 gap-4 w-full h-full min-h-0">
            {/* Before: Original 16:9 */}
            <div className="flex flex-col items-center justify-center h-full min-h-0 min-w-0">
              <div className="text-[11px] text-slate-400 mb-1.5 font-mono-tabular shrink-0">
                优化前 · 原始 {activeMedia.sourceAspectLabel === 'Unknown' ? '未知' : activeMedia.sourceAspectLabel} 源画面
              </div>
              <div className="flex-1 w-full min-h-0 flex items-center justify-center">
                <FittedVideoBox
                  ratio={16 / 9}
                  className="relative overflow-hidden rounded border border-slate-700 bg-black"
                >
                  {renderMediaFrame('contain', 50, 50, 1, false, true)}
                </FittedVideoBox>
              </div>
            </div>

            {/* After: Adapted Target */}
            <div className="flex flex-col items-center justify-center h-full min-h-0 min-w-0">
              <div className="text-[11px] text-teal-300 mb-1.5 font-mono-tabular shrink-0">
                优化后 · 目标 {aspect.targetPreset} ({fitModeLabelMap[aspect.fitMode]})
              </div>
              <div className="flex-1 w-full min-h-0 flex items-center justify-center">
                <FittedVideoBox
                  ratio={targetRatio}
                  className="relative overflow-hidden rounded border border-teal-500/60 bg-black"
                >
                  {renderMediaFrame(
                    aspect.fitMode,
                    aspect.cropX,
                    aspect.cropY,
                    aspect.zoom,
                    true,
                    false
                  )}
                  {subtitleMode === 'soft' && (
                    <SubtitleLayer
                      currentTime={currentTime}
                      tracks={tracks}
                      customCues={customCues}
                      subtitleMode="soft"
                      subtitleFormat={subtitleFormat}
                      textDirection={textDirection}
                      simulateBrokenCssRtl={simulateBrokenCssRtl}
                      fontSimulation={fontSimulation}
                      timingOffsetMs={subtitleTimingOffsetMs}
                      simulateMissingSubtitle={simulateMissingSubtitle}
                      simulateSegmentMismatch={simulateSegmentMismatch}
                      safeArea={placement.safeArea}
                      checkCollision={overlay.visible}
                    />
                  )}
                  {overlay.visible && (activeLab === 'platform' || activeLab === 'delivery') && (
                    <PlatformOverlay
                      platformId={platformId}
                      placementId={placementId}
                      overlay={overlay}
                      muted={muted}
                    />
                  )}
                  {renderGuidesOverlay(targetRatio)}
                </FittedVideoBox>
              </div>
            </div>
          </div>
        ) : activeLab !== 'single-player' && aspect.beforeAfterMode === 'split' ? (
          <div
            className="relative w-full h-full flex items-center justify-center overflow-hidden select-none"
            onMouseMove={(e) => {
              if (!draggingSplit) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const pct = Math.max(
                5,
                Math.min(95, Math.round(((e.clientX - rect.left) / rect.width) * 100))
              );
              updateAspect({ splitPosition: pct });
            }}
            onMouseUp={() => setDraggingSplit(false)}
            onMouseLeave={() => setDraggingSplit(false)}
          >
            <FittedVideoBox
              ratio={16 / 9}
              className="relative overflow-hidden rounded border border-slate-700 bg-black"
            >
              {/* Underlying Adapted After View */}
              <div className="absolute inset-0 flex items-center justify-center bg-[#060913]">
                <FittedVideoBox
                  ratio={targetRatio}
                  className="relative overflow-hidden bg-black"
                >
                  {renderMediaFrame(
                    aspect.fitMode,
                    aspect.cropX,
                    aspect.cropY,
                    aspect.zoom,
                    true,
                    false
                  )}
                  {subtitleMode === 'soft' && (
                    <SubtitleLayer
                      currentTime={currentTime}
                      tracks={tracks}
                      customCues={customCues}
                      subtitleMode="soft"
                      subtitleFormat={subtitleFormat}
                      textDirection={textDirection}
                      simulateBrokenCssRtl={simulateBrokenCssRtl}
                      fontSimulation={fontSimulation}
                      timingOffsetMs={subtitleTimingOffsetMs}
                      simulateMissingSubtitle={simulateMissingSubtitle}
                      simulateSegmentMismatch={simulateSegmentMismatch}
                      safeArea={placement.safeArea}
                      checkCollision={overlay.visible}
                    />
                  )}
                  {renderGuidesOverlay(targetRatio)}
                </FittedVideoBox>
              </div>

              {/* Clipped Original Before View */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{
                  clipPath: `inset(0 ${100 - aspect.splitPosition}% 0 0)`,
                }}
              >
                {renderMediaFrame('contain', 50, 50, 1, false, true)}
                <span className="absolute top-2.5 left-2.5 z-30 bg-slate-950/85 border border-slate-700 px-2 py-0.5 rounded text-[11px] font-mono-tabular text-slate-200">
                  原始 16:9 画面
                </span>
              </div>

              <span className="absolute top-2.5 right-2.5 z-30 bg-teal-950/90 border border-teal-500/50 px-2 py-0.5 rounded text-[11px] font-mono-tabular text-teal-200">
                目标 {aspect.targetPreset} ({fitModeLabelMap[aspect.fitMode]})
              </span>

              {/* Split Handle */}
              <div
                onMouseDown={() => setDraggingSplit(true)}
                className="absolute top-0 bottom-0 z-40 w-0.5 bg-teal-400 cursor-ew-resize"
                style={{ left: `${aspect.splitPosition}%` }}
              >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-teal-500 text-slate-950 flex items-center justify-center shadow-lg">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </div>
              </div>
            </FittedVideoBox>
          </div>
        ) : (
          /* Standard Single Target Frame */
          <FittedVideoBox
            ratio={targetRatio}
            onMouseDown={handleStageMouseDown}
            onMouseMove={(e) => {
              if (draggingCrop) updateCropFromMouse(e);
            }}
            onMouseUp={() => setDraggingCrop(false)}
            onMouseLeave={() => setDraggingCrop(false)}
            className={`relative overflow-hidden rounded shadow-2xl bg-black border border-slate-800 ${
              aspect.fitMode === 'smart-crop' ? 'cursor-crosshair' : ''
            }`}
          >
            {renderMediaFrame(
              aspect.fitMode,
              aspect.cropX,
              aspect.cropY,
              aspect.zoom,
              true,
              true
            )}

            {subtitleMode === 'soft' && (
              <SubtitleLayer
                currentTime={currentTime}
                tracks={tracks}
                customCues={customCues}
                subtitleMode="soft"
                subtitleFormat={subtitleFormat}
                textDirection={textDirection}
                simulateBrokenCssRtl={simulateBrokenCssRtl}
                fontSimulation={fontSimulation}
                timingOffsetMs={subtitleTimingOffsetMs}
                simulateMissingSubtitle={simulateMissingSubtitle}
                simulateSegmentMismatch={simulateSegmentMismatch}
                safeArea={placement.safeArea}
                checkCollision={
                  overlay.visible &&
                  (activeLab === 'platform' ||
                    activeLab === 'delivery' ||
                    activeLab === 'localization' ||
                    activeLab === 'single-player')
                }
              />
            )}

            {(activeLab === 'platform' ||
              activeLab === 'delivery' ||
              activeLab === 'single-player' ||
              overlay.visible) &&
              activeLab !== 'aspect' &&
              overlay.visible && (
                <PlatformOverlay
                  platformId={platformId}
                  placementId={placementId}
                  overlay={overlay}
                  muted={muted}
                />
              )}

            {renderGuidesOverlay(targetRatio)}
            {activeLab === 'streaming' && streamingMetrics.clarityStatus === 'starved' && (
              <div
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
                  backgroundSize: '16px 16px',
                }}
              />
            )}
            {activeLab === 'streaming' && (
              <div className="pointer-events-none absolute top-2 right-2 z-30 bg-slate-950/85 border border-slate-700/80 rounded px-2.5 py-1.5 text-[10px] font-mono-tabular text-slate-200 space-y-0.5 max-w-[340px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-teal-300 font-semibold">
                    {streaming.resolution} ({streamingMetrics.resSpec.dimensions})
                  </span>
                  <span
                    className={
                      streamingMetrics.clarityStatus === 'starved'
                        ? 'text-red-400'
                        : streamingMetrics.clarityStatus === 'compressed'
                        ? 'text-amber-300'
                        : 'text-emerald-400'
                    }
                  >
                    {streamingMetrics.effectiveBpp.toFixed(3)} BPP
                  </span>
                </div>
                <div className="text-slate-300">
                  视频：{streaming.codec} · {streaming.codecProfile} · {streaming.videoBitrateKbps} kbps ({streaming.rateControl})
                </div>
                <div className="text-slate-400">
                  GOP：{streaming.gopDurationSec.toFixed(1)}s ({streamingMetrics.gopFrames}帧) · {streaming.bFrames}B / {streaming.refFrames}Ref · 复杂度 {streamingMetrics.videoComplexityScore}%
                </div>
                <div className="text-slate-300">
                  音频：{streaming.audioCodec} · {streaming.audioBitrateKbps} kbps · {streaming.audioChannels} · {streaming.audioSampleRateKHz}kHz
                </div>
                <div className="text-teal-200/90 pt-0.5 border-t border-slate-800/80">
                  预计体积：{streamingMetrics.estimatedFileSizeLabel} · 编码难度：{streamingMetrics.encodingDifficultyLevel}
                </div>
              </div>
            )}
            {renderNetworkOverlay()}
          </FittedVideoBox>
        )}
      </div>
    </div>
  );
};

// Lightweight canvas mirror so secondary viewports never duplicate video decoding
const MirroredVideoCanvas: React.FC<{
  sourceVideoRef: React.RefObject<HTMLVideoElement | null>;
  fitMode: DisplayFitMode;
  cropX: number;
  cropY: number;
  zoom: number;
}> = ({ sourceVideoRef, fitMode, cropX, cropY, zoom }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const draw = () => {
      const video = sourceVideoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= 2) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const cw = canvas.width;
          const ch = canvas.height;
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, cw, ch);

          const vw = video.videoWidth || 1920;
          const vh = video.videoHeight || 1080;

          if (fitMode === 'stretch') {
            ctx.drawImage(video, 0, 0, cw, ch);
          } else if (fitMode === 'contain' || fitMode === 'original') {
            const scale = Math.min(cw / vw, ch / vh);
            const dw = vw * scale;
            const dh = vh * scale;
            ctx.drawImage(video, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
          } else {
            const scale = Math.max(cw / vw, ch / vh) * zoom;
            const dw = vw * scale;
            const dh = vh * scale;
            const dx = (cw - dw) * (cropX / 100);
            const dy = (ch - dh) * (cropY / 100);
            ctx.drawImage(video, dx, dy, dw, dh);
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [sourceVideoRef, fitMode, cropX, cropY, zoom]);

  return <canvas ref={canvasRef} width={480} height={480} className="w-full h-full object-cover" />;
};
