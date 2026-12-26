// 지구본: 강의실 그림을 공에 감아 돌리다가, 누르면 평면으로 펼치면서 강의실로 들어감
{
const $ = id => document.getElementById(id);
const box = $("globe"), cv = $("ball"), hit = $("enter"), floor = $("floor");
const gl = cv.getContext("webgl", { alpha: true, antialias: true, powerPreference: "high-performance" });                 // 그래픽카드로 공을 그리는 도구
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;                  // 움직임 줄이기 설정
const TAU = Math.PI * 2;                                                             // 한 바퀴
let raf = 0, last = 0, yaw = 0, pitch = 0, push = [0, 0], rest = 0, open = 0, from = [0, 0], ready = false, R = 200, cx = 0, cy = 0, drag = null, moved = false, hold = [0, 0], U = {}, count = 0, works = false;
let beat = 0, near = 0, over = false;                                                  // beat = 둥둥 뜨는 시간, near = 마우스를 올린 정도(0~1)

if (gl) {
  const fine = !!gl.getExtension("OES_standard_derivatives");                       // 이음매를 매끈하게 하는 기능이 있는지
  // k = 휘어진 정도 (1이면 공, 0이면 평면). 같은 그림판이 공에서 종이로 펴짐
  const vs = `attribute vec2 p; uniform float k,size,flat_; uniform vec2 mid,view; varying vec2 at;
    void main(){ float t=p.x, e=p.y;
      at=vec2(t, e);                                                                 // 공 위의 위치 (가로, 세로 각도)
      vec3 a=vec3(sin(k*t)/k*cos(k*e), sin(k*e)/k, (cos(k*t)*cos(k*e)-1.)/k);
      float tt=clamp(t,-1.25,1.25), ee=clamp(e,-1.1,1.1);
      vec2 s=mix(a.xy, vec2(tan(tt), tan(ee)/cos(tt)), flat_);                       // 마지막엔 강의실 화면과 똑같은 모양으로
      s=s*size+mid;
      gl_Position=vec4(s.x/view.x*2.-1., 1.-(view.y-s.y)/view.y*2., -a.z*.2, 1.); }`;
  // 2026-12-20 사용자 "차라리 볼록으로 하자, 오목은 공 느낌이 안 남"
  // 1) wrap: 네 벽을 모서리 없이 쭉 이어서 라벨처럼 공 겉면에 두름 (벽 높이를 어디서나 똑같이 맞춤 → 움푹한 곳이 없음)
  // 2) bulge: 보는 쪽 한가운데를 조금 더 크게 해서 앞으로 튀어나와 보이게 함
  // 펼치면서(plain 0→1) 둘 다 원래 강의실 모양으로 되돌림
  const fs = `${fine ? "#extension GL_OES_standard_derivatives : enable\n" : ""}precision highp float; uniform sampler2D img, caps; uniform float plain, glow, sweep; uniform mat3 rot; varying vec2 at;
    const float PI=3.14159265, HW=2.7, A0=.60, HIGH=4.2, MID=.7, ROUND=.05, SHADE=.31, POWER=.87, SHINE=.18;                 // SHADE = 가장자리 어둡기, POWER = 명암 세기(0이면 없음), SHINE = 반짝임                      // A0 = 앞벽이 차지하는 각도(좌우 약 34도씩), HIGH가 작을수록 벽이 높음, MID가 작을수록 더 볼록
    vec2 bulge(vec2 p){ float c=clamp(p.x,-PI/2.,PI/2.); vec3 d=vec3(sin(c)*cos(p.y),sin(p.y),cos(c)*cos(p.y));
      float l=max(length(d.xy),1e-4), g=atan(l,d.z)*(MID+(1.-MID)*l*l); vec3 e=vec3(d.xy/l*sin(g),cos(g));
      return vec2(atan(e.x,e.z)+p.x-c, asin(clamp(e.y,-1.,1.))); }
    vec2 wall(float x){ float a=abs(x); a=a>PI?2.*PI-a:a; float s=(PI/2.-a)/(PI/2.-A0); vec2 r;                     // 공의 x각도에 올 벽 위의 점
      if(a<A0) r=vec2(HW*a/A0,8.55); else if(a>PI-A0) r=vec2(HW*(PI-a)/A0,-7.25);         // 앞벽, 뒷벽
      else r=vec2(HW,(s>0.?8.55:7.25)*s*(.6+.4*s*s));                                     // 옆벽 (가운데 학생들이 홀쭉해지지 않게)
      return vec2(sin(x)<0.?-r.x:r.x, r.y); }
    vec2 wrap(vec2 p){ vec2 r=vec2(0.); for(int i=-4;i<=4;i++) r+=wall(p.x+float(i)*ROUND)*(5.-abs(float(i)))/25.; // 주변을 섞어서 모서리를 둥글게
      return vec2(atan(r.x,r.y), atan(tan(clamp(p.y,-1.565,1.565))*HIGH/length(r))); }
    void main(){ vec2 p=mix(bulge(at),at,plain);
      vec3 d=rot*vec3(sin(p.x)*cos(p.y),sin(p.y),cos(p.x)*cos(p.y));                  // 공이 굴러간 만큼 돌려서, 이 점이 강의실 어디인지 찾음
      p=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.))); vec2 q=mix(wrap(p),p,plain);
      float u=q.x/(2.*PI)+.5;${fine ? " if(fwidth(u)>.5) u=fract(u+.5)-.5;" : ""}                                   // 그림이 이어지는 자리에 줄이 안 보이게
      vec3 c=texture2D(img,vec2(u,.5-q.y/(PI*2./3.)),0.).rgb;
      float top=1.5708-abs(p.y); vec2 f=vec2(sin(q.x),cos(q.x))*1.5/max(tan(min(abs(q.y),1.5707)),.4);   // 꼭대기와 바닥: 위에서 본 천장·바닥 그림
      f=mix(vec2(sin(p.x)*1.11,cos(p.x)*2.4)*tan(min(top,1.2)),f,smoothstep(.45,.85,top))/5.4;            // 한가운데 물건은 안 찌그러지게
      vec2 g=clamp(vec2(f.x+.5,.5-f.y),.002,.998); vec3 k=texture2D(caps,vec2((g.x+(q.y<0.?1.:0.))*.5,g.y),0.).rgb;
      c=mix(c,k,smoothstep(.70,.80,abs(q.y))*(1.-smoothstep(0.,.35,plain)));
      // 2026-12-21 사용자 "다른 행성에 비해서 조금 이질적" → 왼쪽 태양을 유일한 주광원으로 맞추고, 광택은 낮춰 행성처럼 보이게.
      // 펼쳐지면 on이 0으로 가므로 원래 강의실의 색과 밝기가 그대로 돌아온다.
      float cx=clamp(at.x,-PI/2.,PI/2.), on=1.-smoothstep(0.,.5,plain); vec3 n=vec3(sin(cx)*cos(at.y),sin(at.y),cos(cx)*cos(at.y));
      vec3 sun=normalize(vec3(-.86,.13,.49));
      float lit=dot(n,sun), edge=1.-n.z;
      vec3 tone=mix(vec3(.19,.20,.24),vec3(1.04,.97,.86),smoothstep(-.28,.70,lit));
      tone*=1.-SHADE*edge*edge; // 오른쪽 어두운 부분과 가장자리의 그늘을 부드럽게 강화
      tone+=vec3(.105,.06,.02)*pow(edge,3.)*smoothstep(.22,.85,lit); // 태양 방향의 아주 약한 따뜻한 테두리 빛
      c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),on*.10); // 행성 화면에서만 채도를 약간 정돈
      float spec=max(dot(n,normalize(vec3(-.56,.15,.82))),0.);
      c=c*mix(vec3(1.),tone,on*POWER)+vec3(1.,.94,.80)*on*SHINE*(.24*pow(spec,45.)+.10*pow(spec,8.));
      // 2026-12-22 사용자 "구가 반짝이면서 둥둥뜨는" → 가장자리가 은은하게 밝아졌다 어두워지고, 가끔 빛 한 줄기가 스쳐 감 (펼치면 on=0이라 사라짐)
      float band=(dot(n.xy,vec2(.86,-.51))-sweep)/.13;
      c+=on*(vec3(1.,.96,.88)*glow*.30*pow(edge,2.2)+vec3(1.,.97,.90)*.20*exp(-band*band));
      gl_FragColor=vec4(c,1.); }`;
  const pr = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); }
  gl.linkProgram(pr); gl.useProgram(pr); works = gl.getProgramParameter(pr, gl.LINK_STATUS);
  const NX = 224, NY = 112, P = [], I = [];                                           // 그림판을 잘게 나눈 격자
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) P.push((i / NX - .5) * TAU, (j / NY - .5) * Math.PI);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  for (const u of ["k", "rot", "img", "caps", "size", "flat_", "plain", "mid", "view", "glow", "sweep"]) U[u] = gl.getUniformLocation(pr, u);
  gl.enable(gl.DEPTH_TEST); count = I.length;
  gl.uniform1i(U.img, 0); gl.uniform1i(U.caps, 1);
  const put = (unit, img) => {                                                       // 그림을 그래픽카드에 올림 (unit 0 = 강의실 한 바퀴, 1 = 천장·바닥)
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (unit) return;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic"); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)); // 비스듬한 곳도 덜 뭉개지게
  };
  // 2026-12-26 사용자 "행성이 차례대로 나오는 게 아니라 한번에 나와있는 상태로" → 차례 기다림·커지는 효과 없이 그림이 오면 바로 준비 끝
  // (모래시계가 도는 동안 받아 두므로 우주가 뜰 때 공도 이미 그 자리에 있음)
  const appear = () => { ready = true; box.classList.add("ready"); if (box.classList.contains("show")) draw(); };
  const load = (src, first) => { const im = new Image(); im.fetchPriority = first ? "high" : "auto"; im.src = src; return im.decode().then(() => im); };
  const big = gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192 ? "globe-m.webp?v=20261227-04" : "globe.webp?v=20261227-04"; // 2026-12-21 사용자 "그래픽은 늘 최상으로" → 기기가 허용하면 모바일에도 8K 원본 사용
  // 2026-12-22 사용자 "행성 바로 뜨게 할 방법 없어?" → 작은 그림(globe-s, 73KB)으로 공을 먼저 띄우고, 8K 그림이 오면 그 자리에서 바꿈. 화질은 최종적으로 이전과 같음
  Promise.all([load("globe-s.webp?v=20261227-04", true), load("caps.webp?v=20261221-24", true)]).then(([s, c]) => {
    put(1, c); put(0, s); appear();
    return load(big).then(im => { const small = gl.getParameter(gl.TEXTURE_BINDING_2D); put(0, im); gl.deleteTexture(small); if (!raf && box.classList.contains("show")) draw(); });
  }).catch(e => console.error("공 그림을 못 받음", e));
}

// 2026-12-21 사용자 "이전과 현재의 중간 정도로" → 초기 91.5와 148 사이인 반지름 120으로 조정.
// 2026-12-21 사용자 "태양계 행성들은 사라지고 우리 구만 남았는데?" → 행성은 index.html에서 직접 표시.
// JS는 태양계 전체 크기와 목성 자리에 들어갈 3D 구의 위치만 맞춘다.
const solar = $("solar");
function fitSolar(w,h) {
  const W = 1200, H = 561, jx = 600, jy = 292, jr = 120;
  // PC는 태양계 전체, 세로형 화면은 중심 구체가 작아지지 않게 양옆 일부만 자른다.
  const s = w/h < 1 ? Math.max(Math.min(w/W,h/H),Math.min(w/780,h/H)) : Math.min(w/W,h/H);
  const x = w/h < 1 ? w/2-jx*s : (w-W*s)/2, y = (h-H*s)/2;
  Object.assign(solar.style,{left:x+"px",top:y+"px",width:W*s+"px",height:H*s+"px"});
  cx=x+jx*s; cy=y+jy*s; R=jr*s;
}
// 2026-12-26 사용자 "다른 행성들 클릭하거나 드래그해서 위치 아무곳에나 막 놓을 수 있도록"
// → 태양을 뺀 행성 7개를 마우스·손가락으로 끌어서 아무 데나 놓음. 자리는 태양계 그림 크기에 대한 %로 적어서 창 크기가 바뀌어도 같은 곳에 있음
// 행성 한가운데가 화면 밖으로 나가지는 않게 막음. 새로고침하면 원래 자리로 돌아감
let zTop = 1;                                                                        // 마지막에 잡은 행성이 맨 위로
const planets = [...solar.querySelectorAll(".planet+.planet")];
const planetAt = (x, y) => planets.slice().sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0)).find(p => {   // 그 자리에 있는 행성 (위에 있는 것부터, 사진 네모가 아니라 둥근 모양 안만)
  const r = p.getBoundingClientRect(), dx = (x - r.left) / r.width * 2 - 1, dy = (y - r.top) / r.height * 2 - 1; return dx * dx + dy * dy <= 1;
});
for (const p of planets) p.addEventListener("pointerdown", e => grab(p, e));
function grab(p, e) {                                                                // 행성 잡기 시작
  if (box.classList.contains("open") || spin || !e.isPrimary) return;
  e.preventDefault(); p.setPointerCapture(e.pointerId); p.classList.add("held"); p.style.zIndex = ++zTop;
  const r = solar.getBoundingClientRect(), x0 = parseFloat(p.style.left) / 100 * r.width, y0 = parseFloat(p.style.top) / 100 * r.height;
  const sx = e.clientX, sy = e.clientY, hw = p.offsetWidth / 2, hh = p.offsetHeight / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const move = ev => {
    if (ev.pointerId !== e.pointerId) return;
    const x = clamp(x0 + ev.clientX - sx, -r.left - hw, innerWidth - r.left - hw), y = clamp(y0 + ev.clientY - sy, -r.top - hh, innerHeight - r.top - hh);
    p.style.left = x / r.width * 100 + "%"; p.style.top = y / r.height * 100 + "%";
  };
  const end = ev => { if (ev.pointerId !== e.pointerId) return; p.classList.remove("held"); p.removeEventListener("pointermove", move); p.removeEventListener("pointerup", end); p.removeEventListener("pointercancel", end); };
  p.addEventListener("pointermove", move); p.addEventListener("pointerup", end); p.addEventListener("pointercancel", end);
}
function fit() {                                                                     // 화면 크기에 맞춰 목성 자리에 공 놓기
  const w = innerWidth, h = innerHeight;
  // 2026-12-21 사용자 "그래픽은 늘 최상으로 유지" → 높은 내부 해상도로 렌더링.
  // 기기의 최대 렌더 버퍼 크기와 1200만 픽셀 상한만 적용해 3D 펼침이 끊기지 않게 한다.
  const limit = gl ? gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) : 4096;
  const d = Math.min(3, Math.max(1.5, devicePixelRatio || 1), limit / Math.max(w, h), Math.sqrt(12000000 / (w*h)));
  fitSolar(w,h);
  cv.width = Math.round(w * d); cv.height = Math.round(h * d); if (gl) gl.viewport(0, 0, cv.width, cv.height);
  Object.assign(floor.style, { width: R * 2.1 + "px", height: R * .34 + "px", left: cx - R * 1.05 + "px", top: cy + R * .93 + "px" }); // 바닥에 닿은 그늘
  Object.assign(hit.style, { width: R * 2 + "px", height: R * 2 + "px", left: cx - R + "px", top: cy - R + "px" }); hit.style.setProperty("--r", R + "px");
}
// 2026-12-20 사용자 "평면 화면 기준으로 각도가 틀어지지 않게"
// 공의 자세를 두 숫자로만 기억함: yaw = 좌우로 돈 각도(끝없이), pitch = 위아래로 기운 각도(꼭대기·바닥까지만). 옆으로 비틀리는 각도는 아예 없음
function roll(x, y) { yaw += x; pitch = Math.max(-1.5, Math.min(1.5, pitch + y)); }
const table = (y, p) => { const c = Math.cos(y), s = Math.sin(y), C = Math.cos(p), S = Math.sin(p); return [c, 0, s, S * s, C, -S * c, -C * s, S, C * c]; }; // 그래픽카드에 넘길 표로 바꾸기
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (6 * t - 15) + 10); };  // 부드럽게 시작하고 멈춤
const mix = (a, b, t) => a + (b - a) * t;

// 2026-12-22 사용자 "click ! 빼고 우리 구가 반짝이면서 둥둥뜨는 호버되는 걸로"
// 2026-12-22 사용자 "3초로" → 다시 "2초로 바꿔줘" → 한 번 오르내리는 시간 BEAT 2초
// 휴대폰엔 마우스가 없으므로 늘 떠다니고 반짝임. 마우스를 올리면(near) 더 밝아지고 살짝 커짐
const BOB = .075, BEAT = 2000, GLINT = 5200;                                         // 뜨는 높이(반지름의 몇 배), 한 번 오르내리는 시간, 빛줄기가 지나가는 간격(1000 = 1초)
function float(un) {                                                                 // 지금 뜬 높이, 밝기, 크기를 정함. 펼칠수록(un) 제자리로
  const wave = calm ? 0 : Math.sin(beat / BEAT * TAU), up = R * BOB * wave * (1 - un), big = 1 + .03 * near * (1 - un);
  const glow = Math.min(1, .5 + .28 * wave + .4 * near), sweep = calm ? -9 : (beat % GLINT) / 1500 * 3.2 - 1.6;
  hit.style.transform = `translateY(${-up}px) scale(${big})`; hit.style.setProperty("--glow", glow.toFixed(3));
  return { up, size: R * big, glow, sweep };
}
function draw() {                                                                    // 지금 상태 그리기
  if (!ready) return;
  const un = ease(open / .55), go = ease((open - .45) / .5), end = roomEye(), f = float(un); // un = 펼쳐진 정도, go = 다가간 정도
  gl.uniform1f(U.k, Math.max(.002, 1 - un)); gl.uniformMatrix3fv(U.rot, false, open ? table(from[0] * (1 - un), from[1] * (1 - un)) : table(yaw, pitch));
  gl.uniform1f(U.plain, un); gl.uniform1f(U.flat_, ease((open - .6) / .35)); gl.uniform1f(U.size, f.size * Math.pow(end.F / f.size, go));
  gl.uniform2f(U.mid, mix(cx, end.x, go), innerHeight - mix(cy - f.up, end.y, go)); gl.uniform1f(U.glow, f.glow); gl.uniform1f(U.sweep, f.sweep); gl.uniform2f(U.view, innerWidth, innerHeight);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
}
function step(ms) {                                                                  // 시간 흐르기
  if (spin) {                                                                        // 누른 뒤 한 바퀴 도는 중: 천천히 출발해 빨라졌다가 멈추고, 눈높이로 돌아옴
    spin.t = Math.min(1, spin.t + ms / SPIN); yaw = spin.y0 + spin.d * TAU * ease(spin.t); pitch *= Math.exp(-ms / 300);
    beat += ms; near += ((over ? 1 : 0) - near) * (1 - Math.exp(-ms / 180));
    if (spin.t === 1) { spin = null; unfold(); }
    return true;
  }
  if (open) { open = Math.min(1, open + ms / UNFOLD); if (open === 1) { draw(); stop(); location.hash = "room"; return false; } }   // hash(기록 남김) = 강의실에서 뒤로 가기 하면 우주로
  if (!open) { if (!drag) beat += ms; near += ((over ? 1 : 0) - near) * (1 - Math.exp(-ms / 180)); }  // 손으로 굴리는 동안엔 뜨는 걸 멈춤
  if (!open && !drag) {                                                               // 놓으면 던진 쪽으로 구르다가 옆으로 천천히 계속 돎
    roll(push[0] * ms, push[1] * ms); const slow = calm ? 0 : (push[0] < 0 ? -.0003 : .0003), fade = Math.exp(-ms / 450);
    push = [slow + (push[0] - slow) * fade, push[1] * fade]; rest += ms; if (rest > 700) pitch *= Math.exp(-ms / 700);   // 놓고 0.7초 뒤엔 눈높이로 천천히 돌아옴
  }
  return true;
}
function loop(now) { const ms = Math.min(50, now - (last || now - 16)); last = now; raf = 1; if (step(ms)) { draw(); raf = requestAnimationFrame(loop); } }
function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; }
// 2026-12-26 사용자 "다시 모래시계가 제일 처음에" → 모래시계는 맨 앞에서 끝났으므로 공을 누르면 모래시계 없이 바로 진행
// 2026-12-26 사용자 "구를 누르면 구를 한바퀴 돌리고 화면으로 이어지는 흐름" → 누르면 먼저 한 바퀴(SPIN) 돌고, 다 돌면 펼치기 시작
// 2026-12-26 사용자 "한바퀴 도는 시간을 더 줄이고 강의실까지 2.5초 안으로" → 한 바퀴 0.6초 + 펼침 1.8초 = 2.4초 (전에는 0.9초 + 2.2초)
const SPIN = 600, UNFOLD = 1800;                                                     // 한 바퀴 도는 시간, 펼쳐지는 시간(1000 = 1초)
let spin = null;                                                                     // 도는 중이면 { t: 0~1 진행, y0: 시작 각도, d: 방향 }
function unfold() {                                                                  // 펼치기 시작
  from = [yaw - Math.round(yaw / TAU) * TAU, pitch]; open = .0001; box.classList.add("ready", "open");  // 눈높이로 돌아오면서 앞면이 오게
  if (!raf) raf = requestAnimationFrame(loop);
}
function enter() {
  if (open || spin) return; if (!ready || calm) { location.hash = "room"; return; }   // 움직임 줄이기 설정이면 돌지 않고 바로 강의실
  spin = { t: 0, y0: yaw, d: push[0] < 0 ? -1 : 1 }; push = [0, 0];                   // 원래 돌던 쪽으로 한 바퀴
  if (!raf) raf = requestAnimationFrame(loop);
}
hit.addEventListener("pointerdown", e => {
  const p = planetAt(e.clientX, e.clientY); if (p && !open && !spin) { moved = true; grab(p, e); return; }   // 공 위에 올려 둔 행성을 누르면 공이 아니라 그 행성을 잡음 (moved = 공 클릭으로 치지 않음)
  moved = false; hold = push; push = [0, 0]; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; hit.setPointerCapture(e.pointerId); });
hit.addEventListener("pointermove", e => {                                           // 손으로 어느 쪽으로든 굴리기
  if (!drag || open || spin) return; if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) moved = true; if (!moved) return;
  const a = (e.clientX - drag.x) / R * .85, b = (e.clientY - drag.y) / R * .85, now = performance.now(), dt = Math.max(8, now - drag.t);
  roll(a, b); push = [push[0] * .6 + a / dt * .4, push[1] * .6 + b / dt * .4]; drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
});
for (const t of ["pointerup", "pointercancel"]) hit.addEventListener(t, () => { if (drag && !moved) push = hold; drag = null; rest = 0; });
hit.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") over = true; });  // 손가락은 눌렀을 때만 닿으므로 마우스만
hit.addEventListener("pointerleave", () => { over = false; });
hit.addEventListener("focus", () => { if (hit.matches(":focus-visible")) over = true; }); hit.addEventListener("blur", () => { over = false; }); // 키보드로 골랐을 때도
hit.onclick = () => { if (!moved) enter(); moved = false; };
addEventListener("resize", () => { if (box.classList.contains("show")) { fit(); draw(); } });

window.showGlobe = () => { stop(); box.classList.remove("open"); open = 0; spin = null; beat = near = 0; over = false; yaw = .9; pitch = 0; rest = 0; push = [calm ? 0 : -.0003, 0]; box.classList.add("show"); box.classList.toggle("ready", ready); fit(); draw(); raf = requestAnimationFrame(loop); }; // 지구본 보이기 (바로 한 장 그려서 지난 장면이 비치지 않게)
window.hideGlobe = () => { stop(); box.classList.remove("show"); };                  // 지구본 치우기
window.globeOK = works;                                                              // 3D를 못 쓰는 기기면 바로 강의실로
window.globeTest = { set(o, x, y = 0) { stop(); spin = null; beat = near = 0; yaw = -x; pitch = 0; roll(0, y); open = o; from = [yaw, pitch]; box.classList.toggle("open", o > 0); draw(); }, get pose() { return [yaw, pitch]; } };
}
