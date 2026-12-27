"""Rebuild independent offline data packs from sources documented in ATTRIBUTION.md."""
import collections, gzip, json, re, unicodedata, sys
from pathlib import Path
BASE = Path(__file__).resolve().parents[1]
OUT=BASE/'public'
RAW=Path(sys.argv[1]) if len(sys.argv)>1 else BASE.parent/'raw'
def write(key,obj):
    b=json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
    (OUT/(key+'.bin')).write_bytes(gzip.compress(b,compresslevel=6,mtime=0))
    print(key,len(b))
def lines(prefix):
    for f in sorted(RAW.glob(prefix+'[0-9]*.txt'),key=lambda p:int(p.stem[1:])):
        yield from f.read_text().strip().splitlines()
def mark(s):
    s=s.replace('u:','ü').replace('U:','Ü')
    def repl(m):
        syl,t=m.groups()
        if t=='5':return syl
        l=syl.lower()
        i=next((l.index(v) for v in ['a','e','ou'] if v in l),None)
        if i is None:i=max([i for i,c in enumerate(l) if c in 'iouü'] or [0])
        return unicodedata.normalize('NFC',syl[:i+1]+'\u0304\u0301\u030c\u0300'[int(t)-1]+syl[i+1:])
    return re.sub(r'([A-Za-züÜ]+)([1-5])',repl,s)
def flat(p):return re.sub("[ ’'-]","",p.lower())
def dictionary():
    raw=collections.defaultdict(list)
    for l in lines("d"):
        if l.startswith('#'):continue
        m=re.fullmatch(r'(\S+) (\S+) \[([^]]+)\] /(.+)/',l.strip())
        if not m: raise ValueError(l[:130])
        t,s,p,e=m.groups()
        raw[s].append([t,mark(p),e.replace('/',' • ')])
    assert len(raw)>85000,len(raw)
    ranks={l.split()[0]:i for i,l in enumerate((RAW/'frequency.txt').read_text().splitlines(),1)}
    rows=[];joined=set();missing=[]
    for level,n in enumerate([300,200,500,1000,1600,1800,5600],1):
        items=json.loads((RAW/('hsk'+('7-9' if level==7 else str(level))+'.json')).read_text())
        assert n==len(items)
        for word,official,defs,idx in items:
            assert len(rows)+1==idx
            s=re.sub('[0-9]+$','',word)
            want=official[0][0] if official else ''
            pos=', '.join(dict.fromkeys(r[2].strip('()') for r in official if r[2]))
            chosen=next((r for r in defs if flat(want)==flat(r[0])),defs[0] if defs else None)
            p=chosen[0] if chosen else want
            options=raw.get(s,[])
            matches=sorted(options,key=lambda r:(flat(r[1])!=flat(p),r[1][:1].isupper(),r[2].startswith(('variant','surname'))))
            t,pron,desc=matches[0] if matches else (s,'','')
            eng=' • '.join(chosen[2]) if chosen else ' • '.join(dict.fromkeys(r[2] for r in matches if flat(r[1])==flat(pron)))
            if pron and flat(pron)==flat(p):p=pron
            if not p:p=pron
            if not eng and s.endswith('儿') and s[:-1] in raw:
                t=raw[s[:-1]][0][0]+'兒';eng='Base form '+s[:-1]+' • '+raw[s[:-1]][0][2]
            if s=='精彩纷呈' and not eng:t,p,eng,pos='精彩紛呈','jīng cǎi fēn chéng','varied and wonderful','phrase'
            if not eng or not p:missing.append((idx,s,p))
            if eng.startswith(('surname ', 'abbr. for ', 'variant of ')) and not p[0].isupper():
                senses=eng.split(' • ')
                senses.sort(key=lambda z:z.startswith(('surname ', 'abbr. for ', 'variant of ', 'CL:')) or 'ethnic group' in z)
                eng=' • '.join(senses)
            rows.append([s,t,p,eng,level,pos,ranks.get(s,0)])
            joined.add((s,t,flat(p),eng))
    print('Missing definitions:',missing)
    extra=[]
    for s,entries in raw.items():
        for t,p,e in entries:
            if '�' not in s+t and (s,t,flat(p),e) not in joined:extra.append([s,t,p,e,0,'',ranks.get(s,0)])
    extra.sort(key=lambda r:(r[6] or 999999,r[2][:1].isupper(),r[3].startswith(('surname','variant'))))
    assert len(extra)>90000
    write('hsk',{'cedict':'CC-CEDICT (https://cc-cedict.org), CC BY-SA 4.0 — derived fields: full_definitions','rows':rows})
    write('lexicon',extra)
    print('Additional dictionary rows',len(extra),'source',sum(map(len,raw.values())))
def graphics():
    meta={a['character']:a for a in map(json.loads,(RAW/'meta.txt').read_text().splitlines())}
    assert len(meta)>=9500
    info={};strokes={}
    for a in map(json.loads,lines('g')):
        c=a.pop('character');m=meta[c]
        rad=m['radical'];decomp=m['decomposition']
        assert len(a['medians'])==len(a['strokes'])>0
        if rad==c:a['radStrokes']=list(range(len(a['strokes'])))
        elif rad in decomp and decomp[:1] in '⿰⿱⿴⿵⿶⿷⿸⿹⿺⿻⿲⿳':
            parts=[x for x in decomp[1:] if x<'⿰' or x>'⿿']
            if len(parts)==len(decomp)-1:
                a['radStrokes']=[i for i,k in enumerate(m.get('matches',[])) if k and k[0]==parts.index(rad) and i<len(a['strokes'])]
        strokes[c]=a
        info[c]=[rad,decomp,len(a['strokes']),m.get('etymology',{}).get('hint',''),m.get('definition',''),m.get('pinyin',[])]
    print('Stroke records',len(strokes))
    assert len(strokes)==len(meta),(len(meta),len(strokes))
    write('characters',info)
    write('ink',{'notice':'Adapted 2026-12-26 from Make Me a Hanzi • Arphic Public License. Keyed by character with radical indices added. © 1999 Arphic Technology Co., Ltd.','data':strokes})
if __name__=='__main__':
    if '--ink' in sys.argv:graphics()
    else:dictionary()
