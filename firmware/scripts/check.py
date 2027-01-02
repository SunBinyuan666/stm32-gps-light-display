"""CTest checks running entirely in the active GCC build directory."""
from pathlib import Path
import os
import shutil
import struct
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
FLASH = 0x08000000


def output(args):
    return subprocess.check_output(args, text=True).strip()


def hex_data(path):
    image = {}
    upper = 0
    eof = False
    for line in path.read_text(encoding="ascii").splitlines():
        rec = bytes.fromhex(line[1:])
        assert line.startswith(":") and not eof
        assert len(rec) == rec[0] + 5 and sum(rec) % 256 == 0
        kind = rec[3]
        if kind == 4:
            upper = int.from_bytes(rec[4:6], "big") << 16
        elif kind == 0:
            start = upper + int.from_bytes(rec[1:3], "big")
            for i, byte in enumerate(rec[4:-1]):
                assert start + i not in image
                image[start + i] = byte
        elif kind == 1:
            eof = True
        else:
            assert kind in (3, 5)
    assert eof and min(image) == FLASH and max(image) < FLASH + 65536 * 4 // 5
    return image


def vectors(image, pc_irq=True):
    table = struct.unpack("<59I", bytes(image[FLASH+i] for i in range(236)))
    assert 0x20000000 < table[0] <= 0x20005000 and table[0] % 8 == 0
    assert {i for i, v in enumerate(table) if not v} == {7, 8, 9, 10, 13}
    for v in table[1:]:
        if v:
            assert v & 1 and v-1 in image and v in image
    assert len({table[i] for i in (1, 15, 16, 54)}) == 4
    if pc_irq:
        assert table[53] not in (table[16], table[54])
    assert all(v == table[16] for i, v in enumerate(table[16:], 16) if i not in (53,54))
    print("base={:#x} SP={:#x} Reset={:#x} SysTick={:#x} USART2={:#x}".format(
        FLASH, table[0], table[1], table[15], table[54]))
    return table


def image(nm):
    data = hex_data(Path("gnss.hex"))
    raw = Path("gnss.bin").read_bytes()
    assert len(raw) == max(data) - FLASH + 1
    assert all(raw[k-FLASH] == v for k, v in data.items())
    print("GCC")
    table = vectors(data)
    symbols = {}
    for row in output([nm, "--defined-only", "gnss.elf"]).splitlines():
        fields = row.split()
        if len(fields) == 3:
            addr, kind, name = fields
            symbols[name] = int(addr, 16), kind
    assert symbols["__Vectors"][0] == FLASH
    assert table[0] == 0x20005000
    for i, name in ((1, "Reset_Handler"), (15, "SysTick_Handler"),
                    (53, "USART1_IRQHandler"), (54, "USART2_IRQHandler")):
        addr, kind = symbols[name]
        assert table[i] == addr | 1
        if i != 1:
            assert kind == "T"
    static_ram = symbols["_end"][0] - 0x20000000
    assert static_ram + 2048 <= 20480 * 4 // 5
    print(f"Flash {len(raw)}/65536, RAM {static_ram}+2048/20480 (80% limits)")
    keil = ROOT / "build/mdk/GNSS.hex"
    if keil.exists():
        print("Keil")
        vectors(hex_data(keil), pc_irq=False)  # older optional images polled USART1
    else:
        print("Optional local Keil image absent, checked GCC only.")


def host_test(name, units):
    sources = [ROOT / unit for unit in units]
    exe = Path.cwd() / (name + ".exe")
    gcc = shutil.which("gcc")
    if gcc:
        print("Native compiler:", gcc)
        subprocess.run([gcc, "-std=c11", "-Wall", "-Wextra", *sources,
                        "-o", exe], check=True)
    else:
        vswhere = Path(os.environ["ProgramFiles(x86)"]) / (
            "Microsoft Visual Studio/Installer/vswhere.exe")
        install = output([vswhere, "-latest", "-products", "*", "-requires",
                          "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
                          "-property", "installationPath"])
        vcvars = Path(install) / "VC/Auxiliary/Build/vcvars64.bat"
        if not vcvars.is_file():
            raise RuntimeError("Install a native GCC or Visual C++ build tools")
        env = os.environ.copy()
        env["GNSS_VCVARS"] = str(vcvars)
        env["GNSS_ROOT"] = str(ROOT)
        # Keep all host object files out of the firmware and original Keil trees.
        script = Path(name + ".cmd")
        inputs = " ".join(f'"%GNSS_ROOT%/{unit}"' for unit in units)
        script.write_text(
            '@echo off\ncall "%GNSS_VCVARS%" || exit /b 1\n'
            'cl /nologo /std:c11 /W4 /D_CRT_SECURE_NO_WARNINGS '
            f'{inputs} /Fe:{exe.name}\n', encoding="ascii")
        subprocess.run(["cmd", "/d", "/c", script.name], env=env, check=True)
    return exe


def application():
    sys.path.insert(0, str(ROOT))
    from monitor import parse
    exe = host_test("host_check", ("tests/check.c", "app.c", "nmea.c"))
    rows = [parse(s) for s in output([exe]).splitlines() if s]
    assert len(rows) == 13 and all(rows)
    assert [r["state"] for r in rows[:3]] == ["NO_DATA", "NO_FIX", "FIX"]
    assert rows[3]["dark"] == "1" and rows[8]["dark"] == "0"
    assert rows[10]["lat"] == "-" and rows[10]["bad"] == "1"
    assert not parse("@123,abc") and not parse("$GNRMC,test")
    print("C assertions and 13 monitor frames passed.")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Python assertions must be enabled")
    if sys.argv[1] == "image":
        image(sys.argv[2])
    elif sys.argv[1] == "lcd":
        folder = Path("lcd_test")
        folder.mkdir(exist_ok=True)
        os.chdir(folder)
        exe = host_test("lcd_check", ("tests/lcd_check.c", "lcd.c", "nmea.c", "app.c"))
        subprocess.run([exe], check=True)
    else:
        application()
