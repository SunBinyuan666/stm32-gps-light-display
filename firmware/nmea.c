#include "app.h"
#include <string.h>

static int hex(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    return -1;
}

static int digits(const char *s, int count) {
    int v = 0;
    for (int i=0; i<count; i++) {
        if (s[i]<'0' || s[i]>'9') return -1;
        v = v*10 + s[i]-'0';
    }
    return v;
}

// ddmm.mmmmmm or dddmm.mmmmmm to signed microdegrees, no float library.
static bool coord(const char *s, const char *hemi, bool lat, int32_t *out) {
    int width = lat ? 2 : 3, limit = lat ? 90 : 180;
    if (strlen(s)<(unsigned)width+2 || strlen(hemi)!=1) return false;
    int degree=digits(s,width), minute=digits(s+width,2);
    if (degree<0 || degree>limit || minute<0 || minute>=60) return false;
    s += width+2;
    int fraction=0, place=100000;
    if (*s) {
        if (*s++!='.' || !*s) return false;
        while (*s) {
            if (*s<'0' || *s>'9') return false;
            fraction += (*s++-'0')*place;
            place /= 10;
        }
    }
    if (degree==limit && (minute || fraction)) return false;
    int32_t value = degree*1000000 + (minute*1000000 + fraction + 30)/60;
    if (*hemi==(lat?'S':'W')) value=-value;
    else if (*hemi!=(lat?'N':'E')) return false;
    *out=value;
    return true;
}

static bool parse(Navigation *n, uint32_t now) {
    char *star=strchr(n->line,'*');
    if (!star || strlen(star)!=3 || star-n->line<7 || n->line[6]!=',') return false;
    int a=hex(star[1]), b=hex(star[2]), sum=0;
    if (a<0 || b<0) return false;
    for (char *p=n->line+1; p<star; ++p) sum ^= *p;
    if (sum!=16*a+b) return false;

    // Split a copy so the caller can forward the original frame, including empty fields.
    char buf[160], *f[20];
    strcpy(buf,n->line);
    buf[star-n->line]=0;
    unsigned count=1;
    f[0]=buf+1;
    for (char *p=buf; *p && count<20; p++) {
        if (*p==',') { *p=0; f[count++]=p+1; }
    }
    bool gga=!strcmp(f[0]+2,"GGA");
    if (!gga && strcmp(f[0]+2,"RMC")) return true;
    if (count<8) return false;
    if (gga) {
        unsigned len=(unsigned)strlen(f[7]);
        int sats=(len==1 || len==2) ? digits(f[7],(int)len) : -1;
        n->have_sat=sats>=0;
        if (sats>=0) { n->sats=(unsigned)sats; n->sat_ms=now; }
    }
    n->valid=false;
    if (gga) {
        if (strlen(f[6])!=1 || !strchr("1245",f[6][0])) return true;
    } else if (strcmp(f[2],"A") || (count>12 && *f[12] && strchr("NESM",*f[12]))) {
        return true;
    }
    int k=gga ? 2 : 3;
    int32_t lat,lon;
    if (strlen(f[1])<6 || digits(f[1],6)<0 || digits(f[1],2)>23 ||
        digits(f[1]+2,2)>59 || digits(f[1]+4,2)>60 ||
        !coord(f[k],f[k+1],true,&lat) || !coord(f[k+2],f[k+3],false,&lon)) return false;
    memcpy(n->utc,f[1],6);
    n->utc[6]=0;
    n->lat_e6=lat;
    n->lon_e6=lon;
    n->valid=true;
    n->last_fix=now;
    return true;
}

bool nmea_byte(Navigation *n, char c, uint32_t now) {
    if (c=='$') { n->len=0; n->collecting=true; }
    if (!n->collecting) return false;
    if (c=='\r' || c=='\n') {
        n->collecting=false;
        n->line[n->len]=0;
        if (!parse(n,now)) { n->bad++; return false; }
        n->good++;
        n->last_msg=now;
        return true;
    }
    if (n->len>=sizeof n->line-1 || c<' ' || c>'~') {
        n->collecting=false; n->bad++; return false;
    }
    n->line[n->len++]=c;
    return false;
}

const char *nav_status(const Navigation *n, uint32_t now) {
    if (!n->good || now-n->last_msg>=3500) return "NO_DATA";
    return n->valid && now-n->last_fix<3500 ? "FIX" : "NO_FIX";
}
