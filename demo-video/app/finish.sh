# finish.sh 帧目录 音频 输出.mp4 ：编码并自检
F=$1;A=$2;O=$3;CRF=${4:-16}
ffmpeg -v error -y -framerate 60 -i "$F/%05d.png" -i "$A" -c:v libx264 -preset slow -crf $CRF -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart "$O"
ffprobe -v error -count_packets -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_read_packets,duration -show_entries format=duration,size -of default=nw=1 "$O"
echo "独立帧: $(md5sum $F/*.png | cut -c1-32 | sort -u | wc -l) / $(ls $F/*.png | wc -l)"
ffmpeg -hide_banner -nostats -i "$O" -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
ffmpeg -hide_banner -nostats -i "$O" -vf "blackdetect=d=0.05:pix_th=0.06:pic_th=0.995,freezedetect=n=-70dB:d=0.05" -af silencedetect=n=-55dB:d=0.3 -f null - 2>&1 | grep -E "black_start|freeze_start|silence_start" || echo "无黑屏、无冻结、无意外静音"
