# 누를 수 있는 친구들(2026-12-29 사용자 할 일 목록): 메뉴를 누르면 그 친구가 제 모양대로 반짝이게 하는 하얀 윤곽 그림(dist/glow-*.webp)과 별 피하기 게임의 앤트맨(dist/dodge-ant.webp)
# 자리(그림 %)는 dist/friends.js의 HOTS와 같아야 한다. 뒷벽 그림(back.webp)이나 앞자리 그림(front.webp)을 새로 만들었으면 다시 실행
# 실행: art 폴더에서 python friends.py (python 3.12, rembg, onnxruntime, pillow, opencv-python-headless, numpy 2.3 미만)
import numpy as np, cv2
from PIL import Image, ImageFilter
from rembg import remove, new_session
HOTS={'cat':('back',7,64.5,15.6,27.5),'man':('back',21.6,41,11.7,18.4),'burger':('back',37,52,11,18),'monkey':('back',52.6,49.5,8.4,26),'bart':('back',67.4,50.8,5.3,15.4),'chiikawa':('back',78.6,65,16.6,24.5),'faker':('front',69.4,52.6,7,17)}
if __name__=='__main__':
    se=new_session('isnet-general-use'); sheet=Image.new('RGB',(1500,700),(60,90,140)); X=0
    for n,(wall,x,y,w,h) in HOTS.items():
        im=Image.open(f'../dist/{wall}.webp').convert('RGBA'); W,H=im.size; u=W/142.857; ox=(W-100*u)/2; oy=16.116*u     # 벽 그림에서 가운데 100×56.25칸의 시작점
        b=tuple(round(v) for v in (ox+x*u,oy+y*.5625*u,ox+(x+w)*u,oy+(y+h)*.5625*u)); c=im.crop(b)
        flat=Image.new('RGBA',c.size,(255,255,255,255)); flat.alpha_composite(c); m=remove(flat.convert('RGB').resize((c.width*2,c.height*2),Image.LANCZOS),session=se,only_mask=True).resize(c.size,Image.LANCZOS)
        if n=='bart':                                                       # 노란 단색 그림은 rembg가 못 잡아서 색으로 고름
            q=np.asarray(flat.convert('RGB')).astype(int); y=cv2.morphologyEx(((q[...,0]-q[...,2])>30).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); big=max(cv2.findContours(y,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea); m=cv2.drawContours(np.zeros(y.shape,np.uint8),[big],-1,255,-1)
        a=np.minimum(np.asarray(m),np.asarray(c.getchannel('A'))); o=Image.new('RGBA',c.size,(255,255,255,0)); o.putalpha(Image.fromarray(a)); o=o.resize((c.width//2,c.height//2),Image.LANCZOS); o.save(f'../dist/glow-{n}.webp',quality=80)
        t=c.copy(); k=o.resize(c.size); k.putalpha(k.getchannel('A').point(lambda v:int(v*.6))); t.alpha_composite(k); t.thumbnail((330,330)); sheet.paste(t,((X%4)*370,(X//4)*345),t); X+=1; print(n,W,H,c.size)
    sheet.save('friends_check.png')
    f=Image.open('desk_figure.png').convert('RGBA'); f=f.crop(f.getchannel('A').getbbox()); f.thumbnail((400,400)); f.save('../dist/dodge-ant.webp',quality=92); print('ant',f.size)
