import React, { useMemo } from 'react';
import {
  Camera,
  Columns2,
  Eye,
  EyeOff,
  LayoutGrid,
  RotateCcw,
} from 'lucide-react';
import { GlobalDeliveryView } from './components/GlobalDeliveryView';
import { LeftSidebar } from './components/LeftSidebar';
import { RightInspector } from './components/RightInspector';
import { SinglePlatformDiagnosticsPanel } from './components/SinglePlatformDiagnosticsPanel';
import { SinglePlatformSidebar } from './components/SinglePlatformSidebar';
import { SnapshotModal } from './components/SnapshotModal';
import { TransportBar } from './components/TransportBar';
import { VideoStage } from './components/VideoStage';
import { getPlacementProfile, getPlatformProfile } from './data/platforms';
import { SCENARIO_LIBRARY } from './data/presetsAndScenarios';
import { useLabStore } from './store/useLabStore';
import { LabModuleId, MultiSlotQuickMode } from './types/lab';
import { runLiveDiagnostics } from './utils/diagnostics';

const LAB_NAV_ITEMS: { id: LabModuleId; label: string }[] = [
  { id: 'single-player', label: '单屏平台预览' },
  { id: 'localization', label: '多语言本地化' },
  { id: 'aspect', label: '画幅与安全区' },
  { id: 'platform', label: '社交平台适配' },
  { id: 'streaming', label: '流媒体质量' },
  { id: 'delivery', label: '全球内容交付' },
];

export default function App() {
  const state = useLabStore();
  const {
    activeLab,
    demoMode,
    activeScenarioId,
    scenarioMode,
    mediaSources,
    activeMediaId,
    platformId,
    placementId,
    aspect,
    overlay,
    multiPlatformCount,
    singlePlayerMode,
    subtitleMode,
    subtitleFormat,
    textDirection,
    simulateBrokenCssRtl,
    fontSimulation,
    subtitleTimingOffsetMs,
    tracks,
    audio,
    streaming,
    setActiveLab,
    toggleDemoMode,
    requestSeek,
    updateAspect,
    updateOverlay,
    setMultiPlatformCount,
    setSinglePlayerMode,
    loadScenario,
    switchScenarioMode,
    setSnapshotModalOpen,
    resetAll,
  } = state;

  const activePlatform = getPlatformProfile(platformId);
  const activePlacement = getPlacementProfile(platformId, placementId);

  const activeMedia = useMemo(
    () => mediaSources.find((m) => m.id === activeMediaId) ?? mediaSources[0],
    [mediaSources, activeMediaId]
  );

  const liveFindings = useMemo(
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

  const activeScenario = SCENARIO_LIBRARY.find((s) => s.id === activeScenarioId);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0B1120] text-slate-100">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="h-14 shrink-0 px-6 border-b border-slate-800/90 bg-[#0F172A] flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          onClick={() => setActiveLab('localization')}
          className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-display hover:text-teal-300 transition-colors"
        >
          Solutionmall 国际播放实验室
        </button>

        {/* Zone 2: Concise single-line lab links */}
        <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
          {LAB_NAV_ITEMS.map((item) => {
            const isActive = activeLab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveLab(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'text-teal-400 border-teal-400'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA button */}
        <div className="flex items-center shrink-0">
          <button
            onClick={toggleDemoMode}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              demoMode
                ? 'bg-slate-800 text-teal-300 border border-teal-500/50 hover:bg-slate-700'
                : 'bg-teal-600 text-white hover:bg-teal-500'
            }`}
          >
            {demoMode ? '退出演示模式' : '客户演示模式'}
          </button>
        </div>
      </header>

      {/* Main Workstation Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar (Hidden in Client Demo Mode) */}
        {!demoMode &&
          (activeLab === 'single-player' ? (
            <SinglePlatformSidebar />
          ) : (
            <LeftSidebar />
          ))}

        {/* Center Stage Column */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#0B1120]">
          {/* Workspace Sub-Toolbar */}
          <div className="px-3.5 py-2 border-b border-slate-800/80 bg-[#0F172A]/60 flex items-center justify-between gap-3 shrink-0 overflow-x-auto">
            {activeLab === 'single-player' ? (
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-xs font-medium text-slate-200 whitespace-nowrap">
                  {activePlatform.name}
                  <span className="text-slate-500 mx-1.5">·</span>
                  <span className="text-slate-300">{activePlacement.name}</span>
                  <span className="text-slate-500 mx-1.5">·</span>
                  <span className="font-mono-tabular text-teal-400">
                    {activePlacement.displayRatio}
                  </span>
                </div>

                {/* Single-player 3-state switcher: 原始 / 适配 / 问题 */}
                <div className="flex items-center bg-slate-950 p-0.5 rounded border border-slate-800 text-xs">
                  {(
                    [
                      { id: 'original', label: '原始' },
                      { id: 'adapted', label: '适配' },
                      { id: 'problem', label: '问题' },
                    ] as { id: MultiSlotQuickMode; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setSinglePlayerMode(item.id)}
                      className={`px-3 py-1 rounded whitespace-nowrap transition-colors ${
                        singlePlayerMode === item.id
                          ? item.id === 'problem'
                            ? 'bg-red-600/85 text-white font-medium'
                            : item.id === 'adapted'
                            ? 'bg-teal-600 text-white font-medium'
                            : 'bg-slate-700 text-white font-medium'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={activeScenarioId ?? ''}
                  onChange={(e) => {
                    if (e.target.value) loadScenario(e.target.value, 'problem');
                  }}
                  className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200 max-w-[240px]"
                >
                  <option value="">选择演示场景（场景库）...</option>
                  {SCENARIO_LIBRARY.map((scn) => (
                    <option key={scn.id} value={scn.id}>
                      {scn.code}：{scn.title}
                    </option>
                  ))}
                </select>

                {activeScenario && (
                  <div className="flex items-center bg-slate-950 p-0.5 rounded border border-slate-800 text-xs">
                    <button
                      onClick={() => switchScenarioMode('problem')}
                      className={`px-2.5 py-1 rounded whitespace-nowrap ${
                        scenarioMode === 'problem'
                          ? 'bg-red-600/85 text-white font-medium'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      问题状态
                    </button>
                    <button
                      onClick={() => switchScenarioMode('solution')}
                      className={`px-2.5 py-1 rounded whitespace-nowrap ${
                        scenarioMode === 'solution'
                          ? 'bg-emerald-600/85 text-white font-medium'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      适配方案
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 shrink-0">
              {activeLab === 'single-player' ? (
                <>
                  <button
                    onClick={() => updateOverlay({ visible: !overlay.visible })}
                    className={`px-2.5 py-1 rounded border text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      overlay.visible
                        ? 'bg-teal-600/20 border-teal-500/60 text-teal-300'
                        : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {overlay.visible ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    平台界面叠加
                  </button>

                  <button
                    onClick={() =>
                      updateOverlay({
                        showPlatformSafeZone: !overlay.showPlatformSafeZone,
                      })
                    }
                    className={`px-2.5 py-1 rounded border text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      overlay.showPlatformSafeZone
                        ? 'bg-amber-600/20 border-amber-500/60 text-amber-300'
                        : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    安全区高亮
                  </button>
                </>
              ) : (
                activeLab !== 'delivery' && (
                  <>
                    <button
                      onClick={() =>
                        setMultiPlatformCount(multiPlatformCount === 1 ? 4 : 1)
                      }
                      className={`px-2.5 py-1 rounded border text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        multiPlatformCount > 1
                          ? 'bg-teal-600/20 border-teal-500/60 text-teal-300'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      {multiPlatformCount > 1 ? `${multiPlatformCount} 屏同步对比中` : '多平台对比'}
                    </button>

                    {multiPlatformCount === 1 && (
                      <button
                        onClick={() =>
                          updateAspect({
                            beforeAfterMode:
                              aspect.beforeAfterMode === 'off' ? 'split' : 'off',
                          })
                        }
                        className={`px-2.5 py-1 rounded border text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                          aspect.beforeAfterMode !== 'off'
                            ? 'bg-teal-600/20 border-teal-500/60 text-teal-300'
                            : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <Columns2 className="w-3.5 h-3.5" />
                        前后对比
                      </button>
                    )}

                    <button
                      onClick={() => updateOverlay({ visible: !overlay.visible })}
                      className={`px-2.5 py-1 rounded border text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        overlay.visible
                          ? 'bg-teal-600/20 border-teal-500/60 text-teal-300'
                          : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {overlay.visible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                      平台界面叠加
                    </button>
                  </>
                )
              )}

              <button
                onClick={() => setSnapshotModalOpen(true)}
                className="px-2.5 py-1 rounded border border-slate-700 bg-slate-950 hover:border-slate-600 text-xs text-slate-300 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5 text-teal-400" />
                配置快照
              </button>

              <button
                onClick={resetAll}
                className="px-2.5 py-1 rounded border border-slate-700 bg-slate-950 hover:border-red-500/50 text-xs text-slate-300 hover:text-red-300 inline-flex items-center gap-1.5 whitespace-nowrap"
                title="全局重置所有实验室与参数"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                全局重置
              </button>
            </div>
          </div>

          {/* Demo Mode Diagnosis Card (Visible in Demo Mode for clear customer storytelling) */}
          {demoMode && activeScenario && (
            <div className="mx-3 mt-3 px-4 py-2.5 rounded-md bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-6 text-xs">
              <div className="space-y-0.5 min-w-0">
                <div className="font-semibold text-white">
                  {activeScenario.code}：{activeScenario.title} — {activeScenario.subtitle}
                </div>
                <div className="text-slate-300">
                  {scenarioMode === 'problem'
                    ? `问题原因：${activeScenario.technicalDiagnosis}`
                    : `适配方案：${activeScenario.recommendedSolution}`}
                </div>
              </div>
              <div className="shrink-0 text-[11px] font-mono-tabular text-teal-400">
                {scenarioMode === 'problem' ? '问题复现状态' : '已适配方案'}
              </div>
            </div>
          )}

          {/* Central Viewport: Global Delivery Matrix OR Video Simulation Stage */}
          <div className="flex-1 flex flex-col p-3 min-h-0 overflow-hidden">
            {activeLab === 'delivery' ? (
              <GlobalDeliveryView />
            ) : (
              <VideoStage onOpenSnapshot={() => setSnapshotModalOpen(true)} />
            )}
          </div>

          {/* Bottom Global Transport & Diagnosis Strip */}
          <TransportBar findings={liveFindings} onSeek={requestSeek} />
        </main>

        {/* Right Dynamic Lab Inspector (Hidden in Client Demo Mode) */}
        {!demoMode &&
          (activeLab === 'single-player' ? (
            <SinglePlatformDiagnosticsPanel />
          ) : (
            <RightInspector />
          ))}
      </div>

      {/* Snapshot & Delivery Report Modal */}
      <SnapshotModal findings={liveFindings} />
    </div>
  );
}
