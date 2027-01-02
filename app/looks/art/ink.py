import cv2, numpy as np
def paper_flat(path, crop=None, k=61):
    """Scan -> 0..1 darkness, paper tone removed."""
    im=cv2.imread(path); 
    if crop: x0,y0,x1,y1=crop; im=im[y0:y1,x0:x1]
    g=im.min(axis=2).astype(np.float32) if False else cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)
    bg=cv2.GaussianBlur(cv2.dilate(g,np.ones((k,k),np.uint8)),(0,0),k/2)
    return np.clip(1-g/np.maximum(bg,1),0,1)
def levels(d,lo=.25,hi=.62): return np.clip((d-lo)/(hi-lo),0,1)
def save_mask(a,path):
    """alpha mask as white-with-alpha PNG"""
    a8=(np.clip(a,0,1)*255).astype(np.uint8); cv2.imwrite(path,cv2.merge([np.full_like(a8,255)]*3+[a8]))
def show(a,path,w=1200):
    v=255-(np.clip(a,0,1)*255).astype(np.uint8); h=int(v.shape[0]*w/v.shape[1]); cv2.imwrite(path,cv2.resize(v,(w,h),interpolation=cv2.INTER_AREA))
