# 공 꼭대기(천장)와 바닥 그림. 가로세로 5.4m를 위에서 본 모양. 왼쪽 칸 = 천장, 오른쪽 칸 = 바닥
# 강의실이 앞뒤로 길어서 공에 두르면 앞뒤가 절반으로 눌림 → 물건은 세로로 2배 길게 그려 둠
from brush import *
S=1024; M=S/5.4; CEIL='#e3e8eb'; CARPET='#a9b0b5'; FLECK='#959ea5'; GRID='#aebbc3'; DARK='#233b46'; WHITE='#f7f8f8'
b=Brush(S*2,S,1,9); R=b.r
b.c.set_source_rgb(*rgb(CEIL)); b.c.rectangle(0,0,S,S); b.c.fill(); b.c.set_source_rgb(*rgb(CARPET)); b.c.rectangle(S,0,S,S); b.c.fill()
def clip(x): b.c.save(); b.c.rectangle(x,0,S,S); b.c.clip()
P=lambda x,y,o=0:(o+S/2+x*M,S/2-y*M)
clip(0)
for k in range(-4,5):
    b.line(P(k*.75,-2.2),P(k*.75,2.2),3.4,0,GRID)                    # 천장 칸 (강의실 천장과 같은 자리)
for y in np.arange(-.75,-15.8,-.75):
    if abs(y+8.55)<2.3: b.line(P(-2.2,y+8.55),P(2.2,y+8.55),3.4,0,GRID)
w,h=.52,1.04                                                          # 천장형 에어컨
b.poly([P(-w,h),P(w,h),P(w,-h),P(-w,-h)],7,WHITE,0,5); i=.62; b.poly([P(-w*i,h*i),P(w*i,h*i),P(w*i,-h*i),P(-w*i,-h*i)],5,'#d8d2cc',0,3)
for k in range(1,8): y=h*i*(1-k/4); b.line(P(-w*i*.9,y),P(w*i*.9,y),3,0,'#77716c')
for s in (-1,1):
    b.poly([P(-w*.62,s*h*.9),P(w*.62,s*h*.9),P(w*.62,s*h*.76),P(-w*.62,s*h*.76)],3.5,'#8d8882',0,2); b.poly([P(s*w*.91,-h*.62),P(s*w*.91,h*.62),P(s*w*.76,h*.62),P(s*w*.76,-h*.62)],3.5,'#8d8882',0,2)
b.loop(*P(w*.82,-h*.86),4,7,0,RED)
b.c.restore(); clip(S)
for k in range(230): x,y=R.uniform(-2.1,2.1),R.uniform(-2.1,2.1); l=R.uniform(.05,.12); b.stroke([P(x,y,S),P(x+l,y+R.uniform(-.01,.01),S)],2.6,FLECK,.4)
def item(cx,cy,a,pts): c_,s_=math.cos(a),math.sin(a); return [P(cx+x*c_-y*s_,cy+(x*s_+y*c_)*2,S) for x,y in pts]
A=(-.12,.1,.25); b.poly(item(*A,[(-.2,.27),(.2,.27),(.2,-.27),(-.2,-.27)]),6,WHITE,0,4)           # 떨어진 문제지: 삼각형 문제
b.poly(item(*A,[(-.12,-.02),(.11,-.02),(-.12,.16)]),4.5,None,0,2,'#4f7690')
for k in range(3): b.stroke(item(*A,[(-.14,-.09-k*.05),(.13-k*.04,-.09-k*.05)]),4,INK,.5)
B=(.36,-.18,-.75); b.poly(item(*B,[(-.17,.022),(.12,.022),(.12,-.022),(-.17,-.022)]),4.5,GOLD,0,2); b.poly(item(*B,[(.12,.022),(.18,0),(.12,-.022)]),4,PAPER,0,1); b.poly(item(*B,[(-.21,.022),(-.17,.022),(-.17,-.022),(-.21,-.022)]),4,PINK,0,1)
b.poly(item(.2,.62,.5,[(-.07,.035),(.07,.035),(.07,-.035),(-.07,-.035)]),4.5,BLUE,0,2)             # 지우개
b.c.restore(); b.save('caps.png').convert('RGB').save('../dist/caps.webp',quality=86,method=6)
