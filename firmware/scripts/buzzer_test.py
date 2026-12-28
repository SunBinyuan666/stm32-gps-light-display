"""Repeat the existing 'b' command for a bounded DC voltage measurement."""
import time
import serial
from serial.tools import list_ports


def identify(port):
    deadline = time.monotonic() + 4
    while time.monotonic() < deadline:
        fields = port.readline(256).strip().split(b",")
        if (len(fields) == 17 and fields[0].startswith(b"@")
                and fields[0][1:].isdigit()
                and fields[1] in (b"FIX", b"NO_FIX", b"NO_DATA")
                and fields[-2] in (b"64", b"8", b"72")
                and fields[-1] == b"115200"):
            return True
    return False


def sound_test(port):
    # The existing firmware stops PB6 about 120 ms after the last 'b'.
    deadline = time.monotonic() + 2.9
    while time.monotonic() < deadline:
        if port.write(b"b") != 1:
            raise IOError("发送失败")
        time.sleep(0.06)


def main():
    devices = [p.device for p in list_ports.comports()
               if (p.vid, p.pid) == (0x1A86, 0x7523)]
    if len(devices) != 1:
        print("请用 USB 数据线连接板子的 Type-C，确保只连接一块 CH340 板。")
        return
    with serial.Serial(devices[0], 115200, timeout=0.25, write_timeout=0.2) as port:
        print("正在检查", port.port, "的 GNSS 状态帧…")
        if not identify(port):
            print("未识别到本工程的状态帧，未发送试鸣命令。")
            return
        print("试鸣将忽略静音状态。请让蜂鸣器远离耳朵。")
        print("使用万用表直流电压档，红表笔接蜂鸣器 +，黑表笔接蜂鸣器 −。")
        if input("按回车开始约 3 秒试鸣，输入其他内容取消。"):
            return
        print("开始发送试鸣命令，请读数。", flush=True)
        sound_test(port)
        print("已停止发送。命令没有回执，实际结果以电压和声音为准。")


if __name__ == "__main__":
    try:
        main()
    except (serial.SerialException, OSError) as e:
        print("请关闭占用串口的上位机或串口助手，检查连接后重试。", e)
    except (KeyboardInterrupt, EOFError):
        print("已取消。")
