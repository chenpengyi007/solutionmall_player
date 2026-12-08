import { getPlacementProfile } from '../data/platforms';
import { SUPPORTED_LANGUAGES } from '../data/subtitles';
import {
  AspectRatioConfig,
  AspectRatioPresetId,
  AudioLocalizationConfig,
  AuditFinding,
  DeliveryMatrixRow,
  FontSimulationIssue,
  MediaSourceInfo,
  OverlayConfig,
  PlatformId,
  StreamingConfig,
  SubtitleFormat,
  SubtitleMode,
  SubtitleTrackConfig,
  TextDirectionMode,
} from '../types/lab';

export function getAspectNumericRatio(
  preset: AspectRatioPresetId,
  customW = 16,
  customH = 9
): number {
  switch (preset) {
    case '16:9':
      return 16 / 9;
    case '9:16':
      return 9 / 16;
    case '4:5':
      return 4 / 5;
    case '4:3':
      return 4 / 3;
    case '1:1':
      return 1;
    case '21:9':
      return 21 / 9;
    case '2.39:1':
      return 2.39;
    case 'custom':
      return customW > 0 && customH > 0 ? customW / customH : 16 / 9;
  }
}

export function computeAspectGeometry(
  sourceW: number,
  sourceH: number,
  aspect: AspectRatioConfig
) {
  const srcRatio = sourceW > 0 && sourceH > 0 ? sourceW / sourceH : 16 / 9;
  const tgtRatio = getAspectNumericRatio(
    aspect.targetPreset,
    aspect.customWidth,
    aspect.customHeight
  );

  let croppedAreaPct = 0;
  let letterboxPct = 0;
  let distortionPct = 0;

  if (aspect.fitMode === 'cover' || aspect.fitMode === 'smart-crop') {
    if (srcRatio > tgtRatio) {
      croppedAreaPct = Math.round((1 - tgtRatio / srcRatio) * 100);
    } else if (tgtRatio > srcRatio) {
      croppedAreaPct = Math.round((1 - srcRatio / tgtRatio) * 100);
    }
    if (aspect.zoom > 1) {
      croppedAreaPct = Math.min(92, Math.round(100 - (100 - croppedAreaPct) / (aspect.zoom * aspect.zoom)));
    }
  } else if (aspect.fitMode === 'contain') {
    if (srcRatio > tgtRatio) {
      letterboxPct = Math.round((1 - tgtRatio / srcRatio) * 100);
    } else if (tgtRatio > srcRatio) {
      letterboxPct = Math.round((1 - srcRatio / tgtRatio) * 100);
    }
  } else if (aspect.fitMode === 'stretch') {
    const ratioDiff = Math.max(srcRatio / tgtRatio, tgtRatio / srcRatio);
    distortionPct = Math.round((ratioDiff - 1) * 100);
  }

  return {
    srcRatio,
    tgtRatio,
    croppedAreaPct,
    letterboxPct,
    distortionPct,
  };
}

export function runLiveDiagnostics(params: {
  media: MediaSourceInfo;
  platformId: PlatformId;
  placementId: string;
  aspect: AspectRatioConfig;
  overlay: OverlayConfig;
  subtitleMode: SubtitleMode;
  subtitleFormat: SubtitleFormat;
  textDirection: TextDirectionMode;
  simulateBrokenCssRtl: boolean;
  fontSimulation: FontSimulationIssue;
  subtitleTimingOffsetMs: number;
  tracks: SubtitleTrackConfig[];
  audio: AudioLocalizationConfig;
  streaming: StreamingConfig;
}): AuditFinding[] {
  const findings: AuditFinding[] = [];
  const placement = getPlacementProfile(params.platformId, params.placementId);
  const srcW = params.media.sourceWidth ?? 1920;
  const srcH = params.media.sourceHeight ?? 1080;
  const geom = computeAspectGeometry(srcW, srcH, params.aspect);

  // 1. Aspect Ratio & Fit Mode checks
  if (params.aspect.fitMode === 'stretch' && geom.distortionPct > 8) {
    findings.push({
      id: 'aspect-stretch',
      severity: 'Error',
      category: 'Aspect Ratio',
      title: `画面发生 ${geom.distortionPct}% 非等比拉伸失真`,
      cause: `源比例 (${params.media.sourceAspectLabel}) 被强制 Stretch 填满 ${params.aspect.targetPreset} 画框，人物与文字纵向/横向严重变形。`,
      recommendation: '切换为 Smart Crop 或 Cover 并调整焦点偏移，或使用 Contain 保留原始构图。',
      nature: 'Visual Simulation',
    });
  } else if (
    (params.aspect.fitMode === 'cover' || params.aspect.fitMode === 'smart-crop') &&
    geom.croppedAreaPct >= 35
  ) {
    const focalDelta = Math.abs(params.aspect.cropX - params.media.subjectFocalX);
    if (focalDelta > 10 && params.aspect.fitMode === 'cover') {
      findings.push({
        id: 'aspect-subject-crop',
        severity: 'Warning',
        category: 'Aspect Ratio',
        title: `居中裁切损失 ${geom.croppedAreaPct}% 画面且主体偏离中心`,
        cause: `当前素材核心主体位于 X=${params.media.subjectFocalX}% 处，居中 Cover (X=50%) 可能导致人物或关键信息被切出画外。`,
        recommendation: `启用 Smart Crop 并将水平焦点调整至 X=${params.media.subjectFocalX}% 附近。`,
        nature: 'Visual Simulation',
      });
    } else {
      findings.push({
        id: 'aspect-crop-loss',
        severity: 'Info',
        category: 'Aspect Ratio',
        title: `画幅转换已裁切 ${geom.croppedAreaPct}% 边缘区域`,
        cause: `由 ${params.media.sourceAspectLabel} 转换至 ${params.aspect.targetPreset} 属于跨比例重构图。`,
        recommendation: '检查左右边缘品牌元素与双人对话场景是否仍在安全边界内。',
        nature: 'Visual Simulation',
      });
    }
  } else if (params.aspect.fitMode === 'contain' && geom.letterboxPct >= 30) {
    findings.push({
      id: 'aspect-letterbox-waste',
      severity: 'Warning',
      category: 'Aspect Ratio',
      title: `画面存在 ${geom.letterboxPct}% 黑边留白，有效屏占比过低`,
      cause: `将 ${params.media.sourceAspectLabel} 原始画面直接放入 ${placement.name} (${placement.displayRatio}) 容器未做重构图，主体缩小且上下/左右产生大面积黑边。`,
      recommendation: `切换至「适配」方案，使用 Smart Crop 按主体焦点重构图为 ${placement.displayRatio} 满屏展示。`,
      nature: 'Visual Simulation',
    });
  }

  // 2. Platform Display Ratio mismatch
  if (params.aspect.targetPreset !== placement.displayRatio && params.aspect.targetPreset !== 'custom') {
    findings.push({
      id: 'platform-ratio-mismatch',
      severity: placement.verificationLevels.displayRatio === 'Official Requirement' ? 'Error' : 'Warning',
      category: 'Codec & Spec',
      title: `目标画幅 ${params.aspect.targetPreset} 与 ${placement.name} 推荐比例 (${placement.displayRatio}) 不符`,
      cause: `${placement.name} 的标准展示画幅为 ${placement.displayRatio}（${placement.recommendedResolution}），非匹配画幅将触发平台额外黑边或自动裁切。`,
      recommendation: `将目标画幅切换为 ${placement.displayRatio} 以匹配该 Placement 规范。`,
      nature: 'Specification Validation',
    });
  }

  // 3. Burned-in subtitle distortion/cropping warning
  const enabledTracks = params.tracks.filter((t) => t.enabled);
  if (params.subtitleMode === 'burned-in' && enabledTracks.length > 0 && geom.croppedAreaPct > 20) {
    findings.push({
      id: 'burned-in-crop',
      severity: 'Error',
      category: 'Subtitle',
      title: '烧录字幕（Burned-in）随画面裁切被截断或缩放变形',
      cause: '硬字幕已直接编码进源视频帧，转换至竖屏/方形画幅时无法独立换行或重排。',
      recommendation: '将字幕改为 Soft Subtitle（WebVTT / SRT），使字幕独立于视频帧自适应渲染。',
      nature: 'Visual Simulation',
    });
  }

  // 4. UI Overlay Collision Detection
  if (params.overlay.visible) {
    const safeBottomMax = 100 - placement.safeArea.bottomPct;
    const safeTopMin = placement.safeArea.topPct;
    const collidingTracks = enabledTracks.filter(
      (t) => t.positionY > safeBottomMax || t.positionY < safeTopMin
    );
    if (collidingTracks.length > 0) {
      findings.push({
        id: 'ui-subtitle-collision',
        severity: 'Error',
        category: 'UI Collision',
        title: `${collidingTracks.map((t) => t.label).join('、')} 与 ${placement.name} 平台 UI 发生遮挡碰撞`,
        cause: `字幕位置 Y=${collidingTracks[0].positionY}% 落入平台底部/顶部交互遮挡区（安全下限 ≤ ${safeBottomMax}%）。`,
        recommendation: `开启 Soft Subtitle 并将字幕垂直位置抬升至 ${Math.max(52, safeBottomMax - 8)}% 以内。`,
        nature: 'Visual Simulation',
      });
    }

    if (params.media.logoBox) {
      const lb = params.media.logoBox;
      const rightBoundary = 100 - placement.safeArea.rightPct;
      if (lb.xPct + lb.wPct > rightBoundary || lb.yPct + lb.hPct > safeBottomMax) {
        findings.push({
          id: 'ui-logo-collision',
          severity: 'Warning',
          category: 'UI Collision',
          title: `源画面内嵌角标/图形区可能与 ${placement.name} 界面控件重叠`,
          cause: `源画面坐标 (${lb.xPct}%, ${lb.yPct}%) 位于平台右侧/底部交互控件或聊天区边缘。`,
          recommendation: '在多平台交付版中输出无角标 Clean Master，再按平台安全区重新叠加元素。',
          nature: 'Visual Simulation',
        });
      }
    }
  }

  // 5. Multi-track vertical overlap check
  if (enabledTracks.length >= 2) {
    for (let i = 0; i < enabledTracks.length; i++) {
      for (let j = i + 1; j < enabledTracks.length; j++) {
        if (Math.abs(enabledTracks[i].positionY - enabledTracks[j].positionY) < 8) {
          findings.push({
            id: 'subtitle-track-overlap',
            severity: 'Error',
            category: 'Subtitle',
            title: `多语字幕轨道重叠（${enabledTracks[i].label} 与 ${enabledTracks[j].label}）`,
            cause: `两条同时显示的字幕轨道 Y 坐标间距不足 8%（${enabledTracks[i].positionY}% vs ${enabledTracks[j].positionY}%）。`,
            recommendation: '调整两条轨道的垂直位置间距至少保持 10% 以上。',
            nature: 'Visual Simulation',
          });
        }
      }
    }
  }

  // 6. RTL / BiDi & Font issues
  const hasRtlTrack = enabledTracks.some(
    (t) => SUPPORTED_LANGUAGES.find((l) => l.code === t.language)?.isRtl
  );
  if (hasRtlTrack && params.simulateBrokenCssRtl) {
    findings.push({
      id: 'rtl-css-broken',
      severity: 'Error',
      category: 'Subtitle',
      title: 'RTL 双向文本（BiDi）标点与数字顺序错乱',
      cause: '仅使用简单 CSS direction: rtl 而未执行完整 Unicode BiDi 隔离，导致感叹号、括号与 "AX-1 / 4K" 数字串反转。',
      recommendation: '关闭“模拟仅 CSS RTL 错误”，启用完整 Unicode Bidirectional 算法与 LRI/PDI 隔离。',
      nature: 'Visual Simulation',
    });
  }

  if (params.fontSimulation !== 'none') {
    findings.push({
      id: 'font-fallback-issue',
      severity: 'Error',
      category: 'Subtitle',
      title: '目标语言字形缺失或排版溢出（Font Fallback Failure）',
      cause: '当前播放器渲染环境缺少对应字符集字体（产生 □ 豆腐块或长词越界）。',
      recommendation: '在 WebVTT/IMSC 渲染层打包 Noto Sans 多语种字体子集并控制换行宽度。',
      nature: 'Visual Simulation',
    });
  }

  // 7. Subtitle format & timing offset
  if (
    placement.subtitleFormatSupport.length > 0 &&
    !placement.subtitleFormatSupport.includes(params.subtitleFormat)
  ) {
    findings.push({
      id: 'subtitle-format-unsupported',
      severity: 'Warning',
      category: 'Codec & Spec',
      title: `${placement.name} 原生上传不支持 ${params.subtitleFormat} 格式`,
      cause: `当前 Placement 官方字幕支持为：${placement.subtitleFormatSupport.join(' / ')}。`,
      recommendation: `交付前转换字幕格式为 ${placement.subtitleFormatSupport[0]}，或使用独立字幕渲染层。`,
      nature: 'Specification Validation',
    });
  }

  if (Math.abs(params.subtitleTimingOffsetMs) >= 500) {
    findings.push({
      id: 'subtitle-desync',
      severity: 'Warning',
      category: 'Subtitle',
      title: `字幕时间轴偏移 ${params.subtitleTimingOffsetMs > 0 ? '+' : ''}${params.subtitleTimingOffsetMs}ms`,
      cause: '字幕时间戳与视频关键帧或剪辑版本存在时间差，影响观看理解。',
      recommendation: '重新对齐时间轴偏移至 ±150ms 以内。',
      nature: 'Visual Simulation',
    });
  }

  // 8. Audio Localization Checks
  if (params.audio.simulateMissingTrack) {
    findings.push({
      id: 'audio-missing',
      severity: 'Error',
      category: 'Audio',
      title: `目标音轨 (${params.audio.activeTrack}) 缺失`,
      cause: '媒体清单中未找到所选配音轨或音轨加载失败。',
      recommendation: '配置默认回退音轨（Fallback to Original）并补充对应语言配音文件。',
      nature: 'Visual Simulation',
    });
  }

  if (Math.abs(params.audio.syncOffsetMs) >= 250) {
    findings.push({
      id: 'audio-av-desync',
      severity: 'Warning',
      category: 'Audio',
      title: `音视频同步偏移 ${params.audio.syncOffsetMs > 0 ? '+' : ''}${params.audio.syncOffsetMs}ms`,
      cause: '音频 PTS 与视频 PTS 存在明显口型错位（超过 ±200ms 人耳敏感阈值）。',
      recommendation: '校验音频编码器 Encoder Delay（AAC priming samples）并对齐音轨时间戳。',
      nature: 'Visual Simulation',
    });
  }

  // 9. Streaming & HDR Simulation checks
  if (params.streaming.colorStandard !== 'SDR (BT.709)' && !params.streaming.toneMappingEnabled) {
    findings.push({
      id: 'hdr-tone-mapping',
      severity: 'Warning',
      category: 'Codec & Spec',
      title: 'HDR 内容在 SDR 终端未启用 Tone Mapping',
      cause: '直接将 BT.2020 PQ/HLG 信号送入 8-bit SDR 显示链路会导致高光裁切与色彩发灰（概念效果模拟）。',
      recommendation: '针对 SDR 分发分支生成 BT.709 Tone-Mapped 代理流。',
      nature: 'Visual Simulation',
    });
  }

  if (params.streaming.networkCondition === 'cdn-failure' || params.streaming.networkCondition === 'missing-segment') {
    findings.push({
      id: 'network-segment-error',
      severity: 'Error',
      category: 'Delivery',
      title:
        params.streaming.networkCondition === 'cdn-failure'
          ? '模拟 CDN 边缘节点故障（HTTP 503）'
          : '模拟 HLS/DASH 媒体分片丢失（404 Fragment）',
      cause: '主播放节点无响应或切片索引损坏。',
      recommendation: '配置多 CDN 容灾切换与自适应码率降级重试策略。',
      nature: 'Visual Simulation',
    });
  }

  // 10. Video & Audio Encoding Complexity checks
  const fps = params.media.frameRate ?? 30;
  const resPixels =
    params.streaming.resolution === '2160p'
      ? 3840 * 2160
      : params.streaming.resolution === '1080p'
      ? 1920 * 1080
      : params.streaming.resolution === '720p'
      ? 1280 * 720
      : params.streaming.resolution === '480p'
      ? 854 * 480
      : 640 * 360;
  const codecEff =
    params.streaming.codec === 'AV1'
      ? 1.75
      : params.streaming.codec === 'H.265 / HEVC'
      ? 1.45
      : params.streaming.codec === 'VP9'
      ? 1.35
      : 1.0;
  const effectiveBpp = ((params.streaming.videoBitrateKbps * 1000) / (resPixels * fps)) * codecEff;

  if (effectiveBpp < 0.036) {
    findings.push({
      id: 'stream-bpp-starvation',
      severity: 'Warning',
      category: 'Codec & Spec',
      title: `${params.streaming.resolution} 在 ${params.streaming.videoBitrateKbps} kbps (${params.streaming.codec}) 下码率过低`,
      cause: `有效每像素比特数仅 ${effectiveBpp.toFixed(3)} BPP，高分辨率画面在运动场景会产生严重块效应与细节糊化。`,
      recommendation: `提高视频码率、降级分辨率至匹配带宽，或切换至 AV1 / H.265 高压缩复杂度编码。`,
      nature: 'Visual Simulation',
    });
  }

  if (params.streaming.gopDurationSec >= 6) {
    findings.push({
      id: 'stream-gop-too-long',
      severity: 'Warning',
      category: 'Codec & Spec',
      title: `GOP 关键帧间隔过长（${params.streaming.gopDurationSec} 秒 / ${Math.round(params.streaming.gopDurationSec * fps)} 帧）`,
      cause: 'IDR 关键帧间距过大导致进度拖拽寻址慢、ABR 清晰度切换延迟，且丢包后花屏恢复时间显著拉长。',
      recommendation: '流媒体交付建议将 GOP 固定为 2 秒闭环结构（Closed GOP），以对齐 HLS/DASH 分片边界。',
      nature: 'Specification Validation',
    });
  }

  const audioChCount =
    params.streaming.audioChannels === '7.1 Surround'
      ? 8
      : params.streaming.audioChannels === '5.1 Surround'
      ? 6
      : params.streaming.audioChannels === '2.0 Stereo'
      ? 2
      : 1;
  const kbpsPerCh = params.streaming.audioBitrateKbps / audioChCount;
  if (params.streaming.audioCodec !== 'FLAC' && kbpsPerCh < 28) {
    findings.push({
      id: 'stream-audio-starved',
      severity: 'Warning',
      category: 'Audio',
      title: `${params.streaming.audioChannels} 音频单声道码率不足（${kbpsPerCh.toFixed(1)} kbps/声道）`,
      cause: `总音频码率 ${params.streaming.audioBitrateKbps} kbps 分配给 ${audioChCount} 个声道后信息量过窄，高频细节与环绕声像定位严重受损。`,
      recommendation: audioChCount >= 6
        ? '5.1 / 7.1 多声道建议采用 E-AC-3 (≥384 kbps) 或 AAC 5.1 (≥320 kbps)。'
        : '立体声建议保持 AAC-LC ≥128 kbps 或 Opus ≥96 kbps。',
      nature: 'Specification Validation',
    });
  }

  const totalMbps = (params.streaming.videoBitrateKbps + params.streaming.audioBitrateKbps) / 1000;
  if (
    params.streaming.abrMode === 'manual' &&
    params.streaming.simulatedBandwidthMbps > 0 &&
    totalMbps > params.streaming.simulatedBandwidthMbps * 0.9
  ) {
    findings.push({
      id: 'stream-bandwidth-overrun',
      severity: 'Error',
      category: 'Delivery',
      title: `音视频总码率 (${totalMbps.toFixed(2)} Mbps) 超出当前带宽 (${params.streaming.simulatedBandwidthMbps.toFixed(1)} Mbps)`,
      cause: '手动锁定高清晰度/高码率且未启用 ABR 自适应降级，缓冲将迅速耗尽并触发连续卡顿。',
      recommendation: '开启自适应码率 (ABR) 或降低当前视频/音频目标码率。',
      nature: 'Visual Simulation',
    });
  }

  return findings;
}

export function auditDeliveryMatrixRow(row: DeliveryMatrixRow): {
  status: 'Passed' | 'Error' | 'Warning' | 'Unknown';
  issues: AuditFinding[];
} {
  const placement = getPlacementProfile(row.platformId, row.placementId);
  const issues: AuditFinding[] = [];

  if (row.aspectRatio !== placement.displayRatio) {
    issues.push({
      id: `${row.id}-ratio`,
      severity:
        placement.verificationLevels.displayRatio === 'Official Requirement' ? 'Error' : 'Warning',
      category: 'Aspect Ratio',
      title: `画幅 ${row.aspectRatio} 与 ${placement.name} 规范 (${placement.displayRatio}) 不一致`,
      cause: '交付画幅未按目标 Placement 重构图。',
      recommendation: `改为 ${placement.displayRatio}`,
      nature: 'Specification Validation',
    });
  }

  const captionFormat: SubtitleFormat | null =
    row.captionStrategy === 'Soft WebVTT'
      ? 'WebVTT'
      : row.captionStrategy === 'Soft SRT'
      ? 'SRT'
      : row.captionStrategy === 'TTML / IMSC'
      ? 'TTML'
      : null;

  if (captionFormat && placement.subtitleFormatSupport.length > 0 && !placement.subtitleFormatSupport.includes(captionFormat)) {
    issues.push({
      id: `${row.id}-sub`,
      severity: 'Error',
      category: 'Subtitle',
      title: `字幕策略 ${row.captionStrategy} 不受 ${placement.name} 支持`,
      cause: `该平台支持：${placement.subtitleFormatSupport.join(' / ')}。`,
      recommendation: `切换为 ${placement.subtitleFormatSupport[0]}`,
      nature: 'Specification Validation',
    });
  }

  if (
    row.videoCodec === 'H.265 / HEVC' &&
    !placement.videoCodec.includes('H.265') &&
    !placement.videoCodec.includes('HEVC')
  ) {
    issues.push({
      id: `${row.id}-codec`,
      severity: 'Warning',
      category: 'Codec & Spec',
      title: `编码 ${row.videoCodec} 存在平台转码/兼容风险`,
      cause: `${placement.name} 官方推荐 ${placement.videoCodec}。`,
      recommendation: '输出 H.264 / AVC 兼容母版。',
      nature: 'Specification Validation',
    });
  }

  if (row.audioLanguage !== 'original' && placement.multiAudioSupport === 'Not Supported' && row.audioLanguage !== row.language) {
    issues.push({
      id: `${row.id}-audio`,
      severity: 'Warning',
      category: 'Audio',
      title: '语言与配音轨不一致且平台不支持多音轨切换',
      cause: `${placement.name} 不支持多语言音轨切换，需为该市场单独混音输出。`,
      recommendation: `为 ${row.market} 单独渲染 ${row.language} 音轨版本。`,
      nature: 'Specification Validation',
    });
  }

  const hasUnknownRules =
    placement.verificationLevels.uploadLimit === 'Unknown / Not Verified' ||
    placement.verificationLevels.multiAudio === 'Unknown / Not Verified';

  if (hasUnknownRules && issues.length === 0) {
    issues.push({
      id: `${row.id}-unknown`,
      severity: 'Unknown',
      category: 'Delivery',
      title: '部分平台上传限制或音轨规格尚未官方核验',
      cause: 'Profile 中存在 Unknown / Not Verified 字段，系统禁止将其误标为完全通过。',
      recommendation: '在发布前对照最新官方开发者文档进行人工复核。',
      nature: 'Specification Validation',
    });
  }

  const hasError = issues.some((i) => i.severity === 'Error');
  const hasWarning = issues.some((i) => i.severity === 'Warning');
  const hasUnknown = issues.some((i) => i.severity === 'Unknown');

  const status = hasError
    ? 'Error'
    : hasWarning
    ? 'Warning'
    : hasUnknown
    ? 'Unknown'
    : 'Passed';

  return { status, issues };
}

export interface BrowserCapabilityResult {
  codec: string;
  mime: string;
  canPlay: string;
  mseSupported: boolean;
}

export function probeRealBrowserCapabilities(): {
  hdrDisplaySupported: boolean;
  codecs: BrowserCapabilityResult[];
} {
  const video = typeof document !== 'undefined' ? document.createElement('video') : null;
  const mse = typeof window !== 'undefined' && 'MediaSource' in window ? window.MediaSource : null;
  const hdrDisplaySupported =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(dynamic-range: high)').matches
      : false;

  const tests = [
    { codec: 'H.264 / AVC', mime: 'video/mp4; codecs="avc1.42E01E, mp4a.40.2"' },
    { codec: 'H.265 / HEVC', mime: 'video/mp4; codecs="hvc1.1.6.L93.B0"' },
    { codec: 'VP9', mime: 'video/webm; codecs="vp9, opus"' },
    { codec: 'AV1', mime: 'video/mp4; codecs="av01.0.04M.08"' },
  ];

  const codecs = tests.map((t) => ({
    codec: t.codec,
    mime: t.mime,
    canPlay: video ? video.canPlayType(t.mime) || 'no' : 'unknown',
    mseSupported: mse ? mse.isTypeSupported(t.mime) : false,
  }));

  return { hdrDisplaySupported, codecs };
}
