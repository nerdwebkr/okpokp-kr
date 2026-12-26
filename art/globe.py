# 공(지구본)에 감을 그림 만들기: classroom.py가 그린 긴 띠를 공에 맞게 펴고, 앞면에는 실제 화면(frontshot.png)을 얹어 저장
from classroom import *; import cv2
from PIL import Image
f,CW,KK=F,STRIP,.85; bg,b=draw_classroom(for_globe=True); CH=round(b.s.get_height()/KK)
# ---- 지구본에 씌울 그림: 앞벽 한가운데에는 실제 화면(선생님 사진·문서·프로젝터 포함)을 얹음
def arr(br): return np.ndarray((br.s.get_height(),br.s.get_width(),4),np.uint8,bytes(br.s.get_data())).copy()
A,Fg=arr(bg),arr(b); al=Fg[...,3:].astype(np.uint16); full=(Fg.astype(np.uint16)+A.astype(np.uint16)*(255-al)//255).clip(0,255).astype(np.uint8)[...,:3]
TW,TH=8192,2048; th,ph=np.meshgrid(((np.arange(TW)+.5)/TW-.5)*2*np.pi,(.5-(np.arange(TH)+.5)/TH)*np.pi*2/3)   # 위아래 60도까지만 담아서 해상도를 아낌
y=(CH/2-np.tan(np.clip(ph,-1.1,1.1))*f)*KK-.5; x=((th*f+CW/2)%CW)*KK-.5
full=cv2.copyMakeBorder(full,0,0,2,2,cv2.BORDER_WRAP); out=cv2.remap(full,(x+2).astype(np.float32),y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
out[ph>1.03]=[0xeb,0xe8,0xe3]; out[ph<-1.03]=[0xb5,0xb0,0xa9]   # 위아래 꼭대기는 천장색·바닥색
fr=cv2.imread('frontshot.png')[:,:,:3]; u=np.tan(np.clip(th,-1.2,1.2))*f; v=np.tan(np.clip(ph,-1.1,1.1))/np.cos(np.clip(th,-1.2,1.2))*f
px,py=(1120+u).astype(np.float32),(639-v).astype(np.float32); m=np.minimum.reduce([px-4,2236-px,py-4,1256-py])/20; m=np.where(np.abs(th)<1,np.clip(m,0,1),0)[...,None]
fp=cv2.remap(fr,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); out=(out*(1-m)+fp*m).astype(np.uint8)
Image.fromarray(out[...,::-1]).save('../dist/globe.webp',lossless=True,method=4)
Image.fromarray(cv2.resize(out,(4096,2048),interpolation=cv2.INTER_AREA)[...,::-1]).save('../dist/globe-m.webp',lossless=True,method=4)   # 폰용
