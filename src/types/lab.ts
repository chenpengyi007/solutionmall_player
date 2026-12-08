export type LabModuleId =
  | 'single-player'
  | 'localization'
  | 'aspect'
  | 'platform'
  | 'streaming'
  | 'delivery';

export type VerificationNature =
  | 'Visual Simulation'
  | 'Specification Validation'
  | 'Real Playback Test';

export type RuleVerificationLevel =
  | 'Official Requirement'
  | 'Recommended Setting'
  | 'Simulation Setting'
  | 'Unknown / Not Verified';

export type SubtitleFormat = 'WebVTT' | 'SRT' | 'TTML' | 'IMSC';

export type SubtitleMode = 'soft' | 'burned-in';

export type TextDirectionMode = 'auto' | 'ltr' | 'rtl';

export type FontSimulationIssue =
  | 'none'
  | 'missing-target-font'
  | 'missing-cjk-sc'
  | 'missing-ja'
  | 'missing-ko'
  | 'emoji-fallback'
  | 'long-word-overflow';

export type SupportedLanguageCode =
  | 'en-US'
  | 'en-GB'
  | 'zh-CN'
  | 'zh-TW'
  | 'ja'
  | 'ko'
  | 'ar'
  | 'fr'
  | 'de'
  | 'es'
  | 'pt'
  | 'he';

export interface SubtitleCue {
  id: string;
  start: number; // seconds
  end: number; // seconds
  text: string;
}

export interface SubtitleTrackConfig {
  id: 'track-1' | 'track-2' | 'track-3';
  label: string;
  enabled: boolean;
  language: SupportedLanguageCode;
  fontFamily: string;
  fontSize: number; // px relative to 720p stage
  color: string;
  backgroundColor: string;
  backgroundOpacity: number; // 0 to 1
  positionY: number; // % from top (10 to 92)
  align: 'left' | 'center' | 'right';
  marginX: number; // % horizontal margin
  lineHeight: number;
}

export type AudioTrackLanguage =
  | 'original'
  | 'en'
  | 'zh'
  | 'ja'
  | 'es'
  | 'fr'
  | 'ar'
  | 'ad';

export interface AudioLocalizationConfig {
  activeTrack: AudioTrackLanguage;
  channelLayout: 'Stereo 2.0' | '5.1 Surround';
  syncOffsetMs: number; // -2000 to +2000
  simulateMissingTrack: boolean;
  simulateDurationMismatch: boolean;
}

export type AspectRatioPresetId =
  | '16:9'
  | '9:16'
  | '4:5'
  | '4:3'
  | '1:1'
  | '21:9'
  | '2.39:1'
  | 'custom';

export type DisplayFitMode =
  | 'contain'
  | 'cover'
  | 'stretch'
  | 'original'
  | 'smart-crop';

export type BeforeAfterMode = 'off' | 'split' | 'side-by-side';

export interface SafeAreaGuidesConfig {
  showSourceBoundary: boolean;
  showTargetBoundary: boolean;
  showCropBoundary: boolean;
  showTitleSafe: boolean;
  showActionSafe: boolean;
  showSubtitleSafe: boolean;
  showCenterGuide: boolean;
  titleSafePercent: number; // e.g., 80
  actionSafePercent: number; // e.g., 90
  subtitleSafePercent: number; // e.g., 85
  safeAreaOpacity: number; // 0 to 1 for SVG Title & Action safe overlays
  dangerColor: string;
  warningColor: string;
  safeColor: string;
  sourceColor: string;
}

export interface AspectRatioConfig {
  targetPreset: AspectRatioPresetId;
  customWidth: number;
  customHeight: number;
  fitMode: DisplayFitMode;
  cropX: number; // 0 to 100 (50 = center)
  cropY: number; // 0 to 100 (50 = center)
  zoom: number; // 1.0 to 2.5
  containBgColor: string;
  beforeAfterMode: BeforeAfterMode;
  splitPosition: number; // 0 to 100
  guides: SafeAreaGuidesConfig;
}

export type PlatformId =
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'linkedin'
  | 'x'
  | 'twitch'
  | 'youtube';

export type AccountType = 'Organic' | 'Ad / Sponsored' | 'API Upload' | 'Verified Creator';

export interface SafeAreaMargins {
  topPct: number;
  bottomPct: number;
  leftPct: number;
  rightPct: number;
}

export interface PlacementProfile {
  placementId: string;
  name: string;
  displayRatio: AspectRatioPresetId;
  recommendedResolution: string;
  supportedResolutions: string[];
  frameRateConstraints: string;
  videoCodec: string;
  audioCodec: string;
  container: string;
  uploadLimit: string;
  subtitleFormatSupport: SubtitleFormat[];
  subtitleSupportNote: string;
  multiAudioSupport: 'Supported' | 'Limited' | 'Not Supported' | 'Unknown';
  safeArea: SafeAreaMargins;
  uiOverlayType: string;
  accountType: AccountType;
  verificationLevels: {
    displayRatio: RuleVerificationLevel;
    resolution: RuleVerificationLevel;
    uploadLimit: RuleVerificationLevel;
    subtitleSupport: RuleVerificationLevel;
    multiAudio: RuleVerificationLevel;
  };
}

export interface PlatformProfile {
  platformId: PlatformId;
  name: string;
  profileVersion: string;
  officialReferenceUrls: string[];
  lastVerifiedDate: string;
  placements: PlacementProfile[];
}

export type MultiSlotQuickMode = 'original' | 'adapted' | 'problem';

export interface MultiPlatformSlot {
  slotId: string;
  platformId: PlatformId;
  placementId: string;
  aspectPreset: AspectRatioPresetId;
  fitMode: DisplayFitMode;
  subtitleLanguage: SupportedLanguageCode;
  showOverlay: boolean;
  quickMode: MultiSlotQuickMode;
}

export interface OverlayConfig {
  visible: boolean;
  opacity: number; // 0.1 to 1
  scale: number; // 0.8 to 1.2
  syncSafeArea: boolean;
  showPlatformSafeZone: boolean;
  captionText: string;
  accountHandle: string;
}

export type ResolutionTier = '2160p' | '1080p' | '720p' | '480p' | '360p';
export type CodecType = 'H.264 / AVC' | 'H.265 / HEVC' | 'AV1' | 'VP9';
export type NetworkCondition =
  | 'excellent'
  | 'limited-bandwidth'
  | 'high-latency'
  | 'packet-loss'
  | 'network-switching'
  | 'cdn-failure'
  | 'missing-segment';

export type ColorStandard = 'SDR (BT.709)' | 'HDR10 (BT.2020)' | 'HLG (BT.2020)';
export type VideoCodecProfile = 'Baseline' | 'Main' | 'High' | 'Main 10';
export type RateControlMode = 'CBR' | 'VBR' | 'CRF';
export type EncodingPreset = 'ultrafast' | 'medium' | 'slow' | 'veryslow';
export type AudioCodecFormat = 'AAC-LC' | 'HE-AAC v2' | 'Opus' | 'E-AC-3' | 'FLAC';
export type AudioComplexityTier = 'low' | 'standard' | 'high';

export interface StreamingConfig {
  resolution: ResolutionTier;
  codec: CodecType;
  abrMode: 'automatic' | 'manual';
  networkCondition: NetworkCondition;
  simulatedBandwidthMbps: number;
  bufferHealthSec: number;
  rebufferingCount: number;
  colorStandard: ColorStandard;
  bitDepth: '8-bit' | '10-bit';
  toneMappingEnabled: boolean;
  streamLatencySec: number;
  // Video encoding complexity parameters
  videoBitrateKbps: number;
  videoMaxBitrateKbps: number;
  codecProfile: VideoCodecProfile;
  rateControl: RateControlMode;
  gopDurationSec: number;
  closedGop: boolean;
  bFrames: 0 | 2 | 3 | 5;
  refFrames: number;
  encodingPreset: EncodingPreset;
  // Audio encoding complexity parameters
  audioCodec: AudioCodecFormat;
  audioBitrateKbps: number;
  audioSampleRateKHz: 44.1 | 48;
  audioChannels: '1.0 Mono' | '2.0 Stereo' | '5.1 Surround' | '7.1 Surround';
  audioComplexity: AudioComplexityTier;
}

export interface MediaSourceInfo {
  id: string;
  kind: 'preset' | 'local-file' | 'url' | 'hls';
  title: string;
  fileName: string;
  url?: string;
  imageUrl?: string;
  cropBottomForCleanFrame?: boolean;
  sourceWidth: number | null;
  sourceHeight: number | null;
  sourceAspectLabel: string;
  videoCodec: string;
  audioCodec: string;
  frameRate: number | null;
  duration: number;
  fileSizeLabel: string;
  audioTrackCount: number | null;
  subtitleTrackCount: number | null;
  subjectFocalX: number; // 0-100
  subjectFocalY: number; // 0-100
  logoBox?: { xPct: number; yPct: number; wPct: number; hPct: number };
}

export type AuditSeverity = 'Error' | 'Warning' | 'Info' | 'Unknown';

export interface AuditFinding {
  id: string;
  severity: AuditSeverity;
  category: 'Aspect Ratio' | 'Subtitle' | 'UI Collision' | 'Audio' | 'Codec & Spec' | 'Delivery';
  title: string;
  cause: string;
  recommendation: string;
  nature: VerificationNature;
}

export interface DeliveryMatrixRow {
  id: string;
  market: string;
  countryCode: string;
  language: SupportedLanguageCode;
  subtitleLanguage: SupportedLanguageCode;
  audioLanguage: AudioTrackLanguage;
  platformId: PlatformId;
  placementId: string;
  aspectRatio: AspectRatioPresetId;
  videoCodec: CodecType;
  resolution: ResolutionTier;
  frameRate: string;
  captionStrategy: 'Soft WebVTT' | 'Soft SRT' | 'TTML / IMSC' | 'Burned-in';
  metadataLanguage: string;
}

export interface ScenarioDefinition {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  recommendedLab: LabModuleId;
  mediaSourceId: string;
  problemSummary: string;
  technicalDiagnosis: string;
  recommendedSolution: string;
  expectedOutcome: string;
  problemState: {
    activeLab: LabModuleId;
    multiPlatformCount: 1 | 2 | 3 | 4;
    subtitleMode: SubtitleMode;
    subtitleFormat: SubtitleFormat;
    textDirection: TextDirectionMode;
    simulateBrokenCssRtl: boolean;
    fontSimulation: FontSimulationIssue;
    subtitleTimingOffsetMs: number;
    tracks: Partial<SubtitleTrackConfig>[];
    aspect: Partial<AspectRatioConfig>;
    platformId: PlatformId;
    placementId: string;
    overlayVisible: boolean;
    audio: Partial<AudioLocalizationConfig>;
    streaming: Partial<StreamingConfig>;
  };
  solutionState: {
    activeLab: LabModuleId;
    multiPlatformCount: 1 | 2 | 3 | 4;
    subtitleMode: SubtitleMode;
    subtitleFormat: SubtitleFormat;
    textDirection: TextDirectionMode;
    simulateBrokenCssRtl: boolean;
    fontSimulation: FontSimulationIssue;
    subtitleTimingOffsetMs: number;
    tracks: Partial<SubtitleTrackConfig>[];
    aspect: Partial<AspectRatioConfig>;
    platformId: PlatformId;
    placementId: string;
    overlayVisible: boolean;
    audio: Partial<AudioLocalizationConfig>;
    streaming: Partial<StreamingConfig>;
  };
}

export interface SavedPreset {
  id: string;
  name: string;
  createdAt: string;
  activeLab: LabModuleId;
  mediaSourceId: string;
  platformId: PlatformId;
  placementId: string;
  aspect: AspectRatioConfig;
  subtitleMode: SubtitleMode;
  subtitleFormat: SubtitleFormat;
  subtitleTimingOffsetMs: number;
  textDirection: TextDirectionMode;
  tracks: SubtitleTrackConfig[];
  audio: AudioLocalizationConfig;
  overlay: OverlayConfig;
  streaming: StreamingConfig;
}
