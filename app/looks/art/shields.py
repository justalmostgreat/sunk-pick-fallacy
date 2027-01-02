# find every shield on the downloaded heraldry pages, crop it, split field / charge / line
import sys,glob,re; sys.path.insert(0,'.')
from ink import *
import os; os.makedirs('sh',exist_ok=True); rows=[]
for f in sorted(glob.glob('pg/completeguidetoh00foxduoft_*_w3000.jpg')):
    a=levels(paper_flat(f),.30,.62); b=(a>.5).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(b,connectivity=8)
    k=0
    for i in range(1,n):
        x,y,w,h,_a=st[i]
        if 430<w<760 and 560<h<860 and .68<w/h<.95:
            pg=re.search(r'_(\d{4})_',f).group(1); p=6; crop=a[y-p:y+h+p,x-p:x+w+p]; name=f'sh/{pg}_{k}'; np.savez_compressed(name+'.npz',ink=crop.astype(np.float16)); show(crop,name+'.png',300); rows.append((name,w,h)); k+=1
print(len(rows)); print(rows)
