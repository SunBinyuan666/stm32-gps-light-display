# 一条命令重新渲染两支视频。先装好 Node.js、FFmpeg、Python 3；中断后重跑会接着渲。
# 用法：powershell -ExecutionPolicy Bypass -File render_all.ps1
$ErrorActionPreference='Stop'; Set-Location $PSScriptRoot; $env:PYTHONIOENCODING='utf8'
function Invoke-Step([scriptblock]$b){ & $b; if($LASTEXITCODE -ne 0){ throw "上一步失败：$b" } }
if(-not (Test-Path node_modules)){ Invoke-Step { npm ci }; Invoke-Step { npx playwright install chromium } }
if(-not (Test-Path ../build/venv)){ Invoke-Step { python -m venv ../build/venv }; Invoke-Step { ../build/venv/Scripts/python -m pip install numpy scipy pillow } }
if(-not (Test-Path public/foot2/fix)){ throw '缺少实拍画面：请先运行 python ../tools/clips.py <录像路径>（需要 opencv-python）' }
Invoke-Step { npx esbuild src/main.ts --bundle --outfile=public/app.js --minify }
New-Item -ItemType Directory -Force ../render,../out | Out-Null
foreach($f in @(@('a','40','PCB作业_完整演示_176s_1080p60',16),@('b','56','PCB作业_朋友圈_28s_竖屏60fps',20))){
  Invoke-Step { node render.mjs $f[0] "../render/$($f[0])_f" --n $f[1] --workers 3 }
  Invoke-Step { ../build/venv/Scripts/python ../tools/audio.py $f[0] "../render/$($f[0]).wav" }
  Invoke-Step { ffmpeg -v error -y -framerate 60 -i "../render/$($f[0])_f/%05d.png" -i "../render/$($f[0]).wav" -c:v libx264 -preset slow -crf $f[3] -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart "../out/$($f[2]).mp4" }
}
Write-Host '完成，视频在 out 文件夹。'
