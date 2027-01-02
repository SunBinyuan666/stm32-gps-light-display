#include "board.h"
#include "stm32f10x.h"
#include <string.h>

uint32_t SystemCoreClock=8000000;
static volatile uint32_t ticks;
volatile unsigned rx_bytes, rx_errors;
static volatile uint16_t head,tail;
static uint8_t queue[1024];
static uint8_t pc_queue[32];
static volatile unsigned pc_head,pc_tail;
static bool adc_ready, spi_ready;
void SysTick_Handler(void);
void USART1_IRQHandler(void);
void USART2_IRQHandler(void);

void SystemInit(void) { SCB->VTOR=0x08000000; }
void SysTick_Handler(void) { ticks++; }
uint32_t millis(void) { return ticks; }

static bool wait_bit(volatile uint32_t *reg, uint32_t mask, uint32_t want) {
    for (unsigned i=0; i<500000; i++) if ((*reg & mask)==want) return true;
    return false;
}

static void clocks(void) {
    // X1 is not populated. The reset clock is the internal 8 MHz HSI.
    SystemCoreClock=8000000;
    FLASH->ACR=FLASH_ACR_PRFTBE | 2;
    // PLL source bit clear: HSI /2 x16, APB1 /2, ADC /6.
    RCC->CFGR=RCC_CFGR_PLLMULL16 | RCC_CFGR_PPRE1_DIV2 | RCC_CFGR_ADCPRE_DIV6;
    RCC->CR |= RCC_CR_PLLON;
    if (wait_bit(&RCC->CR,RCC_CR_PLLRDY,RCC_CR_PLLRDY)) {
        RCC->CFGR |= RCC_CFGR_SW_PLL;
        if (wait_bit(&RCC->CFGR,RCC_CFGR_SWS,RCC_CFGR_SWS_PLL)) {
            SystemCoreClock=64000000;
            return;
        }
    }
    RCC->CFGR &= ~RCC_CFGR_SW;
    while (RCC->CFGR & RCC_CFGR_SWS) {}
    RCC->CR &= ~RCC_CR_PLLON;
    RCC->CFGR=0;
}

enum { ANALOG=0, OUT=2, FLOATING=4, OD=6, PULL=8, AF=11 };
static void mode(GPIO_TypeDef *port, unsigned pin, unsigned cfg) {
    volatile uint32_t *cr=pin<8 ? &port->CRL : &port->CRH;
    unsigned shift=(pin%8)*4;
    *cr=(*cr & ~(15u<<shift)) | (cfg<<shift);
}
static void set(GPIO_TypeDef *port, unsigned pin, bool high) {
    port->BSRR=1u<<(high?pin:pin+16);
}
static void pullup(GPIO_TypeDef *port, unsigned pin) {
    set(port,pin,true);
    mode(port,pin,PULL);
}

static void serial_init(USART_TypeDef *u, unsigned pclk, unsigned baud) {
    u->BRR=(uint16_t)((pclk+baud/2)/baud);
    u->CR1=USART_CR1_UE | USART_CR1_TE | USART_CR1_RE;
}

void board_init(void) {
    // Reworked PCB: Q2 base goes straight to PB6, emitter is grounded.
    // Clamp low before starting PLL. Never drive this pin push-pull high.
    RCC->APB2ENR |= RCC_APB2ENR_IOPBEN;
    set(GPIOB,6,false);
    mode(GPIOB,6,OD);
    // A wake edge just before WFE may leave the PLL running.
    if ((RCC->CFGR & RCC_CFGR_SWS)!=RCC_CFGR_SWS_PLL) clocks();
    SysTick_Config(SystemCoreClock/1000);
    RCC->APB2ENR |= RCC_APB2ENR_AFIOEN | RCC_APB2ENR_IOPAEN | RCC_APB2ENR_IOPBEN |
                    RCC_APB2ENR_USART1EN | RCC_APB2ENR_ADC1EN;
    RCC->APB1ENR |= RCC_APB1ENR_USART2EN;
    AFIO->MAPR=AFIO_MAPR_SWJ_CFG_JTAGDISABLE; // keep PA13/14 SWD
    mode(GPIOA,15,FLOATING);
    mode(GPIOB,3,FLOATING);
    mode(GPIOB,4,FLOATING);
    pullup(GPIOB,8); pullup(GPIOA,12); pullup(GPIOA,8);
    mode(GPIOB,9,OUT); mode(GPIOA,11,OUT); mode(GPIOB,15,OUT);
    set(GPIOA,0,true); mode(GPIOA,0,OD);  // release nRESET
    pullup(GPIOA,1);                     // ON/OFF low = shutdown
    mode(GPIOA,9,AF); pullup(GPIOA,10);
    mode(GPIOA,2,AF); pullup(GPIOA,3);
    serial_init(USART1,SystemCoreClock,PC_BAUD);
    serial_init(USART2,SystemCoreClock==64000000 ? 32000000 : SystemCoreClock,GNSS_BAUD);
    (void)USART1->SR; (void)USART1->DR;
    (void)USART2->SR; (void)USART2->DR;
    NVIC_EnableIRQ(USART1_IRQn);
    NVIC_EnableIRQ(USART2_IRQn);
    USART1->CR1 |= USART_CR1_RXNEIE;
    USART2->CR1 |= USART_CR1_RXNEIE;

    mode(GPIOB,1,ANALOG);
    adc_ready=false;
    ADC1->SMPR2=7u<<27; // channel 9, 239.5 cycles
    ADC1->SQR3=9;
    ADC1->CR2=ADC_CR2_ADON | ADC_CR2_EXTTRIG | ADC_CR2_EXTSEL;
    uint32_t start=millis();
    while (millis()-start<2) {}
    ADC1->CR2 |= ADC_CR2_RSTCAL;
    if (!wait_bit(&ADC1->CR2,ADC_CR2_RSTCAL,0)) return;
    ADC1->CR2 |= ADC_CR2_CAL;
    adc_ready=wait_bit(&ADC1->CR2,ADC_CR2_CAL,0);
}

int light_adc(void) {
    if (!adc_ready) return -1;
    ADC1->CR2 |= ADC_CR2_SWSTART;
    if (!wait_bit(&ADC1->SR,ADC_SR_EOC,ADC_SR_EOC)) return -1;
    return (int)ADC1->DR;
}

void USART2_IRQHandler(void) {
    uint32_t sr=USART2->SR;
    uint8_t c=(uint8_t)USART2->DR;
    if (sr & (USART_SR_ORE|USART_SR_NE|USART_SR_FE|USART_SR_PE)) { rx_errors++; return; }
    if (!(sr & USART_SR_RXNE)) return;
    rx_bytes++;
    unsigned next=(head+1u)%sizeof queue;
    if (next==tail) { rx_errors++; return; }
    queue[head]=c;
    __DMB();
    head=(uint16_t)next;
}

int gnss_read(void) {
    if (head==tail) return -1;
    int c=queue[tail];
    __DMB();
    tail=(uint16_t)((tail+1u)%sizeof queue);
    return c;
}
void board_idle(void) {
    // Keep peripherals clocked. Both serial ports and the tick can wake the core.
    __disable_irq();
    if (head==tail && pc_head==pc_tail) {
        __DSB();
        __WFI();
    }
    __enable_irq();
}

void board_stop(void) {
    const uint32_t key=1u<<12; // SW2, PA12. EXTI event only, no IRQ handler.
    indicators(false,false,false,false);
    for (unsigned i=0;i<500000 && !(USART1->SR & USART_SR_TC);i++) {}
    NVIC_DisableIRQ(USART1_IRQn);
    NVIC_DisableIRQ(USART2_IRQn);
    USART2->CR1=0;
    USART1->CR1=0;
    NVIC_ClearPendingIRQ(USART1_IRQn);
    NVIC_ClearPendingIRQ(USART2_IRQn);
    ADC1->CR2=0;
    SPI1->CR1=0;
    mode(GPIOA,2,ANALOG);
    mode(GPIOA,3,ANALOG);
    set(GPIOA,1,false);
    mode(GPIOA,1,OD); // ATGM336H ON/OFF, active low
    SysTick->CTRL=0;
    SCB->ICSR=SCB_ICSR_PENDSTCLR_Msk;
    RCC->APB1ENR|=RCC_APB1ENR_PWREN;
    PWR->CR=(PWR->CR & ~PWR_CR_PDDS) | PWR_CR_LPDS | PWR_CR_CWUF;
    AFIO->EXTICR[3]&=~15u;
    EXTI->IMR&=~key;
    EXTI->RTSR&=~key;
    EXTI->FTSR|=key;
    EXTI->PR=key;
    __SEV();
    __WFE(); // Drain old events before arming the wake source.
    EXTI->EMR|=key;
    SCB->SCR|=SCB_SCR_SLEEPDEEP_Msk;
    __DSB();
    if (GPIOA->IDR & key) __WFE();
    SCB->SCR&=~SCB_SCR_SLEEPDEEP_Msk;
    __ISB();
    EXTI->EMR&=~key;
    EXTI->PR=key;
    head=tail=0;
    pc_head=pc_tail=0;
    rx_bytes=rx_errors=0;
    mode(GPIOA,1,FLOATING);
    board_init(); // Restore HSI/PLL, SysTick, serial clocks and ADC calibration.
}

void USART1_IRQHandler(void) {
    uint32_t sr=USART1->SR;
    uint8_t c=(uint8_t)USART1->DR;
    if (!(sr&USART_SR_RXNE) || (sr&(USART_SR_ORE|USART_SR_NE|USART_SR_FE|USART_SR_PE))) return;
    unsigned next=(pc_head+1u)%sizeof pc_queue;
    if (next==pc_tail) return;
    pc_queue[pc_head]=c;
    __DMB();
    pc_head=next;
}
int pc_read(void) {
    if (pc_head==pc_tail) return -1;
    int c=pc_queue[pc_tail];
    __DMB();
    pc_tail=(pc_tail+1u)%sizeof pc_queue;
    return c;
}
void pc_write(const char *s) {
    while (*s) {
        while (!(USART1->SR & USART_SR_TXE)) {}
        USART1->DR=(uint8_t)*s++;
    }
}

// Debounced held state, bits 0..2 = SW1..SW3. Poll every 10 ms.
unsigned button_state(void) {
    static unsigned last, stable, repeats;
    unsigned state=(GPIOB->IDR & (1u<<8) ? 0u : 1u)
                  | (GPIOA->IDR & (1u<<12) ? 0u : 2u)
                  | (GPIOA->IDR & (1u<<8) ? 0u : 4u);
    if (state!=last) { last=state; repeats=1; }
    else if (repeats<3) repeats++;
    if (repeats>=3) stable=state;
    return stable;
}

bool buzzer_open_drain(void) {
    return ((GPIOB->CRL >> 24) & 0xfu) == OD;
}

void indicators(bool alive, bool fix, bool dark, bool beep) {
    set(GPIOB,9,alive); set(GPIOA,11,fix); set(GPIOB,15,dark);
    // Release only in OD mode. External 1 kOhm to 3V3 supplies base current.
    set(GPIOB,6,beep && buzzer_open_drain());
}

void display_bus_init(void) {
    RCC->APB2ENR |= RCC_APB2ENR_SPI1EN;
    set(GPIOB,3,true); set(GPIOB,5,true); set(GPIOA,15,false);
    mode(GPIOB,3,OUT); mode(GPIOB,4,OUT); mode(GPIOB,5,OUT);
    // Weak pull only until the module's BL circuitry is confirmed.
    mode(GPIOA,15,PULL);
    mode(GPIOA,5,AF); mode(GPIOA,7,AF);
    // Mode 0, 8 bit MSB, TX only, PCLK2/8 (8 MHz nominal).
    SPI1->CR1=SPI_CR1_MSTR | SPI_CR1_SSM | SPI_CR1_SSI | SPI_CR1_BR_1 |
        SPI_CR1_BIDIMODE | SPI_CR1_BIDIOE | SPI_CR1_SPE;
    spi_ready=true;
}
void display_control(bool reset_n, bool backlight) {
    if (spi_ready) { set(GPIOB,5,reset_n); set(GPIOA,15,backlight); }
}
static bool spi_wait(uint16_t mask) {
    for (unsigned i=0; i<4096; i++)
        if ((SPI1->SR & mask)==SPI_SR_TXE) return true;
    return false;
}
void display_write(bool data, const uint8_t *buf, unsigned size) {
    if (!spi_ready) return;
    set(GPIOB,4,data); set(GPIOB,3,false);
    while (size--) {
        if (!spi_wait(SPI_SR_TXE)) {
            spi_ready=false;
            break;
        }
        SPI1->DR=*buf++;
    }
    if (spi_ready && !spi_wait(SPI_SR_TXE | SPI_SR_BSY))
        spi_ready=false;
    set(GPIOB,3,true);
}
