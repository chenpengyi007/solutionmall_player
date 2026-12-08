import React, { useRef, useState } from 'react';
import {
  FileVideo,
  FolderOpen,
  Link2,
  Play,
  RotateCcw,
  Subtitles,
} from 'lucide-react';
import { SCENARIO_LIBRARY } from '../data/presetsAndScenarios';
import { parseSubtitleFile, SUPPORTED_LANGUAGES } from '../data/subtitles';
import { useLabStore } from '../store/useLabStore';
import { SupportedLanguageCode } from '../types/lab';

export const LeftSidebar: React.FC = () => {
  const {
    mediaSources,
    activeMediaId,
    activeScenarioId,
    scenarioMode,
    playbackStateLabel,
    subtitleUploadError,
    tracks,
    selectMediaSource,
    addLocalOrUrlMedia,
    loadScenario,
    switchScenarioMode,
    setCustomCues,
    setSubtitleUploadError,
    updateTrack,
  } = useLabStore();

  const [section, setSection] = useState<'scenarios' | 'sources' | 'info'>('scenarios');
  const [urlInput, setUrlInput] = useState('');
  const [subTargetLang, setSubTargetLang] = useState<SupportedLanguageCode>('en-US');
  const videoFileRef = useRef<HTMLInputElement | null>(null);
  const subtitleFileRef = useRef<HTMLInputElement | null>(null);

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

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const isHls = trimmed.includes('.m3u8');
    const name = trimmed.split('/').pop()?.split('?')[0] || 'remote_stream';
    addLocalOrUrlMedia({
      id: `url-${Date.now()}`,
      kind: isHls ? 'hls' : 'url',
      title: name,
      fileName: name,
      url: trimmed,
      sourceWidth: null,
      sourceHeight: null,
      sourceAspectLabel: 'Unknown',
      videoCodec: isHls ? 'HLS Stream (hls.js)' : 'Unknown',
      audioCodec: 'Unknown',
      frameRate: null,
      duration: 30,
      fileSizeLabel: 'Unknown',
      audioTrackCount: null,
      subtitleTrackCount: null,
      subjectFocalX: 50,
      subjectFocalY: 50,
    });
    setUrlInput('');
  };

  const handleSubtitleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const parsed = parseSubtitleFile(content);
      if (parsed.error) {
        setSubtitleUploadError(parsed.error);
      } else {
        setCustomCues(subTargetLang, parsed.cues);
        updateTrack('track-1', { enabled: true, language: subTargetLang });
      }
    };
    reader.onerror = () => {
      setSubtitleUploadError('字幕文件读取失败，请重试。');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <aside className="w-[272px] shrink-0 bg-[#111827] border-r border-slate-800/90 flex flex-col min-h-0">
      {/* Segmented Sidebar Switch */}
      <div className="p-2.5 border-b border-slate-800/90">
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-md border border-slate-800">
          <button
            onClick={() => setSection('scenarios')}
            className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              section === 'scenarios'
                ? 'bg-slate-800 text-teal-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            场景库
          </button>
          <button
            onClick={() => setSection('sources')}
            className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              section === 'sources'
                ? 'bg-slate-800 text-teal-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            媒体源
          </button>
          <button
            onClick={() => setSection('info')}
            className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              section === 'info'
                ? 'bg-slate-800 text-teal-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            媒体信息
          </button>
        </div>
      </div>

      {/* Section Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {section === 'scenarios' && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-300">
                演示场景库 ({SCENARIO_LIBRARY.length})
              </h2>
              {activeScenarioId && (
                <button
                  onClick={() => loadScenario(activeScenarioId, scenarioMode)}
                  className="text-[11px] text-teal-400 hover:text-teal-300 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> 恢复初始
                </button>
              )}
            </div>

            {activeScenarioId && (
              <div className="p-2.5 rounded-md bg-slate-950 border border-slate-800 space-y-2">
                <div className="text-[11px] text-slate-400">问题与适配切换对比</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => switchScenarioMode('problem')}
                    className={`py-1.5 px-2 rounded text-xs font-medium border transition-colors ${
                      scenarioMode === 'problem'
                        ? 'bg-red-500/15 border-red-500/60 text-red-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    问题状态
                  </button>
                  <button
                    onClick={() => switchScenarioMode('solution')}
                    className={`py-1.5 px-2 rounded text-xs font-medium border transition-colors ${
                      scenarioMode === 'solution'
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    适配方案
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {SCENARIO_LIBRARY.map((scn) => {
                const isActive = activeScenarioId === scn.id;
                const labNameMap: Record<string, string> = {
                  'single-player': '单屏平台预览',
                  localization: '多语言本地化',
                  aspect: '画幅与安全区',
                  platform: '社交平台适配',
                  streaming: '流媒体质量',
                  delivery: '全球内容交付',
                };
                return (
                  <button
                    key={scn.id}
                    onClick={() => loadScenario(scn.id, 'problem')}
                    className={`w-full text-left p-2.5 rounded-md border transition-colors ${
                      isActive
                        ? 'bg-teal-500/10 border-teal-500/50'
                        : 'bg-slate-900/50 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono-tabular text-teal-400">
                        {scn.code}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {labNameMap[scn.recommendedLab] ?? scn.recommendedLab}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-100 mt-0.5">
                      {scn.title}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      {scn.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {section === 'sources' && (
          <div className="space-y-4">
            {/* Presets */}
            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold text-slate-300">预置演示视频素材</h2>
              <div className="space-y-1.5">
                {mediaSources.map((src) => {
                  const active = src.id === activeMediaId;
                  return (
                    <button
                      key={src.id}
                      onClick={() => selectMediaSource(src.id)}
                      className={`w-full text-left p-2 rounded-md border flex items-start gap-2 transition-colors ${
                        active
                          ? 'bg-teal-500/10 border-teal-500/50'
                          : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <FileVideo className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-100 truncate">
                          {src.title}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-tabular">
                          {src.sourceAspectLabel} · {src.sourceWidth ?? '未知'}×
                          {src.sourceHeight ?? '未知'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Local File Upload */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-300">本地视频文件加载</h3>
              <input
                ref={videoFileRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                className="hidden"
                onChange={handleLocalVideoUpload}
              />
              <button
                onClick={() => videoFileRef.current?.click()}
                className="w-full py-2 px-3 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center justify-center gap-2 transition-colors"
              >
                <FolderOpen className="w-3.5 h-3.5 text-teal-400" />
                选择本地 MP4 / WebM / MOV
              </button>
            </div>

            {/* URL / HLS Loader */}
            <form onSubmit={handleLoadUrl} className="pt-3 border-t border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-300">视频 URL / HLS (.m3u8)</h3>
              <div className="flex gap-1.5">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://.../stream.m3u8"
                  className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-teal-500"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium shrink-0 inline-flex items-center gap-1"
                >
                  <Link2 className="w-3 h-3" /> 加载
                </button>
              </div>
            </form>

            {/* Subtitle File Upload */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-300">外挂字幕上传 (.vtt / .srt)</h3>
              <div className="flex items-center gap-2">
                <select
                  value={subTargetLang}
                  onChange={(e) => setSubTargetLang(e.target.value as SupportedLanguageCode)}
                  className="bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-200 flex-1"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      写入 {l.nativeName}
                    </option>
                  ))}
                </select>
                <input
                  ref={subtitleFileRef}
                  type="file"
                  accept=".vtt,.srt,text/vtt,text/plain"
                  className="hidden"
                  onChange={handleSubtitleUpload}
                />
                <button
                  onClick={() => subtitleFileRef.current?.click()}
                  className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1 shrink-0"
                >
                  <Subtitles className="w-3.5 h-3.5 text-teal-400" /> 导入
                </button>
              </div>
              {subtitleUploadError && (
                <p className="text-[11px] text-red-400">{subtitleUploadError}</p>
              )}
              <p className="text-[11px] text-slate-500">
                当前激活轨道：{tracks.filter((t) => t.enabled).length} 条
              </p>
            </div>
          </div>
        )}

        {section === 'info' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-300">媒体源技术信息</h2>
              <span className="text-[11px] text-slate-500">真实检测</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              仅展示浏览器或预置元数据可确认的字段；无法读取的参数严格标注为“未知”。
            </p>
            <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-md bg-slate-950/60">
              {[
                ['文件名称', activeMedia.fileName || '未知'],
                [
                  '视频分辨率',
                  activeMedia.sourceWidth && activeMedia.sourceHeight
                    ? `${activeMedia.sourceWidth} × ${activeMedia.sourceHeight}`
                    : '未知',
                ],
                ['源宽高比', activeMedia.sourceAspectLabel === 'Unknown' ? '未知' : activeMedia.sourceAspectLabel || '未知'],
                ['视频编码', activeMedia.videoCodec === 'Unknown' ? '未知' : activeMedia.videoCodec || '未知'],
                ['音频编码', activeMedia.audioCodec === 'Unknown' ? '未知' : activeMedia.audioCodec || '未知'],
                [
                  '帧率 (FPS)',
                  activeMedia.frameRate !== null ? `${activeMedia.frameRate} fps` : '未知',
                ],
                [
                  '时长',
                  activeMedia.duration ? `${activeMedia.duration.toFixed(1)} 秒` : '未知',
                ],
                ['文件大小', activeMedia.fileSizeLabel === 'Unknown' ? '未知' : activeMedia.fileSizeLabel || '未知'],
                [
                  '音轨数量',
                  activeMedia.audioTrackCount !== null
                    ? String(activeMedia.audioTrackCount)
                    : '未知',
                ],
                [
                  '字幕轨道数',
                  activeMedia.subtitleTrackCount !== null
                    ? String(activeMedia.subtitleTrackCount)
                    : '未知',
                ],
                [
                  '当前播放源',
                  activeMedia.kind === 'preset'
                    ? '预置素材'
                    : activeMedia.kind === 'local-file'
                    ? '本地文件'
                    : activeMedia.kind === 'hls'
                    ? 'HLS 流'
                    : '远程链接',
                ],
                [
                  '播放状态',
                  playbackStateLabel === 'Playing'
                    ? '播放中'
                    : playbackStateLabel === 'Paused'
                    ? '已暂停'
                    : playbackStateLabel === 'Buffering'
                    ? '缓冲中'
                    : '异常',
                ],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-center justify-between px-2.5 py-2 text-xs gap-2"
                >
                  <span className="text-slate-400 shrink-0">{label}</span>
                  <span
                    className={`font-mono-tabular text-right truncate ${
                      val === '未知' ? 'text-slate-500 italic' : 'text-slate-200'
                    }`}
                  >
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick Start Hint */}
      {!activeScenarioId && (
        <div className="p-2.5 border-t border-slate-800/90 bg-slate-950/60 text-[11px] text-slate-400 flex items-center justify-between">
          <span>点击场景一键复现客户痛点</span>
          <button
            onClick={() => loadScenario(SCENARIO_LIBRARY[0].id, 'problem')}
            className="text-teal-400 hover:text-teal-300 inline-flex items-center gap-1 font-medium"
          >
            <Play className="w-3 h-3" /> 启动演示
          </button>
        </div>
      )}
    </aside>
  );
};
