#pragma once
#include <stdint.h>
#include <stdbool.h>

typedef struct {
    char line[160], utc[7];
    bool valid, collecting, have_sat;
    uint16_t len;
    int32_t lat_e6, lon_e6;
    uint32_t good, bad, last_msg, last_fix, sat_ms;
    unsigned sats;
} Navigation;

typedef enum { HOME, TREND, DIAG, AUDIO, PAGE_COUNT } Page;
typedef struct {
    int filtered;
    unsigned threshold;
    uint32_t sound_ms;
    uint32_t sw1_ms;
    unsigned keys;
    Page page;
    uint8_t alert_ms, duration_ms;
    unsigned char sw1_long:1, english:1, :6;
    bool dark, muted, raw, sounding;
} Panel;

bool nmea_byte(Navigation *n, char c, uint32_t now);
const char *nav_status(const Navigation *n, uint32_t now);
void sample_light(Panel *p, unsigned adc, uint32_t now);
void command(Panel *p, char key, uint32_t now);
void panel_keys(Panel *p, unsigned held, uint32_t now);
unsigned alert_length(const Panel *p);
bool sound_on(Panel *p, uint32_t now);
void report(char out[256], const Navigation *n, const Panel *p, uint32_t now,
            unsigned bytes, unsigned errors, unsigned clock_mhz, unsigned baud);
