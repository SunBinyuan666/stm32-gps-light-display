import json,glob,collections
def load(path):
    docs=[];cur=None
    for l in open(path,encoding='utf8'):
        l=l.rstrip('\n')
        if l.endswith('|'): l=l[:-1]
        if '||' not in l: continue
        a,b=l.split('||',1); a=json.loads(a)
        try:b=json.loads(b) if b else None
        except Exception: b=b[:200]
        if a['type']=='DOCHEAD': cur={'h':b,'r':[]}; docs.append(cur)
        cur['r'].append((a,b))
    return docs
NEW=glob.glob(r'source_copy/eda_backup/*12-09-12-57-14/*.epru')[0]
if __name__=='__main__':
    docs=load(NEW)
    for d in docs:
        m=[b for a,b in d['r'] if a['type']=='META']
        print(d['h']['docType'],d['h'].get('uuid'),(m[0] or {}).get('title') if m else '',len(d['r']))
    for t in ('SCH_PAGE','PCB'):
        for d in docs:
            if d['h']['docType']==t:
                seen=collections.Counter()
                for a,b in d['r']:
                    seen[a['type']]+=1
                    if seen[a['type']]<=2: print(t,a,str(b)[:380])
                print(seen)
