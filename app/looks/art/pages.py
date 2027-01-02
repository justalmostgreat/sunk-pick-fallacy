# pages.py <ia-id> <width> n1 n2 ... -> pg/<id>_<n>_w<width>.jpg
import sys,os,urllib.request,concurrent.futures as cf
id,w=sys.argv[1],sys.argv[2]
def g(n):
    p=f'pg/{id}_{int(n):04d}_w{w}.jpg'
    if os.path.exists(p) and os.path.getsize(p)>2000: return p
    for t in range(3):
        try:
            d=urllib.request.urlopen(urllib.request.Request(f'https://archive.org/download/{id}/page/n{n}_w{w}.jpg',headers={'User-Agent':'site-design-research/1.0'}),timeout=45).read()
            open(p,'wb').write(d); return p
        except Exception as e: err=str(e)
    return 'ERR '+n+' '+err[:60]
with cf.ThreadPoolExecutor(10) as ex:
    r=list(ex.map(g,sys.argv[3:]))
print(len([x for x in r if not x.startswith('ERR')]),[x for x in r if x.startswith('ERR')][:4])
