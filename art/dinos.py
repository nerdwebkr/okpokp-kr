# 왼쪽 통창 빌딩 사이사이에 서 있는 공룡 6마리와 하늘을 나는 익룡 1마리. window.py의 city()가 add()를 불러 바깥 풍경에 얹는다 (유리·창틀은 그 위에 그려짐)
# 2026-12-29 사용자 "왼쪽 통창 건물 사이 사이에 따봉하고 있는 공룡 사진 크롭해서 넣어주고 두번째 브라키오 사우르스도 … 공룡 5~6마리 정도 건물보다 살짝 크거나 더 크게"
# 같은 날 "뒤에 공룡 자리에 따봉 티라노 넣어주고 … 건물 사이사이 있는 느낌 나게 … 두번째 티라노도 잘리지 않게 … 그 위 하늘 어딘가에 시조새도": 발이 앞 건물 지붕선 뒤로 숨게 다시 세움
# 원본은 사용자가 준 사진 dino_thumb.png·dino_brachio.png·dino_sheet.png·dino_ptero.png (이 PC에만 있음, *.png는 git에 안 올라감)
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
def cut_ptero():                                     # 흰 배경의 작은 사진(154px)이라 4배로 키운 뒤, 바깥과 이어진 흰색만 지움
    im=cv2.imread('dino_ptero.png',-1).astype(np.float32); im=im[...,:3]*im[...,3:]/255+255-im[...,3:]; im=cv2.resize(im,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC).clip(0,255)
    d=255-im.min(2); out=np.uint8(d<14); _,lab=cv2.connectedComponents(out,connectivity=4); a=np.where(lab==lab[0,0],0,1).astype(np.float32)
    a=np.minimum(cv2.GaussianBlur(a,(0,0),1.6),((d-6)/40).clip(0,1)+(cv2.erode(a,np.ones((9,9)))>.9)).clip(0,1); c=((im-255*(1-a[...,None]))/np.maximum(a[...,None],.08)).clip(0,255)
    a=cv2.GaussianBlur(cv2.erode(a,np.ones((5,5))),(0,0),1)                # 흰 테두리가 남지 않게 안쪽으로
    ys,xs=np.where(a>.05); q=np.s_[ys.min():ys.max()+1,xs.min():xs.max()+1]; cv2.imwrite('dino_cut_ptero.png',np.dstack([c,a*255])[q].round().astype(np.uint8)); print('ptero',c[q].shape)
# 자리: 이름, 왼쪽 x, 발 y, 키, 뿌연 정도 (city()의 2배 크기 px). 멀수록 뿌옇게
PLACE=[('ptero',833,1330,176,.10),('spino',135,1925,288,.34),('giga',684,2300,420,.20),('trex',4072,2510,636,.15),('brachio',5372,2650,1075,.10),('trice',6945,2272,195,.24),('thumb',7590,2345,385,.17)]
# 2026-12-29 사용자 "공룡 크기들 조금만 더 줄여주면": 발 자리는 그대로 두고 모두 0.86배
# 2027-01-02 사용자 "따봉 공룡만 휴대폰 화면에서 보일 수 있는 자리에": 폰 첫 화면에는 칠판 옆 마지막 창 칸(x 7565~7805)만 보인다. 그 칸에 따봉 티라노를 세우고(몸이 다 들어가게 키 555→385), 거기 있던 트리케라톱스는 티라노가 있던 칸으로. 자리를 옮기면 friends.js HOTS.dino도 고친다
# 화살표로는 앞·뒤만 볼 수 있어서(room.js flip) 앞 화면 칠판 쪽 창(x 6450~7810)에 브라키오·따봉 티라노·트리케라톱스, 뒤 화면 창(x 30~1330)에 스피노·기가노토·익룡. trex는 돌아볼 때 보임
# 세로 기둥은 x 483~541, 1330~1430, 7440~7486쯤. 공룡이 기둥에 잘리지 않게 그 사이에 둔다. 뒤 화면은 x 1200쯤부터 돌기 화살표에 가려진다
def P(x0,k,*p): return np.float32([(x0+a*k,1400+b*k) for a,b in p])
F=lambda *p:np.float32(p); A=lambda *p:P(5000,1.5,*p); B=lambda *p:P(2700,1.3684,*p)
# 공룡보다 앞에 있는 건물들 (이 자리는 원래 사진이 공룡을 가림)
FRONT={
'ptero':[],
'spino':[F((60,1830),(118,1806),(136,1812),(142,1842),(178,1840),(182,1830),(300,1833),(385,1826),(452,1842),(470,1990),(60,1990))],
'giga':[F((926,2064),(961,2050),(1011,2029),(1057,2007),(1064,2029),(1129,2037),(1150,2057),(1161,2039),(1193,2025),(1207,2057),(1243,2068),(1286,2043),(1314,2064),(1360,2075),(1360,2400),(926,2400)),
 F((520,2262),(600,2246),(650,2238),(700,2246),(731,2250),(732,2203),(760,2205),(762,2192),(840,2188),(848,2218),(870,2212),(927,2204),(927,2400),(520,2400))],
'thumb':[F((7440,2252),(7487,2250),(7527,2248),(7529,2220),(7567,2221),(7570,2245),(7617,2246),(7623,2210),(7660,2210),(7664,2232),(7700,2238),(7738,2232),(7741,2201),(7777,2202),(7780,2224),(7850,2236),(7850,2400),(7440,2400))],
'trex':[B((1098,730),(1115,690),(1155,625),(1165,600),(1175,625),(1222,700),(1235,735),(1235,950),(1098,950)),B((1298,755),(1340,725),(1350,690),(1360,725),(1390,755),(1390,930),(1298,930)),B((1447,720),(1465,685),(1512,645),(1562,690),(1575,725),(1575,960),(1447,960)),B((912,770),(950,750),(1000,772),(1000,960),(912,960)),B((1013,805),(1060,790),(1092,800),(1092,860),(1013,860)),B((1235,838),(1300,838),(1300,900),(1235,900)),B((1390,790),(1447,795),(1447,900),(1390,900))],
'brachio':[A((383,745),(420,725),(453,750),(455,735),(503,700),(552,738),(553,722),(600,705),(648,735),(645,850),(700,850),(700,1066),(383,1066)),A((722,575),(735,555),(800,545),(832,560),(835,580),(828,750),(828,1000),(705,1000),(712,750)),A((855,675),(910,655),(1010,685),(1012,705),(1075,705),(1070,770),(1065,1066),(770,1066),(785,755),(855,745)),A((222,745),(265,695),(290,690),(300,655),(335,655),(340,690),(385,720),(385,1066),(222,1066))],
'trice':[F((6794,2246),(6885,2238),(6985,2232),(7062,2225),(7065,2212),(7091,2220),(7094,2205),(7174,2204),(7244,2230),(7256,2218),(7330,2218),(7450,2222),(7450,2480),(6794,2480)),F((7329,2020),(7350,2003),(7397,1988),(7429,1994),(7422,2230),(7322,2230))]}
CRANE=(6150,2230,6720,2530)                          # 공사 건물의 주황 크레인: 가늘어서 색으로 골라 공룡 앞에 남김
def add(bg):
    H,W=bg.shape[:2]; src=bg.copy(); sky=np.float32([232,220,212])
    for n,x,foot,h,hz in PLACE:
        d=cv2.imread(f'dino_cut_{n}.png',-1).astype(np.float32); k=h/d.shape[0]; w=round(d.shape[1]*k); a=d[...,3:]/255; d=cv2.resize(np.dstack([d[...,:3]*a,a]),(w,h),interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC)[:,:W-x]; w=d.shape[1]; a=d[...,3:].clip(0,1); c=d[...,:3]/np.maximum(a,1e-3)
        c=(255*(c.clip(0,255)/255)**(.82 if n=='thumb' else 1)-128)*.92+128; c=c*np.float32([.97,1.0,1.04]); c=(c*(1-hz)+sky*hz).clip(0,255)       # 도시의 햇빛 색 + 거리만큼 뿌옇게
        pad=60; X0,Y0,X1,Y1=max(0,x-pad),foot-h,min(W,x+w+pad),min(H,foot+pad); vis=np.ones((Y1-Y0,X1-X0),np.float32)
        for p in FRONT[n]:
            m=np.zeros(vis.shape,np.uint8); cv2.fillPoly(m,[np.round((p-[X0,Y0])*16).astype(np.int32)],255,cv2.LINE_AA,4); vis*=1-m/255.
        o=src[Y0:Y1,X0:X1]
        if n=='brachio':
            q=np.zeros_like(vis); a0,b0,a1,b1=CRANE; q[b0-Y0:b1-Y0,a0-X0:a1-X0]=1; vis*=1-q*(((o[...,2]-o[...,0])-45)/35).clip(0,1)
        vis=cv2.GaussianBlur(vis,(0,0),1.1)[...,None]; L=np.zeros(vis.shape[:2]+(4,),np.float32); L[:h,x-X0:x-X0+w]=np.dstack([c*a,a])
        near=cv2.GaussianBlur(1-vis[...,0],(0,0),h*.045)[...,None]; L[...,:3]*=1-.55*near                    # 앞 건물에 가려지는 쪽은 그늘져서 뒤에 서 있어 보이게
        sh=np.zeros(vis.shape[:2],np.float32); low=L[int(h*.90):h,:,3].max(0); sh[h-34:h+14]=low; sh=cv2.GaussianBlur(sh,(0,0),22)[...,None]*.75*vis*(n!='ptero')       # 발밑 그림자
        v=bg[Y0:Y1,X0:X1]; v[:]=v*(1-sh); al=L[...,3:]*vis; v[:]=v*(1-al)+L[...,:3]*vis
    return bg
if __name__=='__main__': cut_ptero(); cut()
