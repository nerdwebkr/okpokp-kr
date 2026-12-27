# 선생님 사진(teacher.webp), 빔프로젝터(projector.webp), 문서 테두리(frame.png) 만들기
from brush import *
from PIL import Image
# 2026-12-20 사용자 "그리지 말고 사진을 잘라서 넣어줘" → 위 그림 대신 cut.py로 오린 사진을 씀
friend=Image.open('friend.png'); friend.save('../dist/teacher.webp',lossless=True,quality=100,method=6)

# ---- 빔프로젝터 (따로 누를 수 있게 한 장)
p=Brush(320,290,2,3); p.c.translate(0,60); S=p.stroke; p.poly([(112,-50),(212,-50),(200,-36),(124,-36)],6,PAPER,0,5)
S([(150,-36),(152,40),(150,86)],8); S([(172,-36),(170,40),(172,86)],8); S([(188,-36),(200,40),(192,88)],4); p.poly([(120,84),(204,84),(204,94),(120,94)],5,PAPER,0,5)
p.poly([(44,96),(276,94),(296,122),(24,124)],8,PAPER,0,8); p.poly([(24,124),(296,122),(292,196),(30,198)],10,PAPER,0,10); p.poly([(40,136),(280,135),(277,184),(44,186)],6,INK,0,4)
for k in range(7): p.stroke([(62+k*11,146),(61+k*11,176)],4.5,PAPER)
for k in range(3): p.poly([(170+k*24,158),(186+k*24,158),(186+k*24,172),(170+k*24,172)],3,PAPER,0,0)
p.loop(258,150,5,5,0,GOLD); p.poly([(112,198),(208,198),(202,218),(118,218)],6,INK,0,3)
p.save('proj.png').save('../dist/projector.webp',quality=90,method=6)
# ---- 종이·창 테두리 (늘려 쓰는 붓 테두리)
q=Brush(300,300,2,8); q.poly([(14,14),(286,14),(286,286),(14,286)],7,None,0,12); q.save('../dist/frame.png')
