# 강의실 벽 그림 만들기: classroom.py가 그린 긴 띠를 앞·오른쪽·뒤·왼쪽 벽 4장(+ 위아래 천장·바닥)으로 펴서 저장
from classroom import *; import cv2
from PIL import Image
f,CW=F,STRIP; bg,b=draw_classroom(); CH=b.s.get_height()
# ---- 띠를 네 벽으로 펴기
def arr(br): return np.ndarray((CH,br.s.get_width(),4),np.uint8,bytes(br.s.get_data())).copy()
A,Fg=arr(bg),arr(b); del bg
full=np.empty_like(A)
for i in range(0,CH,600):                            # 메모리 아끼려고 600줄씩 합성
    a,g=A[i:i+600].astype(np.uint16),Fg[i:i+600].astype(np.uint16); al=g[...,3:]
    full[i:i+600]=(g+a*(255-al)//255).clip(0,255).astype(np.uint8)
def face(img,yaw,k,v0=-1000,h=2000):
    # v0,h = 벽 그림에서 눈높이 기준 세로 범위(px). 기본값이 원래 3208×2000 가운데 그림
    w_,h_=int(3208*k),int(h*k); u,v=np.meshgrid((np.arange(w_)+.5)/k-1604,(np.arange(h_)+.5)/k+v0); u=u.astype(np.float32); v=v.astype(np.float32)
    x=((np.arctan(u/f)+math.radians(yaw))*f+CW/2)%CW; y=v/np.hypot(u,f)*f+CH/2; pad=np.concatenate([img,img[:,:8]],1)
    return cv2.remap(pad,(x-.5).astype(np.float32),(y-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def un(a): m=a[...,3:]/255.; c=np.where(m>0,np.minimum(255,a[...,:3]/np.maximum(m,1e-3)),0).astype(np.uint8); return Image.fromarray(np.dstack([c[...,::-1],a[...,3]]))
# 2026-12-27 위(-up)·아래(-dn) 그림: 가운데 그림 바로 위/아래 1600px(눈에서 벽까지 거리의 1.62배 높이까지, 폰이 앞↔뒤로 돌 때 모서리까지 덮음).
# 폰에서만 받아 쓰고 거의 민무늬 천장·바닥이라 절반 크기(1604×800)로 줄여 저장: 폰 메모리 절약(원래 크기면 9장에 약 185MB 더 씀)
def strips(img,yaw,name,rgb=True):
    for tag,v0 in (('up',-2600),('dn',1000)):
        a=cv2.resize(face(img,yaw,1,v0,1600),(1604,800),interpolation=cv2.INTER_AREA)
        if not rgb and tag=='up' and a[...,3].max()==0: continue   # 앞 책상 층 위쪽은 비어 있어서 안 만듦
        im=un(a); (im.convert('RGB') if rgb else im).save(O+name+'-'+tag+'.webp',lossless=True,method=4)
O='../dist/'
un(face(A,0,1)).convert('RGB').save(O+'room.webp',lossless=True,method=4); # front.webp(스폰지밥만 뺀 앞 책상 층)와 front-sponge.webp는 sponge_up.py가 만든다
strips(A,0,'room'); strips(Fg,0,'front',False)
# 2026-12-28 왼쪽 벽은 거의 전부 사진(통창)이고 앞↔뒤로 돌 때만 잠깐 보여서 고화질 손실 압축(무손실 3.6MB → 약 0.9MB). 오래 보는 앞·뒤는 무손실 그대로
for n,yw in (('right',90),('back',180),('left',270)): un(face(full,yw,1)).convert('RGB').save(O+n+'.webp',**(dict(quality=95,method=6,use_sharp_yuv=True) if n=='left' else dict(lossless=True,method=4))); strips(full,yw,n)
un(full).convert('RGB').save('pano.png')
