import cv2,glob,os,sys,numpy as np
from hop3d import hop
S,D=sys.argv[2]+'/',sys.argv[3]+'/';os.makedirs(D,exist_ok=True)   # python3 ghep.py <thư mục con> <thư mục chứa ảnh phẳng> <thư mục ra>
tot=0
for p in sorted(glob.glob(S+(sys.argv[1] if len(sys.argv)>1 else 'mat')+'/*.png')):
    n=os.path.basename(p)[:-4];im=cv2.imread(p,-1)
    if n.endswith('.rgba') : n=n[:-5];o=im
    elif im.ndim==3 and im.shape[2]==4 and im[:,:,3].min()<250: o=im
    else: o=hop(im)
    k=440/max(o.shape[1],o.shape[0]*1.15)
    o=cv2.resize(o,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    cv2.imwrite(D+n+'.webp',o,[cv2.IMWRITE_WEBP_QUALITY,84]);tot+=os.path.getsize(D+n+'.webp')
print(tot//1024,'KB',len(os.listdir(D)))
