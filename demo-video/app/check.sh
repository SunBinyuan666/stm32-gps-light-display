# check.sh 片名 帧目录 音频 成片 ：编码后的全部自检（在 app/ 下运行，各项并行）
f=$1;F=$2;A=$3;O=$4
( ffprobe -v error -count_packets -show_entries stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_read_packets,duration -show_entries format=duration,size,bit_rate -of default=nw=1 "$O"; echo "faststart: $(python -c "
import sys;b=open(sys.argv[1],'rb').read(200000);print('是' if b.find(b'moov')>0 else '否')" "$O")" ) > ../build/chk_$f.1 2>&1 &
( echo "独立帧 $(ls $F | grep -c png$) 张，内容不同的 $(find $F -name '*.png' -print0 | xargs -0 -P 8 -n 200 md5sum | cut -c1-32 | sort -u | wc -l) 张" ) > ../build/chk_$f.2 2>&1 &
( ffmpeg -hide_banner -nostats -i "$O" -vn -af "ebur128=peak=true,silencedetect=n=-55dB:d=0.3" -f null - 2>&1 | grep -E " I:|Peak:|silence_start" | tail -4 ) > ../build/chk_$f.3 &
( ffmpeg -hide_banner -nostats -i "$O" -an -vf "blackdetect=d=0.05:pix_th=0.06:pic_th=0.995,freezedetect=n=-75dB:d=0.05" -f null - 2>&1 | grep -E "black_start|freeze_start" || echo "无黑屏、无冻结" ) > ../build/chk_$f.4 &
( PYTHONIOENCODING=utf8 ../build/venv/Scripts/python ../tools/sync.py $f $F $A ) > ../build/chk_$f.5 2>&1 &
( PYTHONIOENCODING=utf8 ../build/venv/Scripts/python ../tools/jumps.py $F ) > ../build/chk_$f.6 2>&1 &
wait; cat ../build/chk_$f.[1-6]
