/* STM32F103 medium density. Entries match Keil STM32F10x_MD IRQ numbering. */
.syntax unified
.cpu cortex-m3
.thumb

.section .isr_vector,"a",%progbits
.balign 256
.global __Vectors
.type __Vectors, %object
__Vectors:
    .word _estack, Reset_Handler

.macro irq name
    .weak \name
    .thumb_set \name, Default_Handler
    .word \name
.endm

    irq NMI_Handler
    irq HardFault_Handler
    irq MemManage_Handler
    irq BusFault_Handler
    irq UsageFault_Handler
    .word 0, 0, 0, 0
    irq SVC_Handler
    irq DebugMon_Handler
    .word 0
    irq PendSV_Handler
    irq SysTick_Handler

    irq WWDG_IRQHandler
    irq PVD_IRQHandler
    irq TAMPER_IRQHandler
    irq RTC_IRQHandler
    irq FLASH_IRQHandler
    irq RCC_IRQHandler
    irq EXTI0_IRQHandler
    irq EXTI1_IRQHandler
    irq EXTI2_IRQHandler
    irq EXTI3_IRQHandler
    irq EXTI4_IRQHandler
    irq DMA1_Channel1_IRQHandler
    irq DMA1_Channel2_IRQHandler
    irq DMA1_Channel3_IRQHandler
    irq DMA1_Channel4_IRQHandler
    irq DMA1_Channel5_IRQHandler
    irq DMA1_Channel6_IRQHandler
    irq DMA1_Channel7_IRQHandler
    irq ADC1_2_IRQHandler
    irq USB_HP_CAN1_TX_IRQHandler
    irq USB_LP_CAN1_RX0_IRQHandler
    irq CAN1_RX1_IRQHandler
    irq CAN1_SCE_IRQHandler
    irq EXTI9_5_IRQHandler
    irq TIM1_BRK_IRQHandler
    irq TIM1_UP_IRQHandler
    irq TIM1_TRG_COM_IRQHandler
    irq TIM1_CC_IRQHandler
    irq TIM2_IRQHandler
    irq TIM3_IRQHandler
    irq TIM4_IRQHandler
    irq I2C1_EV_IRQHandler
    irq I2C1_ER_IRQHandler
    irq I2C2_EV_IRQHandler
    irq I2C2_ER_IRQHandler
    irq SPI1_IRQHandler
    irq SPI2_IRQHandler
    irq USART1_IRQHandler
    irq USART2_IRQHandler
    irq USART3_IRQHandler
    irq EXTI15_10_IRQHandler
    irq RTCAlarm_IRQHandler
    irq USBWakeUp_IRQHandler
.size __Vectors, .-__Vectors

.section .text.Reset_Handler,"ax",%progbits
.weak Reset_Handler
.thumb_func
Reset_Handler:
    ldr r0, =_sidata
    ldr r1, =_sdata
    ldr r2, =_edata
1:  cmp r1, r2
    bhs 2f
    ldr r3, [r0], #4
    str r3, [r1], #4
    b 1b
2:  ldr r1, =_sbss
    ldr r2, =_ebss
    movs r3, #0
3:  cmp r1, r2
    bhs 4f
    str r3, [r1], #4
    b 3b
4:  bl SystemInit
    bl __libc_init_array
    bl main
    b Default_Handler
.size Reset_Handler, .-Reset_Handler

/* No crt0: supply the empty hook used by newlib's init array walker. */
.weak _init
.thumb_func
_init:
    bx lr

.global Default_Handler
.thumb_func
Default_Handler:
    b .
.section .note.GNU-stack,"",%progbits
