# STM32 GPS and Ambient Light Display Board

[简体中文](README.md) | [English](README.en.md)

> **⚠ Read this before ordering boards**: the buzzer circuit in the schematic and Gerber files is under-driven, and the real board only works after a small rework. The firmware targets the reworked circuit, so **the buzzer will not sound properly on an unmodified board**. See [Buzzer rework](#buzzer-rework).

![Finished device in its 3D-printed case, coordinates on screen covered](docs/images/photos/finished.jpg)

An 80 × 50 mm two-layer board, housed in a custom 3D-printed case and able to run from a battery. It receives satellite positioning signals and shows the time, latitude and longitude on a 1.33-inch screen. It also measures ambient light, and when it gets dark it turns on an LED and sounds a buzzer. The controller is an STM32F103C8T6, and the firmware works directly with registers, without HAL.

This is the individual final project for a PCB course (EEE222), by [Binyuan Sun](https://github.com/SunBinyuan666).

![3D render with illustrative component models](hardware/render/board-3d.jpg)

## Demo

Paging through the finished device: light graph, GNSS diagnostics, alert and sleep settings, then the same in English.

<img src="docs/images/photos/pages.gif" width="480" alt="Switching pages and language on the finished device">

An earlier demo, recorded before the case was made and with the four-page firmware:

<img src="docs/images/demo.gif" width="400" alt="Animation linking code to hardware, followed by real footage">

The first half of this clip is an animation with illustrative screen data. The second half is footage of the real board. The full 28-second video (captions in Chinese) is at [docs/video/pcb-demo-portrait.mp4](docs/video/pcb-demo-portrait.mp4).

## Features

- **Positioning**: parses RMC and GGA sentences from the receiver and shows UTC time, coordinates and satellite count. Old coordinates disappear after 3.5 seconds without new data.
- **Light sensing**: samples every 20 ms with filtering; a higher reading means darker. The default threshold is 2000. The board switches to dark at 2100 and back at 1900, so it does not flicker around the limit.
- **Alert**: when it gets dark, green LED4 turns on and the buzzer beeps once for 40, 80 or 120 ms. It can be muted.
- **Screen**: 240 × 240 ST7789 colour display with five pages, in Chinese or English.
- **Sleep**: hold SW2 for about 2 s to sleep and press it again to wake. Automatic sleep after 30 seconds to 30 minutes without input is available and off by default.
- **PC side**: one status line per second over USB serial. The included [monitor.py](firmware/monitor.py) plots readings, changes settings and exports CSV.

![Five screen pages in English and the sleep countdown, simulated data](firmware/lcd-preview.png)

### Buttons

| Button | Action |
|---|---|
| RST1 | Reset |
| SW1 | Short press: next page. Hold for about 0.8 s: toggle forwarding of raw receiver sentences |
| SW2 | Short press: toggle the dark alert sound. Hold for about 2 s and release: sleep. Short press while asleep: wake |
| SW3 | Home and light pages: use the current reading as the threshold. Diagnostics page: switch language. Alert page: change beep length. Sleep page: change the automatic sleep time |

Settings are kept in RAM only and return to defaults after a reset.

## Hardware

| Block | Parts |
|---|---|
| Controller | STM32F103C8T6 at 64 MHz from the internal oscillator |
| Positioning | ATGM336H-6N-74 with an external active antenna (SMA) and a coin cell for backup power |
| Light sensor | GL5506 photoresistor in a divider with 10 kΩ, on PB1 |
| Screen | KAC-1.33 IPS module, 240 × 240, ST7789, on P1 |
| Serial | CH340N, USB Type-C |
| Power | Type-C or CN1 input, regulated to 3.3 V by a TLV75733 |
| Buzzer | HNB09A03 active buzzer driven by an S8050 |

The board carries 55 components. Power traces are 0.508 mm wide, signal traces 0.254 mm, with ground pours on both layers. Crystal X1 is not fitted on the real board, and the firmware does not use it.

| Top | Bottom |
|---|---|
| ![Top](hardware/render/top.png) | ![Bottom](hardware/render/bottom.png) |

| Schematic | Layers |
|---|---|
| ![Schematic](hardware/schematic/schematic.png) | ![Layer view with exaggerated spacing](hardware/render/board-layers.jpg) |

| Board in the case | Battery on the back |
|---|---|
| ![Board front with name and student ID covered](docs/images/photos/board-in-case.jpg) | <img src="docs/images/photos/battery.jpg" width="360" alt="Lithium battery and wiring on the back of the board"> |

The lithium battery connects to CN1. **The board has no charging circuit**, so USB does not charge the battery; remove it and charge it separately.

Pin assignments and screen wiring are in the [firmware notes](firmware/README.md#接线和预期行为) (Chinese).

### 3D-printed case

The case measures 93.8 × 55.8 × 40.6 mm and consists of a base, a lid, three key rods and a debug port cover, held by four M3 screws. It leaves 18 mm under the board for the battery.

![Printed base, lid, key rods and debug port cover](docs/images/photos/printed-parts.jpg)

STL and STEP files and the build123d source are in [hardware/enclosure](hardware/enclosure/README.md), with printing and assembly notes (Chinese).

### Buzzer rework

In the original circuit, R15 (560 Ω) sits in series with the emitter of Q2, so the buzzer does not get enough drive. The real board was changed as follows:

1. Short R15 so that the emitter of Q2 connects directly to ground.
2. Run a wire from 3.3 V on H1, **with a 1 kΩ resistor in series**, to pad 2 of R14 (the BUZZER net).
3. Configure PB6 as an open-drain output: pulled low is silent, released sounds the buzzer. R14 and Q2 stay as they are.

**After the rework, do not flash older firmware that drives PB6 push-pull.** The wiring diagram is [PB6-OD.svg](firmware/PB6-OD.svg). Fix this in the schematic before ordering new boards.

## Build and flash

On Windows you need the Arm GNU toolchain 14.2, CMake ≥ 3.25, Ninja, and the Keil STM32F1xx_DFP 2.2.0 and CMSIS 5.8.0 packs (headers only, not included here). Running the tests also needs Python 3 and either MSVC or GCC.

```powershell
cd firmware
cmake --preset Release -DARM_BIN=<toolchain bin folder> -DKEIL_PACK=<Keil PACK folder> -DCMAKE_MAKE_PROGRAM=<path to ninja.exe>
cmake --build --preset Release
ctest --preset Release
```

The output is `firmware/build/gcc-release/gnss.hex`. Flash it through H1 with a J-Link or another SWD tool. The current version uses 21,836 bytes of flash and 2,848 bytes of static RAM.

You can also open `firmware/GNSS.uvprojx` in Keil. Scripts, VS Code setup and first power-on steps are in the [firmware notes](firmware/README.md) (Chinese).

## Repository layout

```
firmware/              Firmware source, tests, PC monitor
hardware/schematic/    Schematic
hardware/gerber/       Gerber, drill and flying-probe files (exported 2026-12-14)
hardware/render/       Board images
hardware/enclosure/    3D-printed case: STL, STEP, source
hardware/bom.csv       Bill of materials with LCSC part numbers
hardware/pick-and-place.csv   Placement data
docs/                  Demo video, photos and images
demo-video/            Source code of the demo video
```

## Known issues

- The buzzer circuit needs the rework described above.
- Decoupling capacitor C8 is 4.4 mm from the controller's 3.3 V pin, farther than the other three. It could move closer in a new revision.
- The schematic was exported on 2026-12-09 and the Gerber files on 2026-12-14; a few traces changed in between.
- Sleep current and battery life have not been measured. The red power LED is wired to 3.3 V and stays on during sleep.
- The small lettering on the case did not print clearly.
- The EasyEDA project source is not included.
- The student ID, name, university name and crest were removed from the top silkscreen Gerber. Copper, solder mask and drill files match the originals.

## Notes and licence

The firmware, case and demo video were made with AI assistance.

No licence has been chosen for the project's own code, hardware and case design yet, so all rights are reserved for now. Sources and licences of third-party material are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
