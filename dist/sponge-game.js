// 2026-12-28 사용자: Claude 참고 버전의 속도·간격·점프 로직을 반영한다.
// 2026-12-28: 물방울을 제거. 생물과 몸/그물의 접촉 시 수학 퀴즈, 하트로 진행.
// 교실의 그림, DB 및 외부 서비스는 건드리지 않는다. 게임은 브라우저 안에서만 동작한다.
(() => {
  "use strict";
  const el = id => document.getElementById(id);
  // 게임 화면 뼈대. 2026-12-28 사용자 "인터넷 끊겼을 때도 스폰지밥 게임으로" → index.html과 offline.html이 같이 쓰도록 여기 한 곳에만 둔다.
  if (!el("spongeGame")) document.body.insertAdjacentHTML("beforeend", `<section id="spongeGame" role="dialog" aria-modal="true" aria-label="바닷속 수학 달리기" hidden>
  <div class="sg-stage"><canvas id="sgCanvas" tabindex="-1" aria-label="산호를 피하고 해양생물을 그물로 잡아 수학 퀴즈 풀기"></canvas></div>
  <header class="sg-top"><div class="sg-stage-info"><div class="sg-name" id="sgStage">1/3 · 얕은 바다</div><div class="sg-depth" id="sgDepth">0–200 m</div><div class="sg-goal" id="sgGoal"></div><div class="sg-progress-track"><div id="sgProgress"></div></div></div><div class="sg-scorebox"><div id="sgHearts" class="sg-hearts" role="img" aria-label="남은 하트 5개 / 5개"><span>♥</span><span>♥</span><span>♥</span><span>♥</span><span>♥</span></div><div><small>점수</small><strong id="sgScore">0</strong></div><div><small>최고 기록</small><strong id="sgBest">0</strong></div><button id="sgClose" class="sg-close" aria-label="게임 닫고 교실로 돌아가기">×</button></div></header>
  <a class="sg-credits" href="sponge-photo-credits.html" target="_blank" rel="noopener">사진 출처</a>
  <div id="sgMessage" class="sg-message" tabindex="-1" aria-live="polite"><h2 id="sgTitle">바닷속 수학 달리기</h2><p id="sgHint"></p><section id="sgRank" class="sg-collection sg-rank" hidden></section><section id="sgCollection" class="sg-collection" hidden></section><button id="sgStart" class="sg-start">시작하기</button></div>
  <div id="sgQuiz" class="sg-quiz" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="sgQuestion" hidden>
    <div class="sg-quiz-header"><div class="sg-quiz-creature"><img id="sgQuizAnimal" alt=""><div><div id="sgQuizName" class="sg-quiz-name">해양생물의 수학 문제</div><div id="sgQuizReward" class="sg-quiz-reward">정답 +1,000점</div></div></div><div id="sgQuizHearts" class="sg-quiz-hearts" role="img" aria-label="남은 하트"><span>♥</span><span>♥</span><span>♥</span><span>♥</span><span>♥</span></div></div><h2 id="sgQuestion"></h2>
    <div id="sgAnswers" class="sg-answers"></div><div id="sgMark" class="sg-mark" aria-hidden="true"></div><p id="sgFeedback" role="status" aria-live="polite"></p>
  </div>
  <div id="sgSpeciesDetail" class="sg-detail-overlay" role="dialog" aria-modal="true" aria-labelledby="sgSpeciesName" hidden>
    <article class="sg-detail"><button id="sgSpeciesClose" class="sg-detail-close" aria-label="생물 정보 닫기">×</button>
      <img id="sgSpeciesImage" alt=""><div class="sg-detail-body"><h2 id="sgSpeciesName"></h2><p class="sg-latin" id="sgSpeciesLatin"></p>
      <p class="sg-habitat" id="sgSpeciesHabitat"></p><p id="sgSpeciesDescription" role="status"></p><p class="sg-value" id="sgSpeciesValue"></p>
      <p class="sg-source"><a id="sgSpeciesInfoLink" target="_blank" rel="noopener">생물 정보</a> · <a id="sgSpeciesSource" target="_blank" rel="noopener">사진 출처</a> <span id="sgSpeciesCredit"></span></p></div>
    </article>
  </div>
  <div class="sg-controls"><button id="sgDuck" class="sg-control" aria-pressed="false" aria-label="숙이기, 아래 화살표">↓ 숙이기</button><button id="sgJump" class="sg-control" aria-label="점프, 스페이스바 또는 위 화살표">↑ 점프</button><button id="sgCatch" class="sg-control sg-catch" aria-pressed="false" aria-label="잠자리채로 잡기, Z 키">Z 잡기</button></div>
</section>`);
  const game = el("spongeGame"), canvas = el("sgCanvas"), ctx = canvas.getContext("2d");
  const message = el("sgMessage"), startButton = el("sgStart"), duckButton = el("sgDuck");
  const SCORE_KEY = "okpokp_undersea_best_v1", CATCH_KEY="okpokp_undersea_last_catches_v1";
  const species=window.spongeSpecies, byId=Object.fromEntries(species.map(s=>[s.id,s]));
  // 2026-12-28 사용자 "실제 크기에 비례해서": 실제로는 범고래가 흰동가리의 60배가 넘어 그대로는 화면에 못 담는다. 크기 순서는 지키고 차이만 눌러서(약 4.5배) 보여 준다.
  for(const s of species){const ratio=s.h/s.w,long=48*(s.size/.1)**.36;s.w=long/Math.max(1,ratio);s.h=s.w*ratio;} // 세로로 긴 그림(개복치)은 세로가 기준
  // 2026-12-28 사용자 "10000점 기준으로 다음 스테이지": target = 다음 바다로 가는 누적 점수
  const QUIZ_CHANCE=.3; // 사용자 "문제 나오는 확률 30%로"(2026-12-28, 전에는 40%): 나머지는 잡으면 바로 생물 점수, 몸에 닿으면 그냥 지나감
  const RIGHT_WAIT=950, WRONG_WAIT=2400; // 답을 고른 뒤 다시 달리기까지(ms). 오답은 정답을 볼 시간을 더 준다
  const stages=[
    {name:"얕은 바다",depth:"0–200 m",target:10000,speed:310,max:405,accel:4.0,gap:[.94,1.22],fish:.62,house:"rock"},
    {name:"중층 바다",depth:"200–1,000 m",target:20000,speed:425,max:520,accel:5.0,gap:[.82,1.08],fish:.64,house:"pineapple"},
    {name:"심해",depth:"수심 1,000 m+",target:null,speed:540,max:680,accel:6.0,gap:[.71,.95],fish:.66}
  ];
  // 사용자가 보내 준 애니메이션 참조 이미지의 실제 픽셀만 사용한다.
  // 두 개의 원본 스프라이트 시트 + 열한 개의 독립 실루엣. 다른 게임 에셋을 재현하지 않는다.
  const coralTypes=[
    {type:"goldtube",sheet:1,w:[45,67],h:[60,83],tone:"#edc34f",crop:[48,242,111,237],path:"M60 273 Q55 256 71 249 Q93 238 115 249 Q130 257 128 278 Q122 319 107 357 Q99 377 94 397 Q105 378 121 363 Q133 354 144 368 Q164 390 153 407 Q137 432 107 450 L86 477 L54 472 Q43 461 52 441 Q60 408 59 377 Q66 319 60 273 Z"},
    {type:"redtube",sheet:1,w:[34,52],h:[37,60],tone:"#f07640",crop:[250,489,92,94],path:"M254 514 Q253 505 265 505 Q280 501 285 515 Q283 531 274 554 Q285 534 295 534 Q303 533 310 540 L307 515 Q300 510 306 500 Q318 489 329 495 Q340 499 340 511 L333 540 Q326 564 307 581 L281 583 Q271 566 261 542 Z"},
    {type:"violettube",sheet:1,w:[48,68],h:[50,76],tone:"#a266ba",crop:[641,468,158,119],path:"M642 535 Q645 510 659 508 Q678 505 692 523 Q704 546 721 554 Q730 532 728 521 Q727 511 716 511 Q708 503 715 487 Q731 469 750 470 Q769 473 767 491 Q762 509 752 523 Q749 545 738 556 L759 553 L799 509 L799 547 Q782 574 751 582 L717 586 Q690 570 681 547 Q666 554 655 566 Q644 566 642 551 Z"},
    {type:"yellowbranch",sheet:2,w:[52,77],h:[51,82],tone:"#f5c54c",crop:[41,207,231,266],path:"M96 469 Q102 428 113 388 Q88 387 64 371 Q41 362 44 352 Q49 342 61 347 Q87 354 100 355 Q94 334 83 313 Q78 298 89 296 Q107 295 113 313 L123 351 Q134 330 135 318 Q123 300 111 290 Q104 277 108 266 Q115 255 127 264 Q144 278 151 292 Q168 273 181 244 Q190 210 207 209 Q224 205 229 219 Q231 245 211 270 Q187 310 155 350 Q177 351 184 329 Q187 310 201 300 Q211 296 216 307 Q221 315 214 331 L207 344 Q226 334 246 327 Q266 323 270 336 Q273 352 253 357 Q230 361 208 363 L155 378 Q133 391 118 449 L115 468 Z"},
    {type:"spiralred",sheet:2,w:[38,55],h:[64,88],tone:"#ba497c",crop:[277,205,100,176],path:"M278 206 L376 206 L376 326 L355 348 L352 380 L333 381 L328 367 L317 347 L315 378 L287 381 L290 347 L278 320 Z",chroma:"magenta"},
    {type:"whiteflower",sheet:2,w:[37,54],h:[37,59],tone:"#d8edfb",crop:[399,425,102,111],path:"M425 526 Q405 526 409 514 Q409 498 420 481 Q405 479 402 469 Q400 456 416 454 Q410 443 421 436 Q433 431 442 445 Q449 431 461 430 Q477 431 477 444 Q488 435 496 447 Q505 457 495 465 Q490 470 478 469 Q485 480 481 494 Q478 506 469 520 Q469 536 448 534 Q429 536 425 526 Z"},
    {type:"littleflower",sheet:2,w:[31,47],h:[32,52],tone:"#d5e8fc",crop:[330,385,80,91],path:"M356 469 Q341 465 347 450 L349 430 Q333 429 330 416 Q332 406 345 405 Q340 391 354 389 Q362 384 371 397 Q380 388 389 395 Q401 395 398 409 Q410 413 405 424 Q402 434 390 432 Q397 444 391 461 Q386 471 370 475 Z"},
    {type:"bluebranch",sheet:2,w:[37,55],h:[29,46],tone:"#5d9bc4",crop:[506,305,44,36],path:"M511 340 L517 328 L507 320 L506 309 L519 305 L525 318 L532 308 L543 306 L550 314 L545 330 L537 334 L535 340 Z",chroma:"blue"},
    {type:"orangebranch",sheet:2,w:[37,58],h:[32,53],tone:"#d99d38",crop:[397,252,48,46],path:"M397 252 H445 V298 H397 Z",chroma:"orange"},
    {type:"greenkelp",sheet:2,w:[33,47],h:[59,85],tone:"#6ba66b",crop:[572,223,74,333],path:"M604 555 Q598 530 603 495 Q615 462 609 421 Q596 388 583 353 Q575 328 583 285 Q590 256 587 234 Q599 252 609 271 Q624 291 626 316 Q632 349 619 374 Q618 399 634 431 Q642 465 631 501 Q621 532 624 555 Z"},
    {type:"crimsontube",sheet:2,w:[45,65],h:[46,73],tone:"#d88431",crop:[136,370,118,190],path:"M143 412 Q145 389 168 382 Q202 366 229 376 Q253 385 252 404 Q246 437 229 468 Q213 508 204 560 L136 559 Q143 533 145 499 Q153 448 143 412 Z"}
  ];
  const coralAssets={};
  const MAX_HEARTS=5; // 2026-12-28 사용자 "하트는 5개로". 바꾸면 맨 위 HTML의 ♥ 개수(두 곳)도 맞춘다
  let sameKind=0,hearts=MAX_HEARTS,fishBags={},damageFlash=0,damageText="",currentEncounter=null;
  let lastHud="",stageIndex=0,stageElapsed=0,stageStartScore=0,transition=null,catches={},fishFx=[],caughtThisSwing=false,previousCoral="",detailToken=0,detailData=null;
  const collection=el("sgCollection"),detail=el("sgSpeciesDetail");
  // 생물과 만날 때 한 바퀴 섞인 고교 기초 공식에서 무작위 출제.
  const questions = [
    {f:["(a+b)²"],q:"(a+b)²을 전개하면?",a:["a²+b²","a²+2ab+b²","a²−2ab+b²","2a+2b"],correct:1},
    {f:["sin²θ+cos²θ"],q:"sin²θ + cos²θ의 값은?",a:["0","2","1","−1"],correct:2},
    {f:["a²−b²"],q:"a²−b²을 인수분해하면?",a:["(a+b)²","(a−b)²","ab","(a+b)(a−b)"],correct:3},
    {f:["log₂8"],q:"log₂8의 값은?",a:["3","2","4","8"],correct:0},
    {f:["sin 30°"],q:"sin 30°의 값은?",a:["1","½","0","√3/2"],correct:1},
    {f:["cos 60°"],q:"cos 60°의 값은?",a:["0","√3/2","½","1"],correct:2},
    {f:["tan 45°"],q:"tan 45°의 값은?",a:["1","0","½","√3"],correct:0},
    {f:["2⁰"],q:"2⁰의 값은?",a:["0","2","4","1"],correct:3},
    {f:["√(a²)"],q:"실수 a에 대해 √(a²)는?",a:["a","|a|","−a","a²"],correct:1},
    {f:["y=3x+2"],q:"y=3x+2의 기울기는?",a:["2","5","3","−3"],correct:2},
    {f:["5!"],q:"5!의 값은?",a:["20","25","60","120"],correct:3},
    {f:["x²−9"],q:"x²−9=0의 모든 실근은?",a:["±3","±9","3 하나","0"],correct:0},
    {f:["2³ × 2²"],q:"2³ × 2²의 값은?",a:["16","64","32","8"],correct:2},
    {f:["(x²)³"],q:"(x²)³을 간단히 하면?",a:["x⁵","x⁶","x⁸","2x³"],correct:1},
    {q:"(a−b)²을 전개하면?",a:["a²−2ab+b²","a²+b²","a²−b²","a²+2ab+b²"],correct:0},
    {q:"log₃27의 값은?",a:["9","2","3","1"],correct:2},
    {q:"2⁻³의 값은?",a:["−8","1/6","1/8","8"],correct:2},
    {q:"√18을 간단히 하면?",a:["9√2","3√2","2√3","6"],correct:1},
    {q:"등차수열 2, 5, 8, … 의 제5항은?",a:["11","12","14","17"],correct:2},
    {q:"등비수열 3, 6, 12, … 의 제4항은?",a:["18","21","24","36"],correct:2},
    {q:"y=x²의 도함수는?",a:["x","2x","x²","2"],correct:1},
    {q:"y=3x²+1의 도함수는?",a:["3x","6x","6x+1","3"],correct:1},
    {q:"sin 90°의 값은?",a:["0","½","1","−1"],correct:2},
    {q:"cos 0°의 값은?",a:["0","1","½","−1"],correct:1},
    {q:"log₁₀100의 값은?",a:["0","1","2","10"],correct:2},
    {q:"이차방정식 x²−5x+6=0의 두 근은?",a:["1, 6","−2, −3","2, 3","1, 5"],correct:2}
  ];
  const quiz=el("sgQuiz"), answers=el("sgAnswers"), catchButton=el("sgCatch");
  // 물리 단위는 게임 안의 논리 픽셀. 화면 크기와 점수 보너스에 영향받지 않는다.
  // 2026-12-28 사용자 "점프하고 떨어지는 속도도 늘려줘": 체공 0.63 → 0.54초, 높이 129 → 146
  const GRAVITY=3500, FALL_GRAVITY=4800, JUMP_SPEED=1010, START_SPEED=310;
  const HURT_TIME=1; // 하트가 깎이면 스폰지밥이 이 시간(초) 동안 빨갛게 세 번 반짝
  const ATTACK_TIME=.3, ATTACK_CHANCE=.36; // 덤벼드는 데 걸리는 시간, 공격하는 생물이 나올 확률
  const SWING_TIME=.24, SWING_COOLDOWN=.30, CATCH_TIME=.19;
  // 실제 촬영 사진의 외곽만 캔버스로 잘라내서 배경 없이 쓴다.
  const silhouettes={
    shark:{crop:[216,203,569,242],path:"M225 339 Q235 324 267 310 Q314 292 356 281 L421 265 Q443 217 464 209 Q479 206 475 230 L476 258 Q477 269 488 276 Q550 285 611 313 L629 311 L628 321 L665 342 Q709 328 778 325 Q749 349 713 371 Q701 396 716 438 Q697 431 679 408 L661 381 L630 374 L610 365 L587 366 L576 373 L659 396 L659 405 L589 391 L536 382 L498 380 Q438 388 391 377 Q375 417 367 420 L357 408 L352 376 Q260 374 225 339 Z"},
    orca:{crop:[0,179,672,433],flip:true,path:"M0 406 Q39 399 67 387 Q68 338 91 307 Q131 259 199 241 L267 219 Q290 190 319 187 Q321 192 302 213 L321 216 Q408 220 490 272 Q570 308 620 356 Q662 398 664 472 Q664 498 645 511 Q603 531 547 530 L484 524 Q484 562 457 591 Q425 617 393 595 Q362 571 362 544 Q359 515 374 496 L332 474 Q268 519 212 536 Q160 550 145 535 Q149 509 180 478 L204 455 Q155 447 111 429 L63 416 L12 419 L0 417 Z"},
    marlin:{crop:[128,231,785,255],path:"M137 332 L236 340 L281 341 L328 326 Q351 317 378 296 Q419 267 449 262 L434 280 L436 295 L451 303 Q489 315 540 318 Q606 317 674 331 L704 328 L706 333 L778 346 Q803 270 850 237 Q832 255 821 280 Q808 318 820 350 L820 360 Q842 414 904 480 Q872 468 849 445 L813 402 L791 375 Q759 372 718 384 L707 398 L695 401 L568 415 Q621 422 649 448 Q593 434 574 416 Q482 416 401 413 Q336 405 284 388 Q263 377 233 358 L276 353 L137 334 Z"}
  };
  let bonus=0,swing=0,cooldown=0,quizTimer=0,currentQuestion=null,answered=false,quizBorn=0;
  let questionBag=[],captureFx=null,speed=START_SPEED,previousKind="",lastFish="";
  let stepRemainder=0;
  const fishAssets={},houseAssets={};let netAsset=null;
  let W=960, H=500, ground=410, playerX=130, scale=1, frame=0, last=0, phase="closed";
  let obstacles=[], distance=0, score=0, best=0, spawn=390, spawnCount=0, velocity=0, elevation=0, down=false, duckTouch=null;
  let elapsed=0, assetsStarted=false, background=null, sprite=null;
  try { best=Number(localStorage.getItem(SCORE_KEY))||0; } catch (_) {}
  el("sgBest").textContent=String(best);
  const rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  function maskedPhoto(img,info){
    let cut=document.createElement("canvas"),gc=cut.getContext("2d");
    if(info.crop){
      const [x,y,w,h]=info.crop;cut.width=w;cut.height=h;
      if(info.flip){gc.translate(w,0);gc.scale(-1,1);}
      gc.translate(-x,-y);gc.clip(new Path2D(info.path));gc.drawImage(img,0,0);return cut;
    }
    if(!info.outline){cut.width=img.naturalWidth;cut.height=img.naturalHeight;gc.drawImage(img,0,0);return cut;} // 이미 배경을 지운 그림(.webp)
    const points=info.outline.map(([x,y])=>[x*img.naturalWidth/100,y*img.naturalHeight/100]);
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.floor(Math.min(...xs)),y=Math.floor(Math.min(...ys));
    cut.width=Math.ceil(Math.max(...xs)-x);cut.height=Math.ceil(Math.max(...ys)-y);
    if(info.flip){gc.translate(cut.width,0);gc.scale(-1,1);}
    gc.translate(-x,-y);gc.beginPath();points.forEach(([a,b],i)=>i?gc.lineTo(a,b):gc.moveTo(a,b));gc.closePath();gc.clip();gc.drawImage(img,0,0);return cut;
  }
  // 사용자가 보낸 사진의 정확한 외곽을 잘라 게임 안에서 사용한다.
  function prepareNet(img){
    const cv=document.createElement("canvas");cv.width=124;cv.height=198;
    const gc=cv.getContext("2d");gc.translate(-176,-42);
    gc.beginPath();[[180,91],[193,83],[230,80],[264,68],[267,51],[277,44],[286,46],[296,59],[299,82],[295,105],[291,119],[293,160],[296,235],[288,238],[284,230],[281,162],[283,121],[278,113],[269,116],[241,120],[213,112],[193,104],[180,97]].forEach(([x,y],i)=>i?gc.lineTo(x,y):gc.moveTo(x,y));gc.closePath();gc.clip();gc.drawImage(img,0,0);
    // 망사 사이로 보이는 원본 바닷물 색만 투명 처리, 망사와 나무 테두리는 원본 유지.
    gc.setTransform(1,0,0,1,0,0);const data=gc.getImageData(0,0,cv.width,cv.height);
    for(let i=0;i<data.data.length;i+=4){const a=data.data,p=i/4,x=p%cv.width+176,y=Math.floor(p/cv.width)+42;
      if(a[i+2]>a[i]*1.12&&a[i+1]>a[i]*1.1){
        if(y<120){
          // 원본 파란 물색에서 밝은 청록색 망사 선을 분리하고 가독성만 살짝 보정.
          const mesh=clamp((a[i]-12)/52,0,1)*clamp((a[i+1]-117)/43,0,1);
          a[i+3]*=mesh;a[i]=Math.min(255,a[i]+52);a[i+1]=Math.min(255,a[i+1]+18);a[i+2]=Math.min(255,a[i+2]+8);
        }else a[i+3]=0;
      }
      // 손은 캐릭터 스프라이트로 따로 겹친다.
      if(x>=280&&y>=175&&y<=193){a[i+3]=0;}
    }
    gc.putImageData(data,0,0);
    // 손 위치의 짧은 연결은 원본 막대의 바로 윗부분을 복제하여 메운다.
    gc.save();gc.beginPath();gc.rect(108,133,12,19);gc.clip();gc.drawImage(img,281,155,13,19,105,133,13,19);gc.restore();
    return cv;
  }
  function prepareCoral(img,t){
    const cut=maskedPhoto(img,t);
    if(t.chroma){
      const gc=cut.getContext("2d");gc.setTransform(1,0,0,1,0,0);
      const pixels=gc.getImageData(0,0,cut.width,cut.height),a=pixels.data;
      for(let i=0;i<a.length;i+=4){
        const r=a[i],g=a[i+1],b=a[i+2];
        const keep=t.chroma==="magenta"?clamp((r-g-8)/19,0,1)*clamp((r-b+2)/17,0,1):t.chroma==="orange"?clamp((r-b-12)/30,0,1)*clamp((g-b-5)/20,0,1):clamp((b-r+12)/30,0,1)*clamp((b-g+20)/30,0,1);
        a[i+3]*=keep;
      }
      gc.putImageData(pixels,0,0);
    }
    return cut;
  }
  function loadAssets(){
    if(assetsStarted)return;assetsStarted=true;
    const redraw=()=>{if(phase!=="closed")draw();};
    background=new Image();background.onload=redraw;background.src="sponge-run-bg.webp?v=20261228-1";
    sprite=new Image();sprite.onload=redraw;sprite.src="sponge-run-player.webp?v=20261228-net1";
    for(const sp of species){
      const img=new Image();img.onload=()=>{fishAssets[sp.id]=maskedPhoto(img,silhouettes[sp.id]||sp);redraw();};img.src=sp.file+"?v=ocean3";
    }
    const house=new Image();house.onload=()=>{
      houseAssets.rock=maskedPhoto(house,{crop:[61,508,227,177],path:"M66 676 Q61 620 84 587 Q108 552 164 553 L167 531 L145 530 L145 520 L166 524 L187 514 L205 518 L193 529 L176 531 L174 551 Q233 550 264 582 Q285 618 280 675 Z"});
      houseAssets.pineapple=maskedPhoto(house,{crop:[922,260,246,427],path:"M929 671 Q916 594 935 516 Q948 456 1005 426 L980 388 L954 331 L1003 366 L1002 313 L1029 345 L1046 268 L1069 347 L1105 288 L1091 369 L1129 324 L1117 383 L1151 351 L1123 416 Q1154 443 1156 442 L1160 441 L1163 465 L1151 483 Q1174 565 1154 640 L1137 671 Z"});
      redraw();
    };house.src="sponge-stage-houses.webp";
    const net=new Image();net.onload=()=>{netAsset=prepareNet(net);redraw();};net.src="sponge-net-reference.webp";
    for(const sheet of [1,2]){
      const img=new Image();img.onload=()=>{for(const t of coralTypes.filter(t=>t.sheet===sheet))coralAssets[t.type]=prepareCoral(img,t);redraw();};
      img.src="sponge-coral-source-"+sheet+".webp";
    }
  }
  // 세로 모바일도 장애물이 나타나고 반응할 시간이 충분하도록 가로 600 논리 픽셀을 확보.
  function resize(){
    if(phase==="closed")return;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const oldX=playerX;
    const dpr=Math.min(devicePixelRatio||1,3);
    scale=w/Math.max(650,w/h*500);W=w/scale;H=h/scale;
    ground=H*.79;playerX=Math.min(170,Math.max(100,W*.15));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    if((phase==="playing"||phase==="quiz"||phase==="caught")&&oldX!==playerX){for(const o of obstacles)o.x+=playerX-oldX;}
    draw();
  }
  function setDuck(on){
    down=on;duckButton.setAttribute("aria-pressed",String(on));
    // 참고 버전처럼 공중에서도 숙이면 빠르게 착지한다.
    if(on&&phase==="playing"&&elevation>0)velocity=Math.min(velocity,-1000);
  }
  function reset(){
    clearTimeout(quizTimer);quiz.hidden=true;currentQuestion=null;answered=false;catchButton.setAttribute("aria-pressed","false");bonus=0;swing=0;cooldown=0;obstacles=[];distance=0;score=0;spawn=390;spawnCount=0;velocity=0;elevation=0;elapsed=0;
    lastHud="";stageIndex=0;stageElapsed=0;stageStartScore=0;transition=null;catches={};fishFx=[];caughtThisSwing=false;previousCoral="";sameKind=0;hearts=MAX_HEARTS;fishBags={};damageFlash=0;damageText="";currentEncounter=null;updateHearts();
    speed=START_SPEED;stepRemainder=0;previousKind="";lastFish="";captureFx=null;questionBag=[];setDuck(false);
    collection.hidden=true;collection.replaceChildren();el("sgRank").hidden=true;el("sgRank").replaceChildren();closeDetail(false);message.classList.remove("results");updateStage();
    el("sgScore").textContent="0";el("sgBest").textContent=String(best);
  }
  function showMessage(title,body,button){
    el("sgTitle").textContent=title;el("sgHint").textContent=body;startButton.textContent=button;message.hidden=false;
  }
  function open(){
    if(phase!=="closed")return;
    phase="ready";reset();game.hidden=false;
    showMessage("바닷속 수학 달리기","산호에 닿으면 하트 반 개, 수학 오답은 하트 −1!\n느낌표(!) 생물은 못 잡으면 공격 · 하트 반 개\nZ로 생물을 잡으면 점수, 가끔 수학 퀴즈!\n정답 +1,000점 · 10,000점마다 다음 바다","시작하기");
    loadAssets();resize();startButton.focus({preventScroll:true});
  }
  function close(){
    if(phase==="closed")return;
    phase="closed";closeDetail(false);captureFx=null;transition=null;clearTimeout(quizTimer);quiz.hidden=true;cancelAnimationFrame(frame);frame=0;last=0;setDuck(false);duckTouch=null;
    game.hidden=true;
  }
  function start(){
    if(!["ready","over"].includes(phase))return;
    cancelAnimationFrame(frame);reset();phase="playing";message.hidden=true;startButton.blur();
    last=performance.now();frame=requestAnimationFrame(tick);
  }
  function jump(){
    if(phase==="ready"){start();return;}
    if(phase==="playing"&&elevation<=0){setDuck(false);velocity=JUMP_SPEED;elevation=.001;}
  }
  function updateHearts(){
    // 2026-12-28 하트가 반씩도 깎인다: 꽉 참 / 반(half) / 빈 하트(lost)
    for(const box of [el("sgHearts"),el("sgQuizHearts")]){
      [...box.children].forEach((h,i)=>{const left=hearts-i;h.classList.toggle("lost",left<=0);h.classList.toggle("half",left===.5);h.textContent=left>0?"♥":"♡";});
      box.setAttribute("aria-label","남은 하트 "+hearts+"개 / "+MAX_HEARTS+"개");
    }
  }
  function loseHeart(reason,amount=1){
    hearts=Math.max(0,hearts-amount);damageFlash=HURT_TIME;damageText=reason;updateHearts();
  }
  function updateStage(){
    const st=stages[stageIndex],next=st.target;
    const key=stageIndex+":"+stageStartScore+":"+score;if(lastHud===key)return;lastHud=key;
    el("sgStage").textContent=(stageIndex+1)+"/3 · "+st.name;
    el("sgDepth").textContent=st.depth;
    el("sgGoal").textContent=next===null?"최종 수심 · 최고 기록 도전":Math.max(0,next-score).toLocaleString("ko-KR")+"점 후 다음 바다";
    el("sgProgress").style.width=(next===null?100:clamp((score-stageStartScore)/(next-stageStartScore||1),0,1)*100)+"%";
    game.dataset.depth=String(stageIndex+1);
  }
  function saveCatchRecord(){
    try{localStorage.setItem(CATCH_KEY,JSON.stringify({score,stage:stageIndex+1,hearts,catches:{...catches}}));}catch(_){}
  }
  function closeDetail(focus=true){
    detailToken++;detail.hidden=true;
    if(focus&&phase==="over")el("sgCollection").querySelector(".sg-species")?.focus({preventScroll:true});
  }
  async function openSpecies(id){
    const sp=byId[id];if(!sp)return;
    const token=++detailToken;detail.hidden=false;
    el("sgSpeciesName").textContent=sp.name;el("sgSpeciesLatin").textContent=sp.latin;
    el("sgSpeciesImage").src=sp.file;el("sgSpeciesImage").alt=sp.name+" 모습";
    el("sgSpeciesHabitat").textContent=sp.habitat;el("sgSpeciesDescription").textContent="정보 불러오는 중…";
    el("sgSpeciesValue").textContent=sp.points+"점 / 마리 · "+(catches[id]||0)+"마리 포획";
    el("sgSpeciesSource").href="https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(sp.source);
    el("sgSpeciesCredit").textContent=sp.credit;el("sgSpeciesClose").focus({preventScroll:true});
    // HTTP로 실행 시 로컬 JSON을 비동기 로드한다. file:// 또는 오프라인에서는 내장 데이터 사용.
    if(!detailData)detailData=fetch("sponge-species-info.json?v=ocean4").then(r=>{if(!r.ok)throw Error("info");return r.json();}).catch(()=>({}));
    const info=(await detailData)[id]||sp;
    if(token!==detailToken||detail.hidden)return;
    el("sgSpeciesDescription").textContent=info.description;
    el("sgSpeciesHabitat").textContent=info.habitat;
    el("sgSpeciesInfoLink").href=info.info||"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(sp.source);
  }
  function renderCollection(){
    collection.replaceChildren();collection.hidden=false;
    const caught=species.filter(s=>catches[s.id]);
    const title=document.createElement("h3");title.textContent="이번 탐험의 도감 · "+caught.reduce((a,s)=>a+catches[s.id],0)+"마리 / "+caught.length+"종";collection.append(title);
    if(!caught.length){const p=document.createElement("p");p.textContent="잡은 해양생물이 아직 없어. Z로 그물을 휘둘러 봐!";collection.append(p);return;}
    const grid=document.createElement("div");grid.className="sg-collection-grid";
    for(const sp of caught){
      const b=document.createElement("button");b.type="button";b.className="sg-species";b.setAttribute("aria-label",sp.name+" 정보 보기");
      const img=document.createElement("img");img.alt=sp.name;img.src=fishAssets[sp.id]?.toDataURL?.()||sp.file;
      const name=document.createElement("span");name.textContent=sp.name;
      const count=document.createElement("small");count.textContent=catches[sp.id]+"마리 · +"+(sp.points*catches[sp.id]).toLocaleString("ko-KR");
      b.append(img,name,count);b.addEventListener("click",()=>openSpecies(sp.id));grid.append(b);
    }
    collection.append(grid);
  }
  function finish(reason=""){
    phase="over";setDuck(false);cancelAnimationFrame(frame);frame=0;
    if(score>best){best=score;try{localStorage.setItem(SCORE_KEY,String(best));}catch(_){}}
    el("sgBest").textContent=String(best);catchButton.setAttribute("aria-pressed","false");
    saveCatchRecord();renderCollection();window.spongeRank?.mount(el("sgRank"),score);message.classList.add("results");
    showMessage("탐험 종료",score.toLocaleString("ko-KR")+"점  ·  "+stages[stageIndex].name+(reason?"\n"+reason:""),"다시 하기");
    message.scrollTop=0;message.focus({preventScroll:true}); // 버튼에 초점을 주면 점프하던 스페이스가 바로 다시 시작시켜 랭킹을 못 적는다
  }
  const difficulty=()=>clamp((speed-stages[stageIndex].speed)/(stages[stageIndex].max-stages[stageIndex].speed),0,1);
  function maybeAdvance(){
    const st=stages[stageIndex];if(phase!=="playing"||st.target===null||score<st.target)return false;
    phase="transition";damageFlash=0;transition={age:0,house:st.house,from:stageIndex,score};obstacles=[];fishFx=[];swing=0;cooldown=0;elevation=0;velocity=0;setDuck(false);catchButton.setAttribute("aria-pressed","false");
    last=performance.now();stepRemainder=0;frame=requestAnimationFrame(tickTransition);return true;
  }
  function tickTransition(now){
    if(phase!=="transition"||!transition)return;
    transition.age+=Math.min(.065,Math.max(0,(now-last)/1000));last=now;
    if(transition.age>=2.55){
      stageIndex++;stageElapsed=0;stageStartScore=score;speed=stages[stageIndex].speed;spawn=speed*.90;spawnCount=0;previousKind="";lastFish="";previousCoral="";sameKind=0;
      transition=null;phase="playing";stepRemainder=0;last=now;updateStage();draw();frame=requestAnimationFrame(tick);return;
    }
    draw();frame=requestAnimationFrame(tickTransition);
  }
  const lerp=(a,b,t)=>a+(b-a)*t;
  const easeOut=t=>1-(1-t)**3;
  const smooth=t=>t*t*(3-2*t);
  function shuffle(list){
    const a=list.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  function nextQuestion(){
    // 한 바퀴 섞어서 전부 출제한 뒤에만 반복, 정답 위치도 섞는다.
    if(!questionBag.length)questionBag=shuffle(questions);
    const original=questionBag.pop(),correct=original.a[original.correct],a=shuffle(original.a);
    return {...original,a,correct:a.indexOf(correct)};
  }
  function runningBob(){
    return (phase==="playing"||phase==="transition")&&elevation<=0&&!down?Math.abs(Math.sin(distance*.067))*2.7:0;
  }
  function catchNet(){
    if(phase==="playing"&&cooldown<=0&&swing<=0){swing=SWING_TIME;cooldown=SWING_COOLDOWN;caughtThisSwing=false;catchButton.setAttribute("aria-pressed","true");}
  }
  // 짧게 젖히고, 0.12초에 휙 내려친 다음 다시 손목 쪽으로 당긴다.
  function swingPose(progress){
    if(progress<=0)return {angle:-1.78,arm:0};
    if(progress<.10){const t=smooth(progress/.10);return {angle:lerp(-1.78,-2.12,t),arm:lerp(0,-.17,t)};}
    if(progress<.48){const t=easeOut((progress-.10)/.38);return {angle:lerp(-2.12,-.22,t),arm:lerp(-.17,.43,t)};}
    const t=smooth(clamp((progress-.48)/.52,0,1));
    return {angle:lerp(-.22,-1.78,t),arm:lerp(.43,0,t)};
  }
  function netPose(progress=swing>0?1-swing/SWING_TIME:0){
    const duck=down&&elevation<=0,sy=duck?.20:.35;
    let pose=swingPose(progress);
    if(phase==="caught"&&captureFx){
      const t=easeOut(clamp(captureFx.age/CATCH_TIME,0,1));
      pose={angle:lerp(captureFx.pose.angle,-1.78,t),arm:lerp(captureFx.pose.arm,0,t)};
    }
    // 원본 오른팔을 어깨에 고정해 회전한다. 그물 손잡이는 같은 손 위치를 따라간다.
    const a=pose.arm,dx=416-359,dy=479-505;
    const hx=359+dx*Math.cos(a)-dy*Math.sin(a),hy=505+dx*Math.sin(a)+dy*Math.cos(a);
    const px=playerX+(hx-290)*.35,py=ground-elevation-runningBob()+(hy-646)*sy;
    const length=duck?72:81;
    return {px,py,angle:pose.angle,arm:pose.arm,length,x:px+length*Math.cos(pose.angle),y:py+length*Math.sin(pose.angle),r:25};
  }
  // 2026-12-28 사용자 "수산물 빈도를 좀 더 늘려줘. 다양한 종류와 함께": 얌전한 생물은 둘이 같이 나오거나 산호 위에도 떠 있다.
  const FRIEND_CHANCE=.35, OVER_CORAL_CHANCE=.35;
  // 그 바다의 생물을 섞어 한 바퀴 다 내보낸 뒤 다시 섞는다. 그래서 모든 종류가 고르게 나온다.
  function pickFish(attack){
    const key=stageIndex+(attack?"!":"");
    if(!fishBags[key]?.length){
      const bag=shuffle(species.filter(sp=>sp.stage===stageIndex&&!!sp.attack===attack));
      if(bag.length>1&&bag.at(-1).id===lastFish)bag.unshift(bag.pop());
      fishBags[key]=bag;
    }
    const sp=fishBags[key].pop();lastFish=sp.id;return sp;
  }
  function addFish(x,attack,high=Math.random()<.24+stageIndex*.12){
    const sp=pickFish(attack);if(attack)high=false; // 덤비는 생물은 땅에서도 잡을 수 있는 높이로만
    // 낮은 수산물은 서 있는 그물에 닿고, 높은 수산물은 점프 포획을 유도한다.
    const o={kind:"fish",name:sp.id,x,w:sp.w,h:sp.h,clearance:high?rand(173,205):rand(130,143),wave:rand(0,6.28),bob:1.5+stageIndex*2,high,attack,quiz:Math.random()<QUIZ_CHANCE};
    obstacles.push(o);return o;
  }
  function createObstacle(){
    const d=difficulty(),st=stages[stageIndex];
    let kind=spawnCount===0?"coral":spawnCount===1?"fish":Math.random()<st.fish?"fish":"coral";
    if(previousKind===kind&&sameKind>=(kind==="fish"?3:2))kind=kind==="fish"?"coral":"fish";
    sameKind=kind===previousKind?sameKind+1:1;previousKind=kind;spawnCount++;
    const x=W+95;
    if(kind==="fish"){
      const o=addFish(x,Math.random()<ATTACK_CHANCE);
      if(!o.attack&&Math.random()<FRIEND_CHANCE){ // 다른 종류가 다른 높이로 뒤따른다. 큰 생물끼리 겹치지 않게 몸길이만큼 띄운다
        const f=addFish(x,false,!o.high);f.x+=Math.max(rand(.30,.42)*speed,(o.w+f.w)*.5+12);
      }
    }else{
      const choices=coralTypes.filter(t=>t.type!==previousCoral&&!(stageIndex===2&&t.type==="greenkelp"));
      const type=choices[Math.floor(Math.random()*choices.length)];previousCoral=type.type;
      // 느린 출발 직후에는 큰 산호를 넘을 타이밍이 0.06초뿐이라, 가장 큰 크기를 80%에서 시작해 속도가 오르면 원래대로 키운다. (2026-12-28)
      const grow=stageIndex?1:clamp(.8+.2*(speed-START_SPEED)/(st.max-START_SPEED),.8,1);
      const w=rand(type.w[0],type.w[1]*grow),h=Math.min(89,rand(type.h[0],type.h[1]*grow)+stageIndex*1.5);
      obstacles.push({kind:"coral",x,w,h,type:type.type,tone:type.tone});
      if(spawnCount>2&&Math.random()<OVER_CORAL_CHANCE)addFish(x+rand(-.05,.12)*speed,false,true);
    }
    // 단계마다 총 등장 빈도를 약 30–40% 증가시키되 연속 산호는 정상 점프 후 착지할 시간 보장.
    let gap=rand(st.gap[0]+.10*(1-d),st.gap[1]+.05*(1-d));
    if(kind==="coral")gap=Math.max(gap,.79);
    spawn=speed*gap;
  }
  function fishY(o){return ground-(o.clearance??136)-o.h/2+Math.sin(elapsed*(2.4+stageIndex*.4)+(o.wave||0))*(o.bob??2);}
  function obstacleRect(o){
    const y=fishY(o);return {l:o.x-o.w*.42,r:o.x+o.w*.42,t:y-o.h*.43,b:y+o.h*.47};
  }
  // 그물의 실루엣은 화면에 그리는 원본 마스크 좌표와 동일하다. 잡기 판정에는 망(머리)만 쓴다.
  const netHead=[[180,91],[193,83],[230,80],[264,68],[267,51],[277,44],[286,46],[296,59],[299,82],[295,105],[291,119],[278,113],[269,116],[241,120],[213,112],[193,104],[180,97]];
  function netPolygon(n){
    const a=n.angle+Math.PI/2,k=n.length/102,c=Math.cos(a),si=Math.sin(a);
    return netHead.map(([x,y])=>{
      const X=(x-290)*k,Y=(y-184)*k;return [n.px+X*c-Y*si,n.py+X*si+Y*c];
    });
  }
  function pointInRect([x,y],r){return x>=r.l&&x<=r.r&&y>=r.t&&y<=r.b;}
  function pointInPolygon([x,y],p){
    let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }return inside;
  }
  // 선분과 사각형의 교차: 120Hz 물리 스텝 사이의 그물 이동도 포함.
  function segmentRect(a,b,r){
    let lo=0,hi=1;for(const [v,d,min,max] of [[a[0],b[0]-a[0],r.l,r.r],[a[1],b[1]-a[1],r.t,r.b]]){
      if(Math.abs(d)<1e-9){if(v<min||v>max)return false;continue;}
      let t1=(min-v)/d,t2=(max-v)/d;if(t1>t2)[t1,t2]=[t2,t1];
      lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>hi)return false;
    }return true;
  }
  function polygonRect(p,r){
    if(p.some(a=>pointInRect(a,r)))return true;
    if([[r.l,r.t],[r.r,r.t],[r.r,r.b],[r.l,r.b]].some(a=>pointInPolygon(a,p)))return true;
    return p.some((a,i)=>segmentRect(a,p[(i+1)%p.length],r));
  }
  function netTouches(o,n,previous=n){
    const r=obstacleRect(o),p=netPolygon(n),q=netPolygon(previous);
    // 작은 안전 여유 없이 마스크와 장애물 영역이 실제로 교차할 때만 접촉.
    return polygonRect(p,r)||polygonRect(q,r)||p.some((a,i)=>segmentRect(a,q[i],r));
  }
  // 2026-12-28 사용자 "정확히 산호 테두리 정도만": 산호 그림에서 색이 있는 점들이 스폰지밥의 몸·다리 윤곽 안에 들어올 때만 충돌.
  // 손에 든 채는 산호에 닿아도 괜찮다.
  const coralPoints={};
  function solidPoints(type){
    if(coralPoints[type])return coralPoints[type];
    const img=coralAssets[type],n=28,out=[];
    const a=img?.width?img.getContext("2d").getImageData(0,0,img.width,img.height).data:null;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const u=(i+.5)/n,v=(j+.5)/n;
      if(a?a[(Math.floor(v*img.height)*img.width+Math.floor(u*img.width))*4+3]>110:Math.abs(u-.5)<.2+.2*v)out.push([u-.5,v-1]);
    }
    if(a)coralPoints[type]=out;
    return out;
  }
  function strideAngle(){
    return (phase==="playing"||phase==="transition")&&elevation<=0&&!down?Math.sin(distance*.067+(transition?.age||0)*19)*.60:elevation>0?.24:0;
  }
  function insidePlayer(x,y){
    // 화면 좌표 → 원본 그림 좌표. player()가 그리는 식을 거꾸로 푼 것이다.
    const X=(x-playerX)/.35+290,Y=(y-ground+elevation+runningBob())/(down&&elevation<=0?.20:.35)+646;
    if(X<170||X>395||Y<368||Y>655)return false;
    if(pointInPolygon([X,Y],bodyPath))return true;
    const s=strideAngle();
    return [[legRight,-s,312],[legLeft,s,245]].some(([leg,a,cx])=>{const c=Math.cos(a),n=Math.sin(a),dx=X-cx,dy=Y-568;return pointInPolygon([cx+dx*c+dy*n,568-dx*n+dy*c],leg);});
  }
  function hitsCoral(o){
    if(Math.abs(o.x-playerX)>o.w/2+45||elevation>o.h+5)return false;
    return solidPoints(o.type).some(([u,v])=>insidePlayer(o.x+u*o.w,ground+v*o.h));
  }
  // 덤비는 생물: 못 잡은 채 코앞까지 오면 갑자기 달려들어 하트 반 개를 깎고 달아난다. 달려드는 동안에도 잡을 수 있다.
  function moveFish(o,moved,dt){
    if(o.attack&&!o.flee&&!o.lunge&&o.x-o.w*.42<playerX+30)o.lunge={t:0,x:o.x,y:fishY(o)};
    if(o.lunge){
      const l=o.lunge;l.t=Math.min(1,l.t+dt/ATTACK_TIME);const k=l.t*l.t;
      o.x=lerp(l.x,playerX+o.w*.34,k);o.bob=0;o.clearance=ground-lerp(l.y,ground-elevation-(down&&elevation<=0?28:52),k)-o.h/2;
      if(l.t===1){o.lunge=null;o.flee=true;loseHeart(byId[o.name].name+" 공격 · 하트 반 개",.5);if(hearts<=0)finish(byId[o.name].name+"의 공격에 하트를 모두 잃었어!");}
    }else{o.x-=moved+(o.flee?260*dt:0);if(o.flee)o.clearance+=260*dt;}
  }
  function checkCatch(o,n,previous){
    if(o.kind!=="fish"||o.flee||swing<=0||caughtThisSwing)return false;
    const progress=1-swing/SWING_TIME;if(progress<.06||progress>.85)return false;
    return netTouches(o,n,previous);
  }
  function catchFish(o){
    const sp=byId[o.name];if(!sp)return;
    catches[sp.id]=(catches[sp.id]||0)+1;bonus+=sp.points;
    fishFx.push({x:playerX+55,y:ground-elevation-90,age:0,points:sp.points,name:sp.name});
  }
  function beginCapture(o,pose){
    caughtThisSwing=true;phase="caught";obstacles=obstacles.filter(b=>b!==o);
    captureFx={o,pose,age:0,startX:o.x,startLift:ground-fishY(o)};
    last=performance.now();stepRemainder=0;draw();frame=requestAnimationFrame(tickCapture);
  }
  function tickCapture(now){
    if(phase!=="caught"||!captureFx)return;
    const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;captureFx.age+=dt;
    if(captureFx.age>=CATCH_TIME){const o=captureFx.o;captureFx=null;if(o.quiz===false)keepFish(o);else askQuestion(o);return;}
    draw();frame=requestAnimationFrame(tickCapture);
  }
  // 문제가 없는 생물: 생물 점수와 도감만 얻고 바로 이어서 달린다.
  function keepFish(o){
    catchFish(o);score=Math.floor(distance/13)+bonus;el("sgScore").textContent=String(score);saveCatchRecord();
    swing=0;cooldown=0;catchButton.setAttribute("aria-pressed","false");phase="playing";stepRemainder=0;last=performance.now();updateStage();
    if(!maybeAdvance())frame=requestAnimationFrame(tick);
  }
  // 채점 표시: 정답은 빨간 O, 오답은 빨간 X와 창 흔들림 (2026-12-28 사용자 요청)
  const MARKS={right:'<svg viewBox="0 0 100 100"><path d="M55 9C27 6 9 27 10 52c1 25 20 40 42 39 24-1 40-19 39-42C90 25 73 9 47 12"/></svg>',wrong:'<svg viewBox="0 0 100 100"><path d="M15 13Q48 46 87 88"/><path d="M86 11Q54 44 13 89"/></svg>'};
  function showMark(kind){
    quiz.classList.remove("right","wrong");el("sgMark").innerHTML=kind?MARKS[kind]:"";if(kind)quiz.classList.add(kind);
  }
  function askQuestion(o){
    showMark("");
    phase="quiz";currentQuestion=nextQuestion();currentEncounter={o};answered=false;quizBorn=performance.now();
    cancelAnimationFrame(frame);frame=0;stepRemainder=0;
    obstacles=obstacles.filter(b=>b!==o);swing=0;catchButton.setAttribute("aria-pressed","false");
    const sp=byId[o.name];
    el("sgQuizAnimal").src=fishAssets[o.name]?.toDataURL?.()||sp.file;
    el("sgQuizAnimal").alt=sp.name;
    el("sgQuizName").textContent=sp.name+"의 수학 문제";
    el("sgQuizReward").textContent="+1,000점 + 포획 "+sp.points+"점";
    el("sgQuestion").textContent=currentQuestion.q;el("sgFeedback").textContent="";updateHearts();
    answers.replaceChildren();
    currentQuestion.a.forEach((value,i)=>{
      const b=document.createElement("button");b.className="sg-answer";b.type="button";
      b.textContent=(i+1)+". "+value;b.addEventListener("click",()=>answerQuestion(i));answers.append(b);
    });
    quiz.hidden=false;quiz.focus({preventScroll:true});draw();
  }
  function answerQuestion(index){
    if(phase!=="quiz"||answered||!currentQuestion||!currentEncounter||performance.now()-quizBorn<300)return;
    if(!Number.isInteger(index)||index<0||index>=currentQuestion.a.length)return;
    answered=true;const correct=index===currentQuestion.correct,{o}=currentEncounter;
    if(correct){
      bonus+=1000;catchFish(o);score=Math.floor(distance/13)+bonus;
      el("sgScore").textContent=String(score);updateStage();saveCatchRecord();
    }else loseHeart("오답 · 하트 −1");
    el("sgFeedback").textContent=correct?"정답! 포획 성공 +"+(1000+byId[o.name].points).toLocaleString("ko-KR")+"점":"정답: "+currentQuestion.a[currentQuestion.correct]+" · 하트 −1";
    showMark(correct?"right":"wrong");
    [...answers.children].forEach((b,i)=>{b.disabled=true;if(i===currentQuestion.correct)b.classList.add("correct");else if(i===index)b.classList.add("wrong");});
    quizTimer=setTimeout(()=>{
      if(phase!=="quiz")return;
      quiz.hidden=true;currentQuestion=null;currentEncounter=null;
      if(hearts<=0){finish("하트를 모두 잃었어!");draw();return;}
      cooldown=0;phase="playing";stepRemainder=0;last=performance.now();updateStage();if(!maybeAdvance())frame=requestAnimationFrame(tick);
      canvas.focus({preventScroll:true});
    },correct?RIGHT_WAIT:WRONG_WAIT);
  }
  // 렌더 프레임과 분리한 짧은 물리 스텝으로 빠른 장애물이 판정 사이를 통과하는 것을 방지한다.
  function step(dt){
    const priorNet=netPose(),st=stages[stageIndex];elapsed+=dt;stageElapsed+=dt;speed=Math.min(st.max,st.speed+stageElapsed*st.accel);
    const moved=speed*dt;distance+=moved;score=Math.floor(distance/13)+bonus;
    if(elevation>0||velocity>0){velocity-=(velocity>0?GRAVITY:FALL_GRAVITY)*dt;elevation+=velocity*dt;if(elevation<=0){elevation=0;velocity=0;}}
    if(swing>0){swing=Math.max(0,swing-dt);if(!swing)catchButton.setAttribute("aria-pressed","false");}
    cooldown=Math.max(0,cooldown-dt);damageFlash=Math.max(0,damageFlash-dt);for(const f of fishFx)f.age+=dt;fishFx=fishFx.filter(f=>f.age<.85);
    spawn-=moved;if(spawn<=0)createObstacle();
    for(const o of obstacles){if(o.kind==="fish")moveFish(o,moved,dt);else o.x-=moved;}
    if(phase!=="playing")return;
    obstacles=obstacles.filter(o=>o.x+o.w/2> -24);
    const pose=netPose();
    // 산호: 그림 모양대로 몸에 닿으면 하트 반 개 차감(2026-12-28 사용자 "산호초에 닿으면 반칸만"). 같은 산호는 즉시 제거해 중복 차감 방지.
    const coralHit=obstacles.find(o=>o.kind==="coral"&&hitsCoral(o));
    if(coralHit){
      obstacles=obstacles.filter(o=>o!==coralHit);loseHeart("산호 충돌 · 하트 반 개",.5);
      if(hearts<=0){finish("산호에 부딪혀 하트를 모두 잃었어!");return;}
    }
    // 수산물: Z로 휘둘러 망에 닿을 때만 잡힌다. 몸이나 가만히 든 채에 닿는 것은 그냥 지나간다. (2026-12-28 사용자 "자동으로 낚아채지는 것은 막아주고")
    const captured=obstacles.filter(o=>checkCatch(o,pose,priorNet)).sort((a,b)=>Math.abs(a.x-pose.x)-Math.abs(b.x-pose.x))[0];
    if(captured){beginCapture(captured,pose);return;}
    maybeAdvance();
  }
  function tick(now){
    if(phase!=="playing")return;
    const dt=Math.min(.085,Math.max(0,(now-last)/1000));last=now;
    stepRemainder+=dt;
    const fixed=1/120;
    while(stepRemainder>=fixed&&phase==="playing"){stepRemainder-=fixed;step(fixed);}
    el("sgScore").textContent=String(score);updateStage();draw();
    if(phase==="playing")frame=requestAnimationFrame(tick);
  }

  // 자체 제작 배경은 화면 비율에 맞춰 가득 채우고, 산호와 물방울은 별도의 게임 객체로 그린다.
  function cover(img){
    const k=Math.max(W/img.naturalWidth,H/img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k;
    ctx.drawImage(img,(W-w)/2,(H-h)/2,w,h);
  }
  function backdrop(){
    ctx.fillStyle="#58bed0";ctx.fillRect(0,0,W,H);
    if(background?.complete&&background.naturalWidth)cover(background);
    else{
      const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,"#56bac8");grad.addColorStop(.78,"#acdfd4");grad.addColorStop(1,"#e3c68d");
      ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    }
    // 캐릭터가 뛰는 모래 길. 수평선과 모래 색을 배경의 원래 해저 지면에 맞춘다.
    const grad=ctx.createLinearGradient(0,ground-2,0,H);
    if(background?.complete&&background.naturalWidth){grad.addColorStop(0,"rgba(237,210,154,.02)");grad.addColorStop(1,"rgba(202,168,117,.17)");}
    else{grad.addColorStop(0,"#edd29a");grad.addColorStop(1,"#caa875");}
    ctx.fillStyle=grad;ctx.fillRect(0,ground-1,W,H-ground+1);
    if(stageIndex>0){
      const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,stageIndex===1?"rgba(2,39,95,.60)":"rgba(1,7,31,.96)");
      g.addColorStop(.73,stageIndex===1?"rgba(4,67,118,.45)":"rgba(1,14,42,.89)");g.addColorStop(1,stageIndex===1?"rgba(13,41,79,.52)":"rgba(3,10,27,.91)");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ctx.fillStyle=stageIndex===1?"#285b75":"#1a2b42";ctx.beginPath();ctx.moveTo(0,ground);ctx.lineTo(W,ground);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
      const ray=ctx.createLinearGradient(0,0,0,ground);ray.addColorStop(0,stageIndex===1?"rgba(104,210,235,.25)":"rgba(20,68,116,.15)");ray.addColorStop(1,"transparent");ctx.fillStyle=ray;ctx.beginPath();ctx.moveTo(W*.2,0);ctx.lineTo(W*.34,0);ctx.lineTo(W*.7,ground);ctx.lineTo(W*.05,ground);ctx.fill();
    }
    ctx.fillStyle=stageIndex===2?"#34445b":stageIndex===1?"#477b8c":"#c5a981";for(let i=0;i<35;i++){const x=((i*86-distance*.76)%(W+90)+W+90)%(W+90)-45;const y=ground+12+(i*23)%(Math.max(18,H-ground-22));ctx.beginPath();ctx.ellipse(x,y,3+(i%3),1.5,0,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle="rgba(243,255,252,.34)";for(let i=0;i<14;i++){let x=((i*133-distance*.10)%(W+60)+W+60)%(W+60)-30;let y=H*.15+((i*67-elapsed*8)%(H*.58)+H*.58)%(H*.58);ctx.beginPath();ctx.arc(x,y,2+i%4,0,Math.PI*2);ctx.fill();}
  }
  function coral(o){
    const actual=coralAssets[o.type];
    if(actual?.width){
      ctx.save();ctx.fillStyle="rgba(22,38,48,.20)";ctx.beginPath();ctx.ellipse(o.x,ground+2,o.w*.47,4,0,0,Math.PI*2);ctx.fill();
      if(stageIndex===2){ctx.shadowColor="rgba(111,169,197,.30)";ctx.shadowBlur=3;}
      ctx.drawImage(actual,o.x-o.w/2,ground-o.h,o.w,o.h);ctx.restore();return;
    }
    ctx.save();ctx.translate(o.x,ground);ctx.scale(o.w/70,o.h/80);
    ctx.lineJoin="round";ctx.lineCap="round";
    const dark=stageIndex===2?"#252747":"#604b58",tone=o.tone||"#ef806d";
    const shade=ctx.createLinearGradient(-32,-57,32,-5);shade.addColorStop(0,"#fff0cb");shade.addColorStop(.22,tone);shade.addColorStop(.7,tone);shade.addColorStop(1,stageIndex===2?"#534c75":"#98596f");
    const stroke=(points,color,width)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.stroke();};
    const ellipse=(x,y,rx,ry,c,edge=dark)=>{ctx.fillStyle=c;ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();};
    ellipse(0,-2,33,7,stageIndex===2?"#39415c":"#8e8292");
    const type=o.type||"branch";
    if(type==="branch"){
      const b=[[[0,0],[1,-24],[-3,-50],[4,-76]],[[0,-20],[-17,-35],[-25,-54]],[[-17,-35],[-30,-39],[-34,-49]],[[0,-32],[15,-46],[23,-70]],[[13,-45],[28,-51],[33,-61]]];
      for(const [color,width] of [[dark,12],[tone,9],["#f9b69d",2]])for(const branch of b)stroke(branch,color,width);
    }else if(type==="tubes"){
      for(const [x,h,w] of [[-23,47,11],[0,78,13],[23,60,10]]){
        const bend=x*.20;
        ctx.fillStyle=shade;ctx.strokeStyle=dark;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-w*.62,0);ctx.bezierCurveTo(x-w*.8,-h*.33,x-w*1.2+bend,-h*.73,x-w+bend,-h);ctx.quadraticCurveTo(x+bend,-h-7,x+w+bend,-h);ctx.bezierCurveTo(x+w*1.2+bend,-h*.68,x+w*.7,-h*.29,x+w*.64,0);ctx.closePath();ctx.fill();ctx.stroke();ellipse(x+bend,-h,w,5,"#694463");
        for(let i=1;i<=3;i++)ellipse(x+(i%2?3:-3)+bend*i/4,-h*i/4,2.4,3.7,"#f4c778",tone);
      }
    }else if(type==="fan"){
      for(let i=-4;i<=4;i++){
        const x=i*7.6,y=-78+Math.abs(i)*5;const b=[[0,0],[x*.64,-28],[x,y]];
        stroke(b,dark,7);stroke(b,tone,4);if(i!==0)stroke([[x*.64,-28],[x*1.1,-45],[x,y]],tone,2.3);
      }
      for(let j=1;j<=3;j++){ctx.strokeStyle="#e8a2b6";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,31*j/3,74*j/3,0,Math.PI,Math.PI*2);ctx.stroke();}
    }else if(type==="mound"){
      for(const [x,y,rx,ry] of [[-23,-19,12,20],[-5,-38,15,38],[16,-29,13,30],[29,-12,8,15],[-18,-52,11,24],[15,-65,10,13]]){
        ellipse(x,y,rx,ry,shade);ellipse(x-2,y-3,3,4,"#ddd6f3",tone);
      }
    }else if(type==="leaf"){
      for(const [x,h,bend] of [[-16,64,-17],[2,80,8],[19,61,16]]){
        ctx.fillStyle=tone;ctx.strokeStyle=dark;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x-3,0);ctx.bezierCurveTo(x-20,-h*.38,x+bend+16,-h*.72,x+bend,-h);ctx.bezierCurveTo(x+bend+30,-h*.51,x+11,-h*.2,x+3,0);ctx.closePath();ctx.fill();ctx.stroke();stroke([[x,0],[x+bend*.3,-h*.38],[x+bend,-h]],"#c4dc91",1.7);
      }
    }else if(type==="spiral"){
      for(const [x,h,sgn] of [[-17,77,-1],[18,65,1],[0,48,1]]){
        ctx.strokeStyle=dark;ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x*.5,0);ctx.quadraticCurveTo(x,-h*.6,x,-h*.8);ctx.arc(x+sgn*9,-h*.8,9,sgn===1?Math.PI:0,sgn===1?Math.PI*2:Math.PI,sgn!==1);ctx.stroke();
        ctx.strokeStyle=tone;ctx.lineWidth=5;ctx.stroke();
      }
    }else{
      for(let i=0;i<7;i++){const x=-27+i*9,h=48+Math.sin(i*1.6)*20;ctx.strokeStyle=dark;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x*.5,-8);ctx.quadraticCurveTo(x*1.05,-h*.48,x,-h);ctx.stroke();ctx.strokeStyle=tone;ctx.lineWidth=5;ctx.stroke();ellipse(x,-h,4.5,6,"#f7d7e0",dark);}
      ellipse(0,-7,23,10,"#98649a");
    }
    ctx.restore();
  }
  // 사용자가 보낸 원본 그림을 실시간 마스킹한다. 몸/두 다리를 독립적으로 움직인다.
  // 원본이 736×736인 기준 좌표. 원본 이미지 자체는 압축하거나 새로 그리지 않는다.
  const bodyPath=[[178,388],[185,377],[197,374],[209,379],[218,373],[230,375],[245,369],[258,372],[271,369],[284,373],[297,370],[314,375],[327,370],[341,374],[355,369],[362,375],[360,393],[365,404],[361,421],[364,435],[361,449],[364,465],[359,480],[361,494],[362,511],[357,527],[354,550],[352,558],[326,563],[309,565],[306,575],[284,578],[265,573],[242,574],[232,562],[217,563],[218,578],[209,593],[203,592],[195,580],[195,561],[190,551],[191,530],[187,513],[182,496],[183,477],[179,456],[182,438],[178,423],[180,409]];
  const armPath=[[356,491],[361,489],[370,494],[378,503],[377,509],[389,516],[395,508],[400,493],[397,481],[398,471],[407,463],[417,462],[425,467],[430,479],[429,488],[421,493],[414,493],[410,504],[400,521],[391,524],[382,521],[369,515],[365,522],[358,520],[353,514],[353,503]];
  const legLeft=[[235,557],[259,557],[267,567],[261,575],[251,578],[251,622],[264,623],[276,630],[277,638],[270,645],[253,645],[240,640],[235,632],[234,620],[240,616],[240,578],[232,571]];
  const legRight=[[294,557],[319,557],[325,567],[320,575],[315,577],[314,620],[328,621],[339,626],[344,635],[341,643],[332,646],[315,645],[304,639],[300,632],[302,623],[306,619],[307,577],[296,574]];
  // 하트가 깎였을 때 겹쳐 그릴 빨간 스폰지밥 (2026-12-28 사용자 요청)
  let redSprite=null;
  function makeRed(){
    const c=document.createElement("canvas");c.width=c.height=736;const g=c.getContext("2d");
    g.drawImage(sprite,0,0,736,736);g.globalAlpha=.72;g.fillStyle="#ff1f2b";g.fillRect(0,0,736,736);return c;
  }
  function part(points,angle=0,cx=0,cy=0,img=sprite){
    ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.translate(-cx,-cy);
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
    ctx.drawImage(img,0,0,736,736);ctx.restore();
  }
  function drawNet(n){
    // 빠른 내리치기 동안만 그물 뒤로 짧은 궤적을 남긴다.
    const progress=swing>0?1-swing/SWING_TIME:0;
    if(phase==="playing"&&progress>.17&&progress<.54){
      ctx.save();ctx.lineCap="round";
      for(let i=0;i<5;i++){
        const a=netPose(Math.max(.14,progress-.035*(i+1))),b=netPose(Math.max(.14,progress-.035*i));
        ctx.strokeStyle="rgba(255,249,211,"+(.34-i*.052)+")";ctx.lineWidth=6-i*.8;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
      ctx.restore();
    }
    if(netAsset?.width){
      ctx.save();ctx.translate(n.px,n.py);ctx.rotate(n.angle+Math.PI/2);const k=n.length/102;ctx.scale(k,k);ctx.drawImage(netAsset,176-290,42-184);ctx.restore();return;
    }
    ctx.save();ctx.translate(n.px,n.py);ctx.rotate(n.angle);
    ctx.lineCap="round";ctx.strokeStyle="#7a4e26";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(n.length-27,0);ctx.stroke();
    ctx.strokeStyle="#eab859";ctx.lineWidth=4;ctx.stroke();
    ctx.save();ctx.translate(n.length,0);ctx.rotate(Math.PI/2);
    ctx.fillStyle="rgba(214,249,242,.20)";ctx.beginPath();ctx.ellipse(0,0,22,30,0,0,Math.PI*2);ctx.fill();ctx.save();ctx.clip();
    ctx.strokeStyle="rgba(235,254,247,.86)";ctx.lineWidth=1.5;
    for(let i=-56;i<=56;i+=12){ctx.beginPath();ctx.moveTo(i,-33);ctx.lineTo(i+39,33);ctx.stroke();ctx.beginPath();ctx.moveTo(i,33);ctx.lineTo(i+39,-33);ctx.stroke();}
    ctx.restore();ctx.strokeStyle="#7a4e26";ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(0,0,22,30,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle="#f2c56c";ctx.lineWidth=4;ctx.stroke();ctx.restore();ctx.restore();
  }
  function player(){
    const duck=down&&elevation<=0,stride=strideAngle();
    const y=ground-elevation-runningBob(),n=netPose();
    ctx.fillStyle="rgba(64,68,46,.24)";ctx.beginPath();ctx.ellipse(playerX,ground+3,32-Math.min(12,elevation*.06),5,0,0,Math.PI*2);ctx.fill();
    drawNet(n);
    if(sprite?.complete&&sprite.naturalWidth){
      ctx.save();ctx.translate(playerX,y);ctx.scale(.35,duck?.20:.35);ctx.translate(-290,-646);
      const body=img=>{part(legRight,-stride,312,568,img);part(legLeft,stride,245,568,img);part(bodyPath,0,0,0,img);part(armPath,n.arm,359,505,img);};
      body(sprite);
      if(damageFlash>0&&phase!=="quiz"){
        ctx.globalAlpha=phase==="over"?.8:.5+.5*Math.cos((1-damageFlash/HURT_TIME)*Math.PI*6);
        body(redSprite||=makeRed());ctx.globalAlpha=1;
      }
      ctx.restore();
    }else{
      ctx.fillStyle="#eacb4f";ctx.strokeStyle="#6d6642";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(playerX-28,y-84,56,75,10);ctx.fill();ctx.stroke();
    }
    if(phase==="caught"&&captureFx){
      const f=captureFx,t=easeOut(clamp(f.age/CATCH_TIME,0,1)),r=lerp(29,14,t);
      const w=f.o.w*lerp(1,.38,t),h=f.o.h*lerp(1,.38,t);
      fish({...f.o,x:lerp(f.startX,n.x,t),w,h},lerp(ground-f.startLift,n.y,t));
      ctx.save();ctx.strokeStyle="rgba(255,245,168,"+(1-t*.65)+")";ctx.lineWidth=2.6;
      for(let i=0;i<6;i++){const a=i*Math.PI/3+f.age;ctx.beginPath();ctx.moveTo(n.x+Math.cos(a)*(r+5),n.y+Math.sin(a)*(r+5));ctx.lineTo(n.x+Math.cos(a)*(r+14),n.y+Math.sin(a)*(r+14));ctx.stroke();}
      ctx.restore();
    }
  }
  function fish(o,atY=null){
    const y=atY??fishY(o),img=fishAssets[o.name];
    if(img?.width){
      ctx.save();if(stageIndex===2){ctx.shadowColor="rgba(118,193,218,.72)";ctx.shadowBlur=4;}
      ctx.translate(o.x,y);if(o.lunge)ctx.rotate(-.5*o.lunge.t);ctx.drawImage(img,-o.w/2,-o.h/2,o.w,o.h);ctx.restore();
    }else{
      ctx.fillStyle="#3b7583";ctx.beginPath();ctx.ellipse(o.x,y,o.w*.38,o.h*.28,0,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.moveTo(o.x+o.w*.28,y);ctx.lineTo(o.x+o.w*.48,y-o.h*.36);ctx.lineTo(o.x+o.w*.48,y+o.h*.36);ctx.closePath();ctx.fill();
    }
  }
  // 덤비는 생물 머리 위 빨간 느낌표: 못 잡으면 공격한다는 예고
  function drawWarnings(){
    for(const o of obstacles){
      if(!o.attack||o.flee)continue;
      const y=fishY(o)-o.h/2-17,r=11*(1+.12*Math.sin(elapsed*14));
      ctx.save();ctx.fillStyle="#e0202c";ctx.strokeStyle="#fff";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(o.x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle="#fff";ctx.font="900 16px system-ui,sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("!",o.x,y+1);ctx.restore();
    }
  }
  function drawFishEffects(){
    for(const f of fishFx){const t=f.age/.85;ctx.save();ctx.globalAlpha=1-t;ctx.fillStyle="#ffed91";ctx.strokeStyle="#173a50";ctx.lineWidth=3;ctx.textAlign="center";ctx.font="bold 21px system-ui,sans-serif";ctx.strokeText("+"+f.points,f.x-45*t,f.y-20-44*t);ctx.fillText("+"+f.points,f.x-45*t,f.y-20-44*t);ctx.restore();}
  }
  function drawTransition(){
    const tr=transition,t=tr.age,house=houseAssets[tr.house];
    // 집이 오른쪽에서 나타나고 캐릭터가 출입구 쪽으로 달려 들어간다.
    const enter=clamp((t-.55)/1.20,0,1),scale=lerp(1,.46,easeOut(enter));
    const dest=W*.63,houseX=lerp(W+165,dest,easeOut(clamp(t/.85,0,1)));
    const h=tr.house==="rock"?170:250,w=house?.width?h*house.width/house.height:220;
    ctx.fillStyle="#203b4466";ctx.beginPath();ctx.ellipse(houseX,ground+4,w*.53,12,0,0,Math.PI*2);ctx.fill();
    if(house?.width)ctx.drawImage(house,houseX-w/2,ground-h,w,h);
    ctx.save();ctx.translate(lerp(playerX,houseX,easeOut(enter)),ground);ctx.scale(scale,scale);ctx.translate(-playerX,-ground);ctx.globalAlpha=1-clamp((enter-.65)/.35,0,1);player();ctx.restore();
    const fade=clamp((t-1.7)/.65,0,1);
    ctx.fillStyle="rgba(1,14,33,"+fade*.92+")";ctx.fillRect(0,0,W,H);
    ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fffae9";ctx.strokeStyle="#123142";ctx.lineWidth=5;ctx.font="800 25px system-ui,sans-serif";
    const label=(tr.from+1)+" → "+(tr.from+2)+"단계 · "+stages[tr.from+1].name;ctx.strokeText(label,W/2,H*.26);ctx.fillText(label,W/2,H*.26);
    ctx.font="bold 15px system-ui,sans-serif";const sub=tr.house==="rock"?"뚱이의 집으로 들어가는 중":"스폰지밥의 집으로 들어가는 중";ctx.strokeText(sub,W/2,H*.26+31);ctx.fillText(sub,W/2,H*.26+31);ctx.restore();
  }
  function draw(){
    if(phase==="closed"||!ctx)return;ctx.clearRect(0,0,W,H);backdrop();
    if(phase==="transition"&&transition){drawTransition();return;}
    if(phase==="ready"){
      coral({x:W*.48,w:54,h:72,type:"goldtube",tone:"#dc964c"});
      coral({x:W*.78,w:54,h:60,type:"whiteflower",tone:"#da7799"});
      coral({x:W*.91,w:55,h:82,type:"spiralred",tone:"#ba497c"});
      fish({kind:"fish",name:"clown",x:W*.63,w:byId.clown.w,h:byId.clown.h,clearance:137,wave:0});
      fish({kind:"fish",name:"orca",x:W*.86,w:byId.orca.w,h:byId.orca.h,clearance:189,wave:0});
    }
    for(const o of obstacles){if(o.kind==="coral")coral(o);else if(o.kind==="fish")fish(o);}player();drawWarnings();drawFishEffects();
    if(damageFlash>0&&phase!=="quiz"){
      ctx.save();ctx.globalAlpha=clamp(damageFlash/HURT_TIME,0,1);
      ctx.strokeStyle="rgba(228,67,79,.65)";ctx.lineWidth=9;ctx.strokeRect(4,4,W-8,H-8);
      ctx.font="bold 16px system-ui,sans-serif";ctx.textAlign="center";ctx.strokeStyle="#41313a";ctx.lineWidth=4;
      const tx=Math.max(playerX,ctx.measureText(damageText).width/2+14); // 좁은 폰에서 왼쪽이 잘리지 않게
      ctx.strokeText(damageText,tx,ground-elevation-165);ctx.fillStyle="#ffeddf";ctx.fillText(damageText,tx,ground-elevation-165);ctx.restore();
    }
  }

  el("sgSpeciesClose").addEventListener("click",()=>closeDetail());detail.addEventListener("click",e=>{if(e.target===detail)closeDetail();});
  startButton.addEventListener("click",start);el("sgClose").addEventListener("click",()=>location.replace("#room"));
  el("sgJump").addEventListener("pointerdown",e=>{e.preventDefault();jump();});
  el("sgJump").addEventListener("click",e=>{if(e.detail===0)jump();});
  duckButton.addEventListener("pointerdown",e=>{e.preventDefault();if(phase==="playing"){duckTouch=e.pointerId;duckButton.setPointerCapture(e.pointerId);setDuck(true);}});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])duckButton.addEventListener(type,e=>{if(e.pointerId===duckTouch){duckTouch=null;setDuck(false);}});
  duckButton.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();if(phase==="playing")setDuck(true);}});
  duckButton.addEventListener("keyup",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();setDuck(false);}});
  // 터치는 누르는 즉시 반응. 키보드로 버튼을 활성화할 때도 동작한다.
  catchButton.addEventListener("pointerdown",e=>{e.preventDefault();catchNet();});
  catchButton.addEventListener("click",e=>{if(e.detail===0)catchNet();});
  canvas.addEventListener("pointerdown",e=>{e.preventDefault();jump();});
  addEventListener("keydown",e=>{
    if(phase==="closed"||e.ctrlKey||e.metaKey||e.altKey)return;
    if(phase==="quiz"){
      if(!e.repeat&&/^[1-4]$/.test(e.key)){e.preventDefault();answerQuestion(Number(e.key)-1);}
      else if(e.code==="Space"&&e.target?.tagName!=="BUTTON")e.preventDefault();
      return;
    }
    if(!detail.hidden&&e.key==="Escape"){e.preventDefault();closeDetail();return;}
    if(phase==="caught"||phase==="over"||phase==="transition")return;
    if(e.code==="KeyZ"||["z","Z"].includes(e.key)){e.preventDefault();if(!e.repeat)catchNet();return;}
    if(e.target===el("sgClose")&&(e.key===" "||e.key==="Enter"))return;
    if([" ","ArrowUp","w","W"].includes(e.key)){e.preventDefault();if(!e.repeat)jump();}
    else if(["ArrowDown","s","S"].includes(e.key)){e.preventDefault();if(phase==="playing")setDuck(true);}
  });
  addEventListener("keyup",e=>{if(phase!=="closed"&&["ArrowDown","s","S"].includes(e.key)){e.preventDefault();setDuck(false);}});
  addEventListener("blur",()=>setDuck(false));
  addEventListener("resize",resize);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)setDuck(false);last=performance.now();stepRemainder=0;});
  window.spongeRun={open,close};
})();
