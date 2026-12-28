# 왼쪽 통창 빌딩 사이사이에 서 있는 공룡 6마리. window.py의 city()가 add()를 불러 바깥 풍경에 얹는다 (유리·창틀은 그 위에 그려짐)
# 2026-12-29 사용자 "왼쪽 통창 건물 사이 사이에 따봉하고 있는 공룡 사진 크롭해서 넣어주고 두번째 브라키오 사우르스도 … 공룡 5~6마리 정도 건물보다 살짝 크거나 더 크게"
# 원본은 사용자가 준 사진 dino_thumb.png·dino_brachio.png·dino_sheet.png (이 PC에만 있음, *.png는 git에 안 올라감)
# 배경 지우기(한 번만): art 폴더에서 python dinos.py → dino_cut_*.png (python 3.12, rembg, onnxruntime, pillow, opencv 필요)
import numpy as np, cv2
CROP={'thumb':('thumb',(255,65,475,350)),'brachio':('brachio',(0,0,1199,1033)),'trice':('sheet',(395,440,825,750)),'trex':('sheet',(625,735,1057,1097)),'spino':('sheet',(672,1150,1065,1548)),'giga':('sheet',(378,1008,768,1378))}
def cut():
    from PIL import Image; from rembg import remove,new_session
    se=new_session('isnet-general-use')
    for n,(f,b) in CROP.items():
        im=Image.open(f'dino_{f}.png').convert('RGB').crop(b); k=max(1,round(900/max(im.size))); big=im.resize((im.width*k,im.height*k),Image.LANCZOS)
        m=np.asarray(remove(big,session=se,only_mask=True).resize((im.width*2,im.height*2),Image.LANCZOS),np.float32)/255; c=np.asarray(im.resize((im.width*2,im.height*2),Image.LANCZOS),np.float32)[...,::-1]
        if n=='thumb': arm=((cv2.GaussianBlur(m,(0,0),1)-.05)/.12).clip(0,1); m=((m-.13)/.2).clip(0,1); m[430:450,176:200]=0      # 따봉한 팔·왼발은 사막과 색이 비슷해 흐리게 잡히므로 진하게, 땅의 나뭇가지는 뺌
        _,lab,st,_=cv2.connectedComponentsWithStats((m>.3).astype(np.uint8)); m=m*cv2.dilate((lab==1+st[1:,4].argmax()).astype(np.uint8),np.ones((5,5)))   # 옆 공룡 조각 버리기
        m=cv2.GaussianBlur(cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))),(0,0),.8); m[:200,:76]=np.maximum(m,arm)[:200,:76] if n=='thumb' else m[:200,:76]      # 흰 테두리가 남지 않게 1px 안쪽으로
        core=(m>.97).astype(np.float32); w=cv2.GaussianBlur(core,(0,0),3)[...,None]; inner=cv2.GaussianBlur(c*core[...,None],(0,0),3)/np.maximum(w,1e-3)
        e=(m[...,None]<.97)&(w>.02); e[:200,:76]&=n!='thumb'; c=np.where(e,inner*.75+c*.25,c)     # 가장자리 색은 몸 안쪽 색으로 바꿔 배경색이 비치지 않게
        ys,xs=np.where(m>.05); s=np.s_[ys.min():ys.max()+1,xs.min():xs.max()+1]; cv2.imwrite(f'dino_cut_{n}.png',np.dstack([c,m*255])[s].clip(0,255).round().astype(np.uint8)); print(n,c[s].shape)
# 자리: 이름, 왼쪽 x, 발 y, 키, 뿌연 정도 (city()의 2배 크기 px). 멀수록 뿌옇게
PLACE=[('giga',779,2470,600,.17),('trex',4010,2510,740,.15),('brachio',5270,2650,1250,.10),('trice',7470,2235,245,.22),('spino',7022,2110,400,.24),('thumb',6835,2625,740,.10)]
# 화살표로는 앞·뒤만 볼 수 있어서(room.js flip) 앞 화면에서 바로 보이는 칠판 쪽 세 칸(x 6450~7810)에 네 마리를 모음. 따봉 티라노가 맨 앞. giga는 뒤를 볼 때, trex는 돌아볼 때 보임
def P(x0,k,*p): return np.float32([(x0+a*k,1400+b*k) for a,b in p])
A=lambda *p:P(5000,1.5,*p); B=lambda *p:P(2700,1.3684,*p); C=lambda *p:P(300,1.3684,*p)
# 공룡보다 앞에 있는 건물들 (이 자리는 원래 사진이 공룡을 가림)
FRONT={
'giga':[C((620,705),(655,690),(655,660),(680,658),(677,630),(765,617),(808,632),(820,800),(790,850),(765,885),(620,885))],
'spino':[A((1362,425),(1395,412),(1432,425),(1432,560),(1362,560)),A((1435,441),(1520,441),(1520,560),(1435,560)),A((1549,404),(1582,400),(1612,404),(1612,560),(1549,560))],
'trice':[A((1655,562),(1672,548),(1700,546),(1730,562),(1730,690),(1655,690)),A((1738,585),(1770,542),(1810,560),(1810,690),(1738,690)),A((1812,545),(1866,537),(1866,690),(1812,690))],
'trex':[B((1098,730),(1115,690),(1155,625),(1165,600),(1175,625),(1222,700),(1235,735),(1235,950),(1098,950)),B((1298,755),(1340,725),(1350,690),(1360,725),(1390,755),(1390,930),(1298,930)),B((1447,720),(1465,685),(1512,645),(1562,690),(1575,725),(1575,960),(1447,960)),B((912,770),(950,750),(1000,772),(1000,960),(912,960)),B((1013,805),(1060,790),(1092,800),(1092,860),(1013,860)),B((1235,838),(1300,838),(1300,900),(1235,900)),B((1390,790),(1447,795),(1447,900),(1390,900))],
'brachio':[A((383,745),(420,725),(453,750),(455,735),(503,700),(552,738),(553,722),(600,705),(648,735),(645,850),(700,850),(700,1066),(383,1066)),A((722,575),(735,555),(800,545),(832,560),(835,580),(828,750),(828,1000),(705,1000),(712,750)),A((855,675),(910,655),(1010,685),(1012,705),(1075,705),(1070,770),(1065,1066),(770,1066),(785,755),(855,745)),A((222,745),(265,695),(290,690),(300,655),(335,655),(340,690),(385,720),(385,1066),(222,1066))],
'thumb':[A((1181,728),(1300,722),(1358,740),(1355,890),(1180,900))]}
CRANE=(6150,2230,6720,2530)                          # 공사 건물의 주황 크레인: 가늘어서 색으로 골라 공룡 앞에 남김
def add(bg):
    H,W=bg.shape[:2]; src=bg.copy(); sky=np.float32([232,220,212])
    for n,x,foot,h,hz in PLACE:
        d=cv2.imread(f'dino_cut_{n}.png',-1).astype(np.float32); k=h/d.shape[0]; w=round(d.shape[1]*k); a=d[...,3:]/255; d=cv2.resize(np.dstack([d[...,:3]*a,a]),(w,h),interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC); a=d[...,3:].clip(0,1); c=d[...,:3]/np.maximum(a,1e-3)
        c=(255*(c.clip(0,255)/255)**(.82 if n=='thumb' else 1)-128)*.92+128; c=c*np.float32([.97,1.0,1.04]); c=(c*(1-hz)+sky*hz).clip(0,255)       # 도시의 햇빛 색 + 거리만큼 뿌옇게
        pad=60; X0,Y0,X1,Y1=max(0,x-pad),foot-h,min(W,x+w+pad),min(H,foot+pad); vis=np.ones((Y1-Y0,X1-X0),np.float32)
        for p in FRONT[n]:
            m=np.zeros(vis.shape,np.uint8); cv2.fillPoly(m,[np.round((p-[X0,Y0])*16).astype(np.int32)],255,cv2.LINE_AA,4); vis*=1-m/255.
        o=src[Y0:Y1,X0:X1]
        if n=='brachio':
            q=np.zeros_like(vis); a0,b0,a1,b1=CRANE; q[b0-Y0:b1-Y0,a0-X0:a1-X0]=1; vis*=1-q*(((o[...,2]-o[...,0])-45)/35).clip(0,1)
        vis=cv2.GaussianBlur(vis,(0,0),1.1)[...,None]; L=np.zeros(vis.shape[:2]+(4,),np.float32); L[:h,x-X0:x-X0+w]=np.dstack([c*a,a])
        sh=np.zeros(vis.shape[:2],np.float32); low=L[int(h*.90):h,:,3].max(0); sh[h-34:h+14]=low; sh=cv2.GaussianBlur(sh,(0,0),22)[...,None]*.75*vis       # 발밑 그림자
        v=bg[Y0:Y1,X0:X1]; v[:]=v*(1-sh); al=L[...,3:]*vis; v[:]=v*(1-al)+L[...,:3]*vis
    return bg
if __name__=='__main__': cut()
