// Run: node tests/sponge-game.test.cjs
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
function harness(){
  const elements={},listeners={},storage={};let clock=0,timeout;
  const noop=()=>{},ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]||noop,set:(t,k,v)=>(t[k]=v,true)});
  function elem(id){return {id,tagName:id==="sgCanvas"?"CANVAS":"BUTTON",children:[],hidden:false,clientWidth:960,clientHeight:500,style:{},dataset:{},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,focus:noop,blur:noop,querySelector(){return this.children[0]},replaceChildren(){this.children=[]},append(...b){this.children.push(...b)},classList:{add:noop,remove:noop,toggle:noop}}}
  const get=id=>elements[id]??=elem(id);let seed=1978;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const sandbox={document:{getElementById:get,createElement:()=>elem("button"),addEventListener:noop},window:{},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},Image:class{},requestAnimationFrame:()=>1,cancelAnimationFrame:noop,performance:{now:()=>clock},devicePixelRatio:1,addEventListener:(k,fn)=>{listeners[k]=fn},setTimeout:f=>(timeout=f,1),clearTimeout:noop,Math:math,location:{},console,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(__dirname,"../dist/sponge-species-info.json"),"utf8"))})};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../dist/sponge-species.js"),"utf8"),sandbox);
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../dist/sponge-questions.js"),"utf8"),sandbox);
  let s=fs.readFileSync(path.join(__dirname,"../dist/sponge-game.js"),"utf8");
  s=s.replace("window.spongeRun={open,close};",`window.spongeRun={open,close,start,jump,wantsQuiz,catchNet,netPose,checkCatch,askQuestion,answerQuestion,hitsCoral,createObstacle,tickQuiz,step,tickCapture,difficulty,maybeAdvance,catchFish,finish,openSpecies,stages,species,coralTypes,fishY,netTouches,netPolygon,loseHeart,
    state:()=>({phase,score,bonus,obstacles,swing,ground,playerX,speed,spawn,elapsed,elevation,velocity,currentQuestion,captureFx,stageIndex,stageElapsed,stageStartScore,catches,stageAge,hearts,currentEncounter,damageFlash}),
    setObstacles:o=>obstacles=o,setClock:t=>{stageElapsed=t;speed=Math.min(stages[stageIndex].max,stages[stageIndex].speed+t*stages[stageIndex].accel)},setSwing:n=>{swing=n;caughtThisSwing=false},setSpawn:n=>spawn=n,setScore:n=>{score=n;bonus=n-Math.floor(distance/13)},setStage:n=>{stageIndex=n;stageElapsed=0;speed=stages[n].speed;spawnCount=0;previousKind="";lastFish="";sameKind=0}};`);
  vm.runInNewContext(s,sandbox);
  return {g:sandbox.window.spongeRun,advance:ms=>{clock+=ms;return clock},runTimeout:()=>timeout(),key:(key,code)=>listeners.keydown({key,code,preventDefault:noop,target:{tagName:"CANVAS"}}),get,storage};
}
(async()=>{
{ // 문제가 없는 생물(70%): 닿으면 그냥 지나가고, 그물로 잡으면 생물 점수만 얻고 바로 이어 달린다.
  const h=harness(),g=h.g;g.open();g.start();const s=g.state();g.setSpawn(1e9);
  const f={kind:"fish",name:"clown",x:s.playerX,w:76,h:45,clearance:65,wave:0,bob:0,quiz:false};
  g.setObstacles([f]);g.step(1/120);assert.equal(g.state().phase,"playing");assert.equal(g.state().hearts,5);assert.equal(g.state().bonus,0);
  g.setSwing(.24*.65);const n=g.netPose();g.setObstacles([{...f,x:n.x,clearance:s.ground-n.y-22.5}]);g.step(1/120);assert.equal(g.state().phase,"caught");
  for(let i=0;i<6;i++)g.tickCapture(h.advance(50));
  assert.equal(g.state().phase,"playing");assert.equal(g.state().bonus,50);assert.equal(g.state().catches.clown,1);
  let quiz=0,run=0,longest=0;const all=6000;for(let i=0;i<all;i++){if(g.wantsQuiz()){quiz++;run=0;}else longest=Math.max(longest,++run);} // 아무리 운이 나빠도 네 마리 안에는 나온다
  assert(Math.abs(quiz/all-.3)<.01);assert.equal(longest,3);console.log("PASS — quiz every 2-4 catches,",(quiz/all*100).toFixed(1)+"%, no-quiz fish score only");
}
const h=harness(),g=h.g;g.open();g.start();let st=g.state();
assert.equal(g.species.length,26);assert.equal(g.coralTypes.length,11);assert.equal(g.state().hearts,5);
assert.equal(new Set(g.species.map(s=>s.points)).size,26);assert.equal(Math.min(...g.species.map(s=>s.points)),50);assert.equal(Math.max(...g.species.map(s=>s.points)),300);
h.key("z","KeyZ");assert.equal(g.state().swing,0);h.key("ㅈ","KeyW");assert(g.state().velocity>0);for(let i=0;i<90;i++)g.step(1/120);assert.equal(g.state().elevation,0);h.key(" ","Space");assert.equal(g.state().swing,0);h.key("ㅇ","KeyD");assert(g.state().swing>0);assert.equal(g.state().elevation,0);
g.setSpawn(1e9);
const makeFish=(n,clearance=null)=>({kind:"fish",name:"clown",x:n.x,w:76,h:45,clearance:clearance??st.ground-n.y-22.5,wave:0,bob:0,quiz:true});
// Active swing catches → quiz, and only a correct answer earns both rewards.
g.setSwing(.24*.65);const n=g.netPose(),f=makeFish(n);
assert(g.checkCatch(f,n,n));g.setObstacles([f]);g.step(1/120);assert.equal(g.state().phase,"caught");
for(let i=0;i<6;i++)g.tickCapture(h.advance(50));
assert.equal(g.state().phase,"quiz");
assert.equal(g.state().bonus,0);assert.equal(Object.keys(g.state().catches).length,0);
const right=g.state().currentQuestion.correct;g.answerQuestion(right);assert.equal(g.state().bonus,0);
h.advance(350);g.answerQuestion(right);assert.equal(g.state().bonus,1050);assert.equal(g.state().catches.clown,1);
g.answerQuestion(right);assert.equal(g.state().bonus,1050);h.runTimeout();assert.equal(g.state().phase,"playing");
assert.equal(g.state().hearts,5);
// 몸이나 가만히 든 채에 닿아도 자동으로 잡히지 않는다.
g.setSwing(0);st=g.state();const idle=g.netPose(),passive=makeFish(idle);assert(g.netTouches(passive,idle,idle));
g.setObstacles([passive,{...passive,x:st.playerX,clearance:20}]);for(let i=0;i<20;i++)g.step(1/120);assert.equal(g.state().phase,"playing");assert.equal(g.state().hearts,5);assert.equal(g.state().bonus,1050);
g.askQuestion(f);h.advance(350);g.answerQuestion((g.state().currentQuestion.correct+1)%4);assert.equal(g.state().hearts,4);assert.equal(g.state().bonus,1050);h.runTimeout();assert.equal(g.state().phase,"playing");
// 제한 시간은 스테이지마다 10·15·20초: 끝나기 0.1초 전까지는 기다리고, 넘기면 오답과 같다(하트 −1, 정답 표시 뒤 이어 달리기).
for(const [stage,want] of [[0,0],[1,1],[2,0],[2,1],[2,2]]){const k=harness(),q=k.g,sec=[20,25,30][want];q.open();q.start();q.setStage(stage);q.setSpawn(1e9);for(let i=0;i<40;i++){q.askQuestion(f);if(q.state().currentQuestion.stage===want)break;k.advance(400);q.answerQuestion(q.state().currentQuestion.correct);k.runTimeout();}const had=q.state().bonus;assert.equal(k.get("sgTime").textContent,String(sec));q.tickQuiz(k.advance(sec*1000-100));assert.equal(q.state().hearts,5);assert.equal(k.get("sgTime").textContent,"1");
q.tickQuiz(k.advance(150));assert.equal(q.state().hearts,4);assert.equal(k.get("sgTime").textContent,"0");q.answerQuestion(q.state().currentQuestion.correct);assert.equal(q.state().bonus,had);k.runTimeout();assert.equal(q.state().phase,"playing");}
{const k=harness(),q=k.g;q.open();q.start();
const ask=s=>{q.setStage(s);q.askQuestion(f);const n=q.state().currentQuestion.stage;k.advance(400);q.answerQuestion(q.state().currentQuestion.correct);k.runTimeout();return n;};
assert.equal(ask(0),0);assert.equal(ask(1),1);const deep=Array.from({length:60},()=>ask(2));for(const [s,least] of [[0,20],[1,20],[2,14]])assert(deep.filter(n=>n===s).length>=least,"깊은 수심에 난이도가 고르게 섞임");
console.log("PASS — 20/25/30 second limits count as wrong once, question level follows the stage, deep sea mixes all three levels");}
// Same obstacle is removed, so subsequent ticks don't deduct more hearts.
g.step(1/120);assert.equal(g.state().hearts,4);
// 다음 스테이지: 멈추지 않고 달리는 채로 넘어가고, 앞에 있던 산호도 그대로, 속도는 서서히 오른다.
for(const [next,base,goal] of [[1,425,5000],[2,540,10000]]){const target=g.state().stageStartScore+goal;
  g.setSpawn(1e9);g.setObstacles([{kind:"coral",type:"goldtube",x:5000,w:50,h:60}]);const before=g.state().speed;g.setScore(target-1);assert(!g.maybeAdvance());g.setScore(target);assert(g.maybeAdvance());
  assert.equal(g.state().stageIndex,next);assert.equal(h.get("sgStage").textContent,["","중간 수심","깊은 수심"][next]);assert.equal(h.get("sgGoal").textContent,["","0/10000","무제한"][next]);assert.equal(g.state().phase,"playing");assert.equal(g.state().obstacles.length,1);assert.equal(g.state().hearts,4);
  let v=before;for(let i=0;i<240;i++){g.step(1/120);assert(g.state().speed>=v-.001&&g.state().speed-v<3);v=g.state().speed;}assert(v>=base);
}
g.setObstacles([]);
g.setScore(99999);assert(!g.maybeAdvance());
console.log("PASS — Z, active catch quiz +1000+species reward once, no automatic catch, running on into stages 2 and 3 with the same hearts");

const c=harness(),a=c.g;a.open();a.start();a.setSpawn(1e9);let ss=a.state();
const contact={kind:"fish",name:"clown",x:ss.playerX,w:76,h:45,clearance:65,wave:0,bob:0};
const coral={kind:"coral",x:ss.playerX,w:51,h:65,type:"goldtube"};
a.setObstacles([coral]);a.step(1/120);assert.equal(a.state().hearts,4.5);assert.equal(a.state().phase,"playing");a.step(1/120);assert.equal(a.state().hearts,4.5);
// 채만 닿는 산호는 괜찮다.
const np=a.netPose(),stem={kind:"coral",x:np.px+18,w:28,h:89,type:"goldtube"};
a.setObstacles([stem]);assert(!a.hitsCoral(stem));a.step(1/120);assert.equal(a.state().hearts,4.5);
// 덤비는 생물: 안 잡으면 하트 반 개, 한 번만. 휘둘러 잡으면 피해 없음.
const wild={kind:"fish",name:"shark",x:ss.playerX+200,w:136,h:58,clearance:135,wave:0,bob:0,attack:true,quiz:false};
a.setObstacles([{...wild}]);for(let i=0;i<240;i++)a.step(1/120);assert.equal(a.state().hearts,4);assert.equal(a.state().obstacles.length,0);
a.setObstacles([{...wild}]);let caught=false;for(let i=0;i<240&&!caught;i++){const o=a.state().obstacles[0];if(o&&o.x-o.w*.42<ss.playerX+75)a.catchNet();a.step(1/120);caught=a.state().phase==="caught";}
assert(caught);for(let i=0;i<6;i++)a.tickCapture(c.advance(50));assert.equal(a.state().hearts,4);assert.equal(a.state().catches.shark,1);
a.askQuestion(contact);c.advance(350);a.answerQuestion((a.state().currentQuestion.correct+1)%4);assert.equal(a.state().hearts,3);c.runTimeout();assert.equal(a.state().phase,"playing");
for(let i=0;i<5;i++){a.setObstacles([{...coral}]);a.step(1/120);}assert.equal(a.state().hearts,.5);assert.equal(a.state().phase,"playing");
a.setObstacles([{...wild}]);for(let i=0;i<240&&a.state().phase==="playing";i++)a.step(1/120);assert.equal(a.state().hearts,0);assert.equal(a.state().phase,"over");
assert.equal(JSON.parse(c.storage.okpokp_undersea_last_catches_v1).hearts,0);assert(!c.get("sgFishOpen").hidden);assert(!c.get("sgQuit").hidden);
a.start();assert.equal(a.state().hearts,5);assert(c.get("sgFishOpen").hidden);assert(c.get("sgQuit").hidden);assert.equal(Object.keys(a.state().catches).length,0);
for(let i=0;i<10;i++){assert.equal(a.state().phase,"playing");a.setObstacles([coral]);a.step(1/120);}
assert.equal(a.state().hearts,0);assert.equal(a.state().phase,"over"); 
console.log("PASS — coral costs half a heart once, five hearts, net never hits coral, attack costs half a heart unless caught, no hearts ends, restart reset");

for(let j=0;j<3;j++){
  const x=harness(),t=x.g;t.open();t.start();t.setStage(j);const types=new Set(),animals={},gaps=[];let prev="",run=0,fishCount=0,coralCount=0,time=0;
  t.setClock(100);assert.equal(t.state().speed,t.stages[j].max);
  for(let i=0;i<400;i++){
    t.setObstacles([]);t.createObstacle();const all=t.state().obstacles,first=all[0];assert(all.length<=2);assert(["coral","fish"].includes(first.kind));
    run=first.kind===prev?run+1:1;assert(run<=(first.kind==="fish"?3:2));prev=first.kind;
    for(const o of all){if(o!==first)assert(o.kind==="fish"&&!o.attack);
    if(o.kind==="fish"){assert.equal(t.species.find(s=>s.id===o.name).stage,j);assert(o.clearance>=130&&o.clearance<=205);if(o.attack)assert(o.clearance<=143);animals[o.name]=(animals[o.name]||0)+1;fishCount++;}
    if(o.kind==="coral"){assert(o.h>=29&&o.h<=89);types.add(o.type);coralCount++;}}
    const interval=t.state().spawn/t.state().speed;assert(interval>=t.stages[j].gap[0]-.001&&interval<=t.stages[j].gap[1]+.051);gaps.push(interval);time+=interval;
  }
  const mine=t.species.filter(s=>s.stage===j);assert.equal(Object.keys(animals).length,mine.length);assert(types.size>9);
  for(const w of [true,false]){const n=mine.filter(s=>!!s.attack===w).map(s=>animals[s.id]);assert(Math.max(...n)-Math.min(...n)<=1);} // 종류마다 고르게
  console.log("PASS — stage",j+1,"species",mine.length,"fish per minute",(fishCount/time*60).toFixed(0),"coral per minute",(coralCount/time*60).toFixed(0),"coral forms",types.size,"average interval",(gaps.reduce((a,b)=>a+b,0)/gaps.length).toFixed(2));
}
// Test actual animated net geometry and jump clearances.
const j=harness(),t=j.g;t.open();t.start();t.setSpawn(1e9);let js=t.state();
const overhead={kind:"fish",name:"clown",x:t.netPose().x,w:76,h:45,clearance:139,wave:0,bob:0};
assert(t.netTouches(overhead,t.netPose()));
t.jump();let peak=0,air=0;
for(let i=0;i<150;i++){t.step(1/120);peak=Math.max(peak,t.state().elevation);if(t.state().elevation>0)air+=1/120;}
assert(peak>135&&peak<150);assert(air>.50&&air<.57);
const long=t.species.slice().sort((a,b)=>a.size-b.size);for(let i=1;i<long.length;i++)assert(Math.max(long[i].w,long[i].h)>=Math.max(long[i-1].w,long[i-1].h)-.001);
for(const [stage,w,h] of [[0,67,82],[1,77,84],[2,78,89]]){
 const sim=harness(),a=sim.g;a.open();a.start();a.setStage(stage);a.setClock(100);a.setSpawn(1e9);const st=a.state();
 a.setObstacles([{kind:"coral",x:st.playerX+st.speed*.27,w,h,type:"goldtube"}]);a.jump();for(let i=0;i<100;i++)a.step(1/120);assert.equal(a.state().hearts,5);
}
const z=harness(),u=z.g;u.open();u.start();u.setSpawn(1e9);u.askQuestion(contact);z.advance(350);u.answerQuestion(u.state().currentQuestion.correct);z.runTimeout();u.finish("test");await u.openSpecies("clown");
assert.equal(z.get("sgSpeciesName").textContent,"흰동가리");assert(z.get("sgSpeciesDescription").textContent.includes("말미잘"));
console.log("PASS — high coral jumps for each depth, catch collection async info");
})().catch(e=>{console.error(e);process.exit(1)});
