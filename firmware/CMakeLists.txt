cmake_minimum_required(VERSION 3.25)
project(gnss LANGUAGES C ASM)

set(KEIL_PACK "C:/Keil_v5/ARM/PACK" CACHE PATH "Local CMSIS and STM32F1 pack root")
set(ldscript "${CMAKE_CURRENT_SOURCE_DIR}/STM32F103C8TX.ld")
add_executable(gnss board.c main.c app.c nmea.c lcd.c startup_gnss.S)
set_target_properties(gnss PROPERTIES SUFFIX ".elf" LINK_DEPENDS "${ldscript}")
target_include_directories(gnss SYSTEM PRIVATE
    "${KEIL_PACK}/Keil/STM32F1xx_DFP/2.2.0/Device/Include"
    "${KEIL_PACK}/ARM/CMSIS/5.8.0/CMSIS/Core/Include")
target_compile_definitions(gnss PRIVATE STM32F10X_MD)
target_compile_options(gnss PRIVATE -Os -ffunction-sections -fdata-sections
    "$<$<COMPILE_LANGUAGE:C>:-std=c11;-Wall;-Wextra;--specs=nano.specs>")
# Allow legacy C imports without weakening diagnostics for the existing sources.
option(GCC14_LEGACY_C "Relax GCC 14 diagnostics for old ARMCC C sources" OFF)
if(GCC14_LEGACY_C)
    target_compile_options(gnss PRIVATE
        "$<$<COMPILE_LANGUAGE:C>:-Wno-incompatible-pointer-types;-Wno-implicit-function-declaration;-Wno-implicit-int>")
endif()
target_link_options(gnss PRIVATE -nostartfiles --specs=nano.specs --specs=nosys.specs
    "-T${ldscript}" -Wl,-z,noexecstack,--gc-sections,-Map=gnss.map,--print-memory-usage)
add_custom_command(TARGET gnss POST_BUILD
    BYPRODUCTS gnss.hex gnss.bin
    COMMAND "${ARM_objcopy}" -O ihex "$<TARGET_FILE:gnss>" gnss.hex
    COMMAND "${ARM_objcopy}" -O binary "$<TARGET_FILE:gnss>" gnss.bin
    COMMAND "${ARM_size}" "$<TARGET_FILE:gnss>" VERBATIM)

include(CTest)
if(BUILD_TESTING)
    find_program(PYTHON_HOST NAMES python python3 REQUIRED)
    foreach(check image application lcd)
        add_test(NAME ${check} COMMAND "${PYTHON_HOST}" -B
            "${CMAKE_CURRENT_SOURCE_DIR}/scripts/check.py" ${check} "${ARM_nm}")
    endforeach()
endif()
