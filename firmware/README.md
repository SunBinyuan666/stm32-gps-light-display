# STM32F103C8T6 卫星定位与光照调试板

PB6 开漏返修版（OD）

**此方案与抬脚、割线、换 MOS 管的方案互斥。** 仅限 Q2 还是 S8050、PB6 和基极原走线完好、R14 仍为 10 kΩ 的板。用原板先烧录新版，再检查 LCD 下方 BEEP/MUTE 与 STD/RAW 之间有绿色 OD。OD 代表读回的 PB6 是开漏输出，不能证明焊接正确。若显示 XX 或没有 OD，保持 R15 原样。

1. 拔掉 USB、调试器、电池等所有电源。参照[开漏版接线图](PB6-OD.svg)，新加一根串联 1 kΩ 的绝缘飞线，从主板 H1 的 3V3 脚接到 R14 的 2 号焊盘（BUZZER，靠 Q2 一侧）。电阻在飞线中间，接头需绝缘固定。禁止裸线直连 3V3。不要把 R14 的 GND 端接入飞线。
2. 确认从 H1 取电的支路中确有 1 kΩ 且无短路，再将 R15 两焊盘用短线跨接。原 R15 可留在板上。不要短接 R14。检查后上电，用 b 试鸣。
3. PB6 平时拉低，约吸收 3.3 mA。试鸣时 PB6 释放，由外接 1 kΩ 提供基极电流。没有飞线时，此版本无法正常驱动原板的蜂鸣器。复位时 PB6 高阻，可能短鸣或在持续复位时一直响。
4. **跨接 R15 后严禁烧录旧推挽版、运行其他推挽驱动 PB6 的程序或通过调试器强拉高 PB6。** 回退前先断电拆掉 R15 上的短线和新增飞线，恢复原 560 Ω。改线后的实板已确认蜂鸣器工作正常，五页版沿用同一驱动。

适配 2026-12-09 [原理图](../hardware/schematic/schematic.png)和 2026-12-14 [BOM](../hardware/bom.csv)，已与 [FlyingProbeTesting.json](../hardware/gerber/FlyingProbeTesting.json) 的焊盘网络交叉核对。仅作学习和台架调试参考。课程说明 C.2 禁止提交 AI 生成的材料，请勿把本工程或模拟输出作为个人作业或实测证据。

## 现在就能试

双击 [monitor.cmd](monitor.cmd)，点“离线演示”。不需要板卡或网络。界面按秒循环播放由实际 C 解析器和光照算法生成的 13 帧模拟数据（build/demo.txt，先运行一次 tests/run.cmd 生成）。第 1 秒无数据，第 2 秒收到无效定位，第 3 秒定位有效，第 4 秒模拟遮光，第 8 秒出现坏校验，第 9 秒恢复明亮，第 11 秒定位超时，旧坐标消失。离线按钮禁用，CSV 的 source 列标为 demo。

上位机需要带 Tk 的 Python 3，连接实物另需 pyserial。本机已有这些组件。换电脑时可运行 `python -m pip install pyserial`。串口和坐标数据均在本机处理。软件最多保留最近 3600 条状态帧，重新连接或进入演示会清空历史，请先导出 CSV。原始语句只在窗口底部滚动显示。

## 工程与构建

### GCC、VS Code 与 J-Link

在 VS Code 里直接打开 `firmware` 文件夹。用本机 PowerShell 执行以下命令，整个过程无需板卡。

```powershell
.\gcc.cmd Debug -Test
.\gcc.cmd Release -Test
```

脚本直接调用本机 Pico SDK 附带的 CMake 3.31.5，不依赖系统 PATH。只编译时可去掉 `-Test`。已配置 PATH 的终端也可逐步执行以下命令。

```powershell
cmake --preset Debug
cmake --build --preset Debug
ctest --preset Debug -V
```

| 预设 | 产物目录 | 用途 |
|---|---|---|
| Debug | build/gcc | 默认构建，带调试符号，F5 与烧录脚本使用此目录 |
| Release | build/gcc-release | 独立发布构建 |

两者均输出 gnss.elf、gnss.hex、gnss.bin、gnss.map 和 compile_commands.json。两者都使用 Cortex-M3 Thumb、C11 和 -Os，调试时部分变量可能被优化掉。链接脚本限定 Flash 64 KiB、RAM 20 KiB，向量表占 .text 起始的 236 字节，初始 MSP 为 0x20005000。内存表中的 RAM 是静态用量，未计运行时栈和堆。

GCC 和 Keil 均限制 Flash 为 52,428 字节、RAM 为 16,384 字节（各占物理容量的 80% 以内）。GCC 还将 2,048 字节的栈与堆预算计入 RAM 上限。Keil 命令行与 µVision 共享 f103.sct，RAM 用量已含启动文件的 1,024 字节栈、512 字节堆。链接检查无法测量运行时峰值。

- Ctrl+Shift+B 默认构建 Debug。若首次打开时 Cube 扩展找不到构建目录，先运行一次 Debug 配置。F5 使用 Cortex-Debug 与 J-Link GDB Server，先构建 Debug 再连接目标，可能写入板卡。无板时只运行构建和测试。
- [工具链](arm-none-eabi.cmake) 默认使用用户目录下 .pico-sdk 的 Arm GNU 14.2.Rel1。[预设](CMakePresets.json) 选择 Ninja 1.12.1。头文件来自本机 Keil 的 STM32F1xx_DFP 和 CMSIS 包。换机器时可在首次配置时传入 `-DARM_BIN=...`、`-DKEIL_PACK=...`、`-DCMAKE_MAKE_PROGRAM=...`，同步修改 VS Code 本机路径。
- 保留 GCC 14 的类型和声明诊断。仅导入旧 ARMCC 代码需要时，可配置 `-DGCC14_LEGACY_C=ON` 启用三项兼容开关，恢复默认使用 OFF。
- CTest 的 image 检查 HEX 校验和、BIN、栈、向量槽位和中断符号。有 build/mdk/GNSS.hex 时也核对 Keil 的基地址和向量布局。函数地址和初始栈顶可随链接布局变化。
- application 用本机原生 gcc 编译现有 tests/check.c，找不到时通过 vswhere 自动定位 MSVC。需要带 Tk 的 Python 3 解析 13 帧数据。测试仅写入当前 GCC 构建目录。全新克隆如需生成上位机演示文件 build/demo.txt，可单独运行原有 tests/run.cmd。
- [flash.ps1](flash.ps1) 使用 J-Link V966，目标 STM32F103C8、SWD、1000 kHz。`.\flash.ps1 -WhatIf` 仅预演，不启动 J-Link。确认板卡已接好且已成功构建 Debug 后，再手动执行 `.\flash.ps1` 写入 build/gcc/gnss.hex，复位并运行。脚本不会自动重编，也不会改用 Release 或 Keil 的镜像。

若 Windows PowerShell 限制执行脚本，无需放宽系统策略。准备好实物、确认目标和镜像后，可在工程根目录手动执行以下等效烧录命令。该命令会写入板卡。

```powershell
& 'C:\Program Files\SEGGER\JLink_V966\JLink.exe' -Device STM32F103C8 -If SWD -Speed 1000 -AutoConnect 1 -ExitOnError 1 -CommandFile flash.jlink
```

### 原有工程和上位机

| 文件 | 作用 |
|---|---|
| [GNSS.uvprojx](GNSS.uvprojx) | Keil µVision 工程，打开后按 F7，输出 build/mdk/GNSS.hex |
| [main.c](main.c) | 主循环，处理串口、按键、采样、指示灯和每秒状态帧 |
| [board.h](board.h) 和 [board.c](board.c) | 板级寄存器驱动，含时钟、GPIO、ADC、串口中断、按键消抖和 SPI1 |
| [lcd.h](lcd.h) 和 [lcd.c](lcd.c) | ST7789 初始化、写屏、字库和界面 |
| [lcd_zh.h](lcd_zh.h) 和 [scripts/lcd_font.py](scripts/lcd_font.py) | 简体中文点阵和生成脚本，日常编译直接包含头文件 |
| [nmea.c](nmea.c) | NMEA 分帧、校验、RMC/GGA 解析和坐标转换 |
| [app.h](app.h) 和 [app.c](app.c) | 光照滤波、阈值、试鸣与输出协议 |
| [monitor.py](monitor.py) | 电脑端串口监视、控制、趋势图和 CSV 导出 |
| build/gnss.hex 和 build/gnss.bin | 命令行构建的可烧录文件，BIN 起始地址 0x08000000 |
| [tests/run.cmd](tests/run.cmd) | 用 VS 2022 Community 的 MSVC 编译 C 测试并生成演示数据，随后检查输出协议及已有固件镜像 |
| [tests/ui_check.py](tests/ui_check.py) | 隐藏窗口回放测试、CSV 导出检查 |

本机 Keil MDK，Arm Compiler 6.16，Keil STM32F1xx_DFP 2.2.0，ARM CMSIS 5.8.0。工程使用本机 C:\Keil_v5\ARM\PACK 下的头文件和原厂 startup_stm32f10x_md.s。迁移时需修改工程中 Startup、C/C++ Include Paths 与 Misc Controls 的绝对路径。也可从 PowerShell 执行 `.\build.ps1`，支持 -Arm 和 -Pack 参数。命令行和 µVision 使用不同优化配置，输出目录不同，只需选用其中一份 HEX。改代码后要使用对应目录的新文件。

## 接线和预期行为

| 器件与网络 | U4 引脚 | 固件行为 |
|---|---|---|
| X1 未装 | PD0、PD1 | 不启用 HSE。内部 HSI 8 MHz ÷ 2 × 16 得到 64 MHz，PLL 失败回退 HSI 8 MHz |
| CN2 引脚 9、5 | PA0、PA1 | nRESET 开漏释放，ON/OFF 弱上拉，低电平分别复位、关断。GPS_PWR 不是独立电源开关 |
| CN2 引脚 3、2 | PA2 TX、PA3 RX | USART2 经 R4、R3 接收发端，默认仅接收，不改模块配置。1PPS 未接 |
| U3 CH340N | PA9 TX、PA10 RX | USART1 经 USB-C 与电脑双向通信，115200 8N1，无流控 |
| R12、R13 | PB1 | ADC1_IN9，10 kΩ 上拉，GL5506 下接地。遮光时 ADC 增大 |
| SW1、SW2、SW3 | PB8、PA12、PA8 | 内部上拉，按下接地。连续 3 次采样确认，间隔 10 ms |
| LED1 红灯 | 直接接 3.3 V | 电源指示，不受程序控制 |
| LED2、LED3、LED4 绿灯 | PB9、PA11、PB15 | 高电平点亮。依次为 1 Hz 心跳、定位有效、环境暗。原理图网络名依次为 LED1、LED2、LED3 |
| Q2、HNB09A03 | PB6 | 开漏输出，拉低静音、释放试鸣，需要上文的外部限流上拉。进入暗态提示默认约 120 ms，可在提示音页改成 40 或 80 ms |
| H1 的 1–4 脚 | 3V3、PA13、PA14、GND | 目标参考电压、SWDIO、SWCLK、共地。关闭 JTAG，保留 SWD |
| P1 的 1–8 脚 | GND、3V3、PA5、PA7、PB5、PB4、PB3、PA15 | 地、电源、SCK、MOSI、RES、DC、CS、BL。无 MISO，SDA 对应 SPI 数据线 |

### KAC-1.33 IPS LCD · 240 × 240 · ST7789

按实物丝印从 BLK 到 GND 读取，对应 P1 的 **8 脚到 1 脚**。断电后对齐 GND 和 VCC。

| 屏幕丝印 | P1 | 主板 | 用途 |
|---|---:|---|---|
| BLK | 8 | PA15 | 弱上拉请求开启背光 |
| CS | 7 | PB3 | 低有效片选 |
| DC | 6 | PB4 | 命令低，数据高 |
| RES | 5 | PB5 | 硬件复位，低有效 |
| SDA | 4 | PA7 | SPI1 MOSI |
| SCL | 3 | PA5 | SPI1 SCK |
| VCC | 2 | 3V3 | 电源 |
| GND | 1 | GND | 地 |

仅凭 BLK 丝印无法确认模块是否自带背光驱动。程序仅用 PA15 的内部弱下拉和弱上拉，避免让 MCU 直接承担 LED 电流。若屏幕很暗或无背光，先确认 BLK 的电路、控制极性和电流要求。若它直接连接 LED，需要按模组规格配置限流和外部驱动。

正常时 PCLK1 为 32 MHz，PCLK2 为 64 MHz，ADC 时钟约 10.67 MHz。SPI1 仅发送，模式 0、MSB 优先、8 位、PCLK2/8，即标称 8 MHz。PLL 失败时 SPI 降至 1 MHz。使用内部 RC 时仍需检查两路 115200 串口的误码情况。状态帧的 MHz 字段是软件配置值。

上电复位并退出休眠，首帧写完后开启显示。程序使用 480 字节 RGB565 行缓冲，每轮主循环最多写一行，目标每 400 ms 刷新一次。未插屏也能用串口和按键。没有 MISO，无法读取屏幕 ID 或判断排线是否接好。

![五页中文界面及倒计时的模拟 SPI 像素捕获](lcd-preview-zh.png)

开机默认中文，短按 SW1 翻页，底部五段横线标出当前页。按两次 SW1 进入第三页「定位诊断」，按 SW3 切换[英文界面](lcd-preview.png)，再按一次切回中文。也可在任意页面通过电脑串口发送小写 `l`。选择只保存在 RAM，复位后恢复中文。语言切换不改变定位、原文转发、阈值或提示音设置。图中各页来自独立测试场景，数据为模拟值。

1. **主页**显示定位状态、参与定位的卫星数、UTC、经纬度和光强。ADC 条越长表示环境越暗。白线和 SET 表示阈值中心，实际切换点为中心 ±100。BEEP/MUTE 表示自动提示音开关，STD/RAW 表示是否转发 NMEA 原文。
2. **LIGHT** 显示最近 60 秒的滤波 ADC 曲线和最小、最大值。纵轴为 0 到 4095，橙线越高越暗，绿色虚线是当前阈值中心。各页均每 500 ms 记录一次，空白段表示还没采到样本或采样失败。
3. **定位诊断 / GNSS** 显示接收字节数 RX BYTE、通过检查的报文数 NMEA OK、异常报文数 BAD、串口错误和队列溢出数 RX ERR，以及最近一条通过检查的报文距今多久 AGE。未收到有效报文时 AGE 显示两条短线。计数在复位或深睡唤醒后清零。SW3 在此页只切换语言。
4. **ALERT** 用 SW2 开关自动提示音，用 SW3 循环选择 40、80、120 ms。开启时更改时长会试听一次，静音时只改设置。时长不改变峰值音量。设置只存在 RAM，重启恢复 120 ms 和开启状态。
5. **休眠设置 / SLEEP SETUP** 用 SW3 调整自动休眠时间。开机默认关闭自动休眠。按 SW1 从此页返回主页。

若图像纵向错位，可在 [lcd.h](lcd.h) 试用 LCD_ROW_START 为 80，默认 0。若红蓝对调，切换 LCD_MADCTL 的 0x08 位。若明暗反相，尝试 LCD_INVERT 为 0。每次只改一个参数后重新编译。默认值参考 [ST7789V 指令手册](https://dl.espressif.com/dl/schematics/ST7789V_SPEC_V1.0.pdf)。

第二页的 NOW 指曲线最右端的当前时刻。右下角的 RAW（原文开）表示额外向电脑转发通过校验和解析检查的 GNSS 原始 NMEA 语句，STD（原文关）只保留每秒状态帧。长按 SW1 约 0.8 秒切换，不影响 ADC 滤波或曲线。

运行 `.\gcc.cmd Debug -Test` 将执行 LCD 测试，模拟 SPI 总线核对复位时序、写入命令、240 行窗口、字节数、定位过期和双语五页切换、休眠及唤醒。运行 `python scripts/lcd_preview.py` 重新导出两套预览图。

中文使用 Noto Sans SC Medium 的 94 个字形（字体版权 © 2014–2020 Adobe，[SIL OFL 1.1](https://openfontlicense.org/)），16 × 18 像素，四级灰度，占用 6,768 字节字形数据。只有更改中文文案时才需要安装 Pillow，修改脚本中的 labels 后执行 `python scripts/lcd_font.py`，可另传本地同款 OTF 文件路径。生成的头文件仅含 ASCII，方便 GCC 和 Keil 共用。

## 光照标定与交互

每 20 ms 采一次光照。滤波值为前值的 7/8 加本次读数的 1/8，取整。默认中心 2000，达到 2100 进入暗态，降至 1900 恢复亮态，中间保持原状态。第一次采样若已暗也会提示一次。ADC 为 12 位相对读数，未校准为 lux。理想读数约为 4095 × R13 / (10000 Ω + R13)。

将板放在希望切换的明暗交界环境，等待读数稳定后在主页或曲线页按 SW3。再遮挡和照亮 R13，观察 ADC、LED4、蜂鸣器和曲线。若两种条件的稳定读数相差不足 200，需按实测缩小 app.c 中的迟滞范围。设置保存在 RAM，复位后恢复默认。

| 电脑发送单个 ASCII 字符 | 板上操作 | 用途 |
|---|---|---|
| p | 短按 SW1 | 松开后循环翻页 |
| l（小写 L） | 定位诊断页 SW3 | 切换全局中英文显示，串口命令不限页面 |
| r | 长按 SW1 约 0.8 秒 | 开关已通过解析检查的 NMEA 语句转发，松开不翻页。状态帧仍每秒输出 |
| m | 短按 SW2 后松开 | 开关自动提示音，不影响 LED |
| c | 主页或曲线页 SW3 | 将当前滤波 ADC 作为阈值中心，仅接受 100–3995 |
| t | 提示音页 SW3 | 切换提示时长，未静音时试听 |
| a | 休眠设置页 SW3 | 循环调整自动休眠时间，串口命令在任意页面生效 |
| w | 倒计时期间按任一功能键 | 重置空闲计时，深睡后只用 SW2 唤醒 |
| — | 长按 SW2 约 2 秒再松开 | 手动深睡，不切换静音 |
| + 或 - | 上位机按钮 | 将中心加或减 100，越界不执行 |
| b | 上位机试鸣 | 强制试鸣约 120 ms，静音时仍可用 |

## 电池供电和休眠

**默认手动休眠。** 在任意页面长按 SW2 约 2 秒，屏幕熄灭后松手。短按 SW2 唤醒，唤醒键不会同时切换静音。短按 RST1 会整机复位，设置恢复默认。

从主页短按 SW1 四次进入第五页。按 SW3 依次选择关闭、30 秒、1 分钟、2 分钟、5 分钟、10 分钟或 30 分钟，立即生效。要持续搜星、采集或演示，请选关闭。倒计时前的正常按键操作和有效串口命令重新计时。定位数据、采样和定时上报不算操作。最后 10 秒显示倒计时，按任意功能键只取消本次倒计时，松手后可正常操作。串口发送小写 w 可重置计时，进入深睡后串口停止，无法通过电脑唤醒。

![休眠页手动模式、一分钟自动模式、倒计时的模拟 SPI 截图](lcd-sleep.png)

- 正常运行时，无待处理串口数据且未绘制屏幕行时，Cortex-M3 通过 WFI 等待毫秒定时器或串口中断。USART1 使用 32 字节环形缓冲。
- 深睡时，三颗绿灯熄灭，PB6 保持开漏拉低，光照监测、提示音及串口暂停。PA15 弱下拉请求关闭背光，ST7789 依次收到 DISPOFF 和 SLPIN。PA1 拉低 GNSS 模块 ON/OFF，STM32 进入 STOP，SW2 的 PA12 下降沿通过 EXTI12 事件唤醒。
- 唤醒恢复系统时钟、串口、ADC 和 LCD。保留当前页面、语言、阈值、静音、提示时长、原文开关和休眠时间。清空旧坐标、卫星数、串口诊断计数和光强曲线。重新定位前坐标显示横线。若唤醒时已处于暗处，沿用原先首次暗态提示规则。
- 设置只保存在 RAM。红色电源灯直接接 3.3 V，休眠时也会亮。返修飞线上的 1 kΩ 电阻在 PB6 拉低时消耗约 3.3 mA。背光关闭效果、GNSS 实际电流和整板续航需要实测。

验证时先断开调试会话并用正常供电运行，避免调试器影响 STOP。建议先试一次手动休眠和唤醒，再把时间设为 30 秒。约 20 秒后观察倒计时，按 SW3 确认能取消且设置保持不变。下一轮等待自动深睡，按 SW2 唤醒，确认语言与静音未变、界面继续刷新、卫星报文重新计数。

## 首次上板

1. 断电核对焊接、3.3 V 对地有无短路、H1 方向和天线规格。先不接 P1。RF1 中心经 L1 连接 VCC_RF，有直流馈电，按原图选兼容的有源 GNSS 天线。BT1 仅接模块后备电源。
2. 用 USB-C 数据线供电，确认红灯和 3.3 V 电源。用 J-Link 的 SWD 接 H1，核对探针的 VTref 与电源输出，避免两个电源并接。按上节步骤手动烧录并查看 J-Link 输出。BOOT0 有下拉，CH340N 用于串口调试，板上无自动切换 BOOT0 电路。
3. 看 LED2 是否闪烁。关闭占用同一 COM 口的其他程序，启动 monitor.cmd，刷新并连接对应串口。观察主频、ADC、接收字节与错误数。串口助手也可直接读状态行。 断电后按上表接好屏幕，再上电确认能显示 NO DATA、NO FIX 或 FIX。未定位时也应能看到光照数据。
4. 在开阔室外测试定位。先看字节数，再看有效帧和卫星数。定位模块只接收卫星信号，板上没有 Wi-Fi、蓝牙、蜂窝或 LoRa 回传链路。定位数据通过板内 UART 和 USB 送到电脑。
5. 分别测试三个按键、遮光恢复、静音和试鸣。导出 source 为 serial 的 CSV，记录实际结果。请勿将 demo 数据用于实测结论。

### 如何判断问题

- **NO_DATA** 表示未收到通过检查的语句，或已超过 3.5 秒未更新。字节数不动时先查 CN2 供电、ON/OFF、nRESET 及 CN2-2 经 R3 到 PA3。字节数增长但无有效帧时查波特率、主频、串口错误和输出协议。实测模块若更改过配置，可修改 board.h 的 GNSS_BAUD 后重编。PC_BAUD 保持 115200。
- **NO_FIX** 表示收到报文但没有新鲜有效的位置。检查天线与天空视野，长按 SW1 开启原文转发，在上位机查看语句。RMC 状态 V、GGA 质量 0 会立即取消当前定位。若只有其他报文，旧坐标在 3.5 秒后消失。
- **FIX** 表示最近收到可用的 RMC 或 GGA。输出 UTC 时分秒、带正负号的十进制度坐标和 GGA 参与定位的卫星数。负号分别表示南纬和西经。GGA 与 RMC 独立更新，按最近一条定位语句判定，未做同一秒的融合或精度保证。
- **ADC 为 -1** 表示初始化或转换失败。始终接近 0 或 4095 时检查 R12、R13 的焊接与 PB1 电压。
- **试鸣弱或不响** 时先确认绿色 OD 和本页开头的接线。试鸣时量蜂鸣器正负两端的直流电压。PB6 开漏释放时基极电压通常约 0.7 V，不应强行接到 3.3 V。
- 原文转发只适合调试。两个串口同速，额外状态行和同步发送会占用带宽。高输出率时若 errors 增长，先关闭转发再测。

### 串口状态帧

每秒一行，以 @ 开头、逗号分隔、CRLF 结尾。字段依次为

```text
@ms,state,utc,lat,lon,sats,adc,threshold,dark,muted,raw,bytes,good,bad,errors,MHz,baud
```

ms 是上电后累计运行的毫秒数，不包含 STOP 深睡时间。缺失定位字段用 - 表示。dark、muted、raw 为 0 或 1。bytes 是 GNSS 接收字节累计值，good、bad 是通过检查及异常的帧计数，errors 统计 USART2 硬件错误与接收队列溢出。GNSS 采用串口中断与 1024 字节环形缓冲；只处理以 $ 开头、带 XOR 校验的文本句，解析 RMC 和 GGA，不依赖 GP 或 GN 等固定前缀。

## 核对资料

- [STM32F1 RM0008 的 STOP 模式](https://www.st.com/resource/en/reference_manual/rm0008-.pdf#page=74)、[ATGM336H-6N 模块 ON/OFF](https://datasheet.lcsc.com/lcsc/2401121833_ZHONGKEWEI-ATGM336H-6N-74_C5804601.pdf#page=9) 和 [ST7789V 休眠指令](https://www.topwaydisplay.com/sites/default/files/2025-04/ST7789V.pdf#page=182)。

- [中科微 ATGM336H-6N-74 产品页](https://www.icofchina.com/daohang/danpin/2546.html) · [ATGM336H-6N 系列手册，见 2.4 节引脚定义与串口特性](https://m5stack.oss-cn-shenzhen.aliyuncs.com/resource/docs/products/unit/Unit-GPS%20v1.1/ATGM336H-6N.pdf) · [同型号模块应用资料](https://docs.m5stack.com/en/atom/Atomic_GPS_Base_v2.0)。默认 115200 8N1，NMEA 0183 4.1，实物配置待确认。
- Trimble 的 [RMC 字段说明](https://help.fieldsystems.trimble.com/r780/nmea0183-messages-rmc.htm) 和 [GGA 字段说明](https://help.fieldsystems.trimble.com/r780/nmea0183-messages-gga.htm)。
- ST 的 [STM32F103C8 数据手册](https://www.st.com/resource/en/datasheet/stm32f103c8.pdf) 和 [RM0008 寄存器参考手册](https://www.st.com/resource/en/reference_manual/rm0008-stm32f101xx-stm32f102xx-stm32f103xx-stm32f105xx-and-stm32f107xx-reference-manual-stmicroelectronics.pdf)。
- [WCH CH340 系列及驱动入口](https://www.wch.cn/products/CH340.html) · [GL5506 规格](https://item.szlcsc.com/11852.html) · [HNB09A03 有源蜂鸣器](https://jlcpcb.com/partdetail/Jiangsu_HuanengElec-HNB09A03/C96102) · [TI TLV75733PDBVR 电源芯片](https://www.ti.com/product/TLV757P/part-details/TLV75733PDBVR)。

## 验证范围

五页版通过 GCC 构建、镜像检查、按键和超时逻辑测试、模拟 SPI 测试。2026-12-28 用四页版拍的实物录像里，板子能定位并显示坐标，遮光后读数升高、LED4 点亮，提示音时长可切换。2027-01-02 的成品录像里，五页版已在实板上运行，能定位，五页都能翻到，中英文可以切换。

没有测过：深睡与唤醒的实际效果、STOP 电流、电池续航、定位精度、长时间运行和误码率。
