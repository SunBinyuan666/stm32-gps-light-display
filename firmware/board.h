#pragma once
#include <stdint.h>
#include <stdbool.h>
#define GNSS_BAUD 115200u
#define PC_BAUD 115200u
void board_init(void);
uint32_t millis(void);
extern uint32_t SystemCoreClock;
extern volatile unsigned rx_bytes, rx_errors;
int gnss_read(void);
void board_idle(void);
void board_stop(void);
int pc_read(void);
void pc_write(const char *s);
int light_adc(void);
unsigned button_state(void);
bool buzzer_open_drain(void);
void indicators(bool alive, bool fix, bool dark, bool beep);
// P1 LCD bus. PA15 selects a weak pull for the BL input.
void display_bus_init(void);
void display_control(bool reset_n, bool backlight);
void display_write(bool data, const uint8_t *buf, unsigned size);
