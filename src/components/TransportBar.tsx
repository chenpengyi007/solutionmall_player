import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Maximize,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SCENARIO_LIBRARY } from '../data/presetsAndScenarios';
import { useLabStore } from '../store/useLabStore';
import { AuditFinding } from '../types/lab';

interface TransportBarProps {
  findings: AuditFinding[];
  onSeek: (time: number) => void;
}

function formatTimecode(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const ms = Math.floor((s % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

export const TransportBar: React.FC<TransportBarProps> = ({ findings, onSeek }) => {
  const {
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    volume,
    muted,
    playbackStateLabel,
    activeScenarioId,
    scenarioMode,
    audio,
    setPlaybackPlaying,
    setPlaybackRate,
    setVolume,
    setMuted,
    triggerFullscreen,
    switchScenarioMode,
  } = useLabStore();

  const activeScenario = SCENARIO_LIBRARY.find((s) => s.id === activeScenarioId);
  const topFinding = findings[0];

  return (
    <div className="bg-[#111827] border-t border-slate-800/90 shrink-0">
      {/* Compact Problem -> Diagnosis -> Solution Strip */}
      <div className="px-4 py-1.5 border-b border-slate-800/70 bg-slate-950/60 flex items-center justify-between gap-4 text-xs">
        {activeScenario ? (
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className={`font-semibold shrink-0 ${
                scenarioMode === 'problem' ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {activeScenario.code} · {scenarioMode === 'problem' ? '问题' : '方案'}：
            </span>
            <span className="text-slate-300 truncate">
              {scenarioMode === 'problem'
                ? activeScenario.problemSummary
                : activeScenario.expectedOutcome}
            </span>
          </div>
        ) : topFinding ? (
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {topFinding.severity === 'Error' ? (
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
            ) : (
              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            )}
            <span className="font-medium text-slate-200 shrink-0">
              [{topFinding.severity === 'Error' ? '错误' : topFinding.severity === 'Warning' ? '警告' : topFinding.severity === 'Info' ? '建议' : '未知'}] {topFinding.title}
            </span>
            <span className="text-slate-500">—</span>
            <span className="text-slate-400 truncate">{topFinding.recommendation}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>当前配置未检测到画面裁切、字幕重叠或平台安全区冲突。</span>
          </div>
        )}

        <div className="flex items-center gap-3 shrink-0">
          {activeScenario && (
            <button
              onClick={() =>
                switchScenarioMode(scenarioMode === 'problem' ? 'solution' : 'problem')
              }
              className="text-xs font-medium text-teal-400 hover:text-teal-300 whitespace-nowrap"
            >
              {scenarioMode === 'problem' ? '查看推荐适配方案 →' : '← 返回问题状态'}
            </button>
          )}
          <span className="text-[11px] font-mono-tabular text-slate-400">
            检测到问题：{findings.length}
          </span>
        </div>
      </div>

      {/* Main Transport Controls */}
      <div className="px-4 py-2 flex items-center gap-4">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onSeek(Math.max(0, currentTime - 2))}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-colors"
            title="后退 2 秒"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={() => setPlaybackPlaying(!isPlaying)}
            className="w-8 h-8 rounded-md bg-teal-600 hover:bg-teal-500 text-white flex items-center justify-center transition-colors"
            title={isPlaying ? '暂停' : '播放'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            onClick={() => onSeek(Math.min(duration, currentTime + 2))}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-colors"
            title="前进 2 秒"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        {/* Timecode + Scrubber */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span className="text-xs font-mono-tabular text-slate-200 w-16 shrink-0">
            {formatTimecode(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 30}
            step={0.05}
            value={currentTime}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="flex-1 accent-teal-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
          <span className="text-xs font-mono-tabular text-slate-400 w-16 text-right shrink-0">
            {formatTimecode(duration)}
          </span>
        </div>

        {/* Audio, Speed, State, Fullscreen */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2 text-[11px] font-mono-tabular text-slate-400 border-r border-slate-800 pr-3">
            <span>音轨：{audio.activeTrack === 'original' ? '原声' : audio.activeTrack === 'ad' ? '口述影像' : audio.activeTrack}</span>
            {audio.syncOffsetMs !== 0 && (
              <span className="text-amber-400">
                ({audio.syncOffsetMs > 0 ? '+' : ''}
                {audio.syncOffsetMs}ms)
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setMuted(!muted)}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-colors"
              title={muted ? '取消静音' : '静音'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-teal-400" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                if (v > 0 && muted) setMuted(false);
              }}
              className="w-16 accent-teal-500 h-1 bg-slate-800 rounded cursor-pointer"
            />
          </div>

          <select
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
            className="bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-xs font-mono-tabular text-slate-200"
          >
            <option value={0.5}>0.5x</option>
            <option value={0.75}>0.75x</option>
            <option value={1}>1.0x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2.0x</option>
          </select>

          <span className="text-[11px] font-mono-tabular text-slate-400 hidden lg:inline">
            {playbackStateLabel === 'Playing'
              ? '播放中'
              : playbackStateLabel === 'Paused'
              ? '已暂停'
              : playbackStateLabel === 'Buffering'
              ? '缓冲中'
              : '异常'}
          </span>

          <button
            onClick={triggerFullscreen}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-colors"
            title="全屏预览"
          >
            <Maximize className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
