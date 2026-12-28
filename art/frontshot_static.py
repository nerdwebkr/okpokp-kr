"""브라우저가 없는 곳에서 정면 레이어를 합성. 웹의 POS와 DOCS를 읽어 동일한 위치로 배치한다.
정확한 브라우저 캡처가 가능하면 기존 frontshot.py를 우선 사용한다."""
from pathlib import Path
import datetime, io, json, math, re, subprocess
from PIL import Image, ImageDraw
import cairosvg
D=Path(__file__).resolve().parent.parent/'dist'
W,H=2240,1260
js=(D/'room.js').read_text()
def nums(name):
    return [float(x) for x in re.search(r'\b'+name+r':\s*\[([^]]+)\]',js).group(1).split(',')]
def rect(p):
    return tuple(round(v*(W if i%2==0 else H)/100) for i,v in enumerate(p))
def layer(name):
    im=Image.open(D/name).convert('RGBA')
    x=(im.width-W)//2; y=im.height//2-639
    return im.crop((x,y,x+W,y+H))
out=layer('room.webp')
def overlay(im, box):
    x,y,w,h=box
    out.alpha_composite(im.convert('RGBA').resize((w,h),Image.Resampling.LANCZOS),(x,y))
def asset(name,p):
    overlay(Image.open(D/name),rect(nums(p)))
def svg(s,w,h):
    s=s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ',1)
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=w,output_height=h))).convert('RGBA')
# 화면의 수학 그래프는 웹과 같은 내용·색
html=(D/'index.html').read_text()
graph=re.search(r'<div class="at(?: hand)?" id="chalk">\s*(<svg.*?</svg>)',html,re.S).group(1)
graph=graph.replace('<svg ','<svg fill="none" stroke="#22262b" stroke-width="1.5" ',1)
asset('board.webp','ebd')   # 전자칠판 사진 먼저, 그 위에 그래프
x,y,w,h=rect(nums('board'));gw,gh=round(w*.33),round(h*.70)
overlay(svg(graph,gw,gh),(x+round(w*.08),y+round(h*.12),gw,gh))
# content.js에 있는 종이 위치, 색, 미니 그림을 그대로 사용
data=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs');eval(fs.readFileSync(process.argv[1],'utf8')+';console.log(JSON.stringify(DOCS))')",str(D/'content.js')]))
x,y,w,h=rect(nums('left'))
for d in data.values():
    l,t,a,b=d['at']; pw,ph=round(w*a/100),round(h*b/100)
    px,py=x+round(w*l/100),y+round(h*t/100)
    paper=Image.new('RGBA',(pw,ph),d['c']); draw=ImageDraw.Draw(paper)
    draw.rectangle((1,1,pw-2,ph-2),outline='#1f1b17',width=max(2,int(W*.0018)))
    pad=max(8,int(W*.004)); mw,mh=pw-2*pad,ph-2*pad
    if d['mini'].startswith('<img'):   # 팜플렛 축소본: 여백 없이 테두리 안쪽을 채움
        b=max(2,int(W*.0018)); paper.paste(Image.open(D/re.search(r'src="([^"]+)"',d['mini']).group(1)).convert('RGBA').resize((pw-2*b,ph-2*b),Image.Resampling.LANCZOS),(b,b))
    else: paper.alpha_composite(svg(d['mini'],mw,mh),(pad,pad))
    paper=paper.rotate(-d['r'],Image.Resampling.BICUBIC,expand=True)
    out.alpha_composite(paper,(px-(paper.width-pw)//2,py-(paper.height-ph)//2))
    ImageDraw.Draw(out).ellipse((px+pw/2-5,py-5,px+pw/2+5,py+5),fill=d['p'],outline='#1f1b17',width=2)
# 실제 시계는 브라우저에서도 현재 시간으로 바뀌므로 여기에서는 합성 시점의 바늘
x,y,w,h=rect(nums('clock'));cx,cy=x+w/2,y+h/2
clock=ImageDraw.Draw(out);now=datetime.datetime.now()
for a,frac,thick in ((now.hour%12+now.minute/60,.23,5),(now.minute/5,.33,3)):
    t=a*math.pi/6
    clock.line((cx,cy,cx+w*frac*math.sin(t),cy-h*frac*math.cos(t)),fill='#1f1b17',width=thick)
# 강사 → 책상·학생 → 프로젝터 순서가 HTML의 레이어 순서와 동일
asset('teacher.webp','teacher')
out.alpha_composite(layer('front.webp'))
# 2026-12-28 스폰지밥은 따로 떼어져 있으니 엎드린 모습(첫 칸)을 제자리에 얹는다
from sponge_up import BOX, N
_s=Image.open(D/'front-sponge.webp').convert('RGBA'); out.alpha_composite(_s.crop((0,0,_s.width//N,_s.height)),(BOX[0]-484,BOX[1]-361))
asset('projector.webp','projector')
out.convert('RGB').save(Path(__file__).resolve().parent/'frontshot.png')
