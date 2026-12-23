import type React from 'react';
import type { AudioMetadata, LyricLine, RenderConfig } from '../types';

/**
 * Union of all registered Special Visual Preset IDs.
 * When adding a new special visual preset in `specialPresets/`, add its ID here
 * and register its `SpecialPresetDefinition` in `specialPresets/index.ts`.
 */
export type SpecialPresetId =
  | 'special_classic_card'
  | 'special_full_lyrics'
  | 'special_bubble_game'
  | 'special_video_fullscreen';

export type SpecialThemeId = 'amber' | 'midnight' | 'mono' | 'sunset' | 'neon' | 'custom';

export type SpecialFontPreset = 'space' | 'inter' | 'mono' | 'serif' | 'app';

export type SpecialBackdropMode = 'theme' | 'app_background';

export interface SpecialCommonConfig {
  themeId: SpecialThemeId;
  customAccent: string;
  customBg: string;
  bgBlur: number; // 0..100
  backdropMode: SpecialBackdropMode;
  fontPreset: SpecialFontPreset;
  videoCover: boolean;
}

export interface ClassicCardSpecialConfig {
  coverStyle: 'card' | 'full';
  showLyrics: boolean;
  wordHighlight: boolean;
  showInfoLine: boolean;
  showTimeLabel: boolean;
}

export interface FullLyricsSpecialConfig {
  edgeBlur: boolean;
  wordHighlight: boolean;
  songPartLabels: boolean;
  showTopHud: boolean;
  showBottomWaveform: boolean;
}

export interface BubbleGameCustomIcon {
  name: string;
  dataUrl: string;
}

export interface BubbleGameSpecialConfig {
  unit: 'word' | 'line';
  direction: 'rtl' | 'ltr' | 'ttb' | 'btt';
  iconSource: 'emoji' | 'image';
  emojis: string;
  customIcons: BubbleGameCustomIcon[];
  showHud: boolean;
}

export interface SpecialPresetsConfig {
  common: SpecialCommonConfig;
  classicCard: ClassicCardSpecialConfig;
  fullLyrics: FullLyricsSpecialConfig;
  bubbleGame: BubbleGameSpecialConfig;
  videoFullscreen: VideoFullscreenSpecialConfig;
  [customPresetKey: string]: unknown;
}

/**
 * 【视频全屏】预设的专属配置。
 *
 * 目前这个预设没有额外的渲染参数：视频始终 contain 铺满、字幕框的
 * 位置和尺寸由 FloatingSubtitleBox 自己存 localStorage（和普通视频小窗分开）。
 * 保留这个空对象是为了让 specialPresets 的导出/导入与 sanitize 流程保持完整。
 */
export interface VideoFullscreenSpecialConfig {}

export const DEFAULT_VIDEO_FULLSCREEN_CONFIG: VideoFullscreenSpecialConfig = {};

export const DEFAULT_BUBBLE_GAME_EMOJIS = '🐱 🐰 🐻 🐼 🦊 🐸 🍓 🍭 ⭐ 🌈 🎵 🦄';

export const DEFAULT_SPECIAL_COMMON_CONFIG: SpecialCommonConfig = {
  themeId: 'amber',
  customAccent: '#E8A33D',
  customBg: '#14121A',
  bgBlur: 50,
  backdropMode: 'theme',
  fontPreset: 'space',
  videoCover: true,
};

export const DEFAULT_CLASSIC_CARD_CONFIG: ClassicCardSpecialConfig = {
  coverStyle: 'card',
  showLyrics: true,
  wordHighlight: true,
  showInfoLine: true,
  showTimeLabel: true,
};

export const DEFAULT_FULL_LYRICS_CONFIG: FullLyricsSpecialConfig = {
  edgeBlur: true,
  wordHighlight: true,
  songPartLabels: true,
  showTopHud: true,
  showBottomWaveform: true,
};

export const DEFAULT_BUBBLE_GAME_CONFIG: BubbleGameSpecialConfig = {
  unit: 'word',
  direction: 'rtl',
  iconSource: 'emoji',
  emojis: DEFAULT_BUBBLE_GAME_EMOJIS,
  customIcons: [],
  showHud: true,
};

export function createDefaultSpecialPresetsConfig(): SpecialPresetsConfig {
  return {
    common: { ...DEFAULT_SPECIAL_COMMON_CONFIG },
    classicCard: { ...DEFAULT_CLASSIC_CARD_CONFIG },
    fullLyrics: { ...DEFAULT_FULL_LYRICS_CONFIG },
    bubbleGame: { ...DEFAULT_BUBBLE_GAME_CONFIG, customIcons: [] },
    videoFullscreen: { ...DEFAULT_VIDEO_FULLSCREEN_CONFIG },
  };
}

export interface SpecialAudioRenderData {
  staticPeaks?: Float32Array | null;
  liveBars?: Float32Array | null;
  audioInfoLine?: string;
}

export interface SpecialPresetRenderContext {
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  duration: number;
  lyrics: LyricLine[];
  metadata: AudioMetadata;
  renderConfig: RenderConfig;
  customFontName: string | null;
  coverImg: CanvasImageSource | null;
  coverImgWidth: number;
  coverImgHeight: number;
  coverCacheKey: string;
  coverVideo: HTMLVideoElement | null;
  /**
   * 主媒体本身（当前正在播放的 <video>）。
   * 只有【视频全屏】预设会用它：预览走 DOM 视频层，导出时用它铺满画布。
   * 其他预设仍然使用 coverVideo（封面/背景视频）。
   */
  mainVideo?: HTMLVideoElement | null;
  staticPeaks: Float32Array | null;
  liveBars: Float32Array | null;
  audioInfoLine: string;
  hasCustomBackdropDrawn?: boolean;
}

export interface SpecialPresetSettingsProps {
  config: RenderConfig;
  setConfig: (config: RenderConfig) => void;
  aspectRatio: string;
  renderFps: number;
  setRenderFps: (fps: number) => void;
  customFontName: string | null;
  onFontUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearCustomFont: () => void;
  hasVideoTrack?: boolean;
}

export interface SpecialPresetDefinition {
  id: SpecialPresetId;
  label: string;
  shortLabel: string;
  description: string;
  recommendedFps?: number;
  bitrateMultiplier?: number;
  defaultConfigPatch?: Partial<RenderConfig>;
  renderFrame: (rc: SpecialPresetRenderContext) => void;
  SettingsPanel: React.FC<SpecialPresetSettingsProps>;
  sanitizeConfig: (rawSpecialPresets: Record<string, any>) => Record<string, any>;
  preloadAssets?: (config: RenderConfig) => Promise<void>;
}
