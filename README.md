# STM32 GPS 定位与光照显示板

[简体中文](README.md) | [English](README.en.md)

> **⚠ 打板前请先看**：原理图和 Gerber 里的蜂鸣器电路驱动不足，实板改过线才正常。固件只适配改线后的电路，**未改线的板子蜂鸣器不会正常响**。改法见[蜂鸣器改线](#蜂鸣器改线)。

一块 80 × 50 mm 的双层板：接收卫星定位信号，把时间和经纬度显示在 1.33 寸屏幕上；同时测量环境光，变暗时亮灯并用蜂鸣器提示。主控是 STM32F103C8T6，固件直接操作寄存器，不依赖 HAL。

这是 PCB 课程（EEE222）的期末个人作业，作者 [孙彬源](https://github.com/SunBinyuan666)。

![3D 渲染图，器件外形为示意模型](hardware/render/board-3d.jpg)

## 演示

<img src="docs/images/demo.gif" width="400" alt="代码与硬件联动动画，以及实物录像">

动图前半段是动画，屏幕数据为示意；后半段是实物录像。完整的 28 秒视频在 [docs/video/pcb-demo-portrait.mp4](docs/video/pcb-demo-portrait.mp4)。

## 功能

- **定位**：解析定位模块送来的 RMC 和 GGA 语句，显示 UTC 时间、经纬度和卫星数。超过 3.5 秒没有新数据，旧坐标会自动消失。
- **光照**：每 20 ms 采样一次并滤波，读数越大表示越暗。默认阈值 2000，升到 2100 判为变暗，降到 1900 才恢复，避免在临界点反复跳动。
- **提示**：变暗时绿灯 LED4 点亮，蜂鸣器响一声，时长可选 40、80、120 ms，也可以静音。
- **屏幕**：240 × 240 的 ST7789 彩屏，四页界面，中英文可切换。
- **电脑端**：USB 串口每秒输出一行状态。附带的 [monitor.py](firmware/monitor.py) 可以看曲线、改设置、导出 CSV。

![四页中文界面，数据为模拟值](firmware/lcd-preview-zh.png)

### 按键

| 按键 | 作用 |
|---|---|
| RST1 | 复位 |
| SW1 | 短按翻页；长按约 0.8 秒，开关定位原文转发 |
| SW2 | 开关变暗提示音 |
| SW3 | 主页和曲线页：把当前读数设为阈值；诊断页：切换中英文；提示音页：切换时长 |

设置只存在内存里，断电或复位后恢复默认。

## 硬件

| 模块 | 器件 |
|---|---|
| 主控 | STM32F103C8T6，使用内部时钟，主频 64 MHz |
| 定位 | ATGM336H-6N-74，外接有源天线（SMA 座），纽扣电池做备用供电 |
| 光照 | GL5506 光敏电阻与 10 kΩ 分压，接 PB1 |
| 屏幕 | KAC-1.33 IPS 模块，240 × 240，ST7789，接 P1 |
| 串口 | CH340N，Type-C |
| 供电 | Type-C 或 CN1 输入，TLV75733 稳压到 3.3 V |
| 蜂鸣器 | HNB09A03 有源蜂鸣器，S8050 驱动 |

板上有 55 个器件。电源线宽 0.508 mm，信号线宽 0.254 mm，上下两层铺地。晶振 X1 在实板上没有焊，固件也不使用它。

| 顶层 | 底层 |
|---|---|
| ![顶层](hardware/render/top.png) | ![底层](hardware/render/bottom.png) |

| 原理图 | 分层示意 |
|---|---|
| ![原理图](hardware/schematic/schematic.png) | ![分层示意，层间距离已放大](hardware/render/board-layers.jpg) |

引脚分配和屏幕接线见[固件说明](firmware/README.md#接线和预期行为)。

### 蜂鸣器改线

原电路里 Q2 发射极串了 R15（560 Ω），蜂鸣器得不到足够的驱动。实板的改法：

1. 短接 R15，让 Q2 发射极直接接地。
2. 从 H1 的 3.3 V 引一根飞线，**中间串 1 kΩ 电阻**，接到 R14 的 2 号焊盘（BUZZER 网络）。
3. PB6 改为开漏输出：拉低时不响，释放时响。R14 和 Q2 不动。

**改线后不要再烧录推挽驱动 PB6 的旧固件。** 接线图和操作顺序见 [PB6-OD.svg](firmware/PB6-OD.svg) 与[固件说明](firmware/README.md)。重新打板时，应先在原理图里改好这一处。

## 构建与烧录

在 Windows 上需要：Arm GNU 工具链 14.2、CMake ≥ 3.25、Ninja，以及 Keil 的 STM32F1xx_DFP 2.2.0 和 CMSIS 5.8.0 包（只用其中的头文件，仓库里没有附带）。跑测试还要 Python 3 和 MSVC 或 GCC。

```powershell
cd firmware
cmake --preset Release -DARM_BIN=<工具链的 bin 目录> -DKEIL_PACK=<Keil 的 PACK 目录> -DCMAKE_MAKE_PROGRAM=<ninja.exe 的路径>
cmake --build --preset Release
ctest --preset Release
```

产物是 `firmware/build/gcc-release/gnss.hex`，用 J-Link 或其他 SWD 工具从 H1 烧录。当前版本占用 Flash 18,136 字节、静态 RAM 2,776 字节。

也可以用 Keil 打开 `firmware/GNSS.uvprojx`。脚本、VS Code 配置和首次上板步骤见[固件说明](firmware/README.md)。

## 仓库结构

```
firmware/              固件源码、测试、电脑端监视程序
hardware/schematic/    原理图
hardware/gerber/       Gerber、钻孔和飞针测试文件（2026-12-14 导出）
hardware/render/       板子图片
hardware/bom.csv       物料表，含立创商城料号
hardware/pick-and-place.csv   贴片坐标
docs/                  演示视频和配图
demo-video/            演示视频的源码
```

## 已知问题

- 蜂鸣器电路需要改线，见上文。
- 去耦电容 C8 离主控的 3.3 V 引脚 4.4 mm，比另外三个远，改版时可以靠近一些。
- 原理图是 2026-12-09 导出的，Gerber 是 2026-12-14 导出的，中间改过少量走线。
- 仓库里没有嘉立创EDA 工程源文件。
- Gerber 顶层丝印去掉了学号、姓名、校名和校徽，铜层、阻焊和钻孔与原文件一致。

## 说明与许可

固件和演示视频的制作使用了 AI 辅助。

项目自有的代码和硬件设计暂未选定许可证，目前保留所有权利。第三方素材的来源和许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
