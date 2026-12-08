import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  ExternalLink,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { getPlacementProfile, PLATFORM_PROFILES } from '../data/platforms';
import { SUPPORTED_LANGUAGES } from '../data/subtitles';
import { useLabStore } from '../store/useLabStore';
import {
  AspectRatioPresetId,
  AudioCodecFormat,
  AudioComplexityTier,
  AudioTrackLanguage,
  CodecType,
  ColorStandard,
  DisplayFitMode,
  EncodingPreset,
  FontSimulationIssue,
  NetworkCondition,
  PlatformId,
  RateControlMode,
  ResolutionTier,
  SubtitleFormat,
  SupportedLanguageCode,
  TextDirectionMode,
  VideoCodecProfile,
} from '../types/lab';
import { auditDeliveryMatrixRow, probeRealBrowserCapabilities } from '../utils/diagnostics';
import { computeStreamingComplexity, RESOLUTION_LADDER } from '../utils/streamingMetrics';

const LAB_TITLES: Record<string, string> = {
  'single-player': '00. 单屏平台预览与诊断',
  localization: '01. 多语言本地化实验室',
  aspect: '02. 画幅与安全区实验室',
  platform: '03. 社交平台适配实验室',
  streaming: '04. 流媒体质量实验室',
  delivery: '05. 全球交付矩阵实验室',
};

export const RightInspector: React.FC = () => {
  const state = useLabStore();
  const {
    activeLab,
    mediaSources,
    activeMediaId,
    subtitleMode,
    subtitleFormat,
    textDirection,
    simulateBrokenCssRtl,
    fontSimulation,
    subtitleTimingOffsetMs,
    simulateMissingSubtitle,
    simulateSegmentMismatch,
    tracks,
    audio,
    aspect,
    platformId,
    placementId,
    overlay,
    multiPlatformCount,
    streaming,
    deliveryMatrix,
    savedPresets,
    updateActiveMediaMetadata,
    resetActiveMediaMetadata,
    setSubtitleMode,
    setSubtitleFormat,
    setTextDirection,
    setSimulateBrokenCssRtl,
    setFontSimulation,
    setSubtitleTimingOffsetMs,
    setSimulateMissingSubtitle,
    setSimulateSegmentMismatch,
    updateTrack,
    updateAudio,
    updateAspect,
    updateGuides,
    selectPlatform,
    updateOverlay,
    setMultiPlatformCount,
    updateStreaming,
    savePreset,
    loadPreset,
    deletePreset,
    setSnapshotModalOpen,
    resetCurrentLab,
  } = state;

  const [inspectorTab, setInspectorTab] = useState<'controls' | 'metadata'>('controls');
  const [presetName, setPresetName] = useState('');
  const [selectedTrackTab, setSelectedTrackTab] = useState<'track-1' | 'track-2' | 'track-3'>('track-1');

  const activeMedia = useMemo(
    () => mediaSources.find((m) => m.id === activeMediaId) ?? mediaSources[0],
    [mediaSources, activeMediaId]
  );

  const currentPlatform = PLATFORM_PROFILES.find((p) => p.platformId === platformId)!;
  const currentPlacement = getPlacementProfile(platformId, placementId);
  const browserCaps = useMemo(() => probeRealBrowserCapabilities(), []);
  const streamingMetrics = useMemo(
    () =>
      computeStreamingComplexity(
        streaming,
        activeMedia.frameRate ?? 30,
        activeMedia.duration
      ),
    [streaming, activeMedia.frameRate, activeMedia.duration]
  );

  const deliveryAuditSummary = useMemo(() => {
    let errors = 0;
    let warnings = 0;
    let unknowns = 0;
    let passed = 0;
    deliveryMatrix.forEach((row) => {
      const res = auditDeliveryMatrixRow(row);
      if (res.status === 'Error') errors++;
      else if (res.status === 'Warning') warnings++;
      else if (res.status === 'Unknown') unknowns++;
      else passed++;
    });
    return { errors, warnings, unknowns, passed };
  }, [deliveryMatrix]);

  const activeTrack = tracks.find((t) => t.id === selectedTrackTab) ?? tracks[0];

  return (
    <aside className="w-[340px] shrink-0 bg-[#111827] border-l border-slate-800/90 flex flex-col min-h-0">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-800/90 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-white">{LAB_TITLES[activeLab]}</h2>
          {inspectorTab === 'controls' ? (
            <button
              onClick={resetCurrentLab}
              className="text-[11px] text-slate-400 hover:text-teal-300 inline-flex items-center gap-1 transition-colors"
              title="恢复当前实验室默认设置"
            >
              <RotateCcw className="w-3 h-3" /> 重置实验室
            </button>
          ) : (
            <button
              onClick={resetActiveMediaMetadata}
              disabled={activeMedia.kind !== 'preset'}
              className="text-[11px] text-slate-400 hover:text-teal-300 disabled:opacity-40 inline-flex items-center gap-1 transition-colors"
              title="恢复预设源视频初始元数据"
            >
              <RotateCcw className="w-3 h-3" /> 重置元数据
            </button>
          )}
        </div>

        {/* Inspector View Switcher: Lab Controls vs Source Metadata Simulator */}
        <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded border border-slate-800">
          <button
            onClick={() => setInspectorTab('controls')}
            className={`py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
              inspectorTab === 'controls'
                ? 'bg-slate-800 text-teal-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            实验参数控制
          </button>
          <button
            onClick={() => setInspectorTab('metadata')}
            className={`py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
              inspectorTab === 'metadata'
                ? 'bg-slate-800 text-teal-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            源视频元数据
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-5 text-xs">
        {inspectorTab === 'metadata' ? (
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-200 font-semibold">源视频元数据模拟编辑</span>
                <span className="text-[10px] text-teal-400">模拟参数覆盖</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                手动修改当前加载视频的分辨率、编码与帧率参数，实时测试不同源文件配置在画幅转换与交付审计中的表现。
              </p>
            </div>

            {/* File Name */}
            <div className="space-y-1">
              <label className="block text-[11px] text-slate-400">文件名称</label>
              <input
                type="text"
                value={activeMedia.fileName}
                onChange={(e) => updateActiveMediaMetadata({ fileName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-teal-500"
              />
            </div>

            {/* Resolution Quick Presets & Custom Width/Height */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <span className="text-slate-300 font-medium block">源视频分辨率</span>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: '4K 16:9', w: 3840, h: 2160, ratio: '16:9' },
                  { label: '1080p', w: 1920, h: 1080, ratio: '16:9' },
                  { label: '9:16 竖屏', w: 1080, h: 1920, ratio: '9:16' },
                  { label: '4:5 信息流', w: 1080, h: 1350, ratio: '4:5' },
                  { label: '1:1 方形', w: 1080, h: 1080, ratio: '1:1' },
                  { label: '21:9 宽银幕', w: 2560, h: 1080, ratio: '21:9' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() =>
                      updateActiveMediaMetadata({
                        sourceWidth: preset.w,
                        sourceHeight: preset.h,
                        sourceAspectLabel: preset.ratio,
                      })
                    }
                    className={`py-1 px-1.5 rounded text-[10px] font-mono-tabular border transition-colors ${
                      activeMedia.sourceWidth === preset.w &&
                      activeMedia.sourceHeight === preset.h
                        ? 'bg-teal-600/20 border-teal-500 text-teal-200'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">宽度 (px)</label>
                  <input
                    type="number"
                    min={160}
                    max={7680}
                    value={activeMedia.sourceWidth ?? ''}
                    placeholder="未知"
                    onChange={(e) => {
                      const w = e.target.value ? Number(e.target.value) : null;
                      const h = activeMedia.sourceHeight;
                      let nextRatio = activeMedia.sourceAspectLabel;
                      if (w && h) {
                        const r = w / h;
                        if (Math.abs(r - 16 / 9) < 0.04) nextRatio = '16:9';
                        else if (Math.abs(r - 9 / 16) < 0.04) nextRatio = '9:16';
                        else if (Math.abs(r - 4 / 5) < 0.04) nextRatio = '4:5';
                        else if (Math.abs(r - 1) < 0.04) nextRatio = '1:1';
                        else if (Math.abs(r - 4 / 3) < 0.04) nextRatio = '4:3';
                        else nextRatio = `${w}:${h}`;
                      }
                      updateActiveMediaMetadata({
                        sourceWidth: w,
                        sourceAspectLabel: nextRatio,
                      });
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">高度 (px)</label>
                  <input
                    type="number"
                    min={160}
                    max={4320}
                    value={activeMedia.sourceHeight ?? ''}
                    placeholder="未知"
                    onChange={(e) => {
                      const h = e.target.value ? Number(e.target.value) : null;
                      const w = activeMedia.sourceWidth;
                      let nextRatio = activeMedia.sourceAspectLabel;
                      if (w && h) {
                        const r = w / h;
                        if (Math.abs(r - 16 / 9) < 0.04) nextRatio = '16:9';
                        else if (Math.abs(r - 9 / 16) < 0.04) nextRatio = '9:16';
                        else if (Math.abs(r - 4 / 5) < 0.04) nextRatio = '4:5';
                        else if (Math.abs(r - 1) < 0.04) nextRatio = '1:1';
                        else if (Math.abs(r - 4 / 3) < 0.04) nextRatio = '4:3';
                        else nextRatio = `${w}:${h}`;
                      }
                      updateActiveMediaMetadata({
                        sourceHeight: h,
                        sourceAspectLabel: nextRatio,
                      });
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  源宽高比标签
                </label>
                <input
                  type="text"
                  value={activeMedia.sourceAspectLabel}
                  onChange={(e) =>
                    updateActiveMediaMetadata({ sourceAspectLabel: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular text-slate-100"
                />
              </div>
            </div>

            {/* Codec & Frame Rate */}
            <div className="pt-2 border-t border-slate-800 space-y-2.5">
              <span className="text-slate-300 font-medium block">编码格式与帧率</span>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">视频编码格式</label>
                <select
                  value={activeMedia.videoCodec}
                  onChange={(e) => updateActiveMediaMetadata({ videoCodec: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                >
                  <option value="H.264 / AVC (High@L4.1)">H.264 / AVC (High@L4.1)</option>
                  <option value="H.264 / AVC (Main@L5.1)">H.264 / AVC (Main@L5.1)</option>
                  <option value="H.264 / AVC (CBR 6000kbps)">H.264 / AVC (CBR 6000kbps)</option>
                  <option value="H.265 / HEVC (Main 10)">H.265 / HEVC (Main 10)</option>
                  <option value="AV1 (Main@L5.0)">AV1 (Main@L5.0)</option>
                  <option value="VP9 (Profile 2)">VP9 (Profile 2)</option>
                  <option value="Apple ProRes 422 HQ">Apple ProRes 422 HQ</option>
                  <option value="Unknown">未知</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">音频编码格式</label>
                <select
                  value={activeMedia.audioCodec}
                  onChange={(e) => updateActiveMediaMetadata({ audioCodec: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                >
                  <option value="AAC-LC 48kHz Stereo">AAC-LC 48kHz 立体声</option>
                  <option value="AAC-LC 48kHz 5.1">AAC-LC 48kHz 5.1 声道</option>
                  <option value="Opus 48kHz">Opus 48kHz</option>
                  <option value="E-AC-3 / Dolby Digital Plus">E-AC-3 / 杜比数字+</option>
                  <option value="PCM 24-bit 48kHz">PCM 24-bit 48kHz</option>
                  <option value="Unknown">未知</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">帧率 (FPS)</label>
                  <select
                    value={activeMedia.frameRate ?? 'unknown'}
                    onChange={(e) =>
                      updateActiveMediaMetadata({
                        frameRate: e.target.value === 'unknown' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs font-mono-tabular text-slate-100"
                  >
                    <option value={23.976}>23.976 fps</option>
                    <option value={24}>24 fps</option>
                    <option value={25}>25 fps</option>
                    <option value={29.97}>29.97 fps</option>
                    <option value={30}>30 fps</option>
                    <option value={50}>50 fps</option>
                    <option value={60}>60 fps</option>
                    <option value="unknown">未知</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">视频时长 (秒)</label>
                  <input
                    type="number"
                    min={5}
                    max={3600}
                    value={activeMedia.duration}
                    onChange={(e) =>
                      updateActiveMediaMetadata({
                        duration: Math.max(5, Number(e.target.value) || 30),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs font-mono-tabular text-slate-100"
                  />
                </div>
              </div>
            </div>

            {/* Track Counts & Focal Point */}
            <div className="pt-2 border-t border-slate-800 space-y-2.5">
              <span className="text-slate-300 font-medium block">轨道数量与默认主体坐标</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">音轨数量</label>
                  <input
                    type="number"
                    min={0}
                    max={32}
                    value={activeMedia.audioTrackCount ?? ''}
                    placeholder="未知"
                    onChange={(e) =>
                      updateActiveMediaMetadata({
                        audioTrackCount: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">字幕轨数量</label>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    value={activeMedia.subtitleTrackCount ?? ''}
                    placeholder="未知"
                    onChange={(e) =>
                      updateActiveMediaMetadata({
                        subtitleTrackCount: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>主体焦点 X</span>
                    <span className="font-mono-tabular">{activeMedia.subjectFocalX}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activeMedia.subjectFocalX}
                    onChange={(e) =>
                      updateActiveMediaMetadata({ subjectFocalX: Number(e.target.value) })
                    }
                    className="w-full accent-teal-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>主体焦点 Y</span>
                    <span className="font-mono-tabular">{activeMedia.subjectFocalY}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activeMedia.subjectFocalY}
                    onChange={(e) =>
                      updateActiveMediaMetadata({ subjectFocalY: Number(e.target.value) })
                    }
                    className="w-full accent-teal-500"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ================= 01. LOCALIZATION LAB ================= */}
            {activeLab === 'localization' && (
          <>
            {/* Soft vs Burned-in + Format */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">字幕嵌入方式</span>
                <span className="text-[11px] text-slate-500">视觉模拟</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-md border border-slate-800">
                <button
                  onClick={() => setSubtitleMode('soft')}
                  className={`py-1.5 rounded text-xs font-medium transition-colors ${
                    subtitleMode === 'soft'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  软字幕 (外挂)
                </button>
                <button
                  onClick={() => setSubtitleMode('burned-in')}
                  className={`py-1.5 rounded text-xs font-medium transition-colors ${
                    subtitleMode === 'burned-in'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  硬字幕 (烧录)
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {subtitleMode === 'burned-in'
                  ? '硬字幕已渲染进源画面，切换画幅或 Cover 裁切时会随画面一同被切边或拉伸。'
                  : '软字幕由独立渲染层绘制，可在画幅转换后保持清晰重排与多语言切换。'}
              </p>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-slate-400">字幕封装格式</span>
                <div className="flex gap-1">
                  {(['WebVTT', 'SRT', 'TTML', 'IMSC'] as SubtitleFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setSubtitleFormat(fmt)}
                      className={`px-2 py-1 rounded text-[11px] font-mono-tabular border ${
                        subtitleFormat === fmt
                          ? 'bg-teal-500/15 border-teal-500/60 text-teal-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Multi-Subtitle Tracks (Up to 3) */}
            <div className="pt-3 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">多字幕同时显示 (最多 3 轨)</span>
                <span className="font-mono-tabular text-[11px] text-teal-400">
                  已启用 {tracks.filter((t) => t.enabled).length} / 3 轨
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded border border-slate-800">
                {tracks.map((t, idx) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTrackTab(t.id)}
                    className={`py-1 px-1.5 rounded text-[11px] font-medium flex items-center justify-center gap-1 ${
                      selectedTrackTab === t.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span>轨道 {idx + 1}</span>
                    {t.enabled && <span className="text-teal-400 text-[10px]">●</span>}
                  </button>
                ))}
              </div>

              {/* Selected Track Editor */}
              <div className="space-y-2.5 bg-slate-950/60 border border-slate-800/80 rounded-md p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-200 font-medium">{activeTrack.label}</span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeTrack.enabled}
                      onChange={(e) =>
                        updateTrack(activeTrack.id, { enabled: e.target.checked })
                      }
                      className="accent-teal-500"
                    />
                    <span className="text-[11px] text-slate-300">启用显示</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">语言</label>
                    <select
                      value={activeTrack.language}
                      onChange={(e) => {
                        const lang = e.target.value as SupportedLanguageCode;
                        const meta = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
                        updateTrack(activeTrack.id, {
                          language: lang,
                          fontFamily: meta?.defaultFont ?? 'DM Sans',
                        });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.nativeName} ({l.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">字体</label>
                    <select
                      value={activeTrack.fontFamily}
                      onChange={(e) =>
                        updateTrack(activeTrack.id, { fontFamily: e.target.value })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                    >
                      <option value="DM Sans">DM Sans (Sans)</option>
                      <option value="Noto Sans SC">Noto Sans SC</option>
                      <option value="Noto Sans JP">Noto Sans JP</option>
                      <option value="Noto Sans KR">Noto Sans KR</option>
                      <option value="Noto Sans Arabic">Noto Sans Arabic</option>
                      <option value="Noto Sans Hebrew">Noto Sans Hebrew</option>
                      <option value="JetBrains Mono">JetBrains Mono</option>
                      <option value="Georgia, serif">Georgia Serif</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>字号</span>
                      <span className="font-mono-tabular">{activeTrack.fontSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={34}
                      value={activeTrack.fontSize}
                      onChange={(e) =>
                        updateTrack(activeTrack.id, { fontSize: Number(e.target.value) })
                      }
                      className="w-full accent-teal-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>垂直位置 Y</span>
                      <span className="font-mono-tabular">{activeTrack.positionY}%</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={92}
                      value={activeTrack.positionY}
                      onChange={(e) =>
                        updateTrack(activeTrack.id, { positionY: Number(e.target.value) })
                      }
                      className="w-full accent-teal-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>背景透明度</span>
                      <span className="font-mono-tabular">
                        {Math.round(activeTrack.backgroundOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={activeTrack.backgroundOpacity}
                      onChange={(e) =>
                        updateTrack(activeTrack.id, {
                          backgroundOpacity: Number(e.target.value),
                        })
                      }
                      className="w-full accent-teal-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>左右边距</span>
                      <span className="font-mono-tabular">{activeTrack.marginX}%</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={25}
                      value={activeTrack.marginX}
                      onChange={(e) =>
                        updateTrack(activeTrack.id, { marginX: Number(e.target.value) })
                      }
                      className="w-full accent-teal-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] text-slate-400">字色</label>
                    <input
                      type="color"
                      value={activeTrack.color}
                      onChange={(e) =>
                        updateTrack(activeTrack.id, { color: e.target.value })
                      }
                      className="w-6 h-5 rounded bg-transparent cursor-pointer"
                    />
                    <label className="text-[11px] text-slate-400 ml-1">底色</label>
                    <input
                      type="color"
                      value={activeTrack.backgroundColor}
                      onChange={(e) =>
                        updateTrack(activeTrack.id, { backgroundColor: e.target.value })
                      }
                      className="w-6 h-5 rounded bg-transparent cursor-pointer"
                    />
                  </div>

                  <div className="flex bg-slate-900 rounded border border-slate-800 p-0.5">
                    {(
                      [
                        ['left', '左对齐'],
                        ['center', '居中'],
                        ['right', '右对齐'],
                      ] as const
                    ).map(([al, alLabel]) => (
                      <button
                        key={al}
                        onClick={() => updateTrack(activeTrack.id, { align: al })}
                        className={`px-1.5 py-0.5 text-[10px] rounded ${
                          activeTrack.align === al
                            ? 'bg-slate-700 text-white'
                            : 'text-slate-400'
                        }`}
                      >
                        {alLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* RTL & Font Simulation */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <span className="text-slate-300 font-medium block">RTL 文字方向与字符集异常模拟</span>
              <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded border border-slate-800">
                {(
                  [
                    ['auto', '自动方向'],
                    ['ltr', '从左到右'],
                    ['rtl', '从右到左'],
                  ] as [TextDirectionMode, string][]
                ).map(([d, label]) => (
                  <button
                    key={d}
                    onClick={() => setTextDirection(d)}
                    className={`py-1 rounded text-[11px] font-medium ${
                      textDirection === d
                        ? 'bg-teal-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer py-1">
                <span>模拟仅 CSS direction:rtl (BiDi 错乱)</span>
                <input
                  type="checkbox"
                  checked={simulateBrokenCssRtl}
                  onChange={(e) => setSimulateBrokenCssRtl(e.target.checked)}
                  className="accent-red-500"
                />
              </label>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  字体与字符集问题注入
                </label>
                <select
                  value={fontSimulation}
                  onChange={(e) =>
                    setFontSimulation(e.target.value as FontSimulationIssue)
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                >
                  <option value="none">正常字体渲染 (完整 Noto 字库)</option>
                  <option value="missing-target-font">缺少目标非拉丁字体 (全豆腐块 □)</option>
                  <option value="missing-cjk-sc">中文字体缺失 (中文 □)</option>
                  <option value="missing-ja">日文字符缺失 (日文 □)</option>
                  <option value="missing-ko">韩文字符缺失 (韩文 □)</option>
                  <option value="emoji-fallback">Emoji 与特殊符号渲染异常</option>
                  <option value="long-word-overflow">德语超长复合词溢出测试</option>
                </select>
              </div>
            </div>

            {/* Timing Offset */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">字幕时间轴偏移</span>
                <span
                  className={`font-mono-tabular ${
                    subtitleTimingOffsetMs === 0 ? 'text-teal-400' : 'text-amber-400'
                  }`}
                >
                  {subtitleTimingOffsetMs > 0 ? '+' : ''}
                  {subtitleTimingOffsetMs} ms
                </span>
              </div>
              <input
                type="range"
                min={-5000}
                max={5000}
                step={100}
                value={subtitleTimingOffsetMs}
                onChange={(e) => setSubtitleTimingOffsetMs(Number(e.target.value))}
                className="w-full accent-teal-500"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simulateMissingSubtitle}
                    onChange={(e) => setSimulateMissingSubtitle(e.target.checked)}
                    className="accent-red-500"
                  />
                  <span>模拟字幕缺失</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simulateSegmentMismatch}
                    onChange={(e) => setSimulateSegmentMismatch(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <span>片段版本不匹配</span>
                </label>
              </div>
            </div>

            {/* Audio Localization Lab Section */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <span className="text-slate-300 font-medium block">多语言音轨本地化</span>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={audio.activeTrack}
                  onChange={(e) =>
                    updateAudio({ activeTrack: e.target.value as AudioTrackLanguage })
                  }
                  className="bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                >
                  <option value="original">原始音轨</option>
                  <option value="en">英语配音</option>
                  <option value="zh">中文配音</option>
                  <option value="ja">日语配音</option>
                  <option value="es">西班牙语配音</option>
                  <option value="fr">法语配音</option>
                  <option value="ar">阿拉伯语配音</option>
                  <option value="ad">口述影像 (AD)</option>
                </select>
                <select
                  value={audio.channelLayout}
                  onChange={(e) =>
                    updateAudio({
                      channelLayout: e.target.value as 'Stereo 2.0' | '5.1 Surround',
                    })
                  }
                  className="bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                >
                  <option value="Stereo 2.0">立体声 2.0</option>
                  <option value="5.1 Surround">5.1 环绕声</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>音画同步偏移</span>
                  <span className="font-mono-tabular">
                    {audio.syncOffsetMs > 0 ? '+' : ''}
                    {audio.syncOffsetMs} ms
                  </span>
                </div>
                <input
                  type="range"
                  min={-2000}
                  max={2000}
                  step={50}
                  value={audio.syncOffsetMs}
                  onChange={(e) => updateAudio({ syncOffsetMs: Number(e.target.value) })}
                  className="w-full accent-teal-500"
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={audio.simulateMissingTrack}
                    onChange={(e) =>
                      updateAudio({ simulateMissingTrack: e.target.checked })
                    }
                    className="accent-red-500"
                  />
                  <span>模拟音轨缺失</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={audio.simulateDurationMismatch}
                    onChange={(e) =>
                      updateAudio({ simulateDurationMismatch: e.target.checked })
                    }
                    className="accent-amber-500"
                  />
                  <span>配音时长差异</span>
                </label>
              </div>
            </div>
          </>
        )}

        {/* ================= 02. ASPECT RATIO LAB ================= */}
        {activeLab === 'aspect' && (
          <>
            <div className="space-y-2.5">
              <span className="text-slate-300 font-medium block">目标画幅比例</span>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  ['16:9', '9:16', '4:5', '4:3', '1:1', '21:9', '2.39:1', 'custom'] as AspectRatioPresetId[]
                ).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => updateAspect({ targetPreset: preset })}
                    className={`py-1.5 rounded text-[11px] font-mono-tabular border transition-colors ${
                      aspect.targetPreset === preset
                        ? 'bg-teal-600 border-teal-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {preset === 'custom' ? '自定义' : preset}
                  </button>
                ))}
              </div>

              {aspect.targetPreset === 'custom' && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">宽度比例</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={aspect.customWidth}
                      onChange={(e) =>
                        updateAspect({ customWidth: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">高度比例</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={aspect.customHeight}
                      onChange={(e) =>
                        updateAspect({ customHeight: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <span className="text-slate-300 font-medium block">画面适配模式</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['contain', '含黑边'],
                    ['cover', '裁切铺满'],
                    ['stretch', '强制拉伸'],
                    ['original', '原始比例'],
                    ['smart-crop', '智能裁切'],
                  ] as [DisplayFitMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    onClick={() => updateAspect({ fitMode: mode })}
                    className={`py-1.5 px-2 rounded text-xs font-medium border transition-colors ${
                      aspect.fitMode === mode
                        ? mode === 'stretch'
                          ? 'bg-red-600/80 border-red-500 text-white'
                          : 'bg-teal-600 border-teal-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Crop & Focal Position */}
              <div className="space-y-2 bg-slate-950/60 border border-slate-800 rounded p-2.5">
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>水平裁切焦点 X</span>
                    <span className="font-mono-tabular">{aspect.cropX}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={aspect.cropX}
                    onChange={(e) => updateAspect({ cropX: Number(e.target.value) })}
                    className="w-full accent-teal-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>垂直裁切焦点 Y</span>
                    <span className="font-mono-tabular">{aspect.cropY}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={aspect.cropY}
                    onChange={(e) => updateAspect({ cropY: Number(e.target.value) })}
                    className="w-full accent-teal-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>裁切缩放倍率</span>
                    <span className="font-mono-tabular">{aspect.zoom.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2.2}
                    step={0.05}
                    value={aspect.zoom}
                    onChange={(e) => updateAspect({ zoom: Number(e.target.value) })}
                    className="w-full accent-teal-500"
                  />
                </div>
              </div>
            </div>

            {/* Before / After Comparison */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <span className="text-slate-300 font-medium block">优化前后对比视图</span>
              <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded border border-slate-800">
                {(
                  [
                    ['off', '单画面'],
                    ['split', '滑动分屏'],
                    ['side-by-side', '左右并排'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    onClick={() => updateAspect({ beforeAfterMode: mode })}
                    className={`py-1 rounded text-[11px] font-medium ${
                      aspect.beforeAfterMode === mode
                        ? 'bg-teal-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Safe Area & SVG Overlays */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">参考线与安全区域</span>
                <span className="text-[10px] text-teal-400">SVG 矢量叠加层</span>
              </div>

              {/* Dedicated Title & Action Safe Area SVG Visibility + Opacity Control */}
              <div className="bg-slate-950/70 border border-slate-800 rounded p-2.5 space-y-2.5">
                <button
                  onClick={() => {
                    const anyOn =
                      aspect.guides.showActionSafe || aspect.guides.showTitleSafe;
                    updateGuides({
                      showActionSafe: !anyOn,
                      showTitleSafe: !anyOn,
                    });
                  }}
                  className={`w-full py-1.5 px-2.5 rounded text-xs font-medium border transition-colors ${
                    aspect.guides.showActionSafe || aspect.guides.showTitleSafe
                      ? 'bg-teal-600/20 border-teal-500/70 text-teal-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {aspect.guides.showActionSafe || aspect.guides.showTitleSafe
                    ? '隐藏标题与动作安全区 (SVG)'
                    : '显示标题与动作安全区 (SVG)'}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() =>
                      updateGuides({ showActionSafe: !aspect.guides.showActionSafe })
                    }
                    className={`py-1.5 px-2 rounded text-[11px] font-medium border transition-colors ${
                      aspect.guides.showActionSafe
                        ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    动作安全区：{aspect.guides.showActionSafe ? '开启' : '关闭'}
                  </button>
                  <button
                    onClick={() =>
                      updateGuides({ showTitleSafe: !aspect.guides.showTitleSafe })
                    }
                    className={`py-1.5 px-2 rounded text-[11px] font-medium border transition-colors ${
                      aspect.guides.showTitleSafe
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    标题安全区：{aspect.guides.showTitleSafe ? '开启' : '关闭'}
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>安全区 SVG 透明度</span>
                    <span className="font-mono-tabular">
                      {Math.round((aspect.guides.safeAreaOpacity ?? 0.85) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={aspect.guides.safeAreaOpacity ?? 0.85}
                    onChange={(e) =>
                      updateGuides({ safeAreaOpacity: Number(e.target.value) })
                    }
                    className="w-full accent-teal-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300">
                {[
                  ['showTargetBoundary', '目标画框边界 (蓝)', aspect.guides.sourceColor],
                  ['showCropBoundary', '裁切丢失边界 (红)', aspect.guides.dangerColor],
                  ['showActionSafe', '动作安全区 Action Safe (黄 · SVG)', aspect.guides.warningColor],
                  ['showTitleSafe', '标题安全区 Title Safe (绿 · SVG)', aspect.guides.safeColor],
                  ['showSubtitleSafe', '字幕安全区 Subtitle Safe (青)', '#2DD4BF'],
                  ['showCenterGuide', '中心十字参考线', '#CBD5E1'],
                ].map(([key, label, dotColor]) => {
                  const k = key as keyof typeof aspect.guides;
                  return (
                    <label
                      key={key}
                      className="flex items-center justify-between py-1 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-xs inline-block"
                          style={{ backgroundColor: String(dotColor) }}
                        />
                        {label}
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(aspect.guides[k])}
                        onChange={(e) => updateGuides({ [k]: e.target.checked })}
                        className="accent-teal-500"
                      />
                    </label>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>动作区</span>
                    <span className="font-mono-tabular">{aspect.guides.actionSafePercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={75}
                    max={96}
                    value={aspect.guides.actionSafePercent}
                    onChange={(e) =>
                      updateGuides({ actionSafePercent: Number(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>标题区</span>
                    <span className="font-mono-tabular">{aspect.guides.titleSafePercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={65}
                    max={92}
                    value={aspect.guides.titleSafePercent}
                    onChange={(e) =>
                      updateGuides({ titleSafePercent: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>字幕区</span>
                    <span className="font-mono-tabular">{aspect.guides.subtitleSafePercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={65}
                    max={95}
                    value={aspect.guides.subtitleSafePercent}
                    onChange={(e) =>
                      updateGuides({ subtitleSafePercent: Number(e.target.value) })
                    }
                    className="w-full accent-teal-500"
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= 03. SOCIAL PLATFORM LAB ================= */}
        {activeLab === 'platform' && (
          <>
            {/* Multi-Platform Sync Preview Count */}
            <div className="space-y-2">
              <span className="text-slate-300 font-medium block">同步预览窗口数量</span>
              <div className="grid grid-cols-4 gap-1 bg-slate-950 p-1 rounded border border-slate-800">
                {([1, 2, 3, 4] as const).map((cnt) => (
                  <button
                    key={cnt}
                    onClick={() => setMultiPlatformCount(cnt)}
                    className={`py-1.5 rounded text-xs font-mono-tabular font-medium ${
                      multiPlatformCount === cnt
                        ? 'bg-teal-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cnt === 1 ? '单平台' : `${cnt} 屏同步`}
                  </button>
                ))}
              </div>
            </div>

            {/* Platform -> Placement Two-Tier Selector */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <span className="text-slate-300 font-medium block">
                平台与展示位置选择
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {PLATFORM_PROFILES.map((p) => (
                  <button
                    key={p.platformId}
                    onClick={() => selectPlatform(p.platformId)}
                    className={`px-2.5 py-1.5 rounded text-left text-xs font-medium border transition-colors ${
                      platformId === p.platformId
                        ? 'bg-teal-500/15 border-teal-500 text-teal-200'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  内容展示位置
                </label>
                <select
                  value={placementId}
                  onChange={(e) => selectPlatform(platformId, e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                >
                  {currentPlatform.placements.map((pl) => (
                    <option key={pl.placementId} value={pl.placementId}>
                      {pl.name} ({pl.displayRatio})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Overlay Controls */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">平台界面叠加层</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overlay.visible}
                    onChange={(e) => updateOverlay({ visible: e.target.checked })}
                    className="accent-teal-500"
                  />
                  <span className="text-xs text-slate-300">显示</span>
                </label>
              </div>

              <label className="flex items-center justify-between text-xs text-slate-400 cursor-pointer">
                <span>高亮显示平台 UI 安全区遮挡范围</span>
                <input
                  type="checkbox"
                  checked={overlay.showPlatformSafeZone}
                  onChange={(e) =>
                    updateOverlay({ showPlatformSafeZone: e.target.checked })
                  }
                  className="accent-red-500"
                />
              </label>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>界面叠加透明度</span>
                  <span className="font-mono-tabular">
                    {Math.round(overlay.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={overlay.opacity}
                  onChange={(e) => updateOverlay({ opacity: Number(e.target.value) })}
                  className="w-full accent-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  模拟视频文案 (测试文字截断)
                </label>
                <input
                  type="text"
                  value={overlay.captionText}
                  onChange={(e) => updateOverlay({ captionText: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200"
                />
              </div>
            </div>

            {/* Data-Driven Profile Spec Provenance */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">展示位置规格与来源</span>
                <span className="text-[10px] font-mono-tabular text-slate-500">
                  {currentPlatform.profileVersion}
                </span>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-md divide-y divide-slate-800/70 text-[11px]">
                <div className="p-2 flex justify-between gap-2">
                  <span className="text-slate-400">账号类型</span>
                  <span className="text-slate-200">
                    {currentPlacement.accountType === 'Organic'
                      ? '自然内容账号'
                      : currentPlacement.accountType === 'Ad / Sponsored'
                      ? '赞助广告投放'
                      : '认证创作者'}
                  </span>
                </div>
                <div className="p-2 flex justify-between gap-2">
                  <span className="text-slate-400">推荐分辨率</span>
                  <span className="font-mono-tabular text-teal-300">
                    {currentPlacement.recommendedResolution}
                  </span>
                </div>
                <div className="p-2 flex justify-between gap-2">
                  <span className="text-slate-400">编码 / 容器</span>
                  <span className="text-slate-200 text-right">
                    {currentPlacement.videoCodec} · {currentPlacement.container}
                  </span>
                </div>
                <div className="p-2 flex justify-between gap-2">
                  <span className="text-slate-400">上传限制</span>
                  <span className="text-slate-200 text-right">
                    {currentPlacement.uploadLimit}
                  </span>
                </div>
                <div className="p-2 flex justify-between gap-2">
                  <span className="text-slate-400">规则核验等级</span>
                  <span
                    className={
                      currentPlacement.verificationLevels.uploadLimit === 'Unknown / Not Verified'
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }
                  >
                    {currentPlacement.verificationLevels.uploadLimit === 'Unknown / Not Verified'
                      ? '未知 / 未核验'
                      : currentPlacement.verificationLevels.uploadLimit === 'Official Requirement'
                      ? '官方强制规范'
                      : currentPlacement.verificationLevels.uploadLimit === 'Recommended Setting'
                      ? '官方推荐配置'
                      : '演示模拟参数'}
                  </span>
                </div>
                <div className="p-2 flex justify-between gap-2">
                  <span className="text-slate-400">字幕格式支持</span>
                  <span className="font-mono-tabular text-slate-200">
                    {currentPlacement.subtitleFormatSupport.length > 0
                      ? currentPlacement.subtitleFormatSupport.join(', ')
                      : '仅画面内嵌'}
                  </span>
                </div>
                <div className="p-2 flex justify-between gap-2">
                  <span className="text-slate-400">多音轨切换</span>
                  <span className="text-slate-200">
                    {currentPlacement.multiAudioSupport === 'Supported'
                      ? '完整支持'
                      : currentPlacement.multiAudioSupport === 'Limited'
                      ? '有限支持'
                      : currentPlacement.multiAudioSupport === 'Not Supported'
                      ? '不支持'
                      : '未知'}
                  </span>
                </div>
                <div className="p-2 space-y-1">
                  <div className="text-slate-400">最近验证日期：{currentPlatform.lastVerifiedDate}</div>
                  {currentPlatform.officialReferenceUrls[0] && (
                    <a
                      href={currentPlatform.officialReferenceUrls[0]}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-teal-400 hover:underline"
                    >
                      官方规格文档 <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= 04. STREAMING QUALITY LAB ================= */}
        {activeLab === 'streaming' && (
          <>
            {/* 1. Resolution & Clarity Ladder */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">清晰度与自适应码率 (ABR)</span>
                <span className="text-[11px] text-slate-400">编码与清晰度模拟</span>
              </div>

              <div className="grid grid-cols-5 gap-1">
                {(['2160p', '1080p', '720p', '480p', '360p'] as ResolutionTier[]).map(
                  (res) => (
                    <button
                      key={res}
                      onClick={() => updateStreaming({ resolution: res, abrMode: 'manual' })}
                      className={`py-1.5 rounded text-[11px] font-mono-tabular border transition-colors ${
                        streaming.resolution === res
                          ? 'bg-teal-600 border-teal-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {res}
                    </button>
                  )
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded border border-slate-800">
                <button
                  onClick={() => updateStreaming({ abrMode: 'automatic' })}
                  className={`py-1 rounded text-xs font-medium ${
                    streaming.abrMode === 'automatic'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  自适应码率 (ABR)
                </button>
                <button
                  onClick={() => updateStreaming({ abrMode: 'manual' })}
                  className={`py-1 rounded text-xs font-medium ${
                    streaming.abrMode === 'manual'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  手动锁定清晰度
                </button>
              </div>

              {/* Encoding Complexity & Clarity Readout Grid */}
              <div className="grid grid-cols-2 gap-2 bg-slate-950/70 border border-slate-800 rounded p-2.5 text-[11px]">
                <div>
                  <div className="text-slate-400">有效压缩密度 (BPP)</div>
                  <div
                    className={`font-mono-tabular text-sm font-semibold ${
                      streamingMetrics.clarityStatus === 'starved'
                        ? 'text-red-400'
                        : streamingMetrics.clarityStatus === 'compressed'
                        ? 'text-amber-300'
                        : 'text-emerald-400'
                    }`}
                  >
                    {streamingMetrics.effectiveBpp.toFixed(3)} BPP
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {streamingMetrics.clarityStatusLabel}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">音视频总码率</div>
                  <div className="font-mono-tabular text-teal-300 text-sm font-semibold">
                    {streamingMetrics.totalBitrateMbps.toFixed(2)} Mbps
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono-tabular">
                    {streamingMetrics.resSpec.dimensions}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">视频编码复杂度</div>
                  <div className="font-mono-tabular text-slate-200 font-semibold">
                    {streamingMetrics.videoComplexityScore} / 100
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {streamingMetrics.decodeLoadLabel}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">音频编码复杂度</div>
                  <div className="font-mono-tabular text-slate-200 font-semibold">
                    {streamingMetrics.audioComplexityScore} / 100
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono-tabular truncate">
                    {streamingMetrics.audioKbpsPerChannel} kbps/ch · {streamingMetrics.audioQualityLabel}
                  </div>
                </div>
              </div>

              {/* ABR Resolution Ladder Quick Table */}
              <div className="border border-slate-800 rounded bg-slate-950/50 divide-y divide-slate-800/70">
                <div className="px-2.5 py-1.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span>ABR 清晰度阶梯</span>
                  <span className="font-mono-tabular">推荐视频 / 音频码率</span>
                </div>
                {RESOLUTION_LADDER.map((rung) => {
                  const isCurrent = streaming.resolution === rung.id;
                  return (
                    <button
                      key={rung.id}
                      onClick={() =>
                        updateStreaming({
                          resolution: rung.id,
                          abrMode: 'manual',
                          videoBitrateKbps: rung.recommendedVideoKbps,
                          videoMaxBitrateKbps: Math.round(rung.recommendedVideoKbps * 1.35),
                          audioBitrateKbps: rung.recommendedAudioKbps,
                        })
                      }
                      className={`w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] font-mono-tabular transition-colors ${
                        isCurrent
                          ? 'bg-teal-500/12 text-teal-300 font-medium'
                          : 'text-slate-300 hover:bg-slate-900/70'
                      }`}
                    >
                      <span>
                        {rung.id} ({rung.shortLabel})
                      </span>
                      <span className="text-slate-400">
                        {rung.recommendedVideoKbps >= 1000
                          ? `${(rung.recommendedVideoKbps / 1000).toFixed(1)}M`
                          : `${rung.recommendedVideoKbps}k`}{' '}
                        / {rung.recommendedAudioKbps}k
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Manual Encoding Parameters & File Size / Difficulty Estimator */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">编码参数与体积 / 难度预估</span>
                <span className="text-[11px] font-mono-tabular text-teal-400">
                  {activeMedia.frameRate ?? 30} fps
                </span>
              </div>

              {/* Real-Time Estimated File Size & Encoding Difficulty Level */}
              <div className="grid grid-cols-2 gap-2 bg-slate-950/80 border border-slate-800 rounded p-2.5 text-[11px]">
                <div>
                  <div className="text-slate-400">预计文件大小</div>
                  <div className="font-mono-tabular text-sm font-semibold text-teal-300 mt-0.5">
                    {streamingMetrics.estimatedFileSizeLabel}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono-tabular">
                    {Math.round(streamingMetrics.durationSec)}s · {streamingMetrics.mbPerMinute.toFixed(1)} MB/分
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">预估编码难度等级</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className={`font-semibold text-sm ${
                        streamingMetrics.encodingDifficultyLevel === '极高难度'
                          ? 'text-red-400'
                          : streamingMetrics.encodingDifficultyLevel === '高难度'
                          ? 'text-amber-300'
                          : streamingMetrics.encodingDifficultyLevel === '中难度'
                          ? 'text-sky-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {streamingMetrics.encodingDifficultyLevel}
                    </span>
                    <span className="font-mono-tabular text-[10px] text-slate-400">
                      ({streamingMetrics.videoComplexityScore}/100)
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {streamingMetrics.decodeLoadLabel}
                  </div>
                </div>
              </div>

              {/* Manual Controls: Bitrate, GOP Size (frames), Keyframe Interval (sec) */}
              <div className="bg-slate-950/60 border border-slate-800 rounded p-2.5 space-y-3">
                {/* Bitrate Control */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-medium">视频编码码率 (Bitrate)</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={400}
                        max={25000}
                        step={100}
                        value={streaming.videoBitrateKbps}
                        onChange={(e) => {
                          const raw = Number(e.target.value);
                          if (Number.isNaN(raw)) return;
                          const clamped = Math.max(400, Math.min(25000, Math.round(raw)));
                          updateStreaming({
                            videoBitrateKbps: clamped,
                            videoMaxBitrateKbps: Math.round(clamped * 1.35),
                          });
                        }}
                        className="w-20 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-right text-[11px] font-mono-tabular text-teal-300"
                      />
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        kbps ({(streaming.videoBitrateKbps / 1000).toFixed(2)}M)
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={400}
                    max={25000}
                    step={200}
                    value={streaming.videoBitrateKbps}
                    onChange={(e) => {
                      const kbps = Number(e.target.value);
                      updateStreaming({
                        videoBitrateKbps: kbps,
                        videoMaxBitrateKbps: Math.round(kbps * 1.35),
                      });
                    }}
                    className="w-full accent-teal-500"
                  />
                </div>

                {/* GOP Size (Frames) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-medium">GOP 大小 (帧数)</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={Math.max(10, Math.round((activeMedia.frameRate ?? 30) * 0.5))}
                        max={Math.round((activeMedia.frameRate ?? 30) * 10)}
                        step={5}
                        value={streamingMetrics.gopFrames}
                        onChange={(e) => {
                          const frames = Number(e.target.value);
                          if (Number.isNaN(frames)) return;
                          const fps = activeMedia.frameRate ?? 30;
                          const minF = Math.max(10, Math.round(fps * 0.5));
                          const maxF = Math.round(fps * 10);
                          const clampedF = Math.max(minF, Math.min(maxF, frames));
                          updateStreaming({
                            gopDurationSec: Number((clampedF / fps).toFixed(2)),
                          });
                        }}
                        className="w-16 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-right text-[11px] font-mono-tabular text-amber-300"
                      />
                      <span className="text-[10px] font-mono-tabular text-slate-400">帧</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={Math.max(10, Math.round((activeMedia.frameRate ?? 30) * 0.5))}
                    max={Math.round((activeMedia.frameRate ?? 30) * 10)}
                    step={Math.max(5, Math.round((activeMedia.frameRate ?? 30) * 0.5))}
                    value={streamingMetrics.gopFrames}
                    onChange={(e) => {
                      const fps = activeMedia.frameRate ?? 30;
                      const frames = Number(e.target.value);
                      updateStreaming({
                        gopDurationSec: Number((frames / fps).toFixed(2)),
                      });
                    }}
                    className="w-full accent-amber-500"
                  />
                </div>

                {/* Keyframe Interval (Seconds) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-medium">关键帧间隔 (IDR 周期)</span>
                    <span className="font-mono-tabular text-amber-300">
                      {streaming.gopDurationSec.toFixed(1)} 秒
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={streaming.gopDurationSec}
                    onChange={(e) =>
                      updateStreaming({ gopDurationSec: Number(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={streaming.closedGop}
                        onChange={(e) => updateStreaming({ closedGop: e.target.checked })}
                        className="accent-teal-500"
                      />
                      <span>闭环 GOP (对齐分片)</span>
                    </label>
                    <span className="font-mono-tabular">
                      切流等待 ≤{streamingMetrics.seekRecoverySec.toFixed(1)}s
                    </span>
                  </div>
                </div>

                {/* Complexity & Quality Impact Summary */}
                <div className="pt-1.5 border-t border-slate-800/80 space-y-1 text-[10px] leading-relaxed">
                  <div className="text-slate-300">{streamingMetrics.encodingDifficultyDetail}</div>
                  <div className="text-slate-400">{streamingMetrics.gopQualityImpact}</div>
                </div>
              </div>
            </div>

            {/* 3. Video Encoding Complexity Parameters */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">高级编码结构与算力预设</span>
                <span className="text-[11px] font-mono-tabular text-teal-400">
                  {streamingMetrics.compressionEfficiencyLabel}
                </span>
              </div>

              {/* Codec */}
              <div className="grid grid-cols-2 gap-1.5">
                {(['H.264 / AVC', 'H.265 / HEVC', 'VP9', 'AV1'] as CodecType[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => updateStreaming({ codec: c })}
                    className={`py-1.5 px-2 rounded text-[11px] font-mono-tabular border transition-colors ${
                      streaming.codec === c
                        ? 'bg-teal-600/20 border-teal-500 text-teal-200 font-medium'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {/* Profile & Rate Control */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">编码 Profile</label>
                  <select
                    value={streaming.codecProfile}
                    onChange={(e) =>
                      updateStreaming({ codecProfile: e.target.value as VideoCodecProfile })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular text-slate-100"
                  >
                    <option value="Baseline">Baseline (无 B 帧)</option>
                    <option value="Main">Main</option>
                    <option value="High">High</option>
                    <option value="Main 10">Main 10 (10-bit)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">码率控制模式</label>
                  <select
                    value={streaming.rateControl}
                    onChange={(e) =>
                      updateStreaming({ rateControl: e.target.value as RateControlMode })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular text-slate-100"
                  >
                    <option value="CBR">CBR (恒定码率)</option>
                    <option value="VBR">VBR (动态可变)</option>
                    <option value="CRF">CRF (恒定视觉质量)</option>
                  </select>
                </div>
              </div>

              {/* B-Frames, Ref Frames & Preset */}
              <div className="bg-slate-950/60 border border-slate-800 rounded p-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      B 帧数量 (双向预测)
                    </label>
                    <div className="grid grid-cols-4 gap-1">
                      {([0, 2, 3, 5] as const).map((bf) => (
                        <button
                          key={bf}
                          onClick={() => updateStreaming({ bFrames: bf })}
                          className={`py-1 rounded text-[11px] font-mono-tabular border ${
                            streaming.bFrames === bf
                              ? 'bg-slate-800 border-teal-500/70 text-teal-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {bf}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>参考帧 (Ref)</span>
                      <span className="font-mono-tabular">{streaming.refFrames} 帧</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      step={1}
                      value={streaming.refFrames}
                      onChange={(e) =>
                        updateStreaming({ refFrames: Number(e.target.value) })
                      }
                      className="w-full accent-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    编码器算力预设 (Preset)
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['ultrafast', '极速'],
                        ['medium', '均衡'],
                        ['slow', '慢速'],
                        ['veryslow', '极限'],
                      ] as [EncodingPreset, string][]
                    ).map(([presetId, presetLabel]) => (
                      <button
                        key={presetId}
                        onClick={() => updateStreaming({ encodingPreset: presetId })}
                        className={`py-1 rounded text-[11px] border ${
                          streaming.encodingPreset === presetId
                            ? 'bg-teal-600/20 border-teal-500 text-teal-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {presetLabel}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Complexity Meter */}
                <div className="pt-1 space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>编码计算开销 / 压缩复杂度</span>
                    <span className="font-mono-tabular text-slate-200">
                      {streamingMetrics.videoComplexityScore}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-900 rounded overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        streamingMetrics.videoComplexityScore >= 75
                          ? 'bg-amber-400'
                          : 'bg-teal-500'
                      }`}
                      style={{ width: `${streamingMetrics.videoComplexityScore}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Audio Encoding Complexity Parameters */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">音频编码复杂度参数</span>
                <span className="text-[11px] font-mono-tabular text-teal-400">
                  {streamingMetrics.audioKbpsPerChannel} kbps/ch
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">音频编码器</label>
                  <select
                    value={streaming.audioCodec}
                    onChange={(e) =>
                      updateStreaming({ audioCodec: e.target.value as AudioCodecFormat })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular text-slate-100"
                  >
                    <option value="AAC-LC">AAC-LC (通用标准)</option>
                    <option value="HE-AAC v2">HE-AAC v2 (低码率参数立体声)</option>
                    <option value="Opus">Opus (高效率低延迟)</option>
                    <option value="E-AC-3">E-AC-3 (杜比数字+)</option>
                    <option value="FLAC">FLAC (无损音频流)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">声道拓扑</label>
                  <select
                    value={streaming.audioChannels}
                    onChange={(e) =>
                      updateStreaming({
                        audioChannels: e.target.value as typeof streaming.audioChannels,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono-tabular text-slate-100"
                  >
                    <option value="1.0 Mono">1.0 单声道</option>
                    <option value="2.0 Stereo">2.0 立体声</option>
                    <option value="5.1 Surround">5.1 环绕声</option>
                    <option value="7.1 Surround">7.1 全景床</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>音频目标码率</span>
                  <span className="font-mono-tabular text-slate-200">
                    {streaming.audioBitrateKbps} kbps · {streaming.audioSampleRateKHz} kHz
                  </span>
                </div>
                <input
                  type="range"
                  min={48}
                  max={640}
                  step={16}
                  value={streaming.audioBitrateKbps}
                  onChange={(e) =>
                    updateStreaming({ audioBitrateKbps: Number(e.target.value) })
                  }
                  className="w-full accent-teal-500"
                />
                <div className="grid grid-cols-5 gap-1 mt-1">
                  {[64, 96, 128, 192, 384].map((ab) => (
                    <button
                      key={ab}
                      onClick={() => updateStreaming({ audioBitrateKbps: ab })}
                      className={`py-0.5 rounded text-[10px] font-mono-tabular border ${
                        streaming.audioBitrateKbps === ab
                          ? 'bg-slate-800 border-teal-500/60 text-teal-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {ab}k
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex bg-slate-950 rounded border border-slate-800 p-0.5">
                  {([44.1, 48] as const).map((sr) => (
                    <button
                      key={sr}
                      onClick={() => updateStreaming({ audioSampleRateKHz: sr })}
                      className={`flex-1 py-1 text-[11px] font-mono-tabular rounded ${
                        streaming.audioSampleRateKHz === sr
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400'
                      }`}
                    >
                      {sr} kHz
                    </button>
                  ))}
                </div>

                <div className="flex bg-slate-950 rounded border border-slate-800 p-0.5">
                  {(
                    [
                      ['low', '低'],
                      ['standard', '标准'],
                      ['high', '高精度'],
                    ] as [AudioComplexityTier, string][]
                  ).map(([tier, label]) => (
                    <button
                      key={tier}
                      onClick={() => updateStreaming({ audioComplexity: tier })}
                      className={`flex-1 py-1 text-[10px] rounded ${
                        streaming.audioComplexity === tier
                          ? 'bg-teal-600/80 text-white'
                          : 'text-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Network Environment Simulation */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <span className="text-slate-300 font-medium block">网络环境与故障模拟</span>
              <select
                value={streaming.networkCondition}
                onChange={(e) =>
                  updateStreaming({ networkCondition: e.target.value as NetworkCondition })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
              >
                <option value="excellent">极佳网络 (24+ Mbps)</option>
                <option value="limited-bandwidth">带宽受限 (2.2 Mbps)</option>
                <option value="high-latency">高延迟抖动 (直播时间漂移)</option>
                <option value="packet-loss">网络丢包 (触发缓冲卡顿)</option>
                <option value="network-switching">网络切换 (5G ↔ Wi-Fi)</option>
                <option value="cdn-failure">CDN 边缘节点故障 (HTTP 503)</option>
                <option value="missing-segment">媒体分片丢失 (HTTP 404)</option>
              </select>

              <div className="grid grid-cols-2 gap-2 bg-slate-950/70 border border-slate-800 rounded p-2.5 text-[11px]">
                <div>
                  <div className="text-slate-400">预估可用带宽</div>
                  <div className="font-mono-tabular text-teal-300 text-sm font-semibold">
                    {streaming.simulatedBandwidthMbps.toFixed(1)} Mbps
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">缓冲健康度</div>
                  <div className="font-mono-tabular text-slate-200 text-sm font-semibold">
                    {streaming.bufferHealthSec.toFixed(1)} 秒
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">卡顿重缓冲次数</div>
                  <div className="font-mono-tabular text-amber-300">
                    {streaming.rebufferingCount} 次
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">流传输延迟</div>
                  <div className="font-mono-tabular text-slate-200">
                    {streaming.streamLatencySec.toFixed(1)} 秒
                  </div>
                </div>
              </div>
            </div>

            {/* HDR / SDR Conceptual Simulation */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">HDR / SDR 色彩空间模拟</span>
                <span className="text-[10px] text-amber-400">概念视觉模拟</span>
              </div>

              <select
                value={streaming.colorStandard}
                onChange={(e) =>
                  updateStreaming({ colorStandard: e.target.value as ColorStandard })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="SDR (BT.709)">SDR (BT.709)</option>
                <option value="HDR10 (BT.2020)">HDR10 (BT.2020)</option>
                <option value="HLG (BT.2020)">HLG (BT.2020)</option>
              </select>

              <div className="flex items-center justify-between gap-2">
                <div className="flex bg-slate-950 rounded border border-slate-800 p-0.5">
                  {(['8-bit', '10-bit'] as const).map((bd) => (
                    <button
                      key={bd}
                      onClick={() => updateStreaming({ bitDepth: bd })}
                      className={`px-2 py-1 text-[11px] font-mono-tabular rounded ${
                        streaming.bitDepth === bd
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400'
                      }`}
                    >
                      {bd}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={streaming.toneMappingEnabled}
                    onChange={(e) =>
                      updateStreaming({ toneMappingEnabled: e.target.checked })
                    }
                    className="accent-teal-500"
                  />
                  <span>色调映射 (Tone Mapping)</span>
                </label>
              </div>
            </div>

            {/* Real Browser Codec & HDR Probe */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">当前终端真实解码能力探针</span>
                <span className="text-[10px] text-emerald-400">真实播放检测</span>
              </div>
              <div className="bg-slate-950/70 border border-slate-800 rounded p-2 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">屏幕 HDR 动态范围</span>
                  <span className="font-mono-tabular text-slate-200">
                    {browserCaps.hdrDisplaySupported ? '支持 HDR 显示' : '仅支持 SDR 显示'}
                  </span>
                </div>
                {browserCaps.codecs.map((c) => (
                  <div
                    key={c.codec}
                    className="flex items-center justify-between pt-1 border-t border-slate-800/60"
                  >
                    <button
                      onClick={() => updateStreaming({ codec: c.codec as CodecType })}
                      className={`text-left hover:text-teal-300 ${
                        streaming.codec === c.codec ? 'text-teal-400 font-medium' : 'text-slate-300'
                      }`}
                    >
                      {c.codec}
                    </button>
                    <span
                      className={`font-mono-tabular ${
                        c.mseSupported ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      MSE: {c.mseSupported ? '支持' : '不支持'} ({c.canPlay === 'probably' ? '完全支持' : c.canPlay === 'maybe' ? '可能支持' : c.canPlay === 'no' ? '不支持' : '未知'})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ================= 05. GLOBAL DELIVERY LAB ================= */}
        {activeLab === 'delivery' && (
          <>
            <div className="space-y-2">
              <span className="text-slate-300 font-medium block">交付矩阵健康度汇总</span>
              <div className="grid grid-cols-2 gap-2 bg-slate-950/70 border border-slate-800 rounded p-2.5 text-xs">
                <div>
                  <div className="text-[11px] text-slate-400">违规错误</div>
                  <div className="font-mono-tabular text-base font-semibold text-red-400">
                    {deliveryAuditSummary.errors}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">兼容警告</div>
                  <div className="font-mono-tabular text-base font-semibold text-amber-400">
                    {deliveryAuditSummary.warnings}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">未知未核验</div>
                  <div className="font-mono-tabular text-base font-semibold text-slate-300">
                    {deliveryAuditSummary.unknowns}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">合规通过</div>
                  <div className="font-mono-tabular text-base font-semibold text-emerald-400">
                    {deliveryAuditSummary.passed}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed flex items-start gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  未知平台限制或未核验字段严格标记为“未知”，绝不伪造“合规通过”状态。
                </span>
              </p>
            </div>

            {/* Configuration Snapshot */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <span className="text-slate-300 font-medium block">配置快照与交付报告</span>
              <button
                onClick={() => setSnapshotModalOpen(true)}
                className="w-full py-2 px-3 rounded bg-teal-600 hover:bg-teal-500 text-white font-medium text-xs transition-colors"
              >
                生成配置快照 / 导出审计报告
              </button>
            </div>

            {/* Saved Presets */}
            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <span className="text-slate-300 font-medium block">保存当前演示预设</span>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="输入客户或场景名称..."
                  className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100"
                />
                <button
                  onClick={() => {
                    savePreset(presetName);
                    setPresetName('');
                  }}
                  className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-medium inline-flex items-center gap-1 shrink-0"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" /> 保存
                </button>
              </div>

              {savedPresets.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {savedPresets.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 p-2 rounded bg-slate-950 border border-slate-800"
                    >
                      <button
                        onClick={() => loadPreset(p.id)}
                        className="text-left min-w-0 flex-1 hover:text-teal-300"
                      >
                        <div className="text-xs font-medium text-slate-200 truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono-tabular">
                          {p.platformId} · {p.aspect.targetPreset}
                        </div>
                      </button>
                      <button
                        onClick={() => deletePreset(p.id)}
                        className="p-1 text-slate-500 hover:text-red-400"
                        title="删除预设"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
          </>
        )}
      </div>
    </aside>
  );
};
