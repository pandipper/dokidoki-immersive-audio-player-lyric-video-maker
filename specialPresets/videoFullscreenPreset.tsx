import React from 'react';
import { Video } from '../components/Icons';
import { translate, loadLang } from '../locales';
import {
  type SpecialPresetDefinition,
  type SpecialPresetRenderContext,
  type SpecialPresetSettingsProps,
} from './types';

/** 模块级翻译：面板文案统一走这里。 */
const t = (s: string) => translate(s, loadLang());

/**
 * 【视频全屏】预设的导出画面：整张画布只画主媒体。
 *
 * - 视频文件：画 mainVideo（contain，留黑边）。
 * - 纯音频：画封面图（contain，留黑边）；没有封面就保持黑底。
 * - 不画字幕框 —— 字幕框是播放时的导航 UI，按需求不进入导出。
 *
 * 实时预览不走 canvas（见 App.tsx），这里只负责导出。
 */
function renderVideoFullscreenFrame(rc: SpecialPresetRenderContext) {
  const { ctx, width, height, mainVideo, coverImg } = rc;

  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const videoReady = !!mainVideo && mainVideo.videoWidth > 0 && mainVideo.videoHeight > 0;
  const source: CanvasImageSource | null = videoReady ? mainVideo! : coverImg;
  const sourceW = videoReady ? mainVideo!.videoWidth : rc.coverImgWidth;
  const sourceH = videoReady ? mainVideo!.videoHeight : rc.coverImgHeight;

  if (source && sourceW > 0 && sourceH > 0) {
    const scale = Math.min(width / sourceW, height / sourceH);
    const drawW = sourceW * scale;
    const drawH = sourceH * scale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
  }

  ctx.restore();
}

const VideoFullscreenSettingsPanel: React.FC<SpecialPresetSettingsProps> = ({ hasVideoTrack }) => (
  <div className="space-y-4 rounded-xl border border-white/10 bg-zinc-800/30 p-3 animate-in fade-in slide-in-from-top-2 duration-200">
    <div className="flex items-center gap-2">
      <Video size={14} className="text-amber-400 shrink-0" />
      <div>
        <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
          {t('Video Fullscreen Settings')}
        </h4>
        <p className="text-[10px] text-zinc-500">
          {t('Video fills the whole screen; the floating window becomes a subtitle box.')}
        </p>
      </div>
    </div>

    <p className="text-[11px] leading-relaxed text-zinc-400">
      {t('The subtitle box shows when lyrics are loaded. Drag its edges to resize; the default is 9:16 and the layout is remembered automatically.')}
    </p>

    <p className="text-[11px] leading-relaxed text-zinc-400">
      {t('Export renders the fullscreen video only, without the subtitle box.')}
    </p>

    {hasVideoTrack === false && (
      <p className="text-[11px] leading-relaxed text-amber-300/80">
        {t('No video track loaded: the cover image is shown instead.')}
      </p>
    )}
  </div>
);

export const videoFullscreenPreset: SpecialPresetDefinition = {
  id: 'special_video_fullscreen',
  label: t('Video Fullscreen ✨'),
  shortLabel: 'Video Fullscreen',
  description: 'Fullscreen video with a floating subtitle box for navigation.',
  renderFrame: renderVideoFullscreenFrame,
  SettingsPanel: VideoFullscreenSettingsPanel,
  sanitizeConfig: () => ({ videoFullscreen: {} }),
};
