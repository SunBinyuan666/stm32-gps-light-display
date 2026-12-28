from pathlib import Path
import sys
import struct
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from monitor import DEMO, parse

rows = [parse(s) for s in DEMO.read_text().splitlines() if s]
assert len(rows)==13 and all(rows)
assert [r["state"] for r in rows[:3]]==["NO_DATA","NO_FIX","FIX"]
assert rows[3]["dark"]=="1" and rows[8]["dark"]=="0"
assert rows[10]["lat"]=="-" and rows[10]["bad"]=="1"
assert not parse("@123,abc") and not parse("$GNRMC,test")
print("C fixture / monitor protocol: PASS")

binfile = DEMO.parent/"gnss.bin"
if binfile.exists():
    data=binfile.read_bytes()
    assert 0<len(data)<=65536
    vectors=struct.unpack_from("<59I",data)
    assert 0x20000000<vectors[0]<=0x20005000 and vectors[0]%8==0
    for i in (1,15,54):
        assert vectors[i]&1 and 0x08000000<vectors[i]<0x08000000+len(data)
    assert len(set(vectors[i] for i in (1,15,54)))==3
    image={}
    base=0
    for s in binfile.with_suffix(".hex").read_text().splitlines():
        record=bytes.fromhex(s[1:])
        assert s.startswith(":") and sum(record)%256==0 and len(record)==record[0]+5
        start=int.from_bytes(record[1:3],"big")
        if record[3]==4:
            base=int.from_bytes(record[4:6],"big")<<16
        elif record[3]==0:
            for i,b in enumerate(record[4:-1]):
                image[base+start+i]=b
    assert min(image)==0x08000000 and len(image)==len(data)
    assert bytes(image[0x08000000+i] for i in range(len(data)))==data
    print("Vectors, HEX checksum and BIN equivalence: PASS")
