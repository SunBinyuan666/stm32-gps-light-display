#pragma once
#include "app.h"

// KAC-1.33, ST7789, portrait mapping. Verify against the actual glass.
#define LCD_ROW_START 0    // other common 240x240 window starts at row 80
#define LCD_MADCTL    0x00 // bit 3: BGR; bits 7 and 6: flip Y and X
#define LCD_INVERT    1    // IPS panels commonly require INVON

void lcd_init(uint32_t now);
bool lcd_drawing(void);
bool lcd_asleep(uint32_t now);
void lcd_poll(const Navigation *nav, const Panel *panel, uint32_t now);
