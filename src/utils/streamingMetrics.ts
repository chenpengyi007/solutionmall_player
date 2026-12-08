import {
  CodecType,
  EncodingPreset,
  ResolutionTier,
  StreamingConfig,
} from '../types/lab';

export interface ResolutionSpec {
  id: ResolutionTier;
  dimensions: string;
  width: number;
  height: number;
  shortLabel: string;
  recommendedVideoKbps: number;
  recommendedAudioKbps: number;
  minHealthyVideoKbps: number;
}

export const RESOLUTION_LADDER: ResolutionSpec[] = [
  {
    id: '2160p',
    dimensions: '3840 × 2160',
    width: 3840,
    height: 2160,
    shortLabel: '4K UHD',
    recommendedVideoKbps: 18000,
    recommendedAudioKbps: 256,
    minHealthyVideoKbps: 8500,
  },
  {
    id: '1080p',
    dimensions: '1920 × 1080',
    width: 1920,
    height: 1080,
    shortLabel: 'Full HD',
    recommendedVideoKbps: 5500,
    recommendedAudioKbps: 192,
    minHealthyVideoKbps: 2600,
  },
  {
    id: '720p',
    dimensions: '1280 × 720',
    width: 1280,
    height: 720,
    shortLabel: 'HD',
    recommendedVideoKbps: 2800,
    recommendedAudioKbps: 128,
    minHealthyVideoKbps: 1300,
  },
  {
    id: '480p',
    dimensions: '854 × 480',
    width: 854,
    height: 480,
    shortLabel: 'SD',
    recommendedVideoKbps: 1200,
    recommendedAudioKbps: 96,
    minHealthyVideoKbps: 600,
  },
  {
    id: '360p',
    dimensions: '640 × 360',
    width: 640,
    height: 360,
    shortLabel: 'LD',
    recommendedVideoKbps: 650,
    recommendedAudioKbps: 64,
    minHealthyVideoKbps: 320,
  },
];

export function getResolutionSpec(res: ResolutionTier): ResolutionSpec {
  return RESOLUTION_LADDER.find((r) => r.id === res) ?? RESOLUTION_LADDER[1];
}

const CODEC_EFFICIENCY: Record<CodecType, number> = {
  'H.264 / AVC': 1.0,
  VP9: 1.35,
  'H.265 / HEVC': 1.45,
  AV1: 1.75,
};

const CODEC_COMPUTE_WEIGHT: Record<CodecType, number> = {
  'H.264 / AVC': 22,
  VP9: 46,
  'H.265 / HEVC': 52,
  AV1: 74,
};

const PRESET_EFFICIENCY: Record<EncodingPreset, number> = {
  ultrafast: 0.8,
  medium: 1.0,
  slow: 1.12,
  veryslow: 1.2,
};

const PRESET_COMPUTE_WEIGHT: Record<EncodingPreset, number> = {
  ultrafast: 10,
  medium: 32,
  slow: 62,
  veryslow: 88,
};

export function getAudioChannelCount(channels: StreamingConfig['audioChannels']): number {
  switch (channels) {
    case '1.0 Mono':
      return 1;
    case '2.0 Stereo':
      return 2;
    case '5.1 Surround':
      return 6;
    case '7.1 Surround':
      return 8;
  }
}

export type EncodingDifficultyLevel = '低难度' | '中难度' | '高难度' | '极高难度';

export interface StreamingComplexityMetrics {
  resSpec: ResolutionSpec;
  rawBpp: number;
  effectiveBpp: number;
  gopFrames: number;
  durationSec: number;
  videoComplexityScore: number; // 0-100
  audioComplexityScore: number; // 0-100
  decodeLoadLabel: string;
  compressionEfficiencyLabel: string;
  clarityStatus: 'optimal' | 'compressed' | 'starved';
  clarityStatusLabel: string;
  audioChannelCount: number;
  audioKbpsPerChannel: number;
  audioQualityLabel: string;
  totalBitrateMbps: number;
  seekRecoverySec: number;
  estimatedFileSizeMb: number;
  estimatedFileSizeLabel: string;
  mbPerMinute: number;
  encodingDifficultyLevel: EncodingDifficultyLevel;
  encodingDifficultyDetail: string;
  gopQualityImpact: string;
}

function formatFileSizeMb(sizeMb: number): string {
  if (sizeMb < 1) {
    return `${Math.max(1, Math.round(sizeMb * 1024))} KB`;
  }
  if (sizeMb >= 1024) {
    return `${(sizeMb / 1024).toFixed(2)} GB`;
  }
  return `${sizeMb.toFixed(1)} MB`;
}

export function computeStreamingComplexity(
  streaming: StreamingConfig,
  fps = 30,
  durationSec = 30
): StreamingComplexityMetrics {
  const resSpec = getResolutionSpec(streaming.resolution);
  const safeFps = fps > 0 ? fps : 30;
  const safeDuration = durationSec > 0 ? durationSec : 30;
  const pixelCount = resSpec.width * resSpec.height;

  const codecEff = CODEC_EFFICIENCY[streaming.codec];
  const presetEff = PRESET_EFFICIENCY[streaming.encodingPreset];
  const bFrameGain =
    streaming.bFrames === 0
      ? 0.88
      : streaming.bFrames === 2
      ? 1.0
      : streaming.bFrames === 3
      ? 1.06
      : 1.12;
  const profileGain =
    streaming.codecProfile === 'Baseline'
      ? 0.85
      : streaming.codecProfile === 'Main'
      ? 0.96
      : 1.04;

  // Slightly higher inter-frame compression efficiency with longer GOPs (fewer I-frames overhead)
  const gopCompressionFactor =
    streaming.gopDurationSec <= 1
      ? 0.92
      : streaming.gopDurationSec <= 2
      ? 1.0
      : streaming.gopDurationSec <= 5
      ? 1.05
      : 1.08;

  const rawBpp = (streaming.videoBitrateKbps * 1000) / (pixelCount * safeFps);
  const effectiveBpp =
    rawBpp * codecEff * presetEff * bFrameGain * profileGain * gopCompressionFactor;

  const gopFrames = Math.max(1, Math.round(streaming.gopDurationSec * safeFps));

  // Compute Video Encoding Complexity (0-100)
  const codecWeight = CODEC_COMPUTE_WEIGHT[streaming.codec];
  const presetWeight = PRESET_COMPUTE_WEIGHT[streaming.encodingPreset];
  const resWeight =
    streaming.resolution === '2160p'
      ? 24
      : streaming.resolution === '1080p'
      ? 15
      : streaming.resolution === '720p'
      ? 10
      : 5;
  const gopComplexityWeight = Math.min(7, streaming.gopDurationSec * 0.7);
  const bitrateComplexityWeight = Math.min(8, streaming.videoBitrateKbps / 3200);
  const structWeight =
    streaming.bFrames * 2.2 +
    streaming.refFrames * 1.8 +
    gopComplexityWeight +
    bitrateComplexityWeight +
    (streaming.bitDepth === '10-bit' ? 6 : 0) +
    (streaming.rateControl === 'CRF' ? 4 : 0);

  const videoComplexityScore = Math.min(
    100,
    Math.round(codecWeight * 0.4 + presetWeight * 0.32 + resWeight + structWeight)
  );

  // Compute Audio Encoding Complexity (0-100)
  const audioChannelCount = getAudioChannelCount(streaming.audioChannels);
  const audioCodecBase =
    streaming.audioCodec === 'AAC-LC'
      ? 34
      : streaming.audioCodec === 'HE-AAC v2'
      ? 54
      : streaming.audioCodec === 'Opus'
      ? 62
      : streaming.audioCodec === 'E-AC-3'
      ? 72
      : 48; // FLAC lossless
  const audioTierBonus =
    streaming.audioComplexity === 'low'
      ? 0
      : streaming.audioComplexity === 'standard'
      ? 12
      : 22;
  const audioChannelBonus =
    audioChannelCount >= 8 ? 14 : audioChannelCount >= 6 ? 10 : audioChannelCount === 2 ? 4 : 0;

  const audioComplexityScore = Math.min(
    100,
    Math.round(audioCodecBase + audioTierBonus + audioChannelBonus)
  );

  const audioKbpsPerChannel =
    Math.round((streaming.audioBitrateKbps / audioChannelCount) * 10) / 10;

  let audioQualityLabel = '透明高保真';
  if (streaming.audioCodec !== 'FLAC') {
    const threshold =
      streaming.audioCodec === 'HE-AAC v2' || streaming.audioCodec === 'Opus'
        ? 24
        : 36;
    if (audioKbpsPerChannel < threshold * 0.7) {
      audioQualityLabel = '严重高频压缩损伤';
    } else if (audioKbpsPerChannel < threshold) {
      audioQualityLabel = '轻度金属压缩感';
    } else if (audioKbpsPerChannel >= 64) {
      audioQualityLabel = '广播级透明音质';
    } else {
      audioQualityLabel = '流媒体均衡音质';
    }
  } else {
    audioQualityLabel = '无损封装 (高码率占用)';
  }

  let clarityStatus: 'optimal' | 'compressed' | 'starved' = 'optimal';
  let clarityStatusLabel = '清晰度充足 · 细节完整';
  if (effectiveBpp < 0.036) {
    clarityStatus = 'starved';
    clarityStatusLabel = '码率严重不足 · 出现块效应';
  } else if (effectiveBpp < 0.068) {
    clarityStatus = 'compressed';
    clarityStatusLabel = '中等压缩 · 运动细节柔化';
  }

  const decodeLoadLabel =
    videoComplexityScore >= 75
      ? '高负载 (需硬解芯片)'
      : videoComplexityScore >= 48
      ? '中负载 (主流终端可解)'
      : '低负载 (全终端通用)';

  const compressionEfficiencyLabel = `${(codecEff * presetEff).toFixed(2)}× vs H.264`;
  const totalBitrateKbps = streaming.videoBitrateKbps + streaming.audioBitrateKbps;
  const totalBitrateMbps = totalBitrateKbps / 1000;

  const estimatedFileSizeMb = (totalBitrateKbps * safeDuration) / 8000;
  const mbPerMinute = (totalBitrateKbps * 60) / 8000;
  const estimatedFileSizeLabel = formatFileSizeMb(estimatedFileSizeMb);

  let encodingDifficultyLevel: EncodingDifficultyLevel = '低难度';
  let encodingDifficultyDetail = '极速实时软硬编码 · 编码延迟最低，压缩率偏温和';
  if (videoComplexityScore >= 80) {
    encodingDifficultyLevel = '极高难度';
    encodingDifficultyDetail = '离线集群 / 高算力转码 · 压缩效率极高，编码耗时显著增加';
  } else if (videoComplexityScore >= 60) {
    encodingDifficultyLevel = '高难度';
    encodingDifficultyDetail = '高算力云端转码 · 兼顾复杂预测与细节保留，实时性开销较高';
  } else if (videoComplexityScore >= 38) {
    encodingDifficultyLevel = '中难度';
    encodingDifficultyDetail = '主流硬件加速编码 · 压缩率与算力开销处于最佳平衡点';
  }

  let gopQualityImpact = '标准 2s~3s 关键帧间隔 · 兼顾 ABR 切流响应与帧间压缩率';
  if (streaming.gopDurationSec < 1.5) {
    gopQualityImpact = '密集关键帧 · 切流/拖动极快，但 I 帧开销大、同码率画质略降';
  } else if (streaming.gopDurationSec > 4) {
    gopQualityImpact = '超长 GOP · 帧间压缩率提升，但拖动恢复与 ABR 切流延迟显著增大';
  }

  return {
    resSpec,
    rawBpp,
    effectiveBpp,
    gopFrames,
    durationSec: safeDuration,
    videoComplexityScore,
    audioComplexityScore,
    decodeLoadLabel,
    compressionEfficiencyLabel,
    clarityStatus,
    clarityStatusLabel,
    audioChannelCount,
    audioKbpsPerChannel,
    audioQualityLabel,
    totalBitrateMbps,
    seekRecoverySec: streaming.gopDurationSec,
    estimatedFileSizeMb,
    estimatedFileSizeLabel,
    mbPerMinute,
    encodingDifficultyLevel,
    encodingDifficultyDetail,
    gopQualityImpact,
  };
}
