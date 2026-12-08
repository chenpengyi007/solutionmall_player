import React, { useMemo } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  Wrench,
} from 'lucide-react';
import { getPlacementProfile, getPlatformProfile } from '../data/platforms';
import { useLabStore } from '../store/useLabStore';
import { AuditFinding, MultiSlotQuickMode } from '../types/lab';
import { computeAspectGeometry, runLiveDiagnostics } from '../utils/diagnostics';

const MODE_DESCRIPTIONS: Record<
  MultiSlotQuickMode,
  { label: string; summary: string }
> = {
  original: {
    label: '原始未适配',
    summary: '直接按源视频比例嵌入该平台展示位，观察留白黑边、主体缩小或默认字幕遮挡情况。',
  },
  adapted: {
    label: '标准适配',
    summary: '已匹配平台推荐画幅、智能焦点构图、兼容软字幕格式及安全边界坐标。',
  },
  problem: {
    label: '问题模拟',
    summary: '主动复现该平台高频交付缺陷（拉伸/偏心裁切、UI 遮挡碰撞、格式不兼容或延迟）。',
  },
};

const CATEGORY_LABELS: Record<AuditFinding['category'], string> = {
  'Aspect Ratio': '画幅与构图',
  Subtitle: '字幕渲染',
  'UI Collision': '界面遮挡',
  Audio: '音轨与同步',
  'Codec & Spec': '编码与规格',
  Delivery: '传输与缓冲',
};

export const SinglePlatformDiagnosticsPanel: React.FC = () => {
  const {
    mediaSources,
    activeMediaId,
    platformId,
    placementId,
    singlePlayerMode,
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
    setSinglePlayerMode,
    updateOverlay,
  } = useLabStore();

  const activeMedia = useMemo(
    () => mediaSources.find((m) => m.id === activeMediaId) ?? mediaSources[0],
    [mediaSources, activeMediaId]
  );

  const platform = getPlatformProfile(platformId);
  const placement = getPlacementProfile(platformId, placementId);

  const findings = useMemo(
    () =>
      runLiveDiagnostics({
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
      }),
    [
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
    ]
  );

  const geom = computeAspectGeometry(
    activeMedia.sourceWidth ?? 1920,
    activeMedia.sourceHeight ?? 1080,
    aspect
  );

  const errorCount = findings.filter((f) => f.severity === 'Error').length;
  const warningCount = findings.filter((f) => f.severity === 'Warning').length;
  const issueFindings = findings.filter(
    (f) => f.severity === 'Error' || f.severity === 'Warning'
  );
  const infoFindings = findings.filter((f) => f.severity === 'Info');

  const safeBottomMax = 100 - placement.safeArea.bottomPct;
  const primaryTrack = tracks.find((t) => t.enabled) ?? tracks[0];

  const multiAudioLabel =
    placement.multiAudioSupport === 'Supported'
      ? '支持多音轨'
      : placement.multiAudioSupport === 'Limited'
      ? '部分支持'
      : placement.multiAudioSupport === 'Not Supported'
      ? '不支持多音轨'
      : '未知';

  return (
    <aside className="w-[348px] shrink-0 bg-[#111827] border-l border-slate-800/90 flex flex-col min-h-0">
      {/* Header + 3-State Segmented Switcher */}
      <div className="px-3.5 py-3 border-b border-slate-800/90 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-white truncate">
              {platform.name} · {placement.name}
            </h2>
            <p className="text-[11px] text-slate-400 font-mono-tabular mt-0.5">
              推荐 {placement.displayRatio} · {placement.recommendedResolution}
            </p>
          </div>
          <span
            className={`text-[11px] font-medium shrink-0 ${
              errorCount > 0
                ? 'text-red-400'
                : warningCount > 0
                ? 'text-amber-300'
                : 'text-emerald-400'
            }`}
          >
            {errorCount > 0
              ? `${errorCount} 项错误`
              : warningCount > 0
              ? `${warningCount} 项警告`
              : '播放合规'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-md border border-slate-800">
          {(
            [
              { id: 'original', label: '原始' },
              { id: 'adapted', label: '适配' },
              { id: 'problem', label: '问题' },
            ] as { id: MultiSlotQuickMode; label: string }[]
          ).map((item) => {
            const active = singlePlayerMode === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSinglePlayerMode(item.id)}
                className={`py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? item.id === 'problem'
                      ? 'bg-red-600/85 text-white'
                      : item.id === 'adapted'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          {MODE_DESCRIPTIONS[singlePlayerMode].summary}
        </p>
      </div>

      {/* Scrollable Diagnostic Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
        {/* Issue Diagnosis & Location Callouts */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-200">问题定位与诊断提示</h3>
            {singlePlayerMode !== 'adapted' && (
              <button
                onClick={() => setSinglePlayerMode('adapted')}
                className="text-[11px] text-teal-400 hover:text-teal-300 inline-flex items-center gap-1 font-medium"
              >
                <Wrench className="w-3 h-3" /> 一键切换适配效果
              </button>
            )}
          </div>

          {issueFindings.length === 0 ? (
            <div className="p-3 rounded-md bg-emerald-950/25 border border-emerald-500/30 space-y-1.5">
              <div className="flex items-center gap-1.5 text-emerald-300 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>当前配置在该平台未检测到阻塞性问题</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                画幅比例（{aspect.targetPreset}）、软字幕格式（{subtitleFormat}）与垂直位置（Y=
                {primaryTrack.positionY}%）均位于 {placement.name} 安全区边界内。
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {issueFindings.map((f) => {
                const isError = f.severity === 'Error';
                return (
                  <div
                    key={f.id}
                    className={`p-2.5 rounded-md border space-y-1.5 ${
                      isError
                        ? 'bg-red-950/25 border-red-500/40'
                        : 'bg-amber-950/20 border-amber-500/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isError ? 'text-red-300' : 'text-amber-300'
                        }`}
                      >
                        {isError ? (
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {isError ? '严重问题' : '兼容警告'}
                      </span>
                      <span className="text-slate-400">
                        {CATEGORY_LABELS[f.category]}
                      </span>
                    </div>

                    <div className="font-semibold text-slate-100 leading-snug">
                      {f.title}
                    </div>

                    <div className="text-[11px] text-slate-300 leading-relaxed">
                      <span className="text-slate-400">问题所在：</span>
                      {f.cause}
                    </div>

                    <div className="text-[11px] text-teal-300/95 leading-relaxed">
                      <span className="text-slate-400">解决建议：</span>
                      {f.recommendation}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {infoFindings.map((f) => (
            <div
              key={f.id}
              className="p-2.5 rounded-md bg-slate-950/70 border border-slate-800 space-y-1"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>{f.title}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {f.cause} {f.recommendation}
              </p>
            </div>
          ))}
        </div>

        {/* Safe Zone Occlusion Breakdown */}
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-200">安全区与界面遮挡范围</h3>
            <button
              onClick={() =>
                updateOverlay({ showPlatformSafeZone: !overlay.showPlatformSafeZone })
              }
              className={`text-[11px] transition-colors ${
                overlay.showPlatformSafeZone
                  ? 'text-teal-400 hover:text-teal-300'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {overlay.showPlatformSafeZone ? '隐藏红区高亮' : '显示红区高亮'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="p-2 rounded bg-slate-950/70 border border-slate-800">
              <div className="text-[11px] text-slate-400">顶部遮挡</div>
              <div className="font-mono-tabular text-sm font-semibold text-slate-100 mt-0.5">
                {placement.safeArea.topPct}%
              </div>
            </div>
            <div className="p-2 rounded bg-slate-950/70 border border-slate-800">
              <div className="text-[11px] text-slate-400">底部遮挡</div>
              <div className="font-mono-tabular text-sm font-semibold text-amber-300 mt-0.5">
                {placement.safeArea.bottomPct}%
              </div>
            </div>
            <div className="p-2 rounded bg-slate-950/70 border border-slate-800">
              <div className="text-[11px] text-slate-400">右侧控件</div>
              <div className="font-mono-tabular text-sm font-semibold text-slate-100 mt-0.5">
                {placement.safeArea.rightPct}%
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center justify-between font-mono-tabular px-0.5">
            <span>安全字幕垂直区间</span>
            <span className="text-slate-200">
              {placement.safeArea.topPct}% ~ {safeBottomMax}%
            </span>
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between font-mono-tabular px-0.5">
            <span>当前主字幕位置 / 裁剪损失</span>
            <span
              className={
                primaryTrack.positionY > safeBottomMax ||
                primaryTrack.positionY < placement.safeArea.topPct
                  ? 'text-red-400 font-medium'
                  : 'text-teal-300'
              }
            >
              Y={primaryTrack.positionY}% · 裁切 {geom.croppedAreaPct}%
            </span>
          </div>
        </div>

        {/* Platform Placement Spec Reference */}
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <h3 className="text-xs font-semibold text-slate-200">平台规格与交付提示</h3>

          <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-md bg-slate-950/60">
            {[
              ['推荐画幅', placement.displayRatio],
              ['推荐分辨率', placement.recommendedResolution],
              ['帧率限制', placement.frameRateConstraints],
              ['视频编码', placement.videoCodec],
              [
                '支持字幕格式',
                placement.subtitleFormatSupport.length > 0
                  ? placement.subtitleFormatSupport.join(' / ')
                  : '不支持外挂字幕',
              ],
              ['多音轨支持', multiAudioLabel],
              ['上传限制', placement.uploadLimit],
            ].map(([label, val]) => (
              <div
                key={label}
                className="flex items-start justify-between gap-2 px-2.5 py-1.5 text-[11px]"
              >
                <span className="text-slate-400 shrink-0">{label}</span>
                <span className="font-mono-tabular text-slate-200 text-right">{val}</span>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            {placement.subtitleSupportNote}
          </p>

          {platform.officialReferenceUrls[0] && (
            <a
              href={platform.officialReferenceUrls[0]}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-teal-400 hover:text-teal-300"
            >
              查看官方规格文档 <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    </aside>
  );
};
