# 친구 사진에서 배경만 오려내기 (얼굴·몸은 전혀 안 건드림)
import cv2, numpy as np
im=cv2.imread('friend_original.png')[:, :, :3]; h,w=im.shape[:2]; print(w,h)
sx,sy=w/874,h/1328
P=lambda pts: np.array([(x*sx,y*sy) for x,y in pts],np.int32)
m=np.full((h,w),cv2.GC_PR_BGD,np.uint8)
out=P([(60,1328),(130,1240),(125,1010),(60,800),(60,620),(110,510),(300,430),(335,400),(300,300),(300,200),(320,90),(440,45),(540,50),(630,130),(625,290),(570,370),(540,430),(740,520),(800,740),(790,980),(710,1060),(700,1328)])
cv2.fillPoly(m,[out],cv2.GC_PR_FGD); bg=np.full((h,w),255,np.uint8); cv2.fillPoly(bg,[cv2.convexHull(out)],0); m[(bg>0)]=cv2.GC_BGD
cv2.fillPoly(m,[P([(370,120),(470,90),(570,150),(570,250),(540,340),(470,410),(400,380),(360,260)])],cv2.GC_FGD)
cv2.fillPoly(m,[P([(340,470),(540,480),(690,560),(740,740),(720,960),(660,1040),(660,1230),(190,1230),(200,1010),(130,900),(110,700),(150,560)])],cv2.GC_FGD)
cv2.grabCut(im,m,None,np.zeros((1,65)),np.zeros((1,65)),8,cv2.GC_INIT_WITH_MASK)
a=np.where((m==1)|(m==3),255,0).astype(np.uint8)
a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); n,l,s,_=cv2.connectedComponentsWithStats(a); a=np.where(l==1+s[1:,4].argmax(),255,0).astype(np.uint8)
c,_=cv2.findContours(a,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); a[:]=0; cv2.drawContours(a,c,-1,255,-1)
a[int(1285*sy):]=0                                   # 아래쪽 점 표시(인스타 넘김 점)는 잘라냄
a=cv2.erode(a,np.ones((3,3),np.uint8)); soft=cv2.GaussianBlur(a,(0,0),1.1)
cut=cv2.GaussianBlur(cv2.dilate(a,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19))),(0,0),3); cut=np.clip((cut.astype(int)-110)*8,0,255).astype(np.uint8)  # 가위로 오린 듯한 종이 테두리
A=soft[...,None]/255.; paper=np.array([0xe8,0xf2,0xf5],float); rgb=(im*A+paper*(1-A)).astype(np.uint8)
o=np.dstack([rgb,np.maximum(cut,soft)]); ys,xs=np.where(o[...,3]>0); o=o[ys.min():ys.max()+1,xs.min():xs.max()+1]; cv2.imwrite('friend.png',o); print(o.shape)
g=np.full(o.shape[:2]+(3,),(0x4f,0x61,0x46),np.uint8); k=o[...,3:]/255.; cv2.imwrite('friend_prev.png',(o[...,:3]*k+g*(1-k)).astype(np.uint8))
