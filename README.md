<div align="center">

<img src="docs/readme-assets/banner.svg" alt="dokidoki 字幕播放器" width="100%" />

<br/>

<p><strong>给音频播客、以及没有背景音乐的视频配字幕用的本地播放器。字幕占主画面，视频缩在左侧小窗里。</strong></p>

<p>在线版：<a href="https://dokidoki-6mc.pages.dev/">https://dokidoki-6mc.pages.dev/</a></p>

<p>基于 <a href="https://github.com/dotslashgabut/immersive-audio-player-lyric-video-maker">dotslashgabut/immersive-audio-player-lyric-video-maker</a>，已同步到上游 v2.4.2（挑拣合并，未整包 merge）。</p>

<p>
<img src="https://img.shields.io/badge/%E4%B8%8A%E6%B8%B8-v2.4.2-78350f?style=flat-square" alt="上游 v2.4.2" />
<img src="https://img.shields.io/badge/%E5%AD%97%E5%B9%95%E6%A0%BC%E5%BC%8F-26-f97316?style=flat-square" alt="26 种字幕格式" />
<img src="https://img.shields.io/badge/%E9%9F%B3%E8%A7%86%E9%A2%91%E5%AE%B9%E5%99%A8-30-fb923c?style=flat-square" alt="30 种音视频容器" />
<img src="https://img.shields.io/badge/%E7%95%8C%E9%9D%A2-%E4%B8%AD%E6%96%87%20%2F%20EN-fbbf24?style=flat-square" alt="中文 / EN 界面" />
</p>

</div>

<p align="center">
<img src="docs/A0-%E7%A9%BA%E7%8A%B6%E6%80%81-%E4%B8%AD%E6%96%87%E7%95%8C%E9%9D%A2.png" alt="主界面" width="960" />
</p>

## 相对上游的改动

| 项 | 说明 |
| :--- | :--- |
| 中文界面 | 主界面、三个设置面板、四套特殊预设的专属面板都已汉化。右上角切换中英文；字体名、编解码器名、格式缩写保留英文 |
| 悬浮视频小窗 | 视频只在左侧小窗播放，主画面背景不受影响。`W` 键开关；关掉后底部「恢复视频小窗」按钮可找回。可拖动，也可拖右下角缩放，位置和尺寸会记住 |
| 内置中文字体 | 仓库内嵌 ChillRoundM 寒蝉圆体与 OPPOSans 粗体（WOFF2），断网可用。字体在选中时才加载，启动不再预拉 Google Fonts |
| 四套特殊预设 | 经典卡片、全屏歌词、泡泡游戏、视频全屏。默认字体从 Space Grotesk（需联网）换成内置的 ChillRoundM |
| 视频全屏 | 视频铺满整个应用画面，顶部/底部控制栏浮在视频上。有字幕时左侧出现字幕框（完整歌词列表、当前行高亮、自动滚动、点击跳转），可拖动，可拖上/下边和右/角调整宽高，默认 9:16，位置和尺寸自动记住。纯音频时显示封面（无封面则黑底）。导出只输出全屏视频，不含字幕框 |
| 拖放配对 | 媒体与字幕文件名不同也能自动配对。先拖字幕再拖音频，字幕不会被冲掉 |
| 配色 | 近黑底配暖琥珀，去掉了上游的紫色 |
| 离线 | 页面加载后不再请求外部地址 |

还修了几处上游遗留问题：设置面板不跟随语言切换；视频会被自动设成主背景；两个底部 tooltip 标错了按键（「播放列表 (L)」实际是 `P`，「快捷键 (Y)」实际是 `K`）。

<table align="center">
<tr>
<td align="center" valign="top"><img src="docs/C1-%E8%A7%86%E9%A2%91%E5%8F%AA%E5%9C%A8%E5%B0%8F%E7%AA%97-%E8%83%8C%E6%99%AF%E4%B8%8D%E5%8F%98.png" alt="视频只在小窗，背景不变" width="100%" /><br/><sub>视频只在小窗</sub></td>
<td align="center" valign="top"><img src="docs/A2-%E6%B8%B2%E6%9F%93%E8%AE%BE%E7%BD%AE%E9%9D%A2%E6%9D%BF-%E4%B8%AD%E6%96%87.png" alt="渲染设置面板" width="100%" /><br/><sub>渲染设置面板</sub></td>
</tr>
</table>

### 与上游的取舍

- 移除了频谱吸附对齐（`utils/onsetDetect.ts`）。它按人声起音做匹配，实际校正效果有限，手动微调更直接。
- 移除了 Render Time Range (A-B) 的界面入口。实现保留但不可达（`renderRangeEnabled` 恒为 `false`）；彻底删除要改五个渲染器。
- 选中特殊预设时，悬浮小窗默认让位给预设画面。按 `W` 或点底部按钮仍可唤出。`视频全屏` 是例外：视频铺满画面，悬浮小窗变成左侧字幕框；`W` 或底部按钮改为开关字幕框。

<div align="center"><img src="docs/readme-assets/divider.svg" alt="" width="100%" /></div>

## 字幕列表的滚动跟随

播放时列表会把当前行滚到中间。手动滚动（滚轮、触摸、拖滚动条）后自动跟随暂停，方便往回翻；此时字幕区底部浮出「定位当前字幕行」，点一下回到正在播放的行，跟随恢复。

换曲或重新载入字幕后，跟随自动恢复。

<p align="center">
<img src="docs/H1-%E6%89%8B%E5%8A%A8%E6%BB%9A%E5%8A%A8%E5%90%8E%E5%AE%9A%E4%BD%8D%E6%8C%89%E9%92%AE.png" alt="手动滚动后出现的定位按钮" width="820" />
</p>

<div align="center"><img src="docs/readme-assets/divider.svg" alt="" width="100%" /></div>

## 快捷键

按 `K` 查看完整列表。

| 键 | 作用 |
| :--- | :--- |
| `Space` | 播放 / 暂停 |
| `S` / `V` | 停止 |
| `B` / `N` | 上一首 / 下一首 |
| `←` `→` | 后退 / 前进 5 秒 |
| `↑` `↓` | 播放列表里换曲 / 播放器里滚动字幕 |
| `+` / `-` | 当前行字号 |
| `6` / `7` | 上下行字号 |
| `4` / `5` | 行距 |
| `M` | 静音 |
| `R` | 循环模式 |
| `1` `2` `3` | 载入 音频·视频 / 字幕 / 字体 |
| `W` | 显示 / 隐藏悬浮视频小窗（视频全屏下为字幕框） |
| `P` | 播放列表 |
| `T` | 时间轴编辑器 |
| `D` | 渲染设置 |
| `G` | 字幕显示模式 |
| `Q` | 字幕可见性：默认 / 自动 |
| `O` | 极简模式 |
| `H` | 锁定界面，禁止自动隐藏 |
| `I` / `Y` | 顶部信息栏 / 底部控制栏 |
| `F` | 全屏 |
| `8` `9` `0` | 界面缩放 减 / 加 / 复位 |
| `J` | 切换视觉预设 |
| `L` | 随机生成一套配置 |
| `Ctrl+Shift+E` | 导出视频 |

鼠标：双击画面切换极简模式；点字幕行跳到该时间；点当前高亮行复制文字。

<div align="center"><img src="docs/readme-assets/divider.svg" alt="" width="100%" /></div>

## 支持的文件

**音频 / 视频**：能否播放取决于浏览器解码能力。mp3、wav、flac、ogg、m4a、aac、opus 可用；mp4、mov、webm、mkv 只要封装的是 H.264 / H.265 + AAC 也可用。avi、wmv、flv 基本无法播放，这个版本没有抽音轨兜底，遇到这类格式先转成 mp4 或 mp3。

**字幕 / 歌词**：`LYRIC_FILE_EXTENSIONS` 实际登记 26 个扩展名。

- `.lrc`、`.elrc`、`.lrcx`（标准与增强）
- `.srt`、`.vtt`（含词级时间戳）
- `.ttml`、`.dfxp`、`.xml`
- `.ass`、`.ssa`（含 `\k` 卡拉OK标签）
- `.sub`、`.sbv`、`.smi`、`.sami`
- `.applejson`（Apple Music JSON）
- `.lyricsfile`、`.yaml`、`.yml`
- `.srv1`–`.srv3`、`.json3`（YouTube 字幕）
- `.audacity`、`.labels`
- `.json`、`.txt`

**封面与内嵌歌词**：按魔数解析，`AUDIO_VIDEO_EXTENSIONS` 登记 30 个扩展名，覆盖 MP3/ID3v2、FLAC、Ogg Vorbis/Opus、M4A/ALAC、WAV/RF64、AIFF、WMA/ASF、WavPack/APE/MPC/TTA、DSD 等容器。FLAC 的 PICTURE 块与内嵌 LRC 都能读出。

**字体**：`.ttf`、`.otf`、`.woff`、`.woff2`。内置 ChillRoundM 寒蝉圆体（默认）与 OPPOSans 粗体。

拖入时可以把「媒体 + 字幕」一起拖进来，文件名不同也能配对。

<div align="center"><img src="docs/readme-assets/divider.svg" alt="" width="100%" /></div>

## 已知限制

- 播放格式受浏览器解码能力限制，见上一节。
- 渲染长视频（例如 1080p 一小时的播客）很吃内存，建议分段。
- **音频码率上限分引擎**：FFmpeg 引擎可输出 AAC 320kbps；WebCodecs 引擎受浏览器限制，AAC 最高 192kbps（实测 Chrome 拒绝 256k 与 320k）。Realtime 引擎的码率由浏览器决定，无法配置。
- **部署到 Cloudflare Pages**：`public/ffmpeg/ffmpeg-core.wasm` 有 31.2 MB，超过单文件 25 MiB 上限。先运行 `offline/准备 Cloudflare 产物.py` 生成剔除该文件的 `dist-cf/` 再上传。FFmpeg 引擎会自动回落到 CDN，首次使用时联网一次。
- 上游仓库未声明许可证，本 fork 同样不声明。

<div align="center"><img src="docs/readme-assets/divider.svg" alt="" width="100%" /></div>

## 本地运行

需要 Node.js。

```powershell
npm install
npm run dev
```

浏览器打开终端提示的地址（通常是 `http://localhost:5173`）。

打包：

```powershell
npm run build
```

### 部署到 Cloudflare Pages

```powershell
python offline/准备 Cloudflare 产物.py
npx wrangler pages deploy dist-cf --project-name=dokidoki
```

该脚本会剔除超过 25 MiB 的 ffmpeg 核心文件，并检查其余文件是否合规。

<div align="center"><img src="docs/readme-assets/divider.svg" alt="" width="100%" /></div>

## 目录

上游完整功能说明（英文 / 印尼文）存档在 [`docs/README-upstream.md`](docs/README-upstream.md)。

```
App.tsx                 主界面：播放器、字幕、悬浮小窗、快捷键
components/             渲染设置、视觉编辑器、播放列表、悬浮小窗
locales/zh.ts           主界面词条
locales/zhPanels.ts     设置面板与预设面板词条
specialPresets/         三套特殊视觉预设
utils/parsers.ts        26 种字幕格式解析
utils/embeddedCover.ts  30 种音视频扩展名的封面与元数据提取
offline/                离线启动器与打包脚本
docs/                   界面截图
public/fonts/           内置字体（已转 woff2）
```

<div align="center">

<img src="docs/readme-assets/divider.svg" alt="" width="100%" />

<sub>字幕是主角，视频是配角。</sub>

</div>
