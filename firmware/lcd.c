#include "lcd.h"
#include "board.h"
#include "lcd_zh.h"
#include <stdio.h>
#include <string.h>

#if LCD_ROW_START < 0 || LCD_ROW_START > 80 || (LCD_MADCTL & 0x20)
#error Select an untransposed 240x240 window inside 240x320 GRAM
#endif

enum { WIDTH=240, HEIGHT=240, REFRESH_MS=400, SAMPLES=120, STEP_MS=500,
       CHART_W=216, TOP=84, BOTTOM=164, GAP=255 };
enum { BG=0x08e4, INK=0xf7df, MUTED=0x8d35, TEAL=0x3ef6, GOLD=0xfda8,
       RED=0xfacb, LINE=0x2209, TRACK=0x2a6b };

typedef struct {
    int sample;
    unsigned threshold;
    uint16_t accent, duration;
    uint16_t timeout, remaining;
    char time_label[8], countdown_label[8];
    uint8_t plot[CHART_W], threshold_y;
    char low[8], high[8], stats[5][12];
    char state[8], sats[4], utc[9], lat[14], lon[14], adc[12], limit[12];
    bool dark, muted, raw, od, english;
    Page page;
} Screen;

static Screen screen;
static int16_t history[SAMPLES];
static unsigned head;
static uint32_t history_ms;
static uint8_t row[WIDTH*2];
static unsigned y;
static uint32_t since;
static enum { RESET_LOW, RESET_HIGH, WAKING, DRAW, IDLE, ASLEEP } phase;
static bool visible;

// Advance on every page. A lost ADC sample creates a gap, never a false zero.
static void history_tick(int value, uint32_t now) {
    uint32_t steps=(now-history_ms)/STEP_MS;
    if (!steps) return;
    history_ms+=steps*STEP_MS;
    if (steps>SAMPLES) steps=SAMPLES;
    while (steps) {
        history[head]=(int16_t)(steps==1 ? value : -1);
        head=(head+1)%SAMPLES;
        steps--;
    }
}

static uint8_t ordinate(unsigned value) {
    return (uint8_t)(BOTTOM-value*(BOTTOM-TOP)/4095);
}

static void chart_snapshot(void) {
    int low=4096, high=-1;
    for (unsigned x=0;x<CHART_W;x++) {
        int v=history[(head+x*SAMPLES/CHART_W)%SAMPLES];
        screen.plot[x]=(v<0) ? GAP : ordinate((unsigned)v);
        if (v>=0 && v<low) low=v;
        if (v>high) high=v;
    }
    screen.threshold_y=ordinate(screen.threshold);
    if (high<0) {
        strcpy(screen.low,"----");
        strcpy(screen.high,"----");
    } else {
        snprintf(screen.low,sizeof screen.low,"%4d",low);
        snprintf(screen.high,sizeof screen.high,"%4d",high);
    }
}

// Five column, seven row glyphs. Bit zero is the top pixel.
static const uint8_t digits[10][5]={
    {62,65,65,65,62},{0,66,127,64,0},{98,81,73,73,70},{34,65,73,73,54},
    {24,20,18,127,16},{39,69,69,69,57},{62,73,73,73,50},{1,113,9,5,3},
    {54,73,73,73,54},{38,73,73,73,62}
};
static const uint8_t caps[26][5]={
    {126,9,9,9,126},{127,73,73,73,54},{62,65,65,65,34},{127,65,65,34,28},
    {127,73,73,73,65},{127,9,9,9,1},{62,65,73,73,122},{127,8,8,8,127},
    {0,65,127,65,0},{32,64,65,63,1},{127,8,20,34,65},{127,64,64,64,64},
    {127,2,12,2,127},{127,4,8,16,127},{62,65,65,65,62},{127,9,9,9,6},
    {62,65,81,33,94},{127,9,25,41,70},{38,73,73,73,50},{1,1,127,1,1},
    {63,64,64,64,63},{31,32,64,32,31},{127,32,24,32,127},{99,20,8,20,99},
    {3,4,120,4,3},{97,81,73,69,67}
};

static const uint8_t *glyph(char c) {
    static const uint8_t colon[]={0,54,54,0,0}, dot[]={0,96,96,0,0};
    static const uint8_t dash[]={8,8,8,8,8}, blank[]={0,0,0,0,0};
    static const uint8_t plus[]={8,8,62,8,8};
    static const uint8_t slash[]={64,48,8,6,1};
    if (c=='/') return slash;
    if (c=='+') return plus;
    if (c>='A' && c<='Z') return caps[c-'A'];
    if (c>='0' && c<='9') return digits[c-'0'];
    return c==':' ? colon : c=='.' ? dot : c=='-' ? dash : blank;
}

static void span(unsigned x, unsigned width, uint16_t color) {
    for (unsigned i=x; i<WIDTH && i-x<width; i++) {
        row[2*i]=(uint8_t)(color>>8);
        row[2*i+1]=(uint8_t)color;
    }
}

static void text(unsigned x, unsigned top, unsigned scale, uint16_t color,
                 const char *str) {
    if (y<top || y-top>=7*scale) return;
    unsigned mask=1u<<((y-top)/scale);
    while (*str && x<WIDTH) {
        const uint8_t *g=glyph(*str++);
        for (unsigned col=0;col<5;col++)
            if (g[col]&mask) span(x+scale*col,scale,color);
        x+=scale*6;
    }
}

// Four coverage levels on the solid background, one scan line at a time.
static uint16_t mix_bg(uint16_t color, unsigned weight) {
    unsigned fg=(unsigned)color, bg=BG;
    unsigned r=((fg>>11)*weight+(bg>>11)*(3-weight)+1)/3;
    unsigned g=(((fg>>5)&63)*weight+((bg>>5)&63)*(3-weight)+1)/3;
    unsigned b=((fg&31)*weight+(bg&31)*(3-weight)+1)/3;
    return (uint16_t)((r<<11) | (g<<5) | b);
}

static void zh(unsigned x, unsigned top, uint16_t color, const uint8_t *ids) {
    if (y<top || y-top>=ZH_ROWS) return;
    const uint16_t palette[]={BG,mix_bg(color,1),mix_bg(color,2),color};
    while (*ids) {
        uint32_t bits=zh_rows[*ids++-1][y-top];
        for (unsigned col=0;bits;col++,bits>>=2)
            if (bits&3u) span(x+col,1,palette[bits&3u]);
        x+=ZH_ADVANCE;
    }
}

static void label(unsigned x, unsigned top, uint16_t color, const char *en, const uint8_t *cn) {
    if (screen.english) text(x,top,2,color,en);
    else zh(x,top-2,color,cn);
}

static void fix_label(unsigned x) {
    label(x,14,screen.accent,screen.state,
          screen.accent==TEAL ? Z_FIX : screen.accent==RED ? Z_LOST : Z_SEARCH);
}

static void raw_label(unsigned x, unsigned top) {
    zh(x,top,screen.raw?TEAL:MUTED,screen.raw?Z_RAW:Z_STD);
}

static void position(char *dest, int32_t value, char pos, char neg) {
    unsigned mag=(unsigned)(value<0 ? -value : value);
    snprintf(dest,14,"%3u.%06u %c",mag/1000000,mag%1000000,value<0?neg:pos);
}

static void snapshot(const Navigation *n, const Panel *p, uint32_t now) {
    screen.page=p->page;
    screen.english=p->english;
    screen.duration=(uint16_t)alert_length(p);
    screen.remaining=(uint16_t)countdown(p,now);
    screen.timeout=(uint16_t)timeout_seconds(p);
    if (screen.remaining)
        snprintf(screen.countdown_label,sizeof screen.countdown_label,"%2u",(unsigned)screen.remaining);
    if (p->page==SLEEP_SETTINGS)
        snprintf(screen.time_label,sizeof screen.time_label,"%u",screen.timeout>=60 ?
                 screen.timeout/60u : (unsigned)screen.timeout);
    const char *status=nav_status(n,now);
    bool fix=!strcmp(status,"FIX"), lost=!strcmp(status,"NO_DATA");
    screen.accent=fix ? TEAL : lost ? RED : GOLD;
    strcpy(screen.state,fix ? "FIX" : lost ? "NO DATA" : "NO FIX");
    if (n->have_sat && now-n->sat_ms<3500)
        snprintf(screen.sats,sizeof screen.sats,"%02u",n->sats);
    else strcpy(screen.sats,"--");
    if (fix) {
        snprintf(screen.utc,sizeof screen.utc,"%.2s:%.2s:%.2s",
                 n->utc,n->utc+2,n->utc+4);
        position(screen.lat,n->lat_e6,'N','S');
        position(screen.lon,n->lon_e6,'E','W');
    } else {
        strcpy(screen.utc,"--:--:--");
        strcpy(screen.lat,"---.------");
        strcpy(screen.lon,"---.------");
    }
    screen.sample=p->filtered;
    screen.threshold=p->threshold;
    screen.dark=p->dark;
    screen.muted=p->muted;
    screen.raw=p->raw;
    screen.od=buzzer_open_drain();
    if (screen.sample<0) strcpy(screen.adc,"----");
    else snprintf(screen.adc,sizeof screen.adc,"%4u",(unsigned)p->filtered);
    snprintf(screen.limit,sizeof screen.limit,"%4u",p->threshold);
    if (screen.page==TREND) chart_snapshot();
    if (screen.page==DIAG) {
        unsigned long counts[]={rx_bytes,n->good,n->bad,rx_errors};
        for (unsigned i=0;i<4;i++) snprintf(screen.stats[i],12,"%10lu",counts[i]);
        unsigned age=(now-n->last_msg)/100;
        if (!n->good) strcpy(screen.stats[4],"        --");
        else if (age>=10000) strcpy(screen.stats[4],"    1000S+");
        else snprintf(screen.stats[4],12,"%7u.%uS",age/10,age%10);
    }
}

static void home(void) {
    if (y>=16 && y<26) span(12,10,screen.accent);
    fix_label(30);
    label(156,14,MUTED,"SAT",Z_SAT);
    text(206,14,2,INK,screen.sats);
    if (y==134) span(12,216,LINE);
    text(12,54,2,MUTED,"UTC");
    text(67,49,3,INK,screen.utc);
    label(12,85,MUTED,"LAT",Z_LAT);
    text(67,85,2,INK,screen.lat);
    label(12,110,MUTED,"LON",Z_LON);
    text(67,110,2,INK,screen.lon);
    label(12,146,GOLD,"ADC",Z_VALUE);
    text(57,146,2,INK,screen.adc);
    label(128,146,MUTED,"SET",Z_LIMIT);
    text(182,146,2,INK,screen.limit);
    if (y>=173 && y<184) {
        span(12,216,TRACK);
        if (screen.sample>=0) span(12,(unsigned)screen.sample*216/4095,GOLD);
    }
    if (y>=169 && y<188) span(12+screen.threshold*213/4095,3,INK);
    if (!screen.english) {
        zh(12,189,MUTED,Z_BRIGHT);
        zh(212,189,MUTED,Z_DIM);
        zh(12,213,screen.sample<0?RED:GOLD,screen.sample<0?Z_ERROR:screen.dark?Z_DARK:Z_LIGHT);
        zh(67,213,screen.muted?MUTED:TEAL,screen.muted?Z_MUTE:Z_BEEP);
        text(126,215,2,screen.od?TEAL:RED,screen.od?"OD":"XX");
        raw_label(178,213);
        return;
    }
    text(12,192,1,MUTED,"BRIGHT");
    text(205,192,1,MUTED,"DARK");
    text(12,218,2,screen.sample<0 ? RED : GOLD,
         screen.sample<0 ? "ERROR" : screen.dark ? "DARK" : "LIGHT");
    text(96,218,2,screen.muted ? MUTED : TEAL,screen.muted ? "MUTE" : "BEEP");
    text(155,218,2,screen.od ? TEAL : RED,screen.od ? "OD" : "XX");
    text(194,218,2,screen.raw ? TEAL : MUTED,screen.raw ? "RAW" : "STD");
}

static void trend(void) {
    label(12,14,GOLD,"LIGHT",Z_TREND);
    if (screen.english) {
        text(158,14,2,MUTED,"60 SEC");
        text(12,44,1,MUTED,"ADC NOW");
        text(144,44,1,MUTED,"SET POINT");
    } else {
        text(182,14,2,MUTED,"60");
        zh(212,12,MUTED,Z_SECONDS);
        zh(12,39,MUTED,Z_CURRENT);
        zh(144,39,MUTED,Z_LIMIT);
    }
    text(12,screen.english?56:59,3,INK,screen.adc);
    text(144,screen.english?56:59,3,TEAL,screen.limit);
    if (y>=TOP && y<=BOTTOM) {
        if ((y-TOP)%20==0) span(12,CHART_W,LINE);
        for (unsigned x=0;x<CHART_W;x++) {
            if (x%54==0) span(12+x,1,LINE);
            if (y==screen.threshold_y && x%8<5) span(12+x,1,TEAL);
            unsigned a=screen.plot[x];
            if (a==GAP) continue;
            unsigned b=x ? screen.plot[x-1] : GAP;
            if (b==GAP) b=a;
            unsigned lo=a<b?a:b, hi=a>b?a:b;
            if (y<=hi+1 && y+1>=lo) span(12+x,1,GOLD);
        }
    }
    if (screen.english) {
        text(12,170,1,MUTED,"-60S");
        text(211,170,1,MUTED,"NOW");
    } else {
        text(12,168,2,MUTED,"60");
        zh(39,166,MUTED,Z_AGO);
        zh(195,166,MUTED,Z_NOW);
    }
    label(12,187,MUTED,"MIN",Z_MIN);
    text(56,187,2,INK,screen.low);
    label(134,187,MUTED,"MAX",Z_MAX);
    text(182,187,2,INK,screen.high);
    if (!screen.english) {
        text(12,215,2,MUTED,"SW3");
        zh(52,213,MUTED,Z_SET);
        zh(112,213,screen.muted?GOLD:TEAL,screen.muted?Z_MUTE:Z_BEEP);
        raw_label(178,213);
        return;
    }
    text(12,218,1,MUTED,"SW1 NEXT   SW3 SET");
    text(155,218,1,screen.muted?GOLD:TEAL,screen.muted?"MUTE":"BEEP");
    text(211,218,1,screen.raw?TEAL:MUTED,screen.raw?"RAW":"STD");
}

static void diagnostics(void) {
    label(12,14,INK,"GNSS",Z_DIAG);
    fix_label(screen.english?146:178);
    label(12,50,MUTED,"SAT",Z_SAT);
    text(64,50,2,INK,screen.sats);
    if (screen.english)
        text(134,50,2,screen.raw ? TEAL : MUTED,screen.raw?"RAW ON":"RAW OFF");
    else {
        zh(113,48,screen.muted?GOLD:TEAL,screen.muted?Z_MUTE:Z_BEEP);
        raw_label(178,48);
    }
    static const char *const labels[]={"RX BYTE","NMEA OK","BAD","RX ERR","AGE"};
    static const uint8_t *const han[]={Z_RX,Z_OK,Z_BAD,Z_UART,Z_AGE};
    for (unsigned i=0;i<5;i++) {
        unsigned top=79+i*26;
        label(12,top,MUTED,labels[i],han[i]);
        bool error=(i==2 || i==3) && strcmp(screen.stats[i],"         0");
        text(110,top,2,error?GOLD:i==4?screen.accent:INK,screen.stats[i]);
    }
    if (screen.english) {
        text(12,218,1,MUTED,"HOLD SW1 RAW");
        text(98,218,1,screen.muted?GOLD:TEAL,screen.muted?"MUTE":"BEEP");
        text(152,215,2,TEAL,"SW3");
        zh(195,213,TEAL,Z_CHINESE);
    } else {
        zh(12,213,MUTED,Z_HOLD);
        text(49,215,2,MUTED,"SW1");
        zh(87,213,MUTED,Z_FORWARD);
        text(158,215,2,TEAL,"SW3 EN");
    }
}

static void audio_page(void) {
    label(12,14,INK,"ALERT",Z_AUDIO);
    if (screen.english) text(144,14,2,screen.raw?TEAL:MUTED,screen.raw?"RAW":"STD");
    else raw_label(134,12);
    text(206,14,2,screen.od?TEAL:RED,screen.od?"OD":"XX");
    label(12,52,MUTED,"DARK ALERT",Z_ALERT);
    label(screen.english?182:195,52,screen.muted?GOLD:TEAL,screen.muted?"MUTE":"BEEP",screen.muted?Z_MUTE:Z_BEEP);
    if (screen.english) text(12,87,1,MUTED,"DURATION IN MS");
    else {
        zh(12,79,MUTED,Z_DURATION);
        zh(195,79,MUTED,Z_MS);
    }
    for (unsigned i=0;i<3;i++) {
        unsigned x=12+74*i;
        bool selected=screen.duration==40*(i+1);
        if (y>=104 && y<149) span(x,68,selected?TEAL:TRACK);
        text(x+(i==2?8:17),116,3,selected?BG:INK,i==0?"40":i==1?"80":"120");
    }
    text(12,166,2,MUTED,"SW2");
    label(82,166,INK,screen.muted?"UNMUTE":"MUTE",screen.muted?Z_UNMUTE:Z_MUTE);
    text(12,189,2,MUTED,"SW3");
    label(82,189,INK,"DURATION",Z_CHANGE);
    if (screen.english) text(12,215,2,MUTED,"SW1   SLEEP SETUP");
    else {
        text(12,215,2,MUTED,"SW1");
        zh(82,213,MUTED,Z_SLEEP);
    }
}

static void sleep_page(void) {
    label(12,14,INK,"SLEEP SETUP",Z_SLEEP);
    text(194,14,2,TEAL,"5/5");
    label(12,55,MUTED,"AUTO",Z_AUTO);
    if (!screen.timeout) label(screen.english?194:195,55,TEAL,"OFF",Z_OFF);
    else {
        text(strlen(screen.time_label)>1?145:163,51,3,TEAL,screen.time_label);
        if (screen.timeout>=60) label(194,55,TEAL,"MIN",Z_MINUTE);
        else label(screen.english?194:212,55,TEAL,"SEC",Z_SECONDS);
    }
    text(12,86,2,INK,"SW3");
    label(67,86,INK,"SET TIMEOUT",Z_TIMEOUT);
    if (y==112) span(12,216,LINE);
    if (screen.english) {
        text(12,127,2,INK,"HOLD SW2 2S");
        text(169,127,2,TEAL,"SLEEP");
        text(12,156,2,INK,"TAP SW2");
        text(182,156,2,TEAL,"WAKE");
        text(12,187,1,GOLD,"GPS AND ALERTS PAUSE IN SLEEP");
    } else {
        zh(12,125,INK,Z_HOLD);
        text(52,127,2,INK,"SW2  2");
        zh(128,125,INK,Z_SECONDS);
        zh(195,125,TEAL,Z_STOP);
        zh(12,154,INK,Z_TAP);
        text(52,156,2,INK,"SW2");
        zh(195,154,TEAL,Z_WAKE);
        zh(12,185,GOLD,Z_PAUSE);
    }
    text(12,215,2,MUTED,"SW1");
    label(67,215,MUTED,"HOME",Z_HOME);
}

static void render(void) {
    span(0,WIDTH,BG);
    uint16_t color=screen.page==TREND ? GOLD : screen.page>=AUDIO ? TEAL : screen.accent;
    if (y<4) span(0,WIDTH,color);
    if (y>=237) {
        for (unsigned i=0;i<PAGE_COUNT;i++)
            span(i*(WIDTH/PAGE_COUNT),WIDTH/PAGE_COUNT-2,i==screen.page?color:TRACK);
        return;
    }
    if (screen.remaining && y>=208) {
        if (y==208) span(12,216,GOLD);
        if (screen.english) {
            text(12,215,2,GOLD,"SLEEP");
            text(80,215,2,GOLD,screen.countdown_label);
            text(105,215,2,GOLD,"S");
            text(129,218,1,INK,"ANY KEY CANCELS");
        } else {
            text(12,215,2,GOLD,screen.countdown_label);
            zh(40,213,GOLD,Z_UNTIL);
            zh(160,213,INK,Z_CANCEL);
        }
        return;
    }
    if (y==37 || y==208) span(12,216,LINE);
    switch (screen.page) {
    case TREND: trend(); break;
    case DIAG: diagnostics(); break;
    case AUDIO: audio_page(); break;
    case SLEEP_SETTINGS: sleep_page(); break;
    case HOME: case PAGE_COUNT: home(); break;
    }
}

static void command8(uint8_t opcode) {
    display_write(false,&opcode,1);
}

static void parameter(uint8_t opcode, uint8_t value) {
    command8(opcode);
    display_write(true,&value,1);
}

static void send_row(void) {
    static const uint8_t columns[]={0,0,0,WIDTH-1};
    unsigned r=y+LCD_ROW_START;
    uint8_t rows[]={(uint8_t)(r>>8),(uint8_t)r,(uint8_t)(r>>8),(uint8_t)r};
    command8(0x2a);
    display_write(true,columns,sizeof columns);
    command8(0x2b);
    display_write(true,rows,sizeof rows);
    command8(0x2c);
    display_write(true,row,sizeof row);
}

void lcd_init(uint32_t now) {
    history_ms=now;
    head=0;
    for (unsigned i=0;i<SAMPLES;i++) history[i]=-1;
    display_bus_init();
    display_control(false,false);
    visible=false;
    phase=RESET_LOW;
    since=now;
}

bool lcd_drawing(void) { return phase==DRAW; }

bool lcd_asleep(uint32_t now) {
    // Leave time for SLPIN before SLPOUT, reset or stopping the system tick.
    return phase==ASLEEP && now-since>=150;
}

// Timed initialization and one independent scan line per main-loop iteration.
// No waiting for the panel during reset or sleep-out, even with P1 unplugged.
void lcd_poll(const Navigation *nav, const Panel *panel, uint32_t now) {
    history_tick(panel->filtered,now);
    uint32_t elapsed=now-since;
    switch (phase) {
    case RESET_LOW:
        if (elapsed<20) return;
        display_control(true,false);
        phase=RESET_HIGH;
        break;
    case RESET_HIGH:
        if (elapsed<150) return;
        command8(0x11); // SLPOUT
        phase=WAKING;
        break;
    case WAKING:
        if (elapsed<150) return;
        parameter(0x3a,0x55); // 16-bit RGB565
        parameter(0x36,LCD_MADCTL);
        command8(LCD_INVERT ? 0x21 : 0x20);
        command8(0x13); // normal display
        phase=IDLE;
        since=now-REFRESH_MS;
        return;
    case IDLE:
        if (panel->stop_requested) {
            display_control(true,false);
            command8(0x28); // DISPOFF
            command8(0x10); // SLPIN
            visible=false;
            phase=ASLEEP;
            break;
        }
        if (elapsed<REFRESH_MS && screen.page==panel->page && screen.english==panel->english &&
            screen.timeout==timeout_seconds(panel) && screen.remaining==countdown(panel,now) &&
            screen.muted==panel->muted && screen.raw==panel->raw &&
            screen.duration==alert_length(panel) && screen.threshold==panel->threshold) return;
        snapshot(nav,panel,now);
        y=0;
        phase=DRAW;
        break;
    case ASLEEP:
        if (panel->stop_requested || !lcd_asleep(now)) return;
        command8(0x11);
        phase=WAKING;
        break;
    case DRAW:
        render();
        send_row();
        if (++y==HEIGHT) {
            if (!visible) {
                command8(0x29);
                display_control(true,true);
                visible=true;
            }
            phase=IDLE;
        }
        return;
    }
    since=now;
}
