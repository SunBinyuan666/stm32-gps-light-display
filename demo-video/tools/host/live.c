/* 用固件自己的 app.c / nmea.c / lcd.c 在电脑上跑一遍，把屏幕像素按时间存下来。输入场景由 live.txt 给出：毫秒 光敏原始值 按键位 */
#include "../../source_copy/GNSS_Firmware/lcd.h"
#include "../../source_copy/GNSS_Firmware/board.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static uint8_t px[240][480]; static unsigned lines,cmd; static bool vis; static uint32_t now;
volatile unsigned rx_bytes,rx_errors;
bool buzzer_open_drain(void){return true;}
void display_bus_init(void){}
void display_control(bool r,bool b){(void)r;vis=b;}
void display_write(bool data,const uint8_t*b,unsigned n){if(!data){cmd=*b;return;}if(cmd==0x2b)lines=256u*b[0]+b[1]-LCD_ROW_START;else if(cmd==0x2c&&n==480)memcpy(px[lines%240],b,n);}
static void feed(Navigation*n,const char*body){char s[200];unsigned sum=0;for(const char*p=body;*p;p++)sum^=(unsigned char)*p;snprintf(s,sizeof s,"$%s*%02X\r\n",body,sum);for(char*p=s;*p;p++){nmea_byte(n,*p,now);rx_bytes++;}}
int main(int c,char**v){
  if(c<7)return 1;
  static Navigation nav;static Panel p={.filtered=-1,.threshold=2000};FILE*in=fopen(v[1],"r"),*o=fopen(v[2],"wb"),*lg=fopen(v[3],"w"),*ev=fopen(v[4],"w");int ph=atoi(v[5]),fx=atoi(v[6]);bool od=false,os=false;int op=0;const char*ost="";
  int T=0,adc=480,key=0,fix=0,nT,nA,nK,nF,end=0;lcd_init(0);if(fscanf(in,"%d %d %d %d",&T,&adc,&key,&fix)!=4)return 2;
  if(fscanf(in,"%d %d %d %d",&nT,&nA,&nK,&nF)!=4)return 2;int A0=adc,T0=T;
  uint32_t sample=0,keys=0;int held=0;
  for(now=0;!end;now++){
    while((int)now>=nT){T0=nT;A0=nA;key=nK;fix=nF;if(fscanf(in,"%d %d %d %d",&nT,&nA,&nK,&nF)!=4){end=1;break;}}
    adc=nT>T0?A0+(int)((double)(nA-A0)*((int)now-T0)/(nT-T0)):A0;held=key;
    if((int)now%1000==ph){int s=(67+((int)now-fx)/1000)%60;char b[120];
      if(fix){snprintf(b,sizeof b,"GNRMC,0930%02d.000,A,0307.40736,S,10142.00000,E,0.00,0.00,281226,,,A",s);feed(&nav,b);snprintf(b,sizeof b,"GNGGA,0930%02d.000,0307.40736,S,10142.00000,E,1,08,1.2,60.0,M,0.0,M,,",s);feed(&nav,b);}
      else {snprintf(b,sizeof b,"GNRMC,0930%02d.000,V,,,,,,,281226,,,N",s);feed(&nav,b);}}
    if(now-keys>=10){keys=now;panel_keys(&p,(unsigned)held,now);}
    if(now-sample>=20){sample=now;int j=(int)((now/20*7919u)%41)-20;sample_light(&p,(unsigned)(adc+j),now);}
    bool snd=sound_on(&p,now);
    lcd_poll(&nav,&p,now);
    {const char*q=nav_status(&nav,now);if(p.dark!=od||snd!=os||(int)p.page!=op||strcmp(q,ost)){fprintf(ev,"%u dark=%d sound=%d page=%d %s %d\n",now,p.dark,snd,(int)p.page,q,p.filtered);od=p.dark;os=snd;op=p.page;ost=q;}}
    if(now%50==0){fwrite(px,1,sizeof px,o);fprintf(lg,"%u %d %d %d %d %s %u\n",now,p.filtered,p.dark,snd,(int)p.page,nav_status(&nav,now),p.alert_ms);}
  }
  fclose(o);fclose(lg);fclose(ev);return 0;}
