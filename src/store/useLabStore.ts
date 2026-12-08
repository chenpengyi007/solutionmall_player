import { create } from 'zustand';
import { getPlacementProfile } from '../data/platforms';
import {
  INITIAL_DELIVERY_MATRIX,
  PRESET_MEDIA_SOURCES,
  SCENARIO_LIBRARY,
} from '../data/presetsAndScenarios';
import { DEFAULT_SUBTITLE_CUES } from '../data/subtitles';
import { getResolutionSpec } from '../utils/streamingMetrics';
import {
  AspectRatioConfig,
  AudioLocalizationConfig,
  AudioTrackLanguage,
  DeliveryMatrixRow,
  FontSimulationIssue,
  LabModuleId,
  MediaSourceInfo,
  MultiPlatformSlot,
  MultiSlotQuickMode,
  OverlayConfig,
  PlatformId,
  SavedPreset,
  StreamingConfig,
  SubtitleCue,
  SubtitleFormat,
  SubtitleMode,
  SubtitleTrackConfig,
  SupportedLanguageCode,
  TextDirectionMode,
} from '../types/lab';

const PRESET_STORAGE_KEY = 'solutionmall_playback_lab_presets_v1';

const createDefaultTracks = (): SubtitleTrackConfig[] => [
  {
    id: 'track-1',
    label: '轨道 1 (主字幕)',
    enabled: true,
    language: 'en-US',
    fontFamily: 'DM Sans',
    fontSize: 20,
    color: '#FFFFFF',
    backgroundColor: '#0B1120',
    backgroundOpacity: 0.78,
    positionY: 85,
    align: 'center',
    marginX: 8,
    lineHeight: 1.35,
  },
  {
    id: 'track-2',
    label: '轨道 2 (副字幕)',
    enabled: false,
    language: 'zh-CN',
    fontFamily: 'Noto Sans SC',
    fontSize: 18,
    color: '#99F6E4',
    backgroundColor: '#0B1120',
    backgroundOpacity: 0.78,
    positionY: 73,
    align: 'center',
    marginX: 8,
    lineHeight: 1.35,
  },
  {
    id: 'track-3',
    label: '轨道 3 (第三语种)',
    enabled: false,
    language: 'ja',
    fontFamily: 'Noto Sans JP',
    fontSize: 16,
    color: '#FDE68A',
    backgroundColor: '#0B1120',
    backgroundOpacity: 0.72,
    positionY: 61,
    align: 'center',
    marginX: 8,
    lineHeight: 1.35,
  },
];

const createDefaultAspect = (): AspectRatioConfig => ({
  targetPreset: '16:9',
  customWidth: 16,
  customHeight: 9,
  fitMode: 'contain',
  cropX: 50,
  cropY: 50,
  zoom: 1,
  containBgColor: '#020617',
  beforeAfterMode: 'off',
  splitPosition: 50,
  guides: {
    showSourceBoundary: true,
    showTargetBoundary: true,
    showCropBoundary: false,
    showTitleSafe: true,
    showActionSafe: true,
    showSubtitleSafe: true,
    showCenterGuide: false,
    titleSafePercent: 80,
    actionSafePercent: 90,
    subtitleSafePercent: 85,
    safeAreaOpacity: 0.85,
    dangerColor: '#EF4444',
    warningColor: '#F59E0B',
    safeColor: '#22C55E',
    sourceColor: '#3B82F6',
  },
});

const createDefaultAudio = (): AudioLocalizationConfig => ({
  activeTrack: 'original',
  channelLayout: 'Stereo 2.0',
  syncOffsetMs: 0,
  simulateMissingTrack: false,
  simulateDurationMismatch: false,
});

const createDefaultOverlay = (): OverlayConfig => ({
  visible: true,
  opacity: 0.95,
  scale: 1,
  syncSafeArea: true,
  showPlatformSafeZone: true,
  captionText: 'Introducing AX-1 Architecture — Global 4K HDR Launch #MediaTech #Localization',
  accountHandle: '@solutionmall.media',
});

const createDefaultStreaming = (): StreamingConfig => ({
  resolution: '1080p',
  codec: 'H.264 / AVC',
  abrMode: 'automatic',
  networkCondition: 'excellent',
  simulatedBandwidthMbps: 24.5,
  bufferHealthSec: 18.0,
  rebufferingCount: 0,
  colorStandard: 'SDR (BT.709)',
  bitDepth: '8-bit',
  toneMappingEnabled: true,
  streamLatencySec: 2.2,
  videoBitrateKbps: 5500,
  videoMaxBitrateKbps: 7500,
  codecProfile: 'High',
  rateControl: 'VBR',
  gopDurationSec: 2,
  closedGop: true,
  bFrames: 2,
  refFrames: 3,
  encodingPreset: 'medium',
  audioCodec: 'AAC-LC',
  audioBitrateKbps: 192,
  audioSampleRateKHz: 48,
  audioChannels: '2.0 Stereo',
  audioComplexity: 'standard',
});

const createDefaultMultiSlots = (): MultiPlatformSlot[] => [
  {
    slotId: 'slot-1',
    platformId: 'tiktok',
    placementId: 'tiktok-foryou',
    aspectPreset: '9:16',
    fitMode: 'smart-crop',
    subtitleLanguage: 'en-US',
    showOverlay: true,
    quickMode: 'adapted',
  },
  {
    slotId: 'slot-2',
    platformId: 'instagram',
    placementId: 'ig-reels',
    aspectPreset: '9:16',
    fitMode: 'cover',
    subtitleLanguage: 'zh-CN',
    showOverlay: true,
    quickMode: 'adapted',
  },
  {
    slotId: 'slot-3',
    platformId: 'facebook',
    placementId: 'fb-feed',
    aspectPreset: '4:5',
    fitMode: 'smart-crop',
    subtitleLanguage: 'es',
    showOverlay: true,
    quickMode: 'adapted',
  },
  {
    slotId: 'slot-4',
    platformId: 'linkedin',
    placementId: 'li-feed',
    aspectPreset: '1:1',
    fitMode: 'contain',
    subtitleLanguage: 'de',
    showOverlay: true,
    quickMode: 'adapted',
  },
];

function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(PRESET_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedPreset[]) : [];
  } catch {
    return [];
  }
}

export interface LabState {
  activeLab: LabModuleId;
  demoMode: boolean;
  activeScenarioId: string | null;
  scenarioMode: 'problem' | 'solution';

  // Media & Playback
  mediaSources: MediaSourceInfo[];
  activeMediaId: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  volume: number;
  muted: boolean;
  playbackStateLabel: 'Playing' | 'Paused' | 'Buffering' | 'Error';
  mediaError: string | null;
  fullscreenRequestCount: number;
  seekSeq: number;

  // Localization
  subtitleMode: SubtitleMode;
  subtitleFormat: SubtitleFormat;
  textDirection: TextDirectionMode;
  simulateBrokenCssRtl: boolean;
  fontSimulation: FontSimulationIssue;
  subtitleTimingOffsetMs: number;
  simulateMissingSubtitle: boolean;
  simulateSegmentMismatch: boolean;
  tracks: SubtitleTrackConfig[];
  customCues: Partial<Record<SupportedLanguageCode, SubtitleCue[]>>;
  subtitleUploadError: string | null;
  audio: AudioLocalizationConfig;

  // Aspect Ratio
  aspect: AspectRatioConfig;

  // Social Platform & Multi-Platform Preview
  platformId: PlatformId;
  placementId: string;
  overlay: OverlayConfig;
  multiPlatformCount: 1 | 2 | 3 | 4;
  multiSlots: MultiPlatformSlot[];
  singlePlayerMode: MultiSlotQuickMode;

  // Streaming Quality
  streaming: StreamingConfig;

  // Global Delivery
  deliveryMatrix: DeliveryMatrixRow[];
  savedPresets: SavedPreset[];
  snapshotModalOpen: boolean;

  // Actions
  setActiveLab: (lab: LabModuleId) => void;
  toggleDemoMode: () => void;
  setPlaybackPlaying: (playing: boolean) => void;
  setCurrentTime: (t: number) => void;
  setDuration: (d: number) => void;
  setPlaybackRate: (r: number) => void;
  setVolume: (v: number) => void;
  setMuted: (m: boolean) => void;
  setPlaybackStateLabel: (s: 'Playing' | 'Paused' | 'Buffering' | 'Error') => void;
  setMediaError: (err: string | null) => void;
  triggerFullscreen: () => void;
  requestSeek: (t: number) => void;

  selectMediaSource: (id: string) => void;
  addLocalOrUrlMedia: (source: MediaSourceInfo) => void;
  updateActiveMediaMetadata: (patch: Partial<MediaSourceInfo>) => void;
  resetActiveMediaMetadata: () => void;

  setSubtitleMode: (mode: SubtitleMode) => void;
  setSubtitleFormat: (fmt: SubtitleFormat) => void;
  setTextDirection: (dir: TextDirectionMode) => void;
  setSimulateBrokenCssRtl: (val: boolean) => void;
  setFontSimulation: (issue: FontSimulationIssue) => void;
  setSubtitleTimingOffsetMs: (ms: number) => void;
  setSimulateMissingSubtitle: (val: boolean) => void;
  setSimulateSegmentMismatch: (val: boolean) => void;
  updateTrack: (trackId: SubtitleTrackConfig['id'], patch: Partial<SubtitleTrackConfig>) => void;
  setCustomCues: (lang: SupportedLanguageCode, cues: SubtitleCue[]) => void;
  setSubtitleUploadError: (err: string | null) => void;
  updateAudio: (patch: Partial<AudioLocalizationConfig>) => void;

  updateAspect: (patch: Partial<AspectRatioConfig>) => void;
  updateGuides: (patch: Partial<AspectRatioConfig['guides']>) => void;

  selectPlatform: (platformId: PlatformId, placementId?: string) => void;
  updateOverlay: (patch: Partial<OverlayConfig>) => void;
  setMultiPlatformCount: (count: 1 | 2 | 3 | 4) => void;
  updateMultiSlot: (slotId: string, patch: Partial<MultiPlatformSlot>) => void;
  setSinglePlayerMode: (mode: MultiSlotQuickMode) => void;
  applySinglePlatformPreset: (
    platformId: PlatformId,
    placementId: string,
    mode?: MultiSlotQuickMode
  ) => void;

  updateStreaming: (patch: Partial<StreamingConfig>) => void;

  addDeliveryRow: (row: DeliveryMatrixRow) => void;
  updateDeliveryRow: (id: string, patch: Partial<DeliveryMatrixRow>) => void;
  removeDeliveryRow: (id: string) => void;
  autoFixDeliveryRow: (id: string) => void;

  loadScenario: (scenarioId: string, mode?: 'problem' | 'solution') => void;
  switchScenarioMode: (mode: 'problem' | 'solution') => void;
  savePreset: (name: string) => void;
  loadPreset: (presetId: string) => void;
  deletePreset: (presetId: string) => void;
  setSnapshotModalOpen: (open: boolean) => void;

  resetCurrentLab: () => void;
  resetAll: () => void;
}

export const useLabStore = create<LabState>((set, get) => ({
  activeLab: 'localization',
  demoMode: false,
  activeScenarioId: null,
  scenarioMode: 'problem',

  mediaSources: PRESET_MEDIA_SOURCES,
  activeMediaId: PRESET_MEDIA_SOURCES[0].id,
  isPlaying: true,
  currentTime: 0,
  duration: PRESET_MEDIA_SOURCES[0].duration,
  playbackRate: 1,
  volume: 0.75,
  muted: true,
  playbackStateLabel: 'Playing',
  mediaError: null,
  fullscreenRequestCount: 0,
  seekSeq: 0,

  subtitleMode: 'soft',
  subtitleFormat: 'WebVTT',
  textDirection: 'auto',
  simulateBrokenCssRtl: false,
  fontSimulation: 'none',
  subtitleTimingOffsetMs: 0,
  simulateMissingSubtitle: false,
  simulateSegmentMismatch: false,
  tracks: createDefaultTracks(),
  customCues: {},
  subtitleUploadError: null,
  audio: createDefaultAudio(),

  aspect: createDefaultAspect(),

  platformId: 'tiktok',
  placementId: 'tiktok-foryou',
  overlay: createDefaultOverlay(),
  multiPlatformCount: 1,
  multiSlots: createDefaultMultiSlots(),
  singlePlayerMode: 'problem',

  streaming: createDefaultStreaming(),

  deliveryMatrix: INITIAL_DELIVERY_MATRIX,
  savedPresets: loadSavedPresets(),
  snapshotModalOpen: false,

  setActiveLab: (lab) => {
    set({ activeLab: lab });
    if (lab === 'single-player') {
      const s = get();
      s.applySinglePlatformPreset(s.platformId, s.placementId, s.singlePlayerMode);
    }
  },
  toggleDemoMode: () => set((s) => ({ demoMode: !s.demoMode })),
  setPlaybackPlaying: (playing) =>
    set({
      isPlaying: playing,
      playbackStateLabel: playing ? 'Playing' : 'Paused',
    }),
  setCurrentTime: (t) => set({ currentTime: t }),
  setDuration: (d) => set({ duration: d > 0 ? d : 30 }),
  setPlaybackRate: (r) => set({ playbackRate: r }),
  setVolume: (v) => set({ volume: v }),
  setMuted: (m) => set({ muted: m }),
  setPlaybackStateLabel: (label) => set({ playbackStateLabel: label }),
  setMediaError: (err) =>
    set({ mediaError: err, playbackStateLabel: err ? 'Error' : get().isPlaying ? 'Playing' : 'Paused' }),
  triggerFullscreen: () => set((s) => ({ fullscreenRequestCount: s.fullscreenRequestCount + 1 })),
  requestSeek: (t) => set((s) => ({ currentTime: t, seekSeq: s.seekSeq + 1 })),

  selectMediaSource: (id) => {
    const found = get().mediaSources.find((m) => m.id === id);
    if (!found) return;
    set((s) => ({
      activeMediaId: id,
      currentTime: 0,
      duration: found.duration || 30,
      mediaError: null,
      playbackStateLabel: s.isPlaying ? 'Playing' : 'Paused',
      aspect: {
        ...s.aspect,
        cropX: found.subjectFocalX,
        cropY: found.subjectFocalY,
      },
    }));
    const s = get();
    if (s.activeLab === 'single-player') {
      s.applySinglePlatformPreset(s.platformId, s.placementId, s.singlePlayerMode);
    }
  },

  addLocalOrUrlMedia: (source) =>
    set((s) => ({
      mediaSources: [source, ...s.mediaSources.filter((m) => m.id !== source.id)],
      activeMediaId: source.id,
      currentTime: 0,
      duration: source.duration || 30,
      mediaError: null,
      isPlaying: true,
      playbackStateLabel: 'Playing',
    })),

  updateActiveMediaMetadata: (patch) =>
    set((s) => ({
      duration:
        typeof patch.duration === 'number' && patch.duration > 0
          ? patch.duration
          : s.duration,
      mediaSources: s.mediaSources.map((m) =>
        m.id === s.activeMediaId ? { ...m, ...patch } : m
      ),
    })),

  resetActiveMediaMetadata: () =>
    set((s) => {
      const originalPreset = PRESET_MEDIA_SOURCES.find((p) => p.id === s.activeMediaId);
      if (!originalPreset) return s;
      return {
        duration: originalPreset.duration,
        mediaSources: s.mediaSources.map((m) =>
          m.id === s.activeMediaId ? { ...originalPreset } : m
        ),
      };
    }),

  setSubtitleMode: (mode) => set({ subtitleMode: mode }),
  setSubtitleFormat: (fmt) => set({ subtitleFormat: fmt }),
  setTextDirection: (dir) => set({ textDirection: dir }),
  setSimulateBrokenCssRtl: (val) => set({ simulateBrokenCssRtl: val }),
  setFontSimulation: (issue) => set({ fontSimulation: issue }),
  setSubtitleTimingOffsetMs: (ms) => set({ subtitleTimingOffsetMs: ms }),
  setSimulateMissingSubtitle: (val) => set({ simulateMissingSubtitle: val }),
  setSimulateSegmentMismatch: (val) => set({ simulateSegmentMismatch: val }),

  updateTrack: (trackId, patch) =>
    set((s) => ({
      tracks: s.tracks.map((t) => (t.id === trackId ? { ...t, ...patch } : t)),
    })),

  setCustomCues: (lang, cues) =>
    set((s) => ({
      customCues: { ...s.customCues, [lang]: cues },
      subtitleUploadError: null,
    })),

  setSubtitleUploadError: (err) => set({ subtitleUploadError: err }),
  updateAudio: (patch) => set((s) => ({ audio: { ...s.audio, ...patch } })),

  updateAspect: (patch) => set((s) => ({ aspect: { ...s.aspect, ...patch } })),
  updateGuides: (patch) =>
    set((s) => ({
      aspect: { ...s.aspect, guides: { ...s.aspect.guides, ...patch } },
    })),

  selectPlatform: (platformId, placementId) => {
    const placement = getPlacementProfile(platformId, placementId ?? '');
    set((s) => ({
      platformId,
      placementId: placement.placementId,
      aspect: {
        ...s.aspect,
        targetPreset: placement.displayRatio,
      },
    }));
  },

  updateOverlay: (patch) => set((s) => ({ overlay: { ...s.overlay, ...patch } })),
  setMultiPlatformCount: (count) => set({ multiPlatformCount: count }),
  updateMultiSlot: (slotId, patch) =>
    set((s) => ({
      multiSlots: s.multiSlots.map((slot) => {
        if (slot.slotId !== slotId) return slot;
        const next = { ...slot, ...patch };
        if (patch.quickMode === 'original') {
          next.aspectPreset = '16:9';
          next.fitMode = 'contain';
          next.showOverlay = false;
        } else if (patch.quickMode === 'adapted') {
          const pl = getPlacementProfile(next.platformId, next.placementId);
          next.aspectPreset = pl.displayRatio;
          next.fitMode = 'smart-crop';
          next.showOverlay = true;
        } else if (patch.quickMode === 'problem') {
          const pl = getPlacementProfile(next.platformId, next.placementId);
          next.aspectPreset = pl.displayRatio;
          next.fitMode = 'stretch';
          next.showOverlay = true;
        }
        return next;
      }),
    })),

  setSinglePlayerMode: (mode) => {
    const s = get();
    s.applySinglePlatformPreset(s.platformId, s.placementId, mode);
  },

  applySinglePlatformPreset: (platformId, placementId, mode) => {
    const s = get();
    const targetMode = mode ?? s.singlePlayerMode;
    const placement = getPlacementProfile(platformId, placementId);
    const activeMedia =
      s.mediaSources.find((m) => m.id === s.activeMediaId) ?? s.mediaSources[0];
    const safeBottomY = Math.min(82, Math.max(54, 100 - placement.safeArea.bottomPct - 7));
    const isVerticalOrSquare = placement.displayRatio !== '16:9';
    const preferredFormat: SubtitleFormat =
      placement.subtitleFormatSupport[0] ?? 'WebVTT';
    const unsupportedFormat: SubtitleFormat = placement.subtitleFormatSupport.includes(
      'TTML'
    )
      ? placement.subtitleFormatSupport.includes('SRT')
        ? 'IMSC'
        : 'SRT'
      : 'TTML';

    if (targetMode === 'original') {
      set((prev) => ({
        activeScenarioId: null,
        platformId,
        placementId: placement.placementId,
        singlePlayerMode: 'original',
        multiPlatformCount: 1,
        subtitleMode: 'soft',
        subtitleFormat: preferredFormat,
        subtitleTimingOffsetMs: 0,
        simulateBrokenCssRtl: false,
        fontSimulation: 'none',
        simulateMissingSubtitle: false,
        simulateSegmentMismatch: false,
        tracks: prev.tracks.map((t, idx) =>
          idx === 0 ? { ...t, enabled: true, positionY: 86 } : { ...t, enabled: false }
        ),
        aspect: {
          ...prev.aspect,
          targetPreset: placement.displayRatio,
          fitMode: 'contain',
          cropX: 50,
          cropY: 50,
          zoom: 1,
          beforeAfterMode: 'off',
        },
        audio: {
          ...prev.audio,
          activeTrack: 'original',
          syncOffsetMs: 0,
          simulateMissingTrack: false,
          simulateDurationMismatch: false,
        },
        streaming: {
          ...prev.streaming,
          networkCondition: 'excellent',
          toneMappingEnabled: true,
          streamLatencySec: 2.2,
        },
        overlay: {
          ...prev.overlay,
          visible: true,
          showPlatformSafeZone: true,
        },
      }));
      return;
    }

    if (targetMode === 'adapted') {
      set((prev) => ({
        activeScenarioId: null,
        platformId,
        placementId: placement.placementId,
        singlePlayerMode: 'adapted',
        multiPlatformCount: 1,
        subtitleMode: 'soft',
        subtitleFormat: preferredFormat,
        subtitleTimingOffsetMs: 0,
        simulateBrokenCssRtl: false,
        fontSimulation: 'none',
        simulateMissingSubtitle: false,
        simulateSegmentMismatch: false,
        tracks: prev.tracks.map((t, idx) =>
          idx === 0
            ? { ...t, enabled: true, positionY: safeBottomY, backgroundOpacity: 0.82 }
            : { ...t, enabled: false }
        ),
        aspect: {
          ...prev.aspect,
          targetPreset: placement.displayRatio,
          fitMode:
            placement.displayRatio === activeMedia.sourceAspectLabel
              ? 'contain'
              : 'smart-crop',
          cropX: activeMedia.subjectFocalX,
          cropY: activeMedia.subjectFocalY,
          zoom: 1,
          beforeAfterMode: 'off',
        },
        audio: {
          ...prev.audio,
          activeTrack: 'original',
          syncOffsetMs: 0,
          simulateMissingTrack: false,
          simulateDurationMismatch: false,
        },
        streaming: {
          ...prev.streaming,
          networkCondition: 'excellent',
          toneMappingEnabled: true,
          streamLatencySec: 2.0,
        },
        overlay: {
          ...prev.overlay,
          visible: true,
          showPlatformSafeZone: true,
        },
      }));
      return;
    }

    // Problem mode: showcase authentic platform-specific playback/delivery issues
    const isStretchCase =
      isVerticalOrSquare &&
      (placement.placementId === 'tiktok-foryou' ||
        placement.placementId === 'ig-reels' ||
        placement.placementId === 'ig-stories' ||
        placement.placementId === 'fb-feed' ||
        placement.placementId === 'li-feed' ||
        placement.placementId === 'x-promoted' ||
        placement.placementId === 'x-post-vertical');
    const isLivePlacement =
      placement.placementId === 'twitch-live' || placement.placementId === 'yt-live';

    set((prev) => ({
      activeScenarioId: null,
      platformId,
      placementId: placement.placementId,
      singlePlayerMode: 'problem',
      multiPlatformCount: 1,
      subtitleMode: isLivePlacement ? 'soft' : 'burned-in',
      subtitleFormat: unsupportedFormat,
      subtitleTimingOffsetMs: isLivePlacement ? 2200 : 0,
      simulateBrokenCssRtl: false,
      fontSimulation: 'none',
      simulateMissingSubtitle: false,
      simulateSegmentMismatch: false,
      tracks: prev.tracks.map((t, idx) =>
        idx === 0
          ? {
              ...t,
              enabled: true,
              positionY: Math.max(90, 100 - Math.max(8, placement.safeArea.bottomPct - 4)),
            }
          : { ...t, enabled: false }
      ),
      aspect: {
        ...prev.aspect,
        targetPreset: placement.displayRatio,
        fitMode: !isVerticalOrSquare
          ? 'contain'
          : isStretchCase
          ? 'stretch'
          : 'cover',
        cropX: activeMedia.subjectFocalX > 55 ? 25 : 85,
        cropY: 50,
        zoom: 1,
        beforeAfterMode: 'off',
      },
      audio: {
        ...prev.audio,
        activeTrack: 'original',
        syncOffsetMs: isLivePlacement ? 0 : 350,
        simulateMissingTrack: false,
        simulateDurationMismatch: false,
      },
      streaming: {
        ...prev.streaming,
        networkCondition: isLivePlacement ? 'high-latency' : 'excellent',
        toneMappingEnabled: true,
        streamLatencySec: isLivePlacement ? 7.4 : 2.2,
      },
      overlay: {
        ...prev.overlay,
        visible: true,
        showPlatformSafeZone: true,
      },
    }));
  },

  updateStreaming: (patch) =>
    set((s) => {
      const next: StreamingConfig = { ...s.streaming, ...patch };
      if (patch.resolution && patch.videoBitrateKbps === undefined) {
        const spec = getResolutionSpec(patch.resolution);
        next.videoBitrateKbps = spec.recommendedVideoKbps;
        next.videoMaxBitrateKbps = Math.round(spec.recommendedVideoKbps * 1.35);
      }
      if (patch.codec === 'H.265 / HEVC' && next.bitDepth === '10-bit' && patch.codecProfile === undefined) {
        next.codecProfile = 'Main 10';
      } else if (patch.codec === 'H.264 / AVC' && next.codecProfile === 'Main 10' && patch.codecProfile === undefined) {
        next.codecProfile = 'High';
      }
      return { streaming: next };
    }),

  addDeliveryRow: (row) =>
    set((s) => ({ deliveryMatrix: [...s.deliveryMatrix, row] })),
  updateDeliveryRow: (id, patch) =>
    set((s) => ({
      deliveryMatrix: s.deliveryMatrix.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    })),
  removeDeliveryRow: (id) =>
    set((s) => ({
      deliveryMatrix: s.deliveryMatrix.filter((r) => r.id !== id),
    })),
  autoFixDeliveryRow: (id) =>
    set((s) => ({
      deliveryMatrix: s.deliveryMatrix.map((r) => {
        if (r.id !== id) return r;
        const pl = getPlacementProfile(r.platformId, r.placementId);
        const preferredCaption = pl.subtitleFormatSupport.includes('WebVTT')
          ? 'Soft WebVTT'
          : pl.subtitleFormatSupport.includes('SRT')
          ? 'Soft SRT'
          : 'Burned-in';
        const langPrefix = r.language.split('-')[0];
        const validAudioLang: AudioTrackLanguage =
          langPrefix === 'en' ||
          langPrefix === 'zh' ||
          langPrefix === 'ja' ||
          langPrefix === 'es' ||
          langPrefix === 'fr' ||
          langPrefix === 'ar'
            ? langPrefix
            : 'original';
        return {
          ...r,
          aspectRatio: pl.displayRatio,
          videoCodec: 'H.264 / AVC',
          captionStrategy: preferredCaption,
          audioLanguage: pl.multiAudioSupport === 'Not Supported' ? validAudioLang : r.audioLanguage,
        };
      }),
    })),

  loadScenario: (scenarioId, mode = 'problem') => {
    const scn = SCENARIO_LIBRARY.find((sc) => sc.id === scenarioId);
    if (!scn) return;
    const cfg = mode === 'problem' ? scn.problemState : scn.solutionState;
    const defaultTracks = createDefaultTracks();
    const mergedTracks = defaultTracks.map((dt, idx) => ({
      ...dt,
      ...(cfg.tracks[idx] ?? {}),
    }));
    const media = get().mediaSources.find((m) => m.id === scn.mediaSourceId) ?? PRESET_MEDIA_SOURCES[0];

    set((s) => ({
      activeScenarioId: scn.id,
      scenarioMode: mode,
      activeLab: cfg.activeLab,
      activeMediaId: media.id,
      currentTime: 1.5,
      duration: media.duration,
      isPlaying: true,
      playbackStateLabel: 'Playing',
      multiPlatformCount: cfg.multiPlatformCount,
      subtitleMode: cfg.subtitleMode,
      subtitleFormat: cfg.subtitleFormat,
      textDirection: cfg.textDirection,
      simulateBrokenCssRtl: cfg.simulateBrokenCssRtl,
      fontSimulation: cfg.fontSimulation,
      subtitleTimingOffsetMs: cfg.subtitleTimingOffsetMs,
      simulateMissingSubtitle: false,
      simulateSegmentMismatch: false,
      tracks: mergedTracks,
      aspect: {
        ...createDefaultAspect(),
        ...cfg.aspect,
        guides: {
          ...createDefaultAspect().guides,
          ...(cfg.aspect.guides ?? {}),
        },
      },
      platformId: cfg.platformId,
      placementId: cfg.placementId,
      overlay: {
        ...s.overlay,
        visible: cfg.overlayVisible,
      },
      audio: {
        ...createDefaultAudio(),
        ...cfg.audio,
      },
      streaming: {
        ...createDefaultStreaming(),
        ...cfg.streaming,
      },
    }));
  },

  switchScenarioMode: (mode) => {
    const scnId = get().activeScenarioId;
    if (!scnId) return;
    get().loadScenario(scnId, mode);
  },

  savePreset: (name) => {
    const s = get();
    const preset: SavedPreset = {
      id: `preset-${Date.now()}`,
      name: name.trim() || `Snapshot ${s.savedPresets.length + 1}`,
      createdAt: new Date().toISOString(),
      activeLab: s.activeLab,
      mediaSourceId: s.activeMediaId,
      platformId: s.platformId,
      placementId: s.placementId,
      aspect: s.aspect,
      subtitleMode: s.subtitleMode,
      subtitleFormat: s.subtitleFormat,
      subtitleTimingOffsetMs: s.subtitleTimingOffsetMs,
      textDirection: s.textDirection,
      tracks: s.tracks,
      audio: s.audio,
      overlay: s.overlay,
      streaming: s.streaming,
    };
    const next = [preset, ...s.savedPresets].slice(0, 12);
    try {
      localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    set({ savedPresets: next });
  },

  loadPreset: (presetId) => {
    const preset = get().savedPresets.find((p) => p.id === presetId);
    if (!preset) return;
    set({
      activeScenarioId: null,
      activeLab: preset.activeLab,
      activeMediaId: preset.mediaSourceId,
      platformId: preset.platformId,
      placementId: preset.placementId,
      aspect: preset.aspect,
      subtitleMode: preset.subtitleMode,
      subtitleFormat: preset.subtitleFormat,
      subtitleTimingOffsetMs: preset.subtitleTimingOffsetMs,
      textDirection: preset.textDirection,
      tracks: preset.tracks,
      audio: preset.audio,
      overlay: preset.overlay,
      streaming: {
        ...createDefaultStreaming(),
        ...preset.streaming,
      },
    });
  },

  deletePreset: (presetId) => {
    const next = get().savedPresets.filter((p) => p.id !== presetId);
    try {
      localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    set({ savedPresets: next });
  },

  setSnapshotModalOpen: (open) => set({ snapshotModalOpen: open }),

  resetCurrentLab: () => {
    const lab = get().activeLab;
    if (lab === 'localization') {
      set({
        subtitleMode: 'soft',
        subtitleFormat: 'WebVTT',
        textDirection: 'auto',
        simulateBrokenCssRtl: false,
        fontSimulation: 'none',
        subtitleTimingOffsetMs: 0,
        simulateMissingSubtitle: false,
        simulateSegmentMismatch: false,
        tracks: createDefaultTracks(),
        audio: createDefaultAudio(),
      });
    } else if (lab === 'aspect') {
      set({ aspect: createDefaultAspect() });
    } else if (lab === 'platform') {
      set({
        platformId: 'tiktok',
        placementId: 'tiktok-foryou',
        overlay: createDefaultOverlay(),
        multiPlatformCount: 1,
        multiSlots: createDefaultMultiSlots(),
      });
    } else if (lab === 'streaming') {
      set({ streaming: createDefaultStreaming() });
    } else if (lab === 'delivery') {
      set({ deliveryMatrix: INITIAL_DELIVERY_MATRIX });
    } else if (lab === 'single-player') {
      const s = get();
      s.applySinglePlatformPreset('tiktok', 'tiktok-foryou', 'problem');
    }
  },

  resetAll: () =>
    set({
      activeScenarioId: null,
      scenarioMode: 'problem',
      activeMediaId: PRESET_MEDIA_SOURCES[0].id,
      isPlaying: true,
      currentTime: 0,
      duration: PRESET_MEDIA_SOURCES[0].duration,
      playbackRate: 1,
      playbackStateLabel: 'Playing',
      mediaError: null,
      subtitleMode: 'soft',
      subtitleFormat: 'WebVTT',
      textDirection: 'auto',
      simulateBrokenCssRtl: false,
      fontSimulation: 'none',
      subtitleTimingOffsetMs: 0,
      simulateMissingSubtitle: false,
      simulateSegmentMismatch: false,
      tracks: createDefaultTracks(),
      audio: createDefaultAudio(),
      aspect: createDefaultAspect(),
      platformId: 'tiktok',
      placementId: 'tiktok-foryou',
      overlay: createDefaultOverlay(),
      multiPlatformCount: 1,
      multiSlots: createDefaultMultiSlots(),
      singlePlayerMode: 'problem',
      streaming: createDefaultStreaming(),
      deliveryMatrix: INITIAL_DELIVERY_MATRIX,
    }),
}));
