import React from 'react';
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Radio,
  Repeat2,
  Send,
  Share2,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getPlacementProfile } from '../data/platforms';
import { OverlayConfig, PlatformId } from '../types/lab';

interface PlatformOverlayProps {
  platformId: PlatformId;
  placementId: string;
  overlay: OverlayConfig;
  muted: boolean;
  compact?: boolean;
}

export const PlatformOverlay: React.FC<PlatformOverlayProps> = ({
  platformId,
  placementId,
  overlay,
  muted,
  compact = false,
}) => {
  if (!overlay.visible) return null;

  const placement = getPlacementProfile(platformId, placementId);
  const { safeArea } = placement;

  const renderSafeZoneHighlight = () => {
    if (!overlay.showPlatformSafeZone) return null;
    return (
      <div className="pointer-events-none absolute inset-0 z-10">
        {/* Top Danger Zone */}
        <div
          className="absolute top-0 left-0 right-0 bg-red-500/15 border-b border-dashed border-red-400/70"
          style={{ height: `${safeArea.topPct}%` }}
        >
          {!compact && (
            <span className="absolute right-2 bottom-1 text-[9px] font-mono-tabular text-red-200/90">
              顶部遮挡 {safeArea.topPct}%
            </span>
          )}
        </div>
        {/* Bottom Danger Zone */}
        <div
          className="absolute bottom-0 left-0 right-0 bg-red-500/15 border-t border-dashed border-red-400/70"
          style={{ height: `${safeArea.bottomPct}%` }}
        >
          {!compact && (
            <span className="absolute left-2 top-1 text-[9px] font-mono-tabular text-red-200/90">
              底部遮挡 {safeArea.bottomPct}%
            </span>
          )}
        </div>
        {/* Right Danger Zone */}
        {safeArea.rightPct > 8 && (
          <div
            className="absolute top-0 bottom-0 right-0 bg-amber-500/10 border-l border-dashed border-amber-400/60"
            style={{ width: `${safeArea.rightPct}%` }}
          />
        )}
      </div>
    );
  };

  const renderVerticalSocialChrome = (brand: 'TikTok' | 'Instagram' | 'Facebook' | 'YouTube Shorts' | 'X') => (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between text-white"
      style={{ opacity: overlay.opacity, fontSize: compact ? '10px' : '12px' }}
    >
      {/* Top chrome */}
      <div className="flex items-center justify-between px-3 pt-2.5 bg-gradient-to-b from-black/70 via-black/25 to-transparent pb-5">
        <span className="font-semibold tracking-tight text-white/95">{brand}</span>
        <div className="flex items-center gap-2 text-white/85">
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <MoreHorizontal className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Bottom & Right chrome */}
      <div className="relative flex items-end justify-between px-3 pb-3 pt-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent">
        <div className="max-w-[78%] space-y-1">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full bg-teal-500/80 border border-white/50 flex items-center justify-center text-[9px] font-bold">
              SM
            </div>
            <span className="font-semibold truncate">{overlay.accountHandle}</span>
            {placement.accountType === 'Ad / Sponsored' && (
              <span className="px-1 py-0.2 bg-white/20 text-[9px] rounded">赞助广告</span>
            )}
          </div>
          <p className="text-[11px] leading-snug text-white/90 line-clamp-2">
            {overlay.captionText}
          </p>
          {placement.accountType === 'Ad / Sponsored' && (
            <div className="mt-1 inline-flex items-center justify-center bg-teal-500 text-slate-950 font-semibold text-[10px] px-3 py-1 rounded w-full">
              了解更多 →
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-2.5 text-white/95">
          <div className="flex flex-col items-center">
            <Heart className="w-4 h-4" />
            <span className="text-[9px] font-mono-tabular">24.8K</span>
          </div>
          <div className="flex flex-col items-center">
            <MessageCircle className="w-4 h-4" />
            <span className="text-[9px] font-mono-tabular">642</span>
          </div>
          <div className="flex flex-col items-center">
            <Bookmark className="w-4 h-4" />
            <span className="text-[9px] font-mono-tabular">1.9K</span>
          </div>
          <div className="flex flex-col items-center">
            <Share2 className="w-4 h-4" />
          </div>
        </div>
      </div>
    </div>
  );

  const renderStoriesChrome = (brand: string) => (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between text-white"
      style={{ opacity: overlay.opacity }}
    >
      <div className="px-3 pt-2 pb-6 bg-gradient-to-b from-black/75 to-transparent space-y-2">
        <div className="flex gap-1">
          <div className="h-0.5 flex-1 bg-white rounded" />
          <div className="h-0.5 flex-1 bg-white/35 rounded" />
          <div className="h-0.5 flex-1 bg-white/35 rounded" />
        </div>
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full bg-teal-500 border border-white/60" />
            <span className="font-semibold">{overlay.accountHandle}</span>
            <span className="text-white/65 text-[10px]">{brand} 快拍</span>
          </div>
          <MoreHorizontal className="w-4 h-4" />
        </div>
      </div>
      <div className="px-3 pb-3 pt-6 bg-gradient-to-t from-black/80 to-transparent flex items-center gap-2">
        <div className="flex-1 h-7 rounded-full border border-white/40 px-3 flex items-center text-[11px] text-white/75">
          发送回复消息...
        </div>
        <Heart className="w-4 h-4" />
        <Send className="w-4 h-4" />
      </div>
    </div>
  );

  const renderFeedChrome = (brand: 'Instagram 信息流' | 'Facebook 信息流' | 'LinkedIn 信息流' | 'X 时间线') => (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between text-white"
      style={{ opacity: overlay.opacity }}
    >
      <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-b from-black/65 to-transparent text-[11px]">
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-slate-900/90 border border-white/25 flex items-center justify-center text-[9px] font-bold">
            {brand[0]}
          </div>
          <span className="font-medium text-white/95">{brand}</span>
        </div>
        {placement.accountType === 'Ad / Sponsored' && (
          <span className="text-[10px] text-white/80">赞助推广</span>
        )}
      </div>

      <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-[10px]">
        <div className="flex items-center gap-3 text-white/90">
          <span className="inline-flex items-center gap-1">
            <ThumbsUp className="w-3.5 h-3.5" /> 点赞
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="w-3.5 h-3.5" /> 评论
          </span>
          {brand === 'X 时间线' && (
            <span className="inline-flex items-center gap-1">
              <Repeat2 className="w-3.5 h-3.5" /> 转发
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono-tabular">
          <span className="bg-black/65 px-1.5 py-0.5 rounded">0:30</span>
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </div>
      </div>
    </div>
  );

  const renderTwitchChrome = () => (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex text-white"
      style={{ opacity: overlay.opacity }}
    >
      <div className="flex-1 flex flex-col justify-between p-2.5">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 bg-red-600 px-2 py-0.5 rounded text-[10px] font-semibold">
            <Radio className="w-3 h-3" />
            {placementId === 'twitch-vod' ? '回放 VOD' : '直播 LIVE'}
          </div>
          <span className="text-[10px] font-mono-tabular bg-black/70 px-1.5 py-0.5 rounded">
            1.42 万人观看
          </span>
        </div>
        <div className="flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent pt-5 pb-0.5 px-1 text-[10px]">
          <span>Twitch · 低延迟播放器</span>
          <span className="font-mono-tabular">1080p60 原画</span>
        </div>
      </div>
      {!compact && (
        <div className="w-[21%] bg-slate-950/88 border-l border-slate-700/80 p-2 flex flex-col justify-between text-[10px]">
          <div className="font-semibold text-slate-200 border-b border-slate-800 pb-1">
            直播聊天室
          </div>
          <div className="space-y-1.5 text-slate-300 my-auto">
            <p><span className="text-teal-400 font-medium">alex_k:</span> 4K 画质非常清晰</p>
            <p><span className="text-amber-400 font-medium">hana_jp:</span> 字幕が少し遅れてる?</p>
            <p><span className="text-sky-400 font-medium">omar_ae:</span> 音画已对齐!</p>
          </div>
          <div className="border border-slate-700 rounded px-1.5 py-1 text-slate-500">
            发送弹幕消息
          </div>
        </div>
      )}
    </div>
  );

  const renderYouTubeStandardChrome = () => (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between text-white"
      style={{ opacity: overlay.opacity }}
    >
      <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-b from-black/65 to-transparent text-[11px]">
        <span className="font-medium">YouTube · {placement.name}</span>
        <span className="text-[10px] bg-black/60 px-1.5 py-0.5 rounded font-mono-tabular">
          多音轨 · 字幕
        </span>
      </div>
      <div className="px-3 pb-2 pt-6 bg-gradient-to-t from-black/85 to-transparent space-y-1.5">
        <div className="h-1 w-full bg-white/25 rounded overflow-hidden">
          <div className="h-full w-[42%] bg-red-600" />
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono-tabular text-white/90">
          <span>▶ 0:12 / 0:30</span>
          <span>字幕 · 高清 · 设置</span>
        </div>
      </div>
    </div>
  );

  const renderChrome = () => {
    if (platformId === 'tiktok') {
      return renderVerticalSocialChrome('TikTok');
    }
    if (platformId === 'instagram') {
      if (placementId === 'ig-stories') return renderStoriesChrome('Instagram');
      if (placementId === 'ig-feed' || placementId === 'ig-profile-grid') {
        return renderFeedChrome('Instagram 信息流');
      }
      return renderVerticalSocialChrome('Instagram');
    }
    if (platformId === 'facebook') {
      if (placementId === 'fb-stories') return renderStoriesChrome('Facebook');
      if (placementId === 'fb-reels') return renderVerticalSocialChrome('Facebook');
      return renderFeedChrome('Facebook 信息流');
    }
    if (platformId === 'linkedin') {
      return renderFeedChrome('LinkedIn 信息流');
    }
    if (platformId === 'x') {
      if (placementId === 'x-post-vertical') return renderVerticalSocialChrome('X');
      return renderFeedChrome('X 时间线');
    }
    if (platformId === 'twitch') {
      return renderTwitchChrome();
    }
    if (platformId === 'youtube') {
      if (placementId === 'yt-shorts') return renderVerticalSocialChrome('YouTube Shorts');
      return renderYouTubeStandardChrome();
    }
    return null;
  };

  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{ transform: `scale(${overlay.scale})`, transformOrigin: 'center' }}
    >
      {renderSafeZoneHighlight()}
      {renderChrome()}
    </div>
  );
};
