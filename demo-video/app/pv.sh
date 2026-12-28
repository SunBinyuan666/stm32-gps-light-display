# pv.sh <film> <时刻,...> <列> <缩放宽> <输出> ：编译并出预览拼图
npx esbuild src/main.ts --bundle --outfile=public/app.js --sourcemap=inline --log-level=error </dev/null || exit 1
d=../render/pv_$1; mkdir -p $d; timeout 140 node render.mjs $1 $d --times $2 --n ${6:-6} </dev/null 2>&1 | grep -v "^ *at async\|^[0-9]*/" | cut -c1-500 | head -12
f=();IFS=,;for t in $2;do f+=("$d/t$(printf %.2f $t).png");done;unset IFS; bash sheet.sh $5 $3 $4 "${f[@]}"
