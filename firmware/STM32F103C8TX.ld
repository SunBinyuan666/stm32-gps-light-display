ENTRY(Reset_Handler)
MEMORY
{
    FLASH (rx) : ORIGIN = 0x08000000, LENGTH = 64K
    RAM (rwx)  : ORIGIN = 0x20000000, LENGTH = 20K
}
_estack = ORIGIN(RAM) + LENGTH(RAM);
SECTIONS
{
    .text : {
        KEEP(*(.isr_vector))
        __Vectors_End = .;
        *(.text .text.*)
        *(.rodata .rodata.*)
        . = ALIGN(4);
    } > FLASH
    ASSERT(__Vectors == ORIGIN(FLASH) && __Vectors_End - __Vectors == 59 * 4,
           "Unexpected vector address or medium density table length")
    .ARM.extab : { *(.ARM.extab*) } > FLASH
    .ARM.exidx : {
        __exidx_start = .;
        *(.ARM.exidx*)
        __exidx_end = .;
    } > FLASH
    .preinit_array (READONLY) : {
        __preinit_array_start = .;
        KEEP(*(.preinit_array*))
        __preinit_array_end = .;
    } > FLASH
    .init_array (READONLY) : {
        __init_array_start = .;
        KEEP(*(SORT_BY_INIT_PRIORITY(.init_array.*)))
        KEEP(*(.init_array))
        __init_array_end = .;
    } > FLASH
    .data : {
        . = ALIGN(4);
        _sdata = .;
        *(.data .data.*)
        . = ALIGN(4);
        _edata = .;
    } > RAM AT> FLASH
    _sidata = LOADADDR(.data);
    .bss (NOLOAD) : {
        . = ALIGN(4);
        _sbss = .;
        *(.bss .bss.* COMMON)
        . = ALIGN(8);
        _ebss = .;
        end = .;
        _end = .;
    } > RAM
    /* Keep the physical MSP and the memory report relative to the whole chip. */
    ASSERT(_sidata + SIZEOF(.data) - ORIGIN(FLASH) <= LENGTH(FLASH) * 4 / 5,
           "Flash exceeds 80 percent of 64 KiB")
    ASSERT(_end - ORIGIN(RAM) + 2048 <= LENGTH(RAM) * 4 / 5,
           "RAM including 2 KiB for stack and heap exceeds 80 percent of 20 KiB")
}
