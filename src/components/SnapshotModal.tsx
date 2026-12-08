import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { getPlacementProfile } from '../data/platforms';
import { useLabStore } from '../store/useLabStore';
import { AuditFinding } from '../types/lab';
import { auditDeliveryMatrixRow } from '../utils/diagnostics';

interface SnapshotModalProps {
  findings: AuditFinding[];
}

export const SnapshotModal: React.FC<SnapshotModalProps> = ({ findings }) => {
  const {
    snapshotModalOpen,
    setSnapshotModalOpen,
    mediaSources,
    activeMediaId,
    activeLab,
    platformId,
    placementId,
    aspect,
    subtitleMode,
    subtitleFormat,
    subtitleTimingOffsetMs,
    textDirection,
    tracks,
    audio,
    streaming,
    deliveryMatrix,
  } = useLabStore();

  const [copied, setCopied] = useState(false);

  if (!snapshotModalOpen) return null;

  const activeMedia = mediaSources.find((m) => m.id === activeMediaId) ?? mediaSources[0];
  const placement = getPlacementProfile(platformId, placementId);

  const snapshotPayload = {
    generatedAt: new Date().toISOString(),
    system: 'Solutionmall International Playback Lab',
    activeLab,
    mediaSource: {
      title: activeMedia.title,
      fileName: activeMedia.fileName,
      sourceAspect: activeMedia.sourceAspectLabel,
      resolution:
        activeMedia.sourceWidth && activeMedia.sourceHeight
          ? `${activeMedia.sourceWidth}x${activeMedia.sourceHeight}`
          : 'Unknown',
    },
    targetProfile: {
      platformId,
      placementId,
      placementName: placement.name,
      recommendedRatio: placement.displayRatio,
    },
    aspectSimulation: {
      targetPreset: aspect.targetPreset,
      fitMode: aspect.fitMode,
      cropFocal: { xPct: aspect.cropX, yPct: aspect.cropY, zoom: aspect.zoom },
    },
    localization: {
      subtitleMode,
      subtitleFormat,
      textDirection,
      timingOffsetMs: subtitleTimingOffsetMs,
      activeTracks: tracks.filter((t) => t.enabled).map((t) => ({
        language: t.language,
        positionY: t.positionY,
        fontSize: t.fontSize,
      })),
      audioTrack: audio.activeTrack,
      audioSyncOffsetMs: audio.syncOffsetMs,
    },
    streamingSimulation: streaming,
    liveDiagnosticFindings: findings,
    deliveryMatrixAudit: deliveryMatrix.map((row) => ({
      market: row.market,
      platform: `${row.platformId}/${row.placementId}`,
      ratio: row.aspectRatio,
      captionStrategy: row.captionStrategy,
      ...auditDeliveryMatrixRow(row),
    })),
  };

  const jsonText = JSON.stringify(snapshotPayload, null, 2);

  const handleCopy = () => {
    navigator.clipboard?.writeText(jsonText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `playback-lab-snapshot-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#111827] border border-slate-700 rounded-lg shadow-2xl flex flex-col max-h-[82vh]">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">
              配置快照与全球交付审计报告导出
            </h3>
            <p className="text-xs text-slate-400">
              供销售顾问与技术交付团队复现当前模拟参数与问题诊断结论
            </p>
          </div>
          <button
            onClick={() => setSnapshotModalOpen(false)}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex-1 overflow-auto">
          <pre className="text-[11px] font-mono-tabular text-slate-200 bg-slate-950 border border-slate-800 rounded p-3 overflow-x-auto leading-relaxed">
            {jsonText}
          </pre>
        </div>

        <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-end gap-2">
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? '已复制 JSON' : '复制配置快照'}
          </button>
          <button
            onClick={handleDownload}
            className="px-3 py-1.5 rounded bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> 导出 JSON 报告
          </button>
        </div>
      </div>
    </div>
  );
};
