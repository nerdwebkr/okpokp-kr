// Run: node tests/sponge-questions.test.cjs
// 유형마다 여러 번 만들어 보며 (1) 정답을 문제 파일과 다른 방법(직접 세기, 수치 미분·적분, 대입)으로 검산하고 (2) 보기 4개의 값이 모두 다른지 본다.
const assert=require("node:assert/strict");global.window={};require("../dist/sponge-questions.js");
const {types,REST,build,next,plain}=window.spongeMath,TIMES=400;
// 보기의 식을 숫자로: 2x^{2}, 3@r{2}, @f{1}{2}, e^{2x}, 2 cos 3x …
function num(src,env={}){
  let i=0;const s=src.replace(/−/g,"-").replace(/\s+/g," ");
  const sp=()=>{while(s[i]===" ")i++;},group=()=>{let d=0,j=i;do{if(s[j]==="{")d++;if(s[j]==="}")d--;j++;}while(d);const x=s.slice(i+1,j-1);i=j;return num(x,env);};
  const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,ln:Math.log};
  function atom(){
    sp();let v;const f=/^(sin|cos|tan|ln)/.exec(s.slice(i)),d=/^\d+(\.\d+)?/.exec(s.slice(i));
    if(f){i+=f[0].length;return FN[f[0]](term(true));}
    if(d){i+=d[0].length;v=+d[0];}
    else if(s.startsWith("@f",i)){i+=2;const a=group();v=a/group();}
    else if(s.startsWith("@r",i)){i+=2;v=Math.sqrt(group());}
    else if(s[i]==="("){i++;v=sum();sp();assert.equal(s[i++],")",src);}
    else if(s[i]==="π"){i++;v=Math.PI;}else if(s[i]==="e"){i++;v=Math.E;}
    else if(s[i]==="∞"){i++;v=Infinity;}
    else if(/[a-zA-Z]/.test(s[i]||"")&&s[i] in env){v=env[s[i++]];}
    else throw Error("못 읽음: "+src+" @"+i);
    if(s[i]==="^"){i++;v=v**group();}return v;
  }
  function term(fn){let v=atom();for(;;){const k=i;sp();if(i<s.length&&/[\da-zA-Z@(π]/.test(s[i])&&!(fn&&/^(sin|cos|tan)/.test(s.slice(i)))){v*=atom();}else{i=k;return v;}}}
  function sum(){sp();let g=1;if(s[i]==="-"||s[i]==="+"){g=s[i]==="-"?-1:1;i++;}let v=g*term();for(;;){sp();if(s[i]==="+"||s[i]==="-"){const m=s[i++]==="-"?-1:1;v+=m*term();}else return v;}}
  const v=sum();sp();assert.equal(i,s.length,"남은 글자: "+src);return v;
}
const diff=(f,x,h=1e-4)=>(f(x-2*h)-8*f(x-h)+8*f(x+h)-f(x+2*h))/(12*h),diff2=(f,x,h=1e-3)=>(f(x+h)-2*f(x)+f(x-h))/h/h;
const integ=(f,a,b,n=4000)=>{const h=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=f(a+i*h)*(i%2?4:2);return s*h/3;};
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i),add=a=>a.reduce((x,y)=>x+y,0),limit=(f,x)=>(f(x+1e-5)+f(x-1e-5))/2;
const tuples=(n,r)=>r?tuples(n,r-1).flatMap(t=>range(0,n-1).map(k=>[...t,k])):[[]],distinct=t=>new Set(t).size===t.length;
const perms=(n,r)=>tuples(n,r).filter(distinct).length,combs=(n,r)=>{let c=0;for(let m=0;m<1<<n;m++)if(range(0,n-1).filter(i=>m>>i&1).length===r)c++;return c;};
const coef=(polys,k)=>polys.reduce((a,b)=>{const o=Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>o[i+j]+=x*y));return o;})[k];   // 낮은 차수부터
const rt=(a,b,c)=>[(-b+Math.sqrt(b*b-4*a*c))/2/a,(-b-Math.sqrt(b*b-4*a*c))/2/a],D=Math.PI/180,minOf=(f,a,b,n=600)=>{let m=0;for(let i=0;i<=n;i++)if(f(a+(b-a)*i/n)<f(a+(b-a)*m/n))m=i;let l=a+(b-a)*(m-1)/n,h=a+(b-a)*(m+1)/n;for(let i=0;i<90;i++){const p=l+(h-l)/3,q=h-(h-l)/3;f(p)<f(q)?h=q:l=p;}return f((l+h)/2);};
const cmulR=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],hyp=Math.hypot,pts=(...a)=>"("+a.map(v=>v<0?"−"+-v:v).join(", ")+")";
const ineq=f=>({ineq:f}),expr=f=>({expr:f}),text=t=>({text:t}),approx=(v,tol)=>({approx:v,tol});
const near=(a,b,tol=1e-6)=>a===b||Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tol*Math.max(1,Math.abs(a),Math.abs(b));
// 검산식. 숫자, 식(expr: x를 넣어 비교), 부등식(ineq: 여러 x에서 참·거짓 비교), 글자(text)
const K={
  sq:a=>expr(x=>(x+a)**2),cube2:a=>coef([[a,1],[a,1],[a,1]],2),mul:(a,b,c)=>coef([[a,1],[c,b,1]],1),rem:(k,a,b)=>k*k*k+a*k+b,fac:(a,b)=>expr(x=>x*x+(a+b)*x+a*b),facK:(k,a)=>-(k*k+a*k),
  sumsq:(s,p)=>s*s-2*p,sumcube:(s,p)=>s*(s*s-3*p),cubefac:m=>expr(x=>x**3+m**3),ident:(m,n)=>m+n,
  cmul:(a,b,c,d)=>expr(x=>{const z=cmulR([a,b],[c,d]);return z[0]+z[1]*x;}),conj:(a,b)=>cmulR([a,b],[a,-b])[0],ipow:n=>{let z=[1,0];for(let i=0;i<n;i++)z=cmulR(z,[0,1]);return expr(x=>z[0]+z[1]*x);},omega:c=>{const w=[-.5,Math.sqrt(3)/2];return cmulR(w,w)[0]+w[0]+c;},
  disc:a=>(a/2)**2,vsum:(a,s)=>s,vsq:(s,p)=>s*s-2*p,vinv:(s,p)=>s/p,qmin:(h,b)=>minOf(x=>x*x-2*h*x+b,-10,10),qineq:(a,b)=>ineq(x=>(x-a)*(x-b)<0),absn:(a,b)=>range(-30,30).filter(x=>Math.abs(x-a)<b).length,sys:(x,y)=>x*y,
  perm:perms,comb:combs,line:n=>perms(n,n),rep2:(n,k)=>k?perms(n,2):combs(n,2),ndiv:v=>range(1,v).filter(d=>v%d===0).length,mat:(a,b,f,h)=>a*f+b*h,matadd:(a,b,c,d,k)=>k*a+k*b+k*c+k*d,
  dist:hyp,distr:hyp,div:(a,b,m,n)=>(m*b+n*a)/(m+n),pld:(p,q,c)=>minOf(t=>{const x=t,y=(c-p*t)/q;return hyp(x,y);},-30,30),perp:m=>-1/m,circR:(a,b,c)=>Math.sqrt(a*a+b*b-c),circC:(a,b)=>text(pts(-a,-b)),
  trans:(a,b,m,n)=>text(pts(a+m,b+n)),sym:(a,b,k)=>text([pts(a,-b),pts(-a,b),pts(-a,-b),pts(b,a)][k]),subset:(n,k)=>(1<<n)-k,nU:(a,b,z)=>new Set([...range(1,a),...range(a-z+1,a-z+b)]).size,
  demo:k=>text(k?"A^{C}∪B^{C}":"A^{C}∩B^{C}"),contra:a=>text(`x^{2}≠${a*a}이면 x≠${a}이다.`),amgm:k=>approx(minOf(x=>x+k*k/x,.01,40),1e-4),comp:(a,b,c,k)=>a*(k*k+c)+b,inv:(a,b,k)=>(k-b)/a,
  asym:(p,q)=>text(pts(p,q)),dom:a=>text(`{x|x≥${a<0?"−"+-a:a}}`),nfun:(m,n)=>tuples(n,m).length,
  ratexp:(b,p,q)=>b**(p/q),negexp:(b,n,k)=>k?(1/b)**-n:b**-n,expmul:(a,b,c)=>expr(x=>x**a*x**b/x**c,"a"),log:(b,v)=>Math.log(v)/Math.log(b),logsum:(b,x,y,op)=>Math.log(op?x*y:x/y)/Math.log(b),logchain:(a,m,v)=>Math.log(m)/Math.log(a)*Math.log(v)/Math.log(m),logfrac:(x,y)=>Math.log(y)/Math.log(x),
  expeq:(b,a,v)=>Math.log(v)/Math.log(b)-a,logeq:(b,a,n)=>b**n-a,expineq:(b,n,k)=>ineq(x=>k?(1/b)**x>(1/b)**n*(1+1e-12):b**x>b**n*(1+1e-12)),rad:d=>d*D,trig:(f,d)=>Math[f](d*D),tri:(a,c,k)=>{const t=Math.asin(a/c);return k?Math.tan(t):Math.cos(t);},
  period:(f,a)=>range(1,48).map(i=>i*Math.PI/(12*a)).find(T=>range(0,20).every(j=>near(Math[f](a*(j*.137+.05)),Math[f](a*(j*.137+.05+T)),1e-7))),tmax:(a,b,k)=>approx((k?1:-1)*minOf(x=>(k?1:-1)*(a*Math.sin(x)+b),0,7),1e-6),arc:(r,n,m,k)=>k?r*r*n*Math.PI/m/2:r*n*Math.PI/m,
  area:(a,b,d)=>a*b*Math.sin(d*D)/2,sinrule:(a,d)=>a/Math.sin(d*D)/2,arith:(a,d,k)=>{while(--k)a+=d;return a;},asum:(a,d,n)=>add(range(0,n-1).map(i=>a+i*d)),geo:(a,r,k)=>{while(--k)a*=r;return a;},gsum:(a,r,n)=>add(range(0,n-1).map(i=>a*r**i)),mean:(a,b,k)=>k?Math.sqrt(a*b):(a+b)/2,
  sigma:(n,a,b)=>add(range(1,n).map(k=>a*k+b)),sigsq:n=>add(range(1,n).map(k=>k*k)),recur:(a,p,q)=>p*(p*a+q)+q,limfac:(a,b)=>approx(limit(x=>(x*x-(a+b)*x+a*b)/(x-a),a),1e-5),liminf:(a,b)=>a/b,cont:a=>approx(limit(x=>(x*x-a*a)/(x-a),a),1e-5),
  deriv:(a,b,k)=>diff(x=>x**3+a*x*x+b*x,k),avg:(a,p,q)=>((q*q+a*q)-(p*p+a*p))/(q-p),slope:(a,c,k)=>diff(x=>x*x+a*x+c,k),prod:(a,b,k)=>diff(x=>(x+a)*(x*x+b),k),vel:(a,k)=>diff(t=>t**3+a*t*t,k),
  anti:(a,b)=>expr(x=>integ(t=>3*a*t*t+2*b*t,0,x,200),"C"),defi:(b,k)=>integ(x=>3*x*x+2*b*x,0,k),symi:(a,b,c,k)=>integ(x=>a*x**3+3*b*x*x+c*x,-k,k),repp:(n,r)=>tuples(n,r).length,
  same:cs=>{const l=cs.flatMap((c,i)=>Array(c).fill(i)),go=l=>l.length?[...new Set(l)].reduce((s,x)=>{const m=l.slice();m.splice(m.indexOf(x),1);return s+go(m);},0):1;return go(l);},binom:(n,a,r)=>coef(Array(n).fill([a,1]),r),
  dice:k=>tuples(6,2).filter(([a,b])=>a+b+2===k).length/36,indep:(a,b,c)=>c/a/b,cond:(a,z)=>z/a,pU:(a,b,z)=>a+b-z,coin:n=>tuples(2,n).filter(t=>t.includes(1)).length/2**n,ball:(r,w)=>{const l=tuples(r+w,2).filter(distinct);return l.filter(t=>t.every(i=>i<r)).length/l.length;},ex:(a,b)=>a+2*b,elin:(m,a,b)=>a*m+b,
  seqlim:(a,b)=>a/b,sqrtlim:a=>{const n=1e6;return approx(a*n/(Math.sqrt(n*n+a*n)+n),1e-4);},series:(a,r,k)=>add(range(k?1:0,80).map(n=>a*r**-n)),elim:a=>approx((1+a*1e-7)**1e7,1e-4),sinlim:(a,b)=>approx(limit(x=>Math.sin(a*x)/(b*x),0),1e-5),explim:(a,b,k)=>approx(limit(x=>(k?Math.log1p(a*x):Math.expm1(a*x))/(b*x),0),1e-4),
  dexp:a=>expr(x=>diff(t=>Math.exp(a*t),x)),xlnx:k=>diff(x=>x*Math.log(x),Math.exp(k)),dtrig:(a,k)=>expr(x=>diff(t=>k?Math.cos(a*t):Math.sin(a*t),x)),dtan:(a,k)=>diff(x=>a*Math.tan(x),Math.PI/[6,4,3][k]),dquot:(a,b,k)=>diff(x=>(x+a)/(x+b),k),chain:(a,b,n,k)=>diff(x=>(a*x+b)**n,k),
  param:(a,b,k)=>diff(t=>t**3+b*t,k)/diff(t=>t*t+a*t,k),impl:(x,y)=>diff(t=>Math.sign(y)*Math.sqrt(x*x+y*y-t*t),x),invd:(a,k,v)=>{const g=y=>{let l=-10,h=10;for(let i=0;i<80;i++){const m=(l+h)/2;m**3+a*m<y?l=m:h=m;}return l;};return approx(diff(g,v,1e-3),1e-5);},d2:(a,b)=>approx(diff2(x=>Math.exp(a*x)+b*x*x,0),1e-4),
  sin2:(a,c,k)=>{const t=2*Math.asin(a/c);return k?Math.cos(t):Math.sin(t);},addf:(a,b,k)=>k?Math.cos((a+b)*D):Math.sin((a+b)*D),rmax:(a,b)=>approx(-minOf(x=>-a*Math.sin(x)-b*Math.cos(x),0,7),1e-6),sec:a=>1/Math.cos(Math.atan(a))**2,
  intinv:(a,k)=>integ(t=>a,0,k),intexp:(a,b)=>integ(x=>b*Math.exp(x),0,Math.log(a)),intsin:(a,b)=>integ(x=>b*Math.sin(a*x),0,Math.PI/a),parts:a=>integ(x=>a*x*Math.exp(x),0,1),subst:(n,m)=>integ(x=>2*m*x*(x*x+1)**n,0,1),riem:(a,p)=>approx(integ(x=>a*x**p,0,1),1e-6),
  parab:(p,k)=>text(k?pts(p,0):"y="+(-p<0?"−"+p:-p)),ellF:(a,b)=>2*Math.sqrt(a*a-b*b),ellS:(a,b)=>{const c=Math.sqrt(a*a-b*b),x=a*Math.cos(.7),y=b*Math.sin(.7);return hyp(x-c,y)+hyp(x+c,y);},hypA:(a,b)=>approx(b*Math.sqrt(1e10/a/a-1)/1e5,1e-6),hypF:(a,b)=>2*Math.sqrt(a*a+b*b),
  ptan:(p,m)=>{let l=0,h=100;for(let i=0;i<80;i++){const k=(l+h)/2;(2*m*k-4*p)**2-4*m*m*k*k>0?l=k:h=k;}return l;},vadd:(a,b,c,d,k)=>text(pts(k*a-c,k*b-d)),vdot:(a,b,c,d)=>a*c+b*d,vmag:hyp,vperp:(a,b,d)=>-b*d/a,vang:(a,b,k)=>a*b*Math.cos((k?120:60)*D),vlen2:(a,b,d)=>{const t=Math.acos(d/a/b);return (a+b*Math.cos(t))**2+(b*Math.sin(t))**2;},
  d3:hyp,sphere:(a,b,c,k)=>Math.sqrt(a*a+b*b+c*c-k),proj:(s,d)=>s*Math.cos(d*D),symm3:(a,b,c,k)=>text([pts(a,b,-c),pts(-a,b,c),pts(a,-b,-c),pts(-a,-b,-c)][k]),nH:(n,r)=>tuples(r+1,n).filter(t=>add(t)===r).length,
  bino:(n,p,k)=>{const pr=[];let c=1;for(let i=0;i<=n;i++){pr.push(c*p**i*(1-p)**(n-i));c=c*(n-i)/(i+1);}const e=add(pr.map((q,i)=>q*i));return k?add(pr.map((q,i)=>q*(i-e)**2)):e;},ex2:(m,v)=>add([-1,1].map(s=>(m+s*Math.sqrt(v))**2/2)),vlin:(v,a,b)=>{const y=[-1,1].map(s=>a*s*Math.sqrt(v)+b),m=add(y)/2;return add(y.map(t=>(t-m)**2))/2;},norm:(m,s,x)=>(x-m)/s,xbar:(s,n)=>Math.sqrt(s*s/n),
  extr:(a,b,k)=>{const f=x=>x**3-3*a*a*x+b,x=range(-500,500).map(i=>i/100).find(x=>k?f(x)<f(x-.01)&&f(x)<f(x+.01):f(x)>f(x-.01)&&f(x)>f(x+.01));return f(x);},roots:k=>{const f=x=>x**3-3*x-k,z=new Set(range(-3,3).filter(x=>f(x)===0));let n=z.size;for(let i=0;i<600;i++){const x=-3+i/100,a=f(x+.0001),b=f(x+.0099);if(a*b<0)n++;}return n;},ytan:(c,k)=>k*k+c-diff(x=>x*x+c,k)*k,
  area2:a=>-integ(x=>x*x-a*x,0,a),dint:(a,k)=>approx(diff(x=>integ(t=>t*t+a*t,1,x,400),k,1e-2),1e-5),absi:a=>integ(x=>Math.abs(x-a),0,2*a),tele:n=>add(range(1,n).map(k=>1/k/(k+1))),sn:(c,k)=>k*k+c*k-(k-1)**2-c*(k-1),cosr:(b,c,k)=>{const t=(k?120:60)*D;return (b-c*Math.cos(t))**2+(c*Math.sin(t))**2;},
  sc:(s,a)=>{let l=Math.PI/4,h=Math.PI*5/4;for(let i=0;i<80;i++){const m=(l+h)/2;Math.sin(m)+Math.cos(m)>s/a?l=m:h=m;}return Math.sin(l)*Math.cos(l);},abc:(x,y,p,q)=>({log:[x,y,x**p*y**q]}),
};
// 조사: 숫자 뒤의 을/를, 이/가, 로/으로가 읽는 소리와 맞는지
const badJosa=s=>/[2459]\)*을 |[013678]\)*를 |[2459]\)*이 |[013678]\)*가 |[36]\)*로 |[124578]\)*으로 /.test(s);
let total=0;const seen=new Set();
for(const t of types){
  assert(K[t.id],"검산식 없음: "+t.id);const variety=new Set();
  for(let n=0;n<TIMES;n++){
    const q=build(t),right=q.a[q.correct],info=t.id+" | "+plain(q.q)+" | "+q.a.map(plain).join(" ; ")+" | "+plain(right);
    assert.equal(q.a.length,4,"보기 4개 아님 "+info);assert.equal(new Set(q.a).size,4,info);assert(!badJosa(q.q.replace(/@f\{([^{}]*)\}\{[^{}]*\}/g,"$1").replace(/\^\{[^{}]*\}\)*을/g,"").replace(/@.\{/g,"")),"조사 "+info);assert(!/NaN|undefined|null|\+−|−−|\b1x|\b1e/.test(plain(q.q+q.a.join())),"표기 "+info);
    const c=K[t.id](...q.p);variety.add(q.q);
    if(c?.text!==undefined)assert.equal(right,c.text,info);
    else if(c?.ineq){
      const test=(s,x)=>s.split(" 또는 ").some(part=>{const m=/^(?:(.+)<)?x([<>])?(.*)$/.exec(part);return m[1]?num(m[1])<x&&x<num(m[3]):m[2]==="<"?x<num(m[3]):x>num(m[3]);});
      const same=s=>range(-60,60).every(i=>test(s,i/4)===c.ineq(i/4));q.a.forEach((s,i)=>assert.equal(same(s),i===q.correct,info));
    }else if(c?.expr||c?.log){
      const vals=q.a.map(s=>[.7,1.3,2.1].map(x=>c.log?num(s,{a:Math.log10(c.log[0]),b:Math.log10(c.log[1])}):num(s,{x,a:x,i:x,C:0}))),want=[.7,1.3,2.1].map(x=>c.log?Math.log10(c.log[2]):c.expr(x));
      vals.forEach((v,i)=>assert.equal(v.every((y,k)=>near(y,want[k],1e-6)),i===q.correct,info));
    }else{
      const want=typeof c==="number"?c:c.approx,tol=typeof c==="number"?1e-6:c.tol,v=q.a.map(s=>/실수/.test(s)?NaN:num(s));assert(Number.isFinite(want),info);
      assert(near(v[q.correct],want,tol),"정답 틀림 "+info+" | 검산 "+want);v.forEach((x,i)=>{if(i!==q.correct)assert(!near(x,v[q.correct],1e-9),"보기 겹침 "+info);});
      for(let i=0;i<4;i++)for(let j=0;j<i;j++)assert(!near(v[i],v[j],1e-9),"오답끼리 겹침 "+info);
    }
    total++;
  }
  variety.forEach(v=>seen.add(t.stage+v));
}
assert.equal(new Set(types.map(t=>t.id)).size,types.length);
for(const s of [0,1,2]){const n=types.filter(t=>t.stage===s&&!REST.has(t.id)).length,ids=range(1,n).map(()=>next(s));assert.equal(new Set(ids.map(q=>q.id)).size,n);assert(ids.every(q=>q.stage===s));console.log("PASS — 바다",s+1,"유형",n,"단원",new Set(types.filter(t=>t.stage===s).map(t=>t.topic)).size,"확인한 서로 다른 문제",[...seen].filter(v=>v[0]==s).length);}
console.log("PASS — 정답 검산",total,"번, 유형",types.length);
