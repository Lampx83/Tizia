# Mặt trước phẳng -> hộp giấy ba mặt (nhìn hơi chếch từ trên, phía phải), nền trong suốt.
import cv2,numpy as np
def hop(front,d=None):
    f=front[:,:,:3].astype(np.float32);h,w=f.shape[:2]
    d=d or min(w,h)*.42
    sx=int(max(10,d*.17));ty=int(max(8,d*.13))
    H,W=h+ty,w+sx;out=np.zeros((H,W,3),np.float32);al=np.zeros((H,W),np.float32)
    # ánh sáng: đèn kệ rọi từ trên xuống, mặt trước tối dần xuống đáy, bóng nhẹ hai mép
    yy=np.linspace(0,1,h)[:,None];xx=np.linspace(0,1,w)[None]
    L=1.03-.13*yy**1.5-.05*np.exp(-xx*w/7)-.07*np.exp(-(1-xx)*w/9)
    F=f*L[:,:,None]+np.exp(-((xx*.9+yy*.55-.42)/.13)**2)[:,:,None]*9
    e=f[:,int(w*.955):].mean(1);e=cv2.GaussianBlur(e[None].transpose(1,0,2),(1,7),0)[:,0]
    side=np.repeat(e[:,None],sx,1)*np.linspace(.74,.56,sx)[None,:,None]
    t=f[:max(3,int(h*.04))].mean(0);t=cv2.GaussianBlur(t[None],(31,1),0)[0]*.8+f[:max(3,int(h*.04))].mean((0,1))*.2
    top=np.repeat(t[None],ty,0)*np.linspace(.98,1.12,ty)[:,None,None]+6
    S=cv2.BORDER_REPLICATE
    def dan(src,M):
        nonlocal out,al
        s4=np.dstack([src,np.full(src.shape[:2],255,np.float32)])
        r=cv2.warpAffine(s4,np.float32(M),(W*2,H*2),flags=cv2.INTER_LINEAR)
        r=cv2.resize(r,(W,H),interpolation=cv2.INTER_AREA);a=r[:,:,3:]/255
        out=out*(1-a)+r[:,:,:3];al=al*(1-a[:,:,0])+a[:,:,0]
    k=ty/sx
    dan(top,[[2,-2*sx/ty,2*sx],[0,2,0]])
    dan(side,[[2,0,2*w-1],[-2*k,2,2*ty-1]])
    out[ty:,:w]=F;al[ty:,:w]=1
    # gờ giấy sáng ở hai cạnh gặp nhau
    out[ty:ty+2,:w]=out[ty:ty+2,:w]*.55+255*.45;out[ty:,w-2:w]=out[ty:,w-2:w]*.7+255*.3
    return np.dstack([np.clip(out,0,255),np.clip(al,0,1)*255]).astype(np.uint8)
