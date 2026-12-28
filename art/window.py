# 왼쪽 벽 통창을 사진처럼 만들기: 바깥 풍경은 빌딩 숲 사진(window_city.jpg), 창틀은 카메라에서 본 원근 그대로 계산 → window.png (classroom.py가 벽에 붙임)
# 2026-12-28 사용자 "왼쪽 통창 그림을 그림 말고 사진으로 대체해줄 수 있을까? 바깥 풍경은 빌딩 숲 느낌으로" (어두운 금속 틀의 통창 참고 사진)
# 사진: "Shanghai, China (Unsplash kDpUZy7PaXM)", 찍은 사람 mrmrs, CC0 → 출처 표시 없이 써도 됨. https://commons.wikimedia.org/wiki/File:Shanghai,_China_(Unsplash_kDpUZy7PaXM).jpg
# 실행: art 폴더에서 python window.py (pillow, numpy, opencv 필요)
import math, numpy as np, cv2, dinos
from concurrent.futures import ThreadPoolExecutor
F=1600; WX=2.7; EYE=7.75; LEN=15.0; EH=1.5             # classroom.py와 같은 값: 초점, 벽까지 거리, 카메라~앞벽, 방 깊이, 눈높이
Z0,Z1=.13,3.0                                          # 창이 차지하는 높이 (걸레받이 위 ~ 천장)
MULL=[0,2.2,4.3,6.4,8.5,10.5,12.6,LEN]                 # 세로 기둥 자리(앞벽에서부터 m). 예전 손그림 창과 같음
A0=-math.pi+math.atan2(WX,LEN-EYE); A1=-math.atan2(WX,EYE)   # 창이 보이는 방향(라디안): 뒤쪽 끝 ~ 앞쪽 끝
X0=math.floor(A0*F)-2; X1=math.ceil(A1*F)+2; Y0=-math.ceil((Z1-EH)/WX*F)-2; Y1=math.ceil((EH-Z0)/WX*F)+2   # 눈높이·정면 기준 px
SS=2                                                   # 계단 현상을 없애려고 2배로 그렸다가 줄임
def city():
    """사진을 창 방향에 맞게 자르고 지평선을 눈높이에 맞춤 (높은 층에서 내다보는 느낌)"""
    im=cv2.flip(cv2.imread('window_city.jpg'),1).astype(np.float32); h,w=im.shape[:2]; k=(X1-X0)/w; hz=HORIZON*h+RISE/k   # 좌우를 뒤집어 빌딩이 빽빽한 쪽이 앞(칠판) 옆에 오게
    top=hz+Y0/k; bot=hz+Y1/k; assert top>=0 and bot<=h,(top,bot,h)
    M=np.float32([[k*SS,0,0],[0,k*SS,-top*k*SS]]); out=cv2.warpAffine(im,M,((X1-X0)*SS,(Y1-Y0)*SS),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    out=out.clip(0,255)/255; out=out+(out-.5)*.10*(1-np.abs(out-.5)*2); g=out.mean(2,keepdims=True); out=(g+(out-g)*1.12)*np.float32([1.0,1.015,.965]); out=out.clip(0,1)   # 분홍빛 도는 색감을 살짝 중화
    # 뿌연 하늘을 맑은 파란 하늘로: 지평선에서 위로 갈수록 파란 유리를 덧댄 것처럼 곱함 (사진의 결은 그대로)
    up=smooth(0,1,((-RISE*SS-(np.arange(out.shape[0])+Y0*SS))/(470*SS)))[:,None,None]; return dinos.add((out*(1-up*np.float32([.03,.20,.44]))).astype(np.float32)*255)   # 빌딩 사이 공룡들 (dinos.py)
HORIZON,RISE=.405,120                                  # 사진 속 지평선 높이, 눈높이보다 올리는 양(px): 앞·뒤를 볼 때도 빌딩이 많이 보이게
def smooth(a,b,x): t=((x-a)/(b-a)).clip(0,1); return t*t*(3-2*t)
def render():
    bg=city(); H,W=bg.shape[:2]; out=np.zeros((H,W,4),np.float32); rng=np.random.default_rng(7)
    grain=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),1.2)*2.2
    th=((np.arange(W,dtype=np.float32)+.5)/SS+X0)/F; sn,cs=-np.sin(th),np.cos(th); edge=np.array(MULL,np.float32)
    def part(r0):
        rows=np.arange(r0,min(H,r0+200)); v=((rows.astype(np.float32)+.5)/SS+Y0)/F; V=v[:,None]
        def at(d):                                     # 벽에서 d(m) 바깥 평면과 만나는 점 (앞벽부터 거리 s, 높이 z)
            t=(WX+d)/sn; return np.broadcast_to(EYE-cs*t,(len(rows),W)),EH-V*t
        s,z=at(0); inside=(s>0)&(s<LEN)&(z>Z0)&(z<Z1); i=np.clip(np.searchsorted(edge,s,'right')-1,0,len(edge)-2); a,b=edge[i],edge[i+1]
        col=bg[rows].copy(); done=np.zeros(s.shape,bool)
        def put(m,c):
            m=m&~done; c=np.broadcast_to(c,s.shape+(3,)); col[m]=c[m]; done[m]=True
        # 유리: 비스듬히 볼수록 실내가 더 비침 + 창마다 옅은 빛 줄기
        sg,zg=at(.075); ca=np.broadcast_to(sn,s.shape); fr=.035+.55*(1-ca)**4; u=(sg-a)/(b-a); w_=(Z1-zg)/(Z1-Z0)
        refl=np.stack([214+0*u,208+0*u,202+0*u],-1); k=fr[...,None]; glass=col*np.float32([.975,.985,.965])*(1-k)+refl*k
        q=u+w_*.16; band=(smooth(.62,.625,q)*(1-smooth(.80,.805,q))*.085+smooth(.83,.835,q)*(1-smooth(.87,.875,q))*.06)*(1-.75*w_)
        glass=glass+(255-glass)*band[...,None]
        # 창틀 3단: (안쪽 폭, 앞면 깊이, 뒷면 깊이) 안으로 갈수록 유리에 가까움
        lip=0.
        for n,(side,head,sill,d0,d1) in enumerate(((.030,.055,.050,0,.030),(.052,.080,.085,.030,.060),(.060,.088,.094,.060,.075))):
            s0,z0=at(d0); s1,z1=at(d1); la,lb,lo,hi=a+side,b-side,Z0+sill,Z1-head
            # 앞면
            face=(s0<la)|(s0>lb)|(z0<lo)|(z0>hi); e=np.minimum.reduce([np.abs(s0-la),np.abs(s0-lb),np.abs(z0-lo),np.abs(z0-hi)])
            base=(56,47,40)[n]; hzn=(z0<lo)|(z0>hi); c=base+grain[rows]+10*np.exp(-((s0-a)/.012)**2)*(~hzn)+np.where(z0<lo,16,0)-np.where(z0>hi,8,0)
            c=c+78*np.exp(-(e/.0028)**2)*np.where(z0>hi,.35,1)    # 모서리에 맺히는 하늘빛
            put(face,np.stack([c*1.03,c*1.0,c*.97],-1))
            # 옆면(깊이): 바깥 빛을 받아 유리 쪽으로 갈수록 밝음
            sx,zx=s1,z1; side_l,side_r,bot,topf=sx<la,sx>lb,zx<lo,zx>hi
            t0=(WX+d0)/sn
            def frac(p0,p1,lim): return np.clip((lim-p0)/np.where(np.abs(p1-p0)<1e-6,1e-6,p1-p0),0,1)
            fs=np.where(side_l,frac(s0,sx,la),np.where(side_r,frac(s0,sx,lb),2.)); fz=np.where(bot,frac(z0,zx,lo),np.where(topf,frac(z0,zx,hi),2.))
            fv=fs<=fz; g=np.where(fv,fs,fz); vert=88+62*g+18*(z0-Z0)/(Z1-Z0); hor=np.where(bot,140+60*g,34+22*g); c=np.where(fv,vert,hor)+grain[rows]
            put(side_l|side_r|bot|topf,np.stack([c*1.05,c*1.0,c*.96],-1))
        # 유리와 틀이 만나는 곳의 가는 고무 그림자
        e=np.minimum.reduce([sg-(a+.060),(b-.060)-sg,zg-(Z0+.094),(Z1-.088)-zg]); glass=glass*(1-.55*np.exp(-(np.maximum(e,0)/.004)**2))[...,None]
        put(np.ones(s.shape,bool),glass)
        out[rows,:,:3]=col*inside[...,None]; out[rows,:,3]=inside*255.
    with ThreadPoolExecutor(6) as ex: list(ex.map(part,range(0,H,200)))
    o=cv2.resize(out,(W//SS,H//SS),interpolation=cv2.INTER_AREA); al=np.maximum(o[...,3:],1e-3)/255; o[...,:3]=o[...,:3]/al*(o[...,3:]>0); return o.clip(0,255).round().astype(np.uint8)
if __name__=='__main__':
    o=render(); cv2.imwrite('window.png',o); print(o.shape,'x',X0,'y',Y0)
