from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from monitor import Monitor, tk, DEMO, filedialog
import tempfile
import csv

root=tk.Tk()
root.withdraw()
app=Monitor(root)
app.replay()
for s in DEMO.read_text().splitlines():
    if s:
        app.consume(s)
assert len(app.history)==13 and app.history[-1][1]["state"]=="NO_DATA"
assert "未收到" in app.labels[0].cget("text")
assert all(str(btn["state"])=="disabled" for btn in app.buttons)
with tempfile.TemporaryDirectory() as folder:
    file=Path(folder)/"demo.csv"
    filedialog.asksaveasfilename=lambda **kw: str(file)
    app.export()
    rows=list(csv.reader(file.read_text(encoding="utf-8-sig").splitlines()))
    assert len(rows)==14 and rows[3][0]=="demo" and rows[3][2]=="FIX"
app.quit()
print("Hidden Tk replay / CSV export: PASS")
