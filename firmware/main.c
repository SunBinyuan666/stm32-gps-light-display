#include "board.h"
#include "app.h"
#include "lcd.h"
#include <string.h>

static Navigation nav;
static Panel panel={.filtered=-1, .threshold=2000};
static char line[256];

int main(void) {
    board_init();
    lcd_init(millis());
    pc_write("# GNSS+LIGHT v3  a:timeout w:stay-awake p:page l:language t:duration r:raw m:mute c:set +/-:threshold b:beep\r\n");
    uint32_t sample=0, keys=0, log=0;
    for (;;) {
        for (int i=0;i<64;i++) {
            int c=gnss_read();
            if (c<0) break;
            if (nmea_byte(&nav,(char)c,millis()) && panel.raw) {
                pc_write(nav.line);
                pc_write("\r\n");
            }
        }
        uint32_t now=millis();
        int cmd=pc_read();
        if (cmd>=0) command(&panel,(char)cmd,now);
        if (now-keys>=10) {
            keys=now;
            panel_keys(&panel,button_state(),now);
        }
        if (now-sample>=20) {
            sample=now;
            int adc=light_adc();
            if (adc>=0) sample_light(&panel,(unsigned)adc,now);
            else { panel.filtered=-1; panel.dark=false; }
        }
        bool lit=!panel.stop_requested;
        indicators(lit && now%1000<500,lit && !strcmp(nav_status(&nav,now),"FIX"),
                   lit && panel.dark,!panel.stop_requested && sound_on(&panel,now));
        lcd_poll(&nav,&panel,now);
        if (panel.stop_requested && !panel.keys && lcd_asleep(now)) {
            board_stop();
            now=millis();
            panel_resume(&panel,&nav,now);
            lcd_init(now);
            sample=keys=log=now;
            continue;
        }
        if (now-log>=1000) {
            log=now;
            report(line,&nav,&panel,now,rx_bytes,rx_errors,SystemCoreClock/1000000,GNSS_BAUD);
            pc_write(line);
        }
        if (!lcd_drawing()) board_idle();
    }
}
