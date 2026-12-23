import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GripVertical, LocateFixed, Minus } from './Icons';
import type { LyricLine } from '../types';
import { translate, type Lang } from '../locales';

/**
 * FloatingSubtitleBox —— 【视频全屏】预设里的字幕框。
 *
 * 和 FloatingVideoWindow 是同一个“悬浮小窗”的两种形态：
 *  - 普通模式：小窗里是 <video>，高度由视频比例决定。
 *  - 【视频全屏】：视频铺满画面，小窗改成这个字幕框。
 *    显示完整歌词列表、当前行高亮、自动滚动、点击按时间跳转；
 *    位置和宽高独立保存到 localStorage，默认 9:16。
 *
 * 拖动：标题栏。缩放：上/下边（高度）、右边（宽度）、右上/右下角。
 */

const STORAGE_KEY = 'dokidoki_video_subtitle_box';
const DEFAULT_WIDTH = 340;
const DEFAULT_HEIGHT = 604; // 340 / 604 ≈ 9:16
const MIN_WIDTH = 180;
const MIN_HEIGHT = 120;

interface Layout {
  x: number;
  y: number;
  width: number;
  height: number;
}

type ResizeEdge = 'e' | 's' | 'n' | 'se' | 'ne';

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), Math.max(min, max));

function rootSize(uiScale: number) {
  const scale = uiScale || 1;
  return {
    w: Math.max(1, (typeof window !== 'undefined' ? window.innerWidth : 1920) / scale),
    h: Math.max(1, (typeof window !== 'undefined' ? window.innerHeight : 1080) / scale),
  };
}

function clampLayout(layout: Layout, uiScale: number): Layout {
  const { w: rootW, h: rootH } = rootSize(uiScale);
  const maxW = Math.max(MIN_WIDTH, rootW * 0.6);
  const maxH = Math.max(MIN_HEIGHT, rootH - 40);
  const width = clamp(layout.width, MIN_WIDTH, maxW);
  const height = clamp(layout.height, MIN_HEIGHT, maxH);
  const x = clamp(layout.x, 0, Math.max(0, rootW - width));
  const y = clamp(layout.y, 0, Math.max(0, rootH - height));
  return { x, y, width, height };
}

function defaultLayout(uiScale: number): Layout {
  const { w: rootW, h: rootH } = rootSize(uiScale);
  const width = Math.min(DEFAULT_WIDTH, Math.max(MIN_WIDTH, rootW * 0.6));
  const height = Math.min(DEFAULT_HEIGHT, Math.max(MIN_HEIGHT, rootH - 40));
  return clampLayout(
    { x: 20, y: Math.max(0, (rootH - height) / 2), width, height },
    uiScale
  );
}

function loadLayout(uiScale: number): Layout {
  const fallback = defaultLayout(uiScale);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const layout = {
      x: Number(parsed.x),
      y: Number(parsed.y),
      width: Number(parsed.width),
      height: Number(parsed.height),
    };
    if (![layout.x, layout.y, layout.width, layout.height].every(Number.isFinite)) {
      return fallback;
    }
    return clampLayout(layout, uiScale);
  } catch {
    return fallback;
  }
}

function saveLayout(layout: Layout) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    /* localStorage 不可用（隐私模式）时静默忽略 */
  }
}

function formatTimestamp(time: number) {
  const total = Math.max(0, Math.floor(time));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface FloatingSubtitleBoxProps {
  lyrics: LyricLine[];
  /** 当前行在 lyrics 里的下标；-1 表示还没有当前行 */
  activeIndex: number;
  visible: boolean;
  onVisibleChange: (visible: boolean) => void;
  onSeek: (time: number) => void;
  uiScale: number;
  title: string;
  disabled?: boolean;
  lang: Lang;
}

const FloatingSubtitleBox: React.FC<FloatingSubtitleBoxProps> = ({
  lyrics,
  activeIndex,
  visible,
  onVisibleChange,
  onSeek,
  uiScale,
  title,
  disabled = false,
  lang,
}) => {
  const t = (s: string) => translate(s, lang);

  const [layout, setLayout] = useState<Layout>(() => loadLayout(uiScale));
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [follow, setFollow] = useState(true);

  const listRef = useRef<HTMLDivElement | null>(null);
  const followRef = useRef(true);
  const lastProgrammaticTopRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const resizeStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    edge: ResizeEdge;
    origin: Layout;
  } | null>(null);

  // 视口或 UI 缩放变化时，把字幕框拉回可视范围
  useEffect(() => {
    const handleResize = () => setLayout(prev => clampLayout(prev, uiScale));
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, [uiScale]);

  // 每次调整后自动记住（位置 + 宽高）
  useEffect(() => {
    saveLayout(layout);
  }, [layout]);

  const stopFollow = useCallback(() => {
    if (!followRef.current) return;
    const el = listRef.current;
    // 内容没超出容器时滚不动，不该误判成“用户在翻字幕”
    if (el && el.scrollHeight <= el.clientHeight + 4) return;
    followRef.current = false;
    setFollow(false);
  }, []);

  const scrollToLine = useCallback((index: number) => {
    if (index < 0) return;
    const container = listRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>(`[data-lyric-index="${index}"]`);
    if (!el) return;
    const target = el.offsetTop - container.clientHeight / 2 + el.offsetHeight / 2;
    // 用瞬时滚动：平滑滚动会持续发 scroll 事件，跟用户手动滚动无法区分
    container.scrollTo({ top: target, behavior: 'auto' });
    lastProgrammaticTopRef.current = container.scrollTop;
  }, []);

  const scrollToActive = useCallback(() => {
    if (!followRef.current) return;
    scrollToLine(activeIndex);
  }, [activeIndex, scrollToLine]);

  const resumeFollow = useCallback(() => {
    followRef.current = true;
    setFollow(true);
    scrollToLine(activeIndex);
  }, [activeIndex, scrollToLine]);

  // 换曲/换字幕时恢复跟随，回到顶部
  useEffect(() => {
    followRef.current = true;
    setFollow(true);
    const container = listRef.current;
    if (container) {
      container.scrollTop = 0;
      lastProgrammaticTopRef.current = 0;
    }
  }, [lyrics]);

  // 当前行变化、字幕变化或框高度变化时，把当前行滚到框中间
  useEffect(() => {
    scrollToActive();
  }, [scrollToActive, lyrics, layout.height]);

  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const last = lastProgrammaticTopRef.current;
    if (last !== null && Math.abs(el.scrollTop - last) <= 2) return;
    stopFollow();
  }, [stopFollow]);

  const handleWheel = useCallback(() => stopFollow(), [stopFollow]);
  const handleTouchStart = useCallback(() => stopFollow(), [stopFollow]);

  const handleDragStart = useCallback((e: React.PointerEvent) => {
    if (disabled) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: layout.x,
      originY: layout.y,
    };
    setIsDragging(true);
  }, [disabled, layout.x, layout.y]);

  const handleDragMove = useCallback((e: React.PointerEvent) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const scale = uiScale || 1;
    const dx = (e.clientX - st.startX) / scale;
    const dy = (e.clientY - st.startY) / scale;
    const { w: rootW, h: rootH } = rootSize(uiScale);
    setLayout(prev => ({
      ...prev,
      x: clamp(st.originX + dx, 0, Math.max(0, rootW - prev.width)),
      y: clamp(st.originY + dy, 0, Math.max(0, rootH - prev.height)),
    }));
  }, [uiScale]);

  const handleDragEnd = useCallback((e: React.PointerEvent) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    e.stopPropagation();
    dragStateRef.current = null;
    setIsDragging(false);
  }, []);

  const handleResizeStart = useCallback((edge: ResizeEdge) => (e: React.PointerEvent) => {
    if (disabled) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    resizeStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      edge,
      origin: layout,
    };
    setIsResizing(true);
  }, [disabled, layout]);

  const handleResizeMove = useCallback((e: React.PointerEvent) => {
    const st = resizeStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const scale = uiScale || 1;
    const dx = (e.clientX - st.startX) / scale;
    const dy = (e.clientY - st.startY) / scale;
    const { w: rootW, h: rootH } = rootSize(uiScale);
    const maxW = Math.max(MIN_WIDTH, rootW * 0.6);
    const maxH = Math.max(MIN_HEIGHT, rootH - 40);
    setLayout(() => {
      const o = st.origin;
      let { x, y, width, height } = o;
      if (st.edge === 'e' || st.edge === 'se' || st.edge === 'ne') {
        width = clamp(o.width + dx, MIN_WIDTH, maxW);
        width = Math.min(width, rootW - x);
      }
      if (st.edge === 's' || st.edge === 'se') {
        height = clamp(o.height + dy, MIN_HEIGHT, maxH);
        height = Math.min(height, rootH - y);
      }
      if (st.edge === 'n' || st.edge === 'ne') {
        height = clamp(o.height - dy, MIN_HEIGHT, maxH);
        const bottom = o.y + o.height;
        y = clamp(bottom - height, 0, rootH - height);
      }
      return { x, y, width, height };
    });
  }, [uiScale]);

  const handleResizeEnd = useCallback((e: React.PointerEvent) => {
    const st = resizeStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    e.stopPropagation();
    resizeStateRef.current = null;
    setIsResizing(false);
  }, []);

  const resizeHandleProps = (edge: ResizeEdge) => ({
    onPointerDown: handleResizeStart(edge),
    onPointerMove: handleResizeMove,
    onPointerUp: handleResizeEnd,
    onPointerCancel: handleResizeEnd,
  });

  const chromeVisible = (isHovered || isDragging || isResizing) && !disabled;

  return (
    <div
      className="absolute z-[80] select-none"
      style={{
        left: `${layout.x}px`,
        top: `${layout.y}px`,
        width: `${layout.width}px`,
        height: `${layout.height}px`,
        opacity: visible ? 1 : 0,
        pointerEvents: visible && !disabled ? 'auto' : 'none',
        transition: 'opacity 200ms ease',
      }}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onPointerDown={e => e.stopPropagation()}
      onPointerMove={e => e.stopPropagation()}
      onDoubleClick={e => e.stopPropagation()}
    >
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-xl bg-zinc-950/85 ring-1 ring-white/10 shadow-2xl backdrop-blur-md">
        {/* 拖拽 / 标题栏 */}
        <div
          className="relative z-10 flex h-7 shrink-0 items-center gap-1.5 bg-black/50 px-2 cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'none' }}
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          title={t('Drag to move subtitle box')}
        >
          <GripVertical size={13} className="text-amber-400/80 shrink-0" />
          <span className="text-[10px] text-zinc-300 truncate flex-1">{title || t('Subtitle')}</span>
          {!follow && (
            <button
              type="button"
              className="p-0.5 rounded text-amber-300 hover:text-white hover:bg-white/15 transition-colors shrink-0"
              title={t('Follow current lyric')}
              onPointerDown={e => e.stopPropagation()}
              onClick={e => { e.stopPropagation(); resumeFollow(); }}
            >
              <LocateFixed size={12} />
            </button>
          )}
          <button
            type="button"
            className="p-0.5 rounded text-zinc-400 hover:text-white hover:bg-white/15 transition-colors shrink-0"
            title={t('Hide subtitle box (W or bottom button to restore)')}
            onPointerDown={e => e.stopPropagation()}
            onClick={e => { e.stopPropagation(); onVisibleChange(false); }}
          >
            <Minus size={12} />
          </button>
        </div>

        {/* 完整歌词列表 */}
        <div
          ref={listRef}
          className="relative flex-1 min-h-0 overflow-y-auto custom-scrollbar px-1 py-1"
          onScroll={handleScroll}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          style={{ touchAction: 'pan-y' }}
        >
          {lyrics.map((line, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={`${line.time}-${index}`}
                type="button"
                data-lyric-index={index}
                data-lyric-active={isActive ? 'true' : undefined}
                onClick={() => {
                  followRef.current = true;
                  setFollow(true);
                  scrollToLine(index);
                  onSeek(line.time);
                }}
                className={`flex w-full items-start gap-2 rounded-md px-2 py-1 text-left transition-colors ${
                  isActive
                    ? 'bg-amber-400/15 text-amber-200'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-zinc-100'
                }`}
              >
                <span className={`shrink-0 w-9 text-right font-mono text-[10px] leading-5 tabular-nums ${
                  isActive ? 'text-amber-300/80' : 'text-zinc-500'
                }`}>
                  {formatTimestamp(line.time)}
                </span>
                <span className={`min-w-0 flex-1 whitespace-pre-wrap break-words text-[13px] leading-5 ${
                  isActive ? 'font-semibold' : ''
                } ${line.isBg && !isActive ? 'italic text-zinc-400' : ''}`}>
                  {line.text.trim() ? line.text : '♪'}
                </span>
              </button>
            );
          })}
        </div>

        {/* 上边：调整高度 */}
        <div
          className="absolute left-0 right-0 top-0 h-1.5 z-30 cursor-ns-resize"
          style={{ opacity: chromeVisible ? 1 : 0, transition: 'opacity 200ms ease', touchAction: 'none' }}
          {...resizeHandleProps('n')}
          title={t('Drag to resize subtitle box')}
        />
        {/* 右边：调整宽度 */}
        <div
          className="absolute right-0 top-7 bottom-0 w-1.5 z-30 cursor-ew-resize"
          style={{ opacity: chromeVisible ? 1 : 0, transition: 'opacity 200ms ease', touchAction: 'none' }}
          {...resizeHandleProps('e')}
          title={t('Drag to resize subtitle box')}
        />
        {/* 下边：调整高度 */}
        <div
          className="absolute left-0 right-0 bottom-0 h-1.5 z-30 cursor-ns-resize"
          style={{ opacity: chromeVisible ? 1 : 0, transition: 'opacity 200ms ease', touchAction: 'none' }}
          {...resizeHandleProps('s')}
          title={t('Drag to resize subtitle box')}
        />
        {/* 右上角：同时调整宽度和高度 */}
        <div
          className="absolute right-0 top-0 h-4 w-4 z-40 cursor-nesw-resize"
          style={{ opacity: chromeVisible ? 1 : 0, transition: 'opacity 200ms ease', touchAction: 'none' }}
          {...resizeHandleProps('ne')}
          title={t('Drag to resize subtitle box')}
        />
        {/* 右下角：常显一点，提示可缩放 */}
        <div
          className="absolute bottom-0 right-0 h-5 w-5 z-40 cursor-nwse-resize"
          style={{
            opacity: chromeVisible ? 1 : 0.55,
            transition: 'opacity 200ms ease',
            background: 'linear-gradient(135deg, transparent 50%, rgba(251,191,36,0.55) 50%)',
            borderBottomRightRadius: '0.75rem',
            touchAction: 'none',
          }}
          {...resizeHandleProps('se')}
          title={t('Drag to resize subtitle box')}
        />
      </div>
    </div>
  );
};

export default React.memo(FloatingSubtitleBox);
