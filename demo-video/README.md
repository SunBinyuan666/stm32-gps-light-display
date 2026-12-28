# 演示视频源码

两支视频都由代码逐帧渲染：Three.js 画 3D，GSAP 排时间轴，Playwright 逐帧截图，NumPy 合成配乐，FFmpeg 编码。板面、走线和器件位置取自 `hardware/` 里的 Gerber 和坐标文件，画面里的代码逐字取自 `firmware/`。

## 重新渲染

需要 Windows、Node.js、FFmpeg、Python 3，最好有独立显卡。在本文件夹里运行：

```powershell
python -m pip install numpy scipy pillow opencv-python
python tools/clips.py <实物录像路径>
powershell -ExecutionPolicy Bypass -File app\render_all.ps1
```

成片在 `out/`。中断后重跑会接着渲。

**实物录像不在仓库里**，缺少它时脚本会停下来提示。`tools/` 里的 `extract.py`、`schem.py`、`live.py` 等解析脚本还需要原始工程文件，它们的结果已经存放在 `app/public/` 和 `app/src/`，直接渲染用不到。

## 主要文件

| 文件 | 作用 |
|---|---|
| `app/src/filmA.ts` | 横屏完整版（176 秒）的时间轴 |
| `app/src/filmB.ts` | 竖屏版（28 秒）的时间轴 |
| `app/src/cues.json` | 画面和声音共用的时间表 |
| `app/src/board.ts`、`stage.ts` | 板子模型、镜头和灯光 |
| `app/src/code.ts` | 代码面板、引线和实拍片段 |
| `tools/audio.py` | 配乐和音效 |
| `tools/host/live.c` | 在电脑上运行固件代码，生成屏幕画面 |
