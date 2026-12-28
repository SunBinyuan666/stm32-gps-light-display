import sqlite3,sys,re,collections
sys.path.insert(0,'tools')
import epru
docs=epru.load(epru.NEW)
c=sqlite3.connect('file:G:/study/立创eda/lceda-pro/resources/app/assets/db/lceda-std.elib?mode=ro&immutable=1',uri=True)
print(c.execute('select docType,count(*),sum(length(dataStr)) from components group by docType').fetchall())
u={}
pcb=[d for d in docs if d['h']['docType']=='PCB'][0]
at=collections.defaultdict(dict)
for a,b in pcb['r']:
    if a['type']=='ATTR': at[b['parentId']][b['key']]=b['value']
for k,v in at.items():
    m=(v.get('3D Model') or '').split('|')[0]
    if m: u.setdefault(m,[]).append(v.get('Designator'))
print(len(u))
for m,ds in u.items():
    r=c.execute('select title,docType,length(dataStr),substr(dataStr,1,80) from components where uuid=?',(m,)).fetchall()
    print(m,ds,r)
