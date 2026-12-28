"""Local USB monitor. Offline mode replays the C test fixture, no serial writes."""
from pathlib import Path
from collections import deque
from time import monotonic
import csv
import tkinter as tk
from tkinter import filedialog, messagebox, ttk

FIELDS = "ms state utc lat lon sats adc threshold dark muted raw bytes good bad errors MHz baud".split()
STATES = {"NO_DATA": "未收到有效报文", "NO_FIX": "已通信 · 未定位", "FIX": "定位有效"}
DEMO = Path(__file__).with_name("build") / "demo.txt"

def parse(line):
    if not line.startswith("@"):
        return None
    items = line[1:].strip().split(",")
    if len(items) != len(FIELDS) or items[1] not in STATES:
        return None
    try:
        for i in [0, *range(6, len(items))]:
            int(items[i])
        if items[1] == "FIX":
            if not (len(items[2]) == 6 and items[2].isdigit() and
                    -90 <= float(items[3]) <= 90 and -180 <= float(items[4]) <= 180):
                return None
    except ValueError:
        return None
    return dict(zip(FIELDS, items))

class Monitor:
    def __init__(self, root):
        self.root = root
        self.port = None
        self.demo = False
        self.history = deque(maxlen=3600)
        self.rx = b""
        self.last = 0
        root.title("GNSS  /  光照调试台")
        root.minsize(780, 540)
        root.configure(bg="#eef3f6")
        self.top = tk.Frame(root, bg="#152b3e", padx=16, pady=14)
        self.top.pack(fill="x")
        tk.Label(self.top, text="GNSS   /   光照调试台", bg="#152b3e", fg="white",
                 font=("Microsoft YaHei", 15, "bold")).pack(side="left")
        self.mode = tk.Label(self.top, text="未连接", bg="#152b3e", fg="#71e4d0", font=("Microsoft YaHei", 12))
        self.mode.pack(side="right")
        bar = tk.Frame(root, bg="#eef3f6")
        bar.pack(fill="x", padx=16, pady=12)
        self.ports = ttk.Combobox(bar, width=12)
        self.ports.pack(side="left")
        for label, action in [("刷新", self.refresh), ("连接", self.connect), ("断开", self.close),
                              ("离线演示", self.replay), ("导出 CSV", self.export)]:
            ttk.Button(bar, text=label, command=action).pack(side="left", padx=4)
        self.labels = []
        for size in [16, 12, 12, 10]:
            label = tk.Label(root, anchor="w", padx=16, pady=5, font=("Microsoft YaHei", size),
                             bg="white", fg="#173d51")
            label.pack(fill="x", padx=16)
            self.labels.append(label)
        self.plot = tk.Canvas(root, height=112, bg="#102535", highlightthickness=0)
        self.plot.pack(fill="both", expand=True, padx=16, pady=(10, 0))
        self.plot.bind("<Configure>", lambda _: self.draw())
        bar = tk.Frame(root, bg="#eef3f6")
        bar.pack(fill="x", padx=12, pady=10)
        self.buttons = []
        for name, key in [("原文开关","r"),("静音开关","m"),("设为阈值","c"),("阈值 −100","-"),
                          ("阈值 +100","+"),("试鸣","b")]:
            btn = ttk.Button(bar, text=name, command=lambda c=key: self.send(c), state="disabled")
            btn.pack(side="left", padx=4)
            self.buttons.append(btn)
        self.log = tk.Text(root, height=5, width=86, font=("Consolas", 10), wrap="none",
                           bg="#ffffff", fg="#335062", relief="flat")
        self.log.pack(fill="x", padx=16, pady=(0, 12))
        self.refresh()
        self.clear("选择串口或启动离线演示")
        root.protocol("WM_DELETE_WINDOW", self.quit)
        root.after(35, self.poll)

    def refresh(self):
        try:
            from serial.tools.list_ports import comports
            ports = [p.device for p in comports()]
        except (ImportError, OSError):
            ports = []
        self.ports["values"] = ports
        if ports and self.ports.get() not in ports:
            self.ports.set(ports[0])

    def clear(self, title):
        for i, label in enumerate(self.labels):
            label.config(text=title if not i else "")
        self.last = 0

    def close(self):
        if self.port:
            self.port.close()
        self.port = None
        self.demo = False
        self.rx = b""
        self.mode.config(text="已停止")
        self.clear("连接已停止")
        for btn in self.buttons:
            btn.config(state="disabled")

    def begin(self):
        self.close()
        self.history.clear()
        self.draw()
        self.log.delete("1.0", "end")
        self.clear("等待状态帧…")

    def connect(self):
        name = self.ports.get().strip()
        if not name:
            messagebox.showinfo("串口", "请选择或输入串口号，如 COM4。")
            return
        self.begin()
        try:
            import serial
            self.port = serial.Serial(name, 115200, timeout=0, write_timeout=0.2)
        except (ImportError, OSError, ValueError) as e:
            self.clear("无法连接")
            messagebox.showerror("串口", str(e))
            return
        self.mode.config(text=name + "  /  115200")
        for btn in self.buttons:
            btn.config(state="normal")

    def replay(self):
        self.begin()
        self.lines = [s for s in DEMO.read_text(encoding="ascii").splitlines() if parse(s)]
        self.index = self.due = 0
        self.demo = True
        self.mode.config(text="离线演示  /  模拟数据")

    def send(self, key):
        if self.port:
            try:
                self.port.write(key.encode("ascii"))
            except OSError:
                self.close()

    def poll(self):
        now = monotonic()
        if self.demo and now >= self.due and self.lines:
            self.consume(self.lines[self.index])
            self.index = (self.index+1) % len(self.lines)
            self.due = now+1
        if self.port:
            try:
                self.rx += self.port.read(8192)
                lines = self.rx.split(b"\n")
                self.rx = lines.pop()[-512:]
                for s in lines:
                    self.consume(s.decode("ascii", "replace").strip())
                if self.last and now-self.last > 3:
                    self.clear("电脑未收到新状态帧 · 请检查连接")
            except OSError:
                self.close()
        self.root.after(35, self.poll)

    def consume(self, line):
        self.log.insert("end", line+"\n")
        self.log.delete("1.0", "end-101lines")
        self.log.see("end")
        d = parse(line)
        if not d:
            return
        self.last = monotonic()
        self.history.append(("demo" if self.demo else "serial", d))
        t = d["utc"]
        if len(t)==6:
            t = f"{t[:2]}:{t[2:4]}:{t[4:]}"
        light = "采样错误" if d["adc"]=="-1" else ("暗" if d["dark"]=="1" else "亮")
        lines = [
            f'{STATES[d["state"]]}      UTC  {t}      参与定位卫星  {d["sats"]}',
            f'纬度  {d["lat"]}      经度  {d["lon"]}',
            f'光照  {light}     ADC  {d["adc"]}     阈值  {d["threshold"]} ±100     静音  {d["muted"]}     原文  {d["raw"]}',
            f'接收字节  {d["bytes"]}     有效帧  {d["good"]}     坏帧  {d["bad"]}     串口错误  {d["errors"]}     主频  {d["MHz"]} MHz     GNSS  {d["baud"]}'
        ]
        for label, text in zip(self.labels, lines):
            label.config(text=text)
        self.draw()

    def draw(self):
        canvas = self.plot
        canvas.delete("all")
        w,h = canvas.winfo_width(),canvas.winfo_height()
        canvas.create_text(12,12,text="ADC   0 – 4095    /    最近 60 帧    ·    虚线为明暗切换点",anchor="w",fill="#b4cad6")
        if not self.history:
            return
        def y(v):
            return h-8-int(v)*(h-35)/4095
        for sign in (-100, 100):
            level = y(int(self.history[-1][1]["threshold"])+sign)
            canvas.create_line(0,level,w,level,fill="#e5b46d",dash=(5,4))
        last = None
        for i, (_, d) in enumerate(reversed(self.history)):
            if i>=60:
                break
            if int(d["adc"])<0:
                last = None
                continue
            point = (w-8-i*(w-16)/59,y(d["adc"]))
            if last:
                canvas.create_line(*last,*point,fill="#5ad6c0",width=2)
            else:
                x0,y0=point
                canvas.create_oval(x0-3,y0-3,x0+3,y0+3,fill="#5ad6c0")
            last = point

    def export(self):
        if not self.history:
            return
        path = filedialog.asksaveasfilename(defaultextension=".csv", initialfile="gnss.csv")
        if path:
            with open(path,"w",encoding="utf-8-sig",newline="") as f:
                writer = csv.writer(f)
                writer.writerow(["source"]+FIELDS)
                for source, d in self.history:
                    writer.writerow([source]+[d[k] for k in FIELDS])

    def quit(self):
        self.close()
        self.root.destroy()

if __name__ == "__main__":
    window = tk.Tk()
    Monitor(window)
    window.mainloop()
