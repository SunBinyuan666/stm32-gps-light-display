// Emulate the controller's address window and capture the actual MOSI bytes.
#include "../lcd.h"
#include "../board.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>

static uint8_t pixels[240][480];
static unsigned lines, cmd, stage;
static bool awake, ready, light, reset, format, direction, invert, normal;
static uint32_t now;
volatile unsigned rx_bytes=38542, rx_errors=0;
static const uint32_t origin=UINT32_MAX-50;

bool buzzer_open_drain(void) {
    return now-origin>=650;
}

void display_bus_init(void) {
    assert(!awake);
}

void display_control(bool reset_n, bool backlight) {
    reset=reset_n;
    light=backlight;
    if (light) assert(ready && lines==240);
}

void display_write(bool data, const uint8_t *buf, unsigned size) {
    assert(reset);
    if (!data) {
        assert(size==1 && !cmd);
        switch (*buf) {
        case 0x11: assert(now-origin>=170); awake=true; break;
        case 0x36: case 0x3a: assert(awake && now-origin>=320); cmd=*buf; break;
        case 0x20: case 0x21: invert=(*buf==0x21); break;
        case 0x13: normal=true; break;
        case 0x2a: case 0x2b: case 0x2c: cmd=*buf; break;
        case 0x29: assert(lines==240); ready=true; break;
        default: assert(0);
        }
        return;
    }
    switch (cmd) {
    case 0x3a: assert(size==1 && *buf==0x55); format=true; break;
    case 0x36: assert(size==1 && *buf==LCD_MADCTL); direction=true; break;
    case 0x2a:
        assert(stage==0 && format && direction && normal && invert==LCD_INVERT);
        assert(size==4 && !buf[0] && !buf[1] && !buf[2] && buf[3]==239);
        stage++;
        break;
    case 0x2b:
        assert(stage==1 && size==4);
        assert(buf[0]==buf[2] && buf[1]==buf[3]);
        assert(256u*buf[0]+buf[1]==lines%240+LCD_ROW_START);
        stage++;
        break;
    case 0x2c:
        assert(stage==2 && size==480);
        memcpy(pixels[lines%240],buf,size);
        lines++;
        stage=0;
        break;
    default: assert(0);
    }
    cmd=0;
}

static bool english;
static void capture(const char *file) {
    char name[64];
    snprintf(name,sizeof name,"%s%s",english?"":"zh-",file);
    FILE *fp=fopen(name,"wb");
    assert(fp);
    assert(fwrite(pixels,1,sizeof pixels,fp)==sizeof pixels);
    fclose(fp);
}

static void simulate(void) {
    Navigation nav={0};
    Panel p={.filtered=1380,.threshold=2000};
    p.english=english;
    lcd_init(origin);
    for (unsigned ms=0;ms<4700;ms++) {
        now=origin+ms;
        if (ms==650) {nav.good=1;nav.last_msg=now;}
        if (ms==1050) {
            nav.valid=true;
            nav.last_fix=nav.last_msg=nav.sat_ms=now;
            nav.have_sat=true;
            nav.sats=8;
            nav.lat_e6=-3123456;
            nav.lon_e6=101700000;
            strcpy(nav.utc,"093007");
            p.filtered=2900;
            p.dark=p.muted=p.raw=true;
        }
        unsigned before=lines;
        lcd_poll(&nav,&p,now);
        assert(lines-before<=1);
        if (ms==600) {
            assert(light && lines==240);
            assert(pixels[english?218:215][2*(english?155:126)]==0xfa);
            capture("lcd-lost.rgb565");
        }
        if (ms==1000) {
            assert(pixels[english?218:215][2*(english?157:128)]==0x3e);
            capture("lcd-search.rgb565");
        }
        if (ms==1400) capture("lcd-fix.rgb565");
    }
    for (unsigned ms=4700;ms<=5050;ms++) {
        now=origin+ms;
        lcd_poll(&nav,&p,now);
    }
    assert(ready && lines%240==0);
    // The stale fix must disappear, including the time and satellite count.
    FILE *fp=fopen(english?"lcd-lost.rgb565":"zh-lcd-lost.rgb565","rb");
    assert(fp);
    for (unsigned r=0;r<135;r++)
        for (unsigned b=0;b<480;b++) assert(fgetc(fp)==pixels[r][b]);
    fclose(fp);
    // Populate history while HOME is active, then capture three complete pages.
    p.muted=p.raw=false;
    for (unsigned ms=5051;ms<=68000;ms++) {
        now=origin+ms;
        unsigned t=ms/500;
        p.filtered=620+(int)(t*53%215)+(t%48>=20 && t%48<40?2450:0)+(int)(t%15)*30;
        if (ms==65500) { p.page=TREND; p.filtered=3500; }
        if (ms==66000) {
            p.page=DIAG;
            nav.good=542; nav.bad=2; nav.last_msg=nav.last_fix=nav.sat_ms=now-300;
        }
        if (ms==66500) { p.page=AUDIO; p.alert_ms=40; }
        if (ms==67000) p.muted=true;
        if (ms==67500) p.page=HOME;
        lcd_poll(&nav,&p,now);
        if (ms==65990) {
            assert(pixels[238][2*61]==0xfd);
            unsigned trace=0;
            for (unsigned x=12;x<228;x++)
                for (unsigned r=84;r<=164;r++) trace+=pixels[r][2*x]==0xfd;
            assert(trace>400);
            capture("lcd-trend.rgb565");
        }
        if (ms==66490) {
            assert(pixels[238][2*121]==0x3e);
            capture("lcd-diag.rgb565");
        }
        if (ms==66990) {
            assert(pixels[238][2*181]==0x3e && pixels[110][2*15]==0x3e);
            capture("lcd-audio.rgb565");
        }
        if (ms==67490) {
            unsigned gold=0;
            for (unsigned r=50;r<68;r++) for (unsigned x=182;x<230;x++)
                gold+=pixels[r][2*x]==0xfd;
            assert(gold>10);
        }
        if (ms==67990) assert(pixels[238][2]==0x3e);
    }
    command(&p,'l',now);
    while (lines%240) lcd_poll(&nav,&p,++now);
    for (unsigned i=0;i<420;i++) lcd_poll(&nav,&p,++now);
    assert(pixels[english?215:218][2*(english?128:157)]==0x3e);
}

int main(void) {
    simulate();
    lines=0;
    awake=ready=light=reset=format=direction=invert=normal=false;
    english=true;
    simulate();
    puts("LCD SPI timing, OD status, stale fix, four pages and ZH/EN switch: PASS");
    return 0;
}
