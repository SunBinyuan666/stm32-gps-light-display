# deliver.sh a|b 帧目录 音频 成片路径 crf ：编码，然后并行跑全部检查
f=$1;F=$2;A=$3;O=$4;c=$5
ffmpeg -v error -n -framerate 60 -i "$F/%05d.png" -i "$A" -c:v libx264 -preset medium -crf $c -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart "$O" </dev/null
ls -la "$O"; ( cd .. ; PYTHONIOENCODING=utf8 build/venv/Scripts/python tools/shimmer.py $f render/$(basename $F) > build/chk_$f.7 2>&1 ) &
bash check.sh $f $F $A "$O" </dev/null; wait; cat ../build/chk_$f.7
