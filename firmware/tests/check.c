#include "../app.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static Navigation nav;
static unsigned received;

static void feed(const char *s, uint32_t when) {
    while (*s) { received++; nmea_byte(&nav,*s++,when); }
}
static void frame(const char *body, uint32_t when) {
    char s[200];
    unsigned checksum=0;
    for (const char *c=body; *c; c++) checksum^=(unsigned char)*c;
    sprintf(s,"$%s*%02X\r\n",body,checksum);
    feed(s,when);
}
static void check_power(void) {
    Panel p={.filtered=800,.threshold=1200,.english=true,.alert_ms=80,.page=DIAG};
    Navigation fix={.good=4,.valid=true,.have_sat=true,.collecting=true};
    uint32_t t=UINT32_MAX-10000;
    panel_keys(&p,0,t);
    assert(!timeout_seconds(&p) && !p.stop_requested && !countdown(&p,t));
    p.page=SLEEP_SETTINGS;
    const unsigned choices[]={30,60,120,300,600,1800,0,30};
    for (unsigned i=0;i<sizeof choices/sizeof choices[0];i++) {
        panel_keys(&p,4,t);
        panel_keys(&p,4,t+20);
        panel_keys(&p,0,t+40);
        assert(timeout_seconds(&p)==choices[i] && !p.sounding && p.threshold==1200);
        t+=60;
    }
    command(&p,'w',t);
    assert(!countdown(&p,t+19999) && countdown(&p,t+20000)==10);
    panel_keys(&p,0,t+29999);
    assert(!p.stop_requested && countdown(&p,t+29999)==1);
    t+=30000;
    panel_keys(&p,0,t);
    assert(p.stop_requested);
    panel_keys(&p,1,t+30);
    panel_keys(&p,1,t+1030);
    panel_keys(&p,0,t+1040);
    assert(!p.raw && !p.stop_requested && p.page==SLEEP_SETTINGS && !p.ignore_keys);
    t+=25000;
    panel_keys(&p,4,t);
    panel_keys(&p,0,t+80);
    assert(!countdown(&p,t+80) && timeout_seconds(&p)==30);
    command(&p,'\n',t+1110);
    assert(p.activity_ms==t);
    command(&p,'p',t+1120);
    assert(p.page==HOME);
    p.page=DIAG;
    t+=2000;
    panel_keys(&p,2,t);
    panel_keys(&p,2,t+STOP_HOLD_MS-1);
    assert(!p.stop_requested && !p.muted);
    panel_keys(&p,2,t+STOP_HOLD_MS);
    panel_keys(&p,0,t+STOP_HOLD_MS+10);
    assert(p.stop_requested && !p.muted && !p.keys);
    t+=3000;
    panel_resume(&p,&fix,t);
    panel_keys(&p,0,t+10);
    panel_keys(&p,2,t+30);
    panel_keys(&p,2,t+3000);
    panel_keys(&p,0,t+3010);
    assert(!p.stop_requested && !p.muted && !p.sounding && timeout_seconds(&p)==30);
    assert(p.page==DIAG && p.english && p.alert_ms==80 && p.threshold==1200);
    assert(!fix.valid && !fix.have_sat && !fix.collecting && !strcmp(nav_status(&fix,t),"NO_DATA"));
    panel_keys(&p,2,t+3100);
    panel_keys(&p,0,t+3200);
    assert(p.muted);
}
int main(void) {
    check_power();
    Panel p={.filtered=-1,.threshold=2000};
    Panel ui={.filtered=800,.threshold=2000};
    panel_keys(&ui,1,UINT32_MAX-700);
    panel_keys(&ui,1,99);
    panel_keys(&ui,1,1000);
    panel_keys(&ui,0,1010);
    assert(ui.raw && ui.page==HOME);
    panel_keys(&ui,1,1020);
    panel_keys(&ui,0,1100);
    assert(ui.raw && ui.page==TREND);
    panel_keys(&ui,4,1110);
    panel_keys(&ui,0,1120);
    assert(ui.threshold==800);
    ui.filtered=1000;
    command(&ui,'p',1200);
    panel_keys(&ui,4,1210);
    panel_keys(&ui,0,1220);
    assert(ui.page==DIAG && ui.threshold==800 && ui.english);
    panel_keys(&ui,4,1230);
    panel_keys(&ui,4,1240);
    panel_keys(&ui,0,1250);
    assert(!ui.english && ui.raw && !ui.muted && !ui.sounding && ui.threshold==800);
    command(&ui,'l',1260);
    assert(ui.english && ui.page==DIAG && alert_length(&ui)==120);
    command(&ui,'p',1300);
    panel_keys(&ui,4,1310);
    panel_keys(&ui,4,1320);
    assert(ui.page==AUDIO && ui.threshold==800 && alert_length(&ui)==40);
    assert(sound_on(&ui,1349) && !sound_on(&ui,1350));
    panel_keys(&ui,0,1400);
    panel_keys(&ui,2,1410);
    panel_keys(&ui,0,1450);
    panel_keys(&ui,4,1460);
    assert(ui.muted && alert_length(&ui)==80 && !sound_on(&ui,1460));
    command(&ui,'p',1500);
    assert(ui.page==SLEEP_SETTINGS);
    command(&ui,'p',1501);
    command(&ui,'m',1510);
    assert(ui.page==HOME && !ui.muted);
    ui.filtered=2000;
    sample_light(&ui,2000,1520);
    assert(sound_on(&ui,1599) && !sound_on(&ui,1600));
    command(&ui,'t',1610);
    assert(alert_length(&ui)==120);
    assert(!strcmp(nav_status(&nav,0),"NO_DATA"));
    feed("noise$GPRMC,123519,A,4807.038,N,01131.000,E,022.4,084.4,230394,003.1,W*6A\r\n",10);
    assert(nav.valid && nav.lat_e6==48117300 && nav.lon_e6==11516667);
    feed("$GPRMC,1*00\r\n",30);
    assert(nav.good==1 && nav.bad==1 && nav.last_fix==10);
    frame("GNGGA,123520,0112.000,S,01030.000,W,1,08,0.9,1,M,0,M,,",40);
    assert(nav.valid && nav.sats==8 && nav.lat_e6==-1200000 && nav.lon_e6==-10500000);
    frame("GNRMC,123521,V,,,,,,,010101,,,N",50);
    assert(!nav.valid && !strcmp(nav_status(&nav,50),"NO_FIX"));
    frame("GNRMC,123522,A,9060.123,N,12300.000,E,0,0,010101,,,A",60);
    assert(!nav.valid && nav.bad==2);
    feed("$",70);
    for (int i=0;i<200;i++) feed("x",70);
    assert(nav.bad==3);
    frame("GNRMC,123523,A,0000.0,N,00000.00001,W,0,0,010101,,,A",80);
    assert(nav.valid && nav.lon_e6==0);
    frame("GPGSV,1,1,00",3600);
    assert(!strcmp(nav_status(&nav,3600),"NO_FIX"));
    assert(!strcmp(nav_status(&nav,7100),"NO_DATA"));
    frame("GNGGA,123520,0112.000,S,01030.000,W,1,08,0.9,1,M,0,M,,",UINT32_MAX-500);
    assert(!strcmp(nav_status(&nav,20),"FIX"));
    frame("GNGGA,123521,,,,,0,00,99.9,,,,,,",30);
    assert(!nav.valid && nav.sats==0);
    sample_light(&p,2100,100);
    assert(p.dark && sound_on(&p,219) && !sound_on(&p,220));
    for (int i=0;i<100;i++) sample_light(&p,1950,300);
    assert(p.dark);
    for (int i=0;i<100;i++) sample_light(&p,1500,400);
    assert(!p.dark);
    command(&p,'c',410);
    assert(p.threshold>=1500 && p.threshold<=1504);
    command(&p,'m',420);
    for (int i=0;i<100;i++) sample_light(&p,3500,430);
    assert(p.dark && !sound_on(&p,450));
    command(&p,'b',UINT32_MAX-50);
    assert(sound_on(&p,1) && !sound_on(&p,90));
    memset(&nav,0,sizeof nav);
    p=(Panel){.filtered=-1,.threshold=2000};
    received=0;
    for (unsigned i=1;i<=13;i++) {
        unsigned t=i*1000;
        char line[256],body[128];
        if (i==2) frame("GNGGA,093002,,,,,0,00,99.9,,,,,,",t);
        if (i>=3 && i<=7) {
            sprintf(body,"GNGGA,0930%02u,0310.000,N,10142.000,E,1,0%u,0.9,1,M,0,M,,",i,i+2);
            frame(body,t);
        }
        if (i==8) feed("$GNGGA,1*00\r\n",t);
        for (int j=0;j<50;j++) sample_light(&p,i>=4 && i<=8?3100:850,t);
        report(line,&nav,&p,t,received,0,72,115200);
        if (i>=11) assert(strstr(line,",NO_DATA,-,-,-,-,"));
        line[strcspn(line,"\r\n")]=0;
        puts(line);
    }
    return 0;
}
