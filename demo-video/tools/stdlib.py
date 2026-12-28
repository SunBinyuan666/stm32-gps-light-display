import sqlite3
c=sqlite3.connect('file:G:/study/立创eda/lceda-pro/resources/app/assets/db/lceda-std.elib?mode=ro&immutable=1',uri=True)
for (n,) in c.execute("select name from sqlite_master where type='table'").fetchall():
    k=[r[1] for r in c.execute(f'pragma table_info("{n}")')]
    cnt=c.execute(f'select count(*) from "{n}"').fetchone()[0]
    if cnt: print(n,cnt,k)
