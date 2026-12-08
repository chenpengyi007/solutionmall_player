import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  HelpCircle,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';
import { getPlacementProfile, PLATFORM_PROFILES } from '../data/platforms';
import { SUPPORTED_LANGUAGES } from '../data/subtitles';
import { useLabStore } from '../store/useLabStore';
import {
  AspectRatioPresetId,
  AudioTrackLanguage,
  CodecType,
  PlatformId,
  SupportedLanguageCode,
} from '../types/lab';
import { auditDeliveryMatrixRow } from '../utils/diagnostics';

export const GlobalDeliveryView: React.FC = () => {
  const {
    deliveryMatrix,
    mediaSources,
    activeMediaId,
    addDeliveryRow,
    updateDeliveryRow,
    removeDeliveryRow,
    autoFixDeliveryRow,
    selectPlatform,
    updateAspect,
    updateTrack,
    setActiveLab,
  } = useLabStore();

  const [filterStatus, setFilterStatus] = useState<'all' | 'Error' | 'Warning' | 'Passed'>('all');

  const activeMedia =
    mediaSources.find((m) => m.id === activeMediaId) ?? mediaSources[0];

  const handlePreviewRowInPlatformLab = (rowId: string) => {
    const row = deliveryMatrix.find((r) => r.id === rowId);
    if (!row) return;
    selectPlatform(row.platformId, row.placementId);
    updateAspect({ targetPreset: row.aspectRatio, fitMode: 'smart-crop' });
    updateTrack('track-1', { enabled: true, language: row.subtitleLanguage });
    setActiveLab('platform');
  };

  const handleAddMarketRow = () => {
    addDeliveryRow({
      id: `dlv-${Date.now()}`,
      market: '韩国',
      countryCode: 'KR',
      language: 'ko',
      subtitleLanguage: 'ko',
      audioLanguage: 'original',
      platformId: 'youtube',
      placementId: 'yt-shorts',
      aspectRatio: '9:16',
      videoCodec: 'H.264 / AVC',
      resolution: '1080p',
      frameRate: '60 fps',
      captionStrategy: 'Soft WebVTT',
      metadataLanguage: '한국어',
    });
  };

  return (
    <div className="flex-1 flex flex-col bg-[#070B14] rounded-lg border border-slate-800/90 p-3.5 overflow-hidden min-h-0">
      {/* Header & Filter Strip */}
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-white">
            全球内容交付合规矩阵
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            源媒体资产 ({activeMedia.fileName}) → 目标市场 → 语言 → 平台 → 展示位置 → 合规状态
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex bg-slate-950 p-0.5 rounded border border-slate-800 text-xs">
            {(
              [
                ['all', '全部'],
                ['Error', '违规错误'],
                ['Warning', '兼容警告'],
                ['Passed', '合规通过'],
              ] as const
            ).map(([st, label]) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-2.5 py-1 rounded transition-colors ${
                  filterStatus === st
                    ? 'bg-slate-800 text-teal-300 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={handleAddMarketRow}
            className="px-3 py-1.5 rounded bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> 新增市场交付
          </button>
        </div>
      </div>

      {/* High-Density Delivery Matrix Table */}
      <div className="flex-1 overflow-auto mt-3 border border-slate-800 rounded-md bg-slate-950/60">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-900/90 text-slate-400 sticky top-0 z-10 border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-3 font-medium">市场 / 地区</th>
              <th className="py-2.5 px-2.5 font-medium">语言</th>
              <th className="py-2.5 px-2.5 font-medium">平台与展示位置</th>
              <th className="py-2.5 px-2.5 font-medium">画幅</th>
              <th className="py-2.5 px-2.5 font-medium">编码</th>
              <th className="py-2.5 px-2.5 font-medium">字幕策略</th>
              <th className="py-2.5 px-2.5 font-medium">音轨</th>
              <th className="py-2.5 px-3 font-medium">合规校验状态</th>
              <th className="py-2.5 px-3 font-medium text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {deliveryMatrix.map((row) => {
              const audit = auditDeliveryMatrixRow(row);
              if (filterStatus !== 'all' && audit.status !== filterStatus) return null;

              const platformObj = PLATFORM_PROFILES.find(
                (p) => p.platformId === row.platformId
              )!;

              return (
                <tr
                  key={row.id}
                  className="hover:bg-slate-900/60 transition-colors align-top"
                >
                  <td className="py-2.5 px-3 font-medium text-slate-100 whitespace-nowrap">
                    <span className="font-mono-tabular text-teal-400 mr-1.5">
                      {row.countryCode}
                    </span>
                    {row.market}
                  </td>

                  <td className="py-2.5 px-2.5">
                    <select
                      value={row.subtitleLanguage}
                      onChange={(e) =>
                        updateDeliveryRow(row.id, {
                          language: e.target.value as SupportedLanguageCode,
                          subtitleLanguage: e.target.value as SupportedLanguageCode,
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] text-slate-200"
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.code}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="py-2.5 px-2.5 space-y-1">
                    <div className="flex gap-1">
                      <select
                        value={row.platformId}
                        onChange={(e) => {
                          const pid = e.target.value as PlatformId;
                          const pl = getPlacementProfile(pid, '');
                          updateDeliveryRow(row.id, {
                            platformId: pid,
                            placementId: pl.placementId,
                          });
                        }}
                        className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] text-slate-200"
                      >
                        {PLATFORM_PROFILES.map((p) => (
                          <option key={p.platformId} value={p.platformId}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={row.placementId}
                        onChange={(e) =>
                          updateDeliveryRow(row.id, { placementId: e.target.value })
                        }
                        className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] text-slate-300 max-w-[130px]"
                      >
                        {platformObj.placements.map((pl) => (
                          <option key={pl.placementId} value={pl.placementId}>
                            {pl.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>

                  <td className="py-2.5 px-2.5">
                    <select
                      value={row.aspectRatio}
                      onChange={(e) =>
                        updateDeliveryRow(row.id, {
                          aspectRatio: e.target.value as AspectRatioPresetId,
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] font-mono-tabular text-slate-200"
                    >
                      <option value="16:9">16:9</option>
                      <option value="9:16">9:16</option>
                      <option value="4:5">4:5</option>
                      <option value="1:1">1:1</option>
                      <option value="4:3">4:3</option>
                    </select>
                  </td>

                  <td className="py-2.5 px-2.5">
                    <select
                      value={row.videoCodec}
                      onChange={(e) =>
                        updateDeliveryRow(row.id, {
                          videoCodec: e.target.value as CodecType,
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] text-slate-200"
                    >
                      <option value="H.264 / AVC">H.264</option>
                      <option value="H.265 / HEVC">HEVC</option>
                      <option value="AV1">AV1</option>
                      <option value="VP9">VP9</option>
                    </select>
                  </td>

                  <td className="py-2.5 px-2.5">
                    <select
                      value={row.captionStrategy}
                      onChange={(e) =>
                        updateDeliveryRow(row.id, {
                          captionStrategy: e.target.value as typeof row.captionStrategy,
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] text-slate-200"
                    >
                      <option value="Soft WebVTT">软字幕 WebVTT</option>
                      <option value="Soft SRT">软字幕 SRT</option>
                      <option value="TTML / IMSC">TTML / IMSC</option>
                      <option value="Burned-in">画面烧录字幕</option>
                    </select>
                  </td>

                  <td className="py-2.5 px-2.5">
                    <select
                      value={row.audioLanguage}
                      onChange={(e) =>
                        updateDeliveryRow(row.id, {
                          audioLanguage: e.target.value as AudioTrackLanguage,
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] text-slate-200"
                    >
                      <option value="original">原声</option>
                      <option value="en">英语</option>
                      <option value="zh">中文</option>
                      <option value="ja">日语</option>
                      <option value="ar">阿拉伯语</option>
                      <option value="fr">法语</option>
                      <option value="es">西班牙语</option>
                    </select>
                  </td>

                  <td className="py-2.5 px-3 max-w-[230px]">
                    <div className="flex items-center gap-1.5 font-medium">
                      {audit.status === 'Error' && (
                        <span className="inline-flex items-center gap-1 text-red-400">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> 违规错误
                        </span>
                      )}
                      {audit.status === 'Warning' && (
                        <span className="inline-flex items-center gap-1 text-amber-400">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> 兼容警告
                        </span>
                      )}
                      {audit.status === 'Unknown' && (
                        <span className="inline-flex items-center gap-1 text-slate-300">
                          <HelpCircle className="w-3.5 h-3.5 shrink-0" /> 未知未核验
                        </span>
                      )}
                      {audit.status === 'Passed' && (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> 合规通过
                        </span>
                      )}
                    </div>
                    {audit.issues.length > 0 && (
                      <div className="text-[11px] text-slate-400 mt-1 space-y-0.5 leading-snug">
                        {audit.issues.map((iss) => (
                          <div key={iss.id}>{iss.title}</div>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {audit.issues.some((i) => i.severity === 'Error' || i.severity === 'Warning') && (
                        <button
                          onClick={() => autoFixDeliveryRow(row.id)}
                          className="p-1.5 rounded bg-teal-600/20 hover:bg-teal-600/35 text-teal-300"
                          title="按 Platform Profile 一键修复规格"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => handlePreviewRowInPlatformLab(row.id)}
                        className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                        title="在播放器中模拟预览"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => removeDeliveryRow(row.id)}
                        className="p-1.5 rounded hover:bg-red-950/60 text-slate-500 hover:text-red-400"
                        title="移除行"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
