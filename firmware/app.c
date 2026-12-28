#include "app.h"
#include <stdio.h>
#include <string.h>

unsigned alert_length(const Panel *p) {
    return p->alert_ms ? p->alert_ms : 120;
}

static void beep(Panel *p, uint32_t now, unsigned duration) {
    p->sounding=true;
    p->sound_ms=now;
    p->duration_ms=(uint8_t)duration;
}

void sample_light(Panel *p, unsigned adc, uint32_t now) {
    // GL5506 is the lower arm. Darkness raises PB1 voltage.
    if (p->filtered<0) p->filtered=(int)adc;
    else p->filtered=(7*p->filtered+(int)adc+4)/8;
    if (!p->dark && p->filtered>=(int)p->threshold+100) {
        p->dark=true;
        if (!p->muted) beep(p,now,alert_length(p));
    } else if (p->filtered<=(int)p->threshold-100) p->dark=false;
}

void command(Panel *p, char key, uint32_t now) {
    switch (key) {
    case 'r': p->raw=!p->raw; break;
    case 'm': p->muted=!p->muted; p->sounding=false; break;
    case 'b': beep(p,now,120); break; // Keep the bench-test command unchanged.
    case 'p': p->page=(Page)((p->page+1)%PAGE_COUNT); break;
    case 'l': p->english=!p->english; break;
    case 't':
        p->alert_ms=(uint8_t)(alert_length(p)%120+40);
        if (!p->muted) beep(p,now,p->alert_ms);
        break;
    case 'c':
        if (p->filtered>=100 && p->filtered<=3995) p->threshold=(unsigned)p->filtered;
        break;
    case '+': if (p->threshold<=3895) p->threshold+=100; break;
    case '-': if (p->threshold>=200) p->threshold-=100; break;
    }
}

void panel_keys(Panel *p, unsigned held, uint32_t now) {
    unsigned pressed=held & ~p->keys;
    if (pressed&1u) { p->sw1_ms=now; p->sw1_long=false; }
    if ((p->keys&1u) && !p->sw1_long) {
        if (now-p->sw1_ms>=800) {
            command(p,'r',now);
            p->sw1_long=true;
        } else if (!(held&1u)) command(p,'p',now);
    }
    if (pressed&2u) command(p,'m',now);
    if (pressed&4u) {
        if (p->page==AUDIO) command(p,'t',now);
        else if (p->page==DIAG) command(p,'l',now);
        else if (p->page==HOME || p->page==TREND) command(p,'c',now);
    }
    p->keys=held;
}

bool sound_on(Panel *p, uint32_t now) {
    if (now-p->sound_ms>=p->duration_ms) p->sounding=false;
    return p->sounding;
}

static void decimal(char *buf, int32_t v) {
    unsigned absval=(unsigned)(v<0 ? -v : v);
    sprintf(buf,"%s%u.%06u",v<0?"-":"",absval/1000000,absval%1000000);
}

void report(char out[256], const Navigation *n, const Panel *p, uint32_t now,
            unsigned bytes, unsigned errors, unsigned clock_mhz, unsigned baud) {
    const char *status=nav_status(n,now);
    bool fix=!strcmp(status,"FIX");
    char lat[16]="-", lon[16]="-", sat[5]="-";
    if (fix) { decimal(lat,n->lat_e6); decimal(lon,n->lon_e6); }
    if (n->have_sat && now-n->sat_ms<3500) sprintf(sat,"%u",n->sats);
    snprintf(out,256,"@%lu,%s,%s,%s,%s,%s,%d,%u,%d,%d,%d,%u,%lu,%lu,%u,%u,%u\r\n",
        (unsigned long)now,status,fix?n->utc:"-",lat,lon,sat,p->filtered,
        p->threshold,p->dark,p->muted,p->raw,bytes,(unsigned long)n->good,
        (unsigned long)n->bad,errors,clock_mhz,baud);
}
