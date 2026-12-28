# 从固件源码逐字取出画面要用的行，写入 app/src/code.json（行号与源文件一致，不改写）
import json
S='source_copy/GNSS_Firmware/';V={'main':('main.c',15,44),'nmea':('nmea.c',81,88),'light':('app.c',15,23),'cmd':('app.c',25,38),'keys':('app.c',44,53),'ind':('board.c',155,159),'hist':('lcd.c',38,48),'init':('board.c',62,68)}
o={}
for k,(f,a,b) in V.items():
    L=open(S+f,encoding='utf8').read().split('\n')[a-1:b];o[k]={'file':f,'from':a,'lines':[l.rstrip() for l in L]}
json.dump(o,open('app/src/code.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
for k in o:print(k,o[k]['file'],o[k]['from']);[print('  ',o[k]['from']+i,l) for i,l in enumerate(o[k]['lines'])]
