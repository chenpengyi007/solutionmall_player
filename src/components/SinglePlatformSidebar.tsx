import React, { useRef, useState } from 'react';
import { FileVideo, FolderOpen, MonitorPlay } from 'lucide-react';
import { PLATFORM_PROFILES } from '../data/platforms';
import { useLabStore } from '../store/useLabStore';
import { AccountType, AspectRatioPresetId } from '../types/lab';

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  Organic: '自然内容',
  'Ad / Sponsored': '赞助广告',
  'API Upload': 'API 上传',
  'Verified Creator': '认证创作者',
};

const RATIO_FILTERS: { id: 'all' | AspectRatioPresetId; label: string }[] = [
  { id: 'all', label: '全部画幅' },
  { id: '9:16', label: '9:16' },
  { id: '4:5', label: '4:5' },
  { id: '1:1', label: '1:1' },
  { id: '16:9', label: '16:9' },
];

export const SinglePlatformSidebar: React.FC = () => {
  const {
    mediaSources,
    activeMediaId,
    platformId,
    placementId,
    singlePlayerMode,
    selectMediaSource,
    addLocalOrUrlMedia,
    applySinglePlatformPreset,
  } = useLabStore();

  const [ratioFilter, setRatioFilter] = useState<'all' | AspectRatioPresetId>('all');
  const videoFileRef = useRef<HTMLInputElement | null>(null);

  const activeMedia =
    mediaSources.find((m) => m.id === activeMediaId) ?? mediaSources[0];

  const handleLocalVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    const ext = file.name.split('.').pop()?.toUpperCase() || 'Unknown';
    addLocalOrUrlMedia({
      id: `local-${Date.now()}`,
      kind: 'local-file',
      title: file.name,
      fileName: file.name,
      url: objectUrl,
      sourceWidth: null,
      sourceHeight: null,
      sourceAspectLabel: 'Unknown',
      videoCodec: ext === 'WEBM' ? 'VP8 / VP9 / AV1 (Browser Demuxed)' : 'Unknown',
      audioCodec: 'Unknown',
      frameRate: null,
      duration: 30,
      fileSizeLabel: `${sizeMb} MB`,
      audioTrackCount: null,
      subtitleTrackCount: null,
      subjectFocalX: 50,
      subjectFocalY: 50,
    });
    e.target.value = '';
  };

  return (
    <aside className="w-[292px] shrink-0 bg-[#111827] border-r border-slate-800/90 flex flex-col min-h-0">
      {/* Current Video Quick Selector */}
      <div className="p-3 border-b border-slate-800/90 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <FileVideo className="w-3.5 h-3.5 text-teal-400" />
            当前测试视频
          </span>
          <span className="text-[11px] font-mono-tabular text-slate-400">
            {activeMedia.sourceAspectLabel === 'Unknown'
              ? '未知比例'
              : activeMedia.sourceAspectLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={activeMedia.id}
            onChange={(e) => selectMediaSource(e.target.value)}
            className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
          >
            {mediaSources.map((src) => (
              <option key={src.id} value={src.id}>
                {src.title}
              </option>
            ))}
          </select>
          <input
            ref={videoFileRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/*"
            className="hidden"
            onChange={handleLocalVideoUpload}
          />
          <button
            onClick={() => videoFileRef.current?.click()}
            className="px-2 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 shrink-0 inline-flex items-center gap-1 transition-colors"
            title="上传本地测试视频"
          >
            <FolderOpen className="w-3.5 h-3.5 text-teal-400" />
            本地
          </button>
        </div>
      </div>

      {/* Platform Ratio Filter */}
      <div className="px-3 pt-3 pb-2 border-b border-slate-800/80 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <MonitorPlay className="w-3.5 h-3.5 text-teal-400" />
            各平台与展示配置
          </h2>
          <span className="text-[11px] text-slate-500 font-mono-tabular">
            {PLATFORM_PROFILES.reduce(
              (acc, p) =>
                acc +
                p.placements.filter(
                  (pl) => ratioFilter === 'all' || pl.displayRatio === ratioFilter
                ).length,
              0
            )}{' '}
            项
          </span>
        </div>

        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800">
          {RATIO_FILTERS.map((rf) => (
            <button
              key={rf.id}
              onClick={() => setRatioFilter(rf.id)}
              className={`flex-1 py-1 rounded text-[11px] font-mono-tabular transition-colors whitespace-nowrap ${
                ratioFilter === rf.id
                  ? 'bg-slate-800 text-teal-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {rf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Platforms & Placements List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {PLATFORM_PROFILES.map((platform) => {
          const filteredPlacements = platform.placements.filter(
            (pl) => ratioFilter === 'all' || pl.displayRatio === ratioFilter
          );
          if (filteredPlacements.length === 0) return null;

          return (
            <div key={platform.platformId} className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-xs font-semibold text-slate-200">
                  {platform.name}
                </span>
                <span className="text-[11px] text-slate-500 font-mono-tabular">
                  {filteredPlacements.length} 个配置
                </span>
              </div>

              <div className="space-y-1">
                {filteredPlacements.map((pl) => {
                  const isActive =
                    platformId === platform.platformId && placementId === pl.placementId;
                  return (
                    <button
                      key={pl.placementId}
                      onClick={() =>
                        applySinglePlatformPreset(
                          platform.platformId,
                          pl.placementId,
                          singlePlayerMode
                        )
                      }
                      className={`w-full text-left px-2.5 py-2 rounded-md border transition-colors ${
                        isActive
                          ? 'bg-teal-500/12 border-teal-500/60 text-white'
                          : 'bg-slate-900/50 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium truncate">
                          {pl.name}
                        </span>
                        <span
                          className={`text-[11px] font-mono-tabular shrink-0 ${
                            isActive ? 'text-teal-300 font-semibold' : 'text-slate-400'
                          }`}
                        >
                          {pl.displayRatio}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400 font-mono-tabular truncate">
                        <span>{pl.recommendedResolution}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ACCOUNT_TYPE_LABELS[pl.accountType]}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
