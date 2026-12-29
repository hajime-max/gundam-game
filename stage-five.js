(function(root){
'use strict';
root.StageFiveArt={
 capsule:['assets/magellan-small-capsule-right.png',1,1],
 earlyCharArt:['assets/sd-char-zaku-actions.png',5,2],
 musaiLaunch:['assets/musai-background-missile-launch-4frames.png',2,2],
 depthMissile:['assets/musai-depth-approach-missile-8frames.png',4,2],
 shipRecover:['assets/white-base-recover-v425.png',3,4],
 suitRecover:['assets/sd-gundam-cooling-to-normal-12frames.png',4,3],
 shipCooling:['assets/white-base-cooling-v425.png',3,4],
 moon:['assets/white-daytime-moon-lower-left-phase-v3.png',1,1],
 earth:['assets/earth-lower-screen-horizon-v2.png',1,1],
 landingSuit:['assets/sd-gundam-cooling-film-4frames.png',2,2],
 komusai:['assets/komusai-atmospheric-reentry-right.png',1,1],
 entryNew:['assets/sd-gundam-blue-film-continuation-12frames.png',4,3],
 coolingNew:['assets/sd-gundam-flame-orange-to-blue-12frames.png',4,3],
 hotRocks:['assets/reentry-hot-rocks-six-small-v2.png',3,2],
 entryGundam:['assets/gundam-atmospheric-reentry-heated-4frames-v2.png',2,2],
 entryZaku:['assets/zaku-atmospheric-reentry-heated-4frames-v2.png',2,2],
 burningZaku:['assets/zaku-reentry-disintegration-upper-left-12frames.png',4,3],
 entryWhiteBase:['assets/white-base-reentry-v425.png',2,2],
 bazookaChar:['assets/sd-char-zaku-bazooka-actions-12.png',4,3],
 lingeringBlast:['assets/bazooka-airburst-lingering-12frames.png',4,3],
 landingDeck:['assets/white-base-rear-landing-deck-v2.png',1,1]
};
root.createStageFive=function(api){
 const {W,H,ctx,images,sprite}=api;
 const HOT_ZONE_HEIGHT=125;
 const EARTH_RISE_SECONDS=12,EARTH_VOICE_START=4;
 const DESCENT_SECONDS=30,COOLING_SECONDS=6,COOLING_START=15,COOLING_TRANSITION=15,COOLING_VOICE_CUE=11;
 const bodyFrames={
 suitRecover:[[223.5,171,253],[223.5,171,253],[223.5,171,253],[223.5,171,253],[223.5,171,253],[223.5,171,253],[223.5,171,253],[223.5,171,253],[223.5,171,253],[223.5,171,253],[223.5,171,253],[223.5,171,253]],
 landingSuit:[[389,335,260],[338,335,260],[389,315,260],[338,315,260]],
 entryNew:[[225.5,166.5,244],[218.5,166,243],[213,166,243],[210,165.5,242],[222,179,237],[218.5,178.5,238],[214,179,237],[211,179,237],[222.5,173.5,248],[218.5,173.5,248],[215,173.5,248],[210.5,173.5,248]],
 coolingNew:[[224.5,165.5,242],[219,166,243],[215,168.5,248],[217.5,170.5,252],[223.5,171,253],[223.5,171,253],[220.5,171,253],[219,171,253],[223.5,171,253],[223.5,171,253],[223,171,253],[222.5,171,253]],
  entryGundam:[[395.5,338,241],[328.5,340,237],[395,310.5,240],[328,312.5,240]],
  coolingCenter:[[218.5,181,251],[219,180,251],[218.5,181,251],[218.5,180,251],
   [218.5,181,251],[219,180.5,250],[218,181,251],[217,180.5,250],
   [217,180.5,250],[219,180.5,250],[217,180.5,250],[219.5,180.5,250]]
 };
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const names={escort:'カプセル護衛',waves:'ムサイ援護ミサイル',char:'シャア / バズーカ爆風',retreat:'シャア撤退',reentryPrep:'クラウン / 大気圏突入準備',lastZaku:'突入直前 / 最後のザク',burnup:'ザク燃焼',descent:'大気圏突入',cooling:'冷却膜展開',breakthrough:'大気圏突破中',blueSky:'大気圏突破',landing:'ホワイトベースへ着艦',finish:'地球降下'};
 let phase,age,total,waveClock,missileClock,rockClock,ace,lastZaku,pod,hazards,projectiles,rocks;
 let budget,completed,notice,noticeUntil,entryAge,gritClock,coolingCue,landingY,landingDeckY,landingFuel,fuelDrops,fuelClock,earthCue,finishFade,skyShipStart,landingShipStart,skyAge,shipCoolingTime,arrivalClock,capsuleClock,earlyChar,earlyCue,capsuleResponse,missileWaves,wingDeath,earlyWings,crownScene,komScene;
 // Store the actual actors, projectiles and cue progress, including enemies removed from view.
 // Calling enter() on restoration would reissue voices and rewards and replace the current boss.
 function saveState(){
  return {phase,age,total,waveClock,missileClock,rockClock,ace,lastZaku,pod,hazards,projectiles,rocks,
   budget,completed,notice,noticeUntil,entryAge,gritClock,coolingCue,landingY,landingDeckY,landingFuel,
   fuelDrops,fuelClock,earthCue,finishFade,skyShipStart,landingShipStart,skyAge,shipCoolingTime,arrivalClock,
   capsuleClock,earlyChar,earlyCue,capsuleResponse,missileWaves,wingDeath,earlyWings,crownScene,komScene};
 }
 function loadState(s){
  ({phase,age,total,waveClock,missileClock,rockClock,ace,lastZaku,pod,hazards,projectiles,rocks,
   budget,completed,notice,noticeUntil,entryAge,gritClock,coolingCue,landingY,landingDeckY,landingFuel,
   fuelDrops,fuelClock,earthCue,finishFade,skyShipStart,landingShipStart,skyAge,shipCoolingTime,arrivalClock,
   capsuleClock,earlyChar,earlyCue,capsuleResponse,missileWaves,wingDeath,earlyWings,crownScene,komScene}=s);
 }
 function reset(bossOnly=false){
  phase=bossOnly?'char':'escort';age=total=0;waveClock=missileClock=rockClock=0;
  ace=lastZaku=null;pod={x:-90,y:H*.56,hp:10,max:10,failed:false};
  hazards=[];projectiles=[];rocks=[];budget=4;completed=false;notice='';noticeUntil=0;entryAge=0;gritClock=.6;coolingCue={};landingY=105;landingDeckY=H*.82;landingFuel=0;fuelDrops=[];fuelClock=2;earthCue={};finishFade=0;skyShipStart={x:150,y:150};landingShipStart=H*.82+35*350/540;skyAge=0;shipCoolingTime=-1;arrivalClock=0;capsuleClock=0;earlyChar=null;earlyCue={step:0,missiles:!api.storyVoice};capsuleResponse={started:false,done:false,lowerAge:0};missileWaves={number:0,next:0,remaining:0,shot:0,fired:0};wingDeath=null;earlyWings=[];crownScene=null;komScene=null;
 }
 function advanceArrival(dt){arrivalClock+=dt;}
 function say(text,duration=3){notice=text;noticeUntil=total+duration;}
 function spawn(kind,x,y,hp,extra={}){
  const e={type:'zaku',stage5Kind:kind,x,y,hp,max:hp,size:65,age:0,shot:1,paid:false,turrets:[],guards:[],...extra};api.add(e);return e;
 }
 function enter(next){
  phase=next;age=0;waveClock=missileClock=rockClock=0;api.clearThreats();
  projectiles=[];hazards=[];
  if(!['burnup','descent','cooling','breakthrough'].includes(next))rocks=[];
  api.setBoss(null);
  if(next==='char'){ace=spawn('char',W-180,130,64);ace.sortieAge=0;ace.duel={introDone:!api.storyVoice,index:0};api.setBoss(ace);say('炸裂後も残る爆風を避けろ',4);}
  if(next==='reentryPrep'){if(!crownScene)crownScene={x:W*.35-105,y:250,scale:.78,age:0,moveAge:4};crownScene.prep={x:crownScene.x,y:crownScene.y,scale:crownScene.scale};}
  if(next==='lastZaku'){if(ace){ace.recovery={};ace.recoveryX=ace.x;ace.recoveryY=ace.y;ace.boarding=0;ace.storyStep=api.storyVoice?'bright':'char';if(api.storyVoice)api.storyVoice('stage5BrightReturn');else api.recoveryVoice?.();}lastZaku=spawn('lastZaku',crownScene?.x??W+50,crownScene?.y??H*.46,80,{combatActive:!api.storyVoice,hpVisible:!api.storyVoice});api.setBoss(lastZaku);say('大気圏突入 — 最後のザクとの戦闘',4);}
  if(next==='descent'){api.clearPickups?.();say('斜め右下へ降下 — 燃える隕石を回避',4);}
  if(next==='cooling'){coolingCue.afterChar={};api.storyVoice?.('stage5CharAfterCooling');say('冷却完了 — 着艦準備',5);}
  if(next==='blueSky'){skyAge=0;skyShipStart={x:150,y:150+Math.min(entryAge*1.2,H*.5-150)};api.beginReliefMusic?.();fuelClock=1.5;api.clearPickups?.();say('推進用素材を回収 — 着艦時の落下を緩和',5);}
  if(next==='finish'){earthCue={};finishFade=0;}
  if(next==='landing'){landingShipStart=H*.82+35*350/540;fuelDrops=[];const p=api.player();landingY=p.y;landingDeckY=Math.min(H-12,Math.max(H*.82,p.y+12));api.stopTarget(p);say('左右操作のみ — 後部の青い着艦エリアを狙え',5);}
 }
 function spawnWave(){
  const y=145+Math.random()*(H-310);
  for(let i=0;i<3;i++)spawn('zaku',W+50+i*66,clamp(y+(i-1)*60,100,H-90),4,{base:y+(i-1)*60,wing:i});
 }
 function updateEarlyChar(dt){
  if(!['escort','waves'].includes(phase))return;
  if(!sequenceBusy()&&!earlyCue.step&&age>=2){earlyChar={x:W+70,y:H*.3,age:0,shot:.8,guard:0,cooldown:0,burst:0};earlyCue.step=1;earlyCue.voice={};for(let i=0;i<3;i++)earlyWings.push(spawn('charWing',W+140+i*65,H*.3+(i-1)*75,18,{wingIndex:i,capsuleHunter:i===0,shot:i===0?.4:2+i*.6}));api.storyVoice?.('stage5CharAttackOrder');}
  if(!sequenceBusy()&&earlyCue.step===1&&(api.storyFinished?api.storyFinished(earlyCue.voice,'stage5CharAttackOrder',dt):true)){earlyCue.step=2;earlyCue.voice={};api.storyVoice?.('stage5DrenMissileOrder');}
  if(!sequenceBusy()&&earlyCue.step===2&&(api.storyFinished?api.storyFinished(earlyCue.voice,'stage5DrenMissileOrder',dt):true)){earlyCue.step=3;earlyCue.missiles=true;}
  if(earlyCue.retreatVoice&&!earlyCue.retreatDone)earlyCue.retreatDone=api.storyFinished?api.storyFinished(earlyCue.retreatVoice,'stage5CharSpareRetreat',dt):true;
  if(!earlyChar)return;
  const e=earlyChar;e.age+=dt;e.shot-=dt;e.guard=Math.max(0,e.guard-dt);e.cooldown=Math.max(0,e.cooldown-dt);
  if(phase==='waves'&&age>27&&(!api.storyVoice||missileWaves.voiceDone&&crownScene?.voiceDone&&komScene?.defeated&&wingDeath?.done&&!api.voiceBusy?.())){if(!earlyCue.retreatVoice){earlyCue.retreatVoice={};api.storyVoice?.('stage5CharSpareRetreat');}e.x+=300*dt;if(e.x>W+90)earlyChar=null;return;}
  e.x+=(W*.81-e.x)*Math.min(1,dt*1.5);e.y=H*.32+Math.sin(e.age*.8)*85;
  const threat=(api.playerShots?.()||[]).some(q=>q.life>0&&Math.abs(q.x-e.x)<360&&Math.abs(q.y-e.y)<70);
  if(threat&&e.cooldown<=0){e.guard=.7;e.cooldown=1.8;e.burst=0;e.shot=.3;}
  if(e.guard>0)return;
  if(e.shot<=0&&e.x<W-40){if(!e.burst)e.aim=Math.atan2(api.player().y-e.y,api.player().x-e.x);if(api.fireAtAngle)api.fireAtAngle(e.x-24,e.y,200,e.aim+(Math.random()-.5)*.09);else api.fire(e.x-24,e.y,200,1);e.burst++;e.flash=.12;if(e.burst>=5){e.burst=0;e.shot=1.8;}else e.shot=.2;}
  e.flash=Math.max(0,(e.flash||0)-dt);
 }
 function supportShipX(){if(phase==='waves'){const t=clamp(age/8,0,1),k=t*t*(3-2*t);return 90+(W*.35-90)*k;}if(phase==='reentryPrep'){const t=clamp(age/4,0,1),k=t*t*(3-2*t);return W*.35+(-220-W*.35)*k;}return phase==='char'?W*.35:90;}
 function updateCrownScene(dt){
  if(!crownScene&&phase==='waves'&&pod.rescued&&missileWaves.voiceDone&&!sequenceBusy()&&!api.voiceBusy?.()){
   const e=earlyWings.find(e=>e.wingIndex===1&&e.hp>0&&!e.retreated);if(e){e.retreated=true;crownScene={x:e.x,y:e.y,fromX:e.x,fromY:e.y,age:0,scale:1,voice:{},voiceDone:false};api.storyVoice?.('stage5CrownBackgroundOrder');}
  }
  if(!crownScene||phase==='reentryPrep'||phase==='lastZaku'||phase==='burnup'||phase==='descent'||phase==='cooling'||phase==='breakthrough'||phase==='blueSky'||phase==='landing'||phase==='finish')return;const c=crownScene;c.age+=dt;
  if(!c.voiceDone)c.voiceDone=api.storyFinished?api.storyFinished(c.voice,'stage5CrownBackgroundOrder',dt):true;
  if(c.voiceDone)c.quietAge=(c.quietAge||0)+dt;
  const position=api.storyPosition?api.storyPosition(c.voice,'stage5CrownBackgroundOrder'):c.age;if(position>=14.1||c.voiceDone)c.orderGiven=true;if(c.orderGiven)c.moveAge=(c.moveAge||0)+dt;
  const t=clamp((c.moveAge||0)/4,0,1),k=t*t*(3-2*t),cx=supportShipX()-105,cy=250;c.x=c.fromX+(cx-c.fromX)*k;c.y=c.fromY+(cy-c.fromY)*k;c.scale=1-.22*k;
  if(t>=1){c.x=cx+Math.sin((c.moveAge-4)*1.4)*35;c.y=cy+Math.sin((c.moveAge-4)*2)*35;}
 }
 function updateKomScene(dt){
  if(!komScene&&crownScene?.voiceDone&&(crownScene.moveAge||0)>=4&&(crownScene.quietAge||0)>=1.5&&phase==='waves'&&!sequenceBusy()&&!api.voiceBusy?.()){
   const e=earlyWings.find(e=>e.wingIndex===2&&e.hp>0&&!e.retreated);if(e){komScene={e,active:true,voice:{},introDone:false,praisePending:false,praisePlayed:false,defeated:false};e.guard=0;e.komMode='dialogue';e.komClock=0;e.komTarget={x:api.player().x,y:api.player().y};api.storyVoice?.('stage5KomChargeDialogue');}
  }
  if(!komScene)return;const c=komScene;
  if(!c.introDone)c.introDone=api.storyFinished?api.storyFinished(c.voice,'stage5KomChargeDialogue',dt):true;
  if(c.introDone&&!c.firstStrikeStarted&&!c.defeated){c.firstStrikeStarted=true;c.e.guard=0;c.e.komTarget={x:api.player().x,y:api.player().y};const dx=c.e.komTarget.x-c.e.x,dy=c.e.komTarget.y-c.e.y,d=Math.hypot(dx,dy)||1;c.e.komVelocity={x:dx/d*600,y:dy/d*600};c.e.komMode='rush';c.e.komClock=Math.min(1.4,d/600+.1);c.praisePending=true;c.praiseDelay=.2;}
  if(c.praisePending)c.praiseDelay=Math.max(0,(c.praiseDelay||0)-dt);
  if(c.introDone&&c.praisePending&&c.praiseDelay<=0&&!c.praisePlayed&&!c.defeated&&!api.voiceBusy?.()){c.praisePlayed=true;c.praiseVoice={};api.storyVoice?.('stage5KomPraise');}
  if(c.praiseVoice&&!c.praiseDone)c.praiseDone=api.storyFinished?api.storyFinished(c.praiseVoice,'stage5KomPraise',dt):true;
 }
 function updateKomAttack(e,dt){
  if(!e.komMode||e.komMode==='dialogue')return;e.komClock-=dt;
  if(e.komMode==='windup'&&e.komClock<=0){const dx=e.komTarget.x-e.x,dy=e.komTarget.y-e.y,d=Math.hypot(dx,dy)||1;e.komVelocity={x:dx/d*600,y:dy/d*600};e.komMode='rush';e.komClock=Math.min(1.4,d/600+.1);}
  else if(e.komMode==='rush'){const x=e.x,y=e.y;e.x=clamp(e.x+e.komVelocity.x*dt,55,W-65);e.y=clamp(e.y+e.komVelocity.y*dt,85,H-110);const dx=e.x-x,dy=e.y-y,p=api.player(),t=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(p.x-x-dx*t,p.y-y-dy*t)<35+api.hitRadius())api.hit(28,1,e);if(e.komClock<=0){e.komMode='recover';e.komClock=1.1;}}
  else if(e.komMode==='recover'&&e.komClock<=0){e.komMode='windup';e.komClock=.65;e.komTarget={x:api.player().x,y:api.player().y};}
 }
 function sequenceBusy(){return !!(pod.rescue&&!pod.rescued||wingDeath?.playing&&!wingDeath.done);}
 function damagePod(){if(pod.rescue||pod.rescued||pod.inv>0)return;pod.hp=Math.max(0,pod.hp-1);pod.inv=.65;if(!pod.hp){pod.failed=true;pod.rescue=true;say('カプセル被弾 — ホワイトベースへ緊急避難',4);}}
 function hitCapsuleBullet(b,previous=b){if(!b.capsuleShot||phase!=='escort'||pod.rescued)return false;const dx=b.x-previous.x,dy=b.y-previous.y,t=clamp(((pod.x-previous.x)*dx+(pod.y-previous.y)*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(pod.x-previous.x-dx*t,pod.y-previous.y-dy*t)>28+(b.r||6))return false;damagePod();b.x=-100;return true;}
 function updateWingDeath(dt){
  if(!wingDeath)return;if(wingDeath.done){wingDeath.afterAge=(wingDeath.afterAge||0)+dt;return;}const d=wingDeath;
  if(d.voiceName==='stage5KomDeath'&&(!komScene?.introDone||komScene.praiseVoice&&!komScene.praiseDone))return;
  if(!d.playing&&(!api.storyVoice||missileWaves.number>=1&&(capsuleResponse.done||pod.rescued))&&!api.voiceBusy?.()&&!(pod.rescue&&!pod.rescued)){d.playing=true;d.voice={};api.storyVoice?.(d.voiceName||'stage5CapsuleAttackerDeath');}
  if(!d.playing)return;d.age+=dt;const position=api.storyPosition?api.storyPosition(d.voice,d.voiceName||'stage5CapsuleAttackerDeath'):d.age;
  if(api.storyFinished?api.storyFinished(d.voice,d.voiceName||'stage5CapsuleAttackerDeath',dt):d.age>=(d.duration||14.65))d.done=true;
  const burst=position-(d.burstAt??9);
  if(burst>=0||d.done){if(!d.burst){d.burst=true;d.e.retreated=true;api.explode(d.e.x,d.e.y,'#ffd395',36,'silent');}const bursts=[{at:.24,x:-23,y:15,size:28},{at:.58,x:24,y:-16,size:36},{at:.92,x:0,y:0,size:65},{at:1.13,x:-34,y:-24,size:28}];for(let i=0;i<bursts.length;i++)if(!d.fired[i]&&(burst>=bursts[i].at||d.done)){const b=bursts[i];d.fired[i]=true;api.explode(d.e.x+b.x,d.e.y+b.y,'#ffb36c',b.size,'silent');}}
 }
 function updateMissileWaves(dt){
  if(pod.rescue&&!pod.rescued)return;
  if(!['escort','waves'].includes(phase)||!earlyCue.missiles||phase==='escort'&&age<3)return;
  missileWaves.next-=dt;missileWaves.shot-=dt;
  if(missileWaves.number===1&&missileWaves.remaining===0&&missileWaves.next<=0&&api.storyVoice&&(!wingDeath?.done||(wingDeath.afterAge||0)<1.5)){if(!missileWaves.waitNotice){missileWaves.waitNotice=true;say('カプセルを狙うザクを撃破せよ',5);}missileWaves.remaining=3;missileWaves.shot=0;missileWaves.next=4;return;}
  if(missileWaves.remaining===0&&missileWaves.next<=0){missileWaves.number++;missileWaves.remaining=3;missileWaves.shot=0;missileWaves.next=4;say('ムサイ ミサイル 第'+missileWaves.number+'波',3);if(missileWaves.number===2)missileWaves.voiceQueued=true;}
  if(missileWaves.remaining>0&&missileWaves.shot<=0){fireMissile();missileWaves.remaining--;missileWaves.shot=.45;}
  if(missileWaves.voiceQueued&&!sequenceBusy()&&!api.voiceBusy?.()){missileWaves.voiceQueued=false;missileWaves.voice={};api.storyVoice?.('stage5SecondMissileWave');}
  if(missileWaves.voice&&!missileWaves.voiceDone)missileWaves.voiceDone=api.storyFinished?api.storyFinished(missileWaves.voice,'stage5SecondMissileWave',dt):true;
 }
 function fireMissile(){
  if(phase==='escort'&&!capsuleResponse.started){capsuleResponse.started=true;capsuleResponse.voice={};api.storyVoice?.('stage5CapsuleMissiles');}
  const ship={x:W-180,y:130,w:240},x=ship.x-ship.w*.284,y=ship.y+ship.w*200/380*.375,aimAtPod=phase==='escort'&&!pod.failed&&(missileWaves.fired++%2===1),p=aimAtPod?pod:api.player();
  projectiles.push({kind:'depthMissile',targetKind:aimAtPod?'capsule':'player',x,y,originX:x,originY:y,targetX:clamp(p.x+(Math.random()-.5)*90,65,W-65),targetY:clamp(p.y+(Math.random()-.5)*80,100,H-95),age:0,duration:2.2,trail:[]});
 }
 function hammerStops(x,y,r,oldX,oldY,needed=2){
  const defense=api.hammerDefense?.();
  if(!defense||defense.level<needed)return false;
  const dx=x-oldX,dy=y-oldY;
  const along=clamp(((defense.x-oldX)*dx+(defense.y-oldY)*dy)/(dx*dx+dy*dy||1),0,1);
  if(Math.hypot(defense.x-oldX-dx*along,defense.y-oldY-dy*along)>=r+14)return false;
  api.explode(x,y,'#ffdb97',7,'silent');
  return true;
 }
 function updateProjectiles(dt){
  for(const q of projectiles){
   q.age+=dt;
   if(q.kind==='depthMissile'){
    const oldX=q.x,oldY=q.y,t=clamp(q.age/q.duration,0,1),ease=t*t;
    q.x=q.originX+(q.targetX-q.originX)*ease;q.y=q.originY+(q.targetY-q.originY)*ease;
    q.trail.push({x:q.x,y:q.y});if(q.trail.length>12)q.trail.shift();
    if(t>.35&&hammerStops(q.x,q.y,9,oldX,oldY)){q.dead=true;continue;}
    if(t>=1){q.dead=true;hazards.push({kind:'musaiBlast',x:q.targetX,y:q.targetY,age:0,r:48});api.explode(q.targetX,q.targetY,'#ffb968',12,'silent');}
    continue;
   }
   if(q.kind==='missile'&&q.age<1.3){
    const target=q.target===pod?pod:api.player(),a=Math.atan2(q.vy,q.vx),desired=Math.atan2(target.y-q.y,target.x-q.x);
    const change=Math.atan2(Math.sin(desired-a),Math.cos(desired-a)),angle=a+clamp(change,-.55*dt,.55*dt);
    q.vx=Math.cos(angle)*220;q.vy=Math.sin(angle)*220;
   }
   const ox=q.x,oy=q.y;q.x+=q.vx*dt;q.y+=q.vy*dt;
   if(hammerStops(q.x,q.y,9,ox,oy)){q.dead=true;continue;}
   if(q.kind==='bazooka'&&q.age>=q.fuse){
    q.dead=true;
    if(hazards.length<6)hazards.push({x:q.targetX,y:q.targetY,age:0,r:50});
   }
   if(q.kind==='missile'&&phase==='escort'&&!pod.failed&&Math.hypot(q.x-pod.x,q.y-pod.y)<30){
    q.dead=true;pod.hp=Math.max(0,pod.hp-1);api.explode(q.x,q.y,'#ffb97a',10,'silent');
    if(!pod.hp){pod.failed=true;say('カプセル護衛失敗 — 戦闘を継続',4);}
   }
   const p=api.player(),dx=q.x-ox,dy=q.y-oy,t=clamp(((p.x-ox)*dx+(p.y-oy)*dy)/(dx*dx+dy*dy||1),0,1);
   if(!q.dead&&Math.hypot(p.x-ox-dx*t,p.y-oy-dy*t)<9+api.hitRadius()){api.hit(18,1);q.dead=true;}
  }
  projectiles=projectiles.filter(q=>!q.dead&&q.age<7&&q.x>-80&&q.x<W+100&&q.y>-100&&q.y<H+100);
  for(const h of hazards){h.age+=dt;if(hammerStops(h.x,h.y,h.r,h.x,h.y)){h.age=5;continue;}
   const active=h.kind==='musaiBlast'?h.age>.12&&h.age<.8:h.age>.18&&h.age<4.4;
   if(active&&Math.hypot(api.player().x-h.x,api.player().y-h.y)<h.r+api.hitRadius())api.hit(h.kind==='musaiBlast'?18:22,1);
   if(active&&h.kind==='musaiBlast'&&phase==='escort'&&!pod.failed&&!h.hitPod&&Math.hypot(pod.x-h.x,pod.y-h.y)<h.r+25){h.hitPod=true;damagePod();}
  }
  hazards=hazards.filter(h=>h.age<(h.kind==='musaiBlast'?1.1:4.9));
 }
 function destroyRock(r){if(r.erased)return;r.erased=true;if(Math.random()<(r.small?.18:.25)){if(r.small)api.material(r.x,r.y,1,1);else api.capsule(r.x,r.y);}}
 function updateRocks(dt){
  const intensity=['descent','cooling','breakthrough'].includes(phase)?Math.min(8,Math.floor(entryAge/10))/8:0;
  gritClock-=dt;rockClock-=dt;
  if(gritClock<=0&&(phase!=='breakthrough'||age<7)){
   const x=W+35,y=85+Math.random()*(H-170),p=api.player();
   const angle=Math.atan2(p.y-y,p.x-x),speed=(270+Math.random()*85+intensity*100)*.8;
   rocks.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:7,small:true,variant:Math.floor(Math.random()*6)});
   gritClock=phase==='breakthrough'?.65*(1+age*.8):['descent','cooling'].includes(phase)?.65-intensity*.35:.85;
  }
  if(['descent','cooling','breakthrough'].includes(phase)&&rockClock<=0&&(phase!=='breakthrough'||age<5)){
   const fromBottom=Math.random()<.4;
   const x=fromBottom?120+Math.random()*(W-180):W+65;
   const y=fromBottom?H+65:70+Math.random()*(H-140);
   const p=api.player();
   const angle=Math.atan2(p.y-y,p.x-x)+(Math.random()-.5)*.75;
   const speed=440+Math.random()*240+intensity*170;
   rocks.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:20+Math.random()*26,hp:3});
   rockClock=(.65+Math.random()*.4)*(1-intensity*.5)*(phase==='breakthrough'?1+age*.8:1)/.7;
  }
  for(const r of rocks){
   if(r.erased)continue;
   const x=r.x,y=r.y;r.x+=r.vx*dt;r.y+=r.vy*dt;
   if(r.small&&hammerStops(r.x,r.y,r.r,x,y,0)){destroyRock(r);continue;}
   if(!r.small&&(api.hammerDefense?.()?.power||0)>=3&&hammerStops(r.x,r.y,r.r,x,y,0)){destroyRock(r);continue;}
   const p=api.player(),dx=r.x-x,dy=r.y-y;
   const along=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
   if(Math.hypot(p.x-x-dx*along,p.y-y-dy*along)<r.r*.7+api.hitRadius())api.hit(r.small?1:24,1);
  }
  rocks=rocks.filter(r=>!r.erased&&r.x>-100&&r.x<W+150&&r.y>-100&&r.y<H+150);
 }
 function update(t,dt){
  if(completed||api.player().dying>0)return;
  age+=dt;total+=dt;if(['blueSky','landing','finish'].includes(phase))skyAge+=dt;
  if(heated()&&ace&&api.storyVoice){
   if(ace.storyStep==='charGap'){ace.dialogueGap-=dt;if(ace.dialogueGap<=0){ace.storyStep='char';api.storyVoice('stage5CharRecovery');}}
   const cues={bright:'stage5BrightReturn',char:'stage5CharRecovery',amuro:'stage5TellAmuro',crown:'stage5CrownFinal',scream:'stage5CrownScream'};
   const name=cues[ace.storyStep];
   if(name&&api.storyFinished(ace.recovery,name,dt)){
    if(ace.storyStep==='bright'){ace.storyStep='charGap';ace.dialogueGap=2;}
    else if(ace.storyStep==='char'){ace.storyStep='boarding';ace.recoveryDone=true;}
    else if(ace.storyStep==='amuro'){ace.storyStep='crownReady';lastZaku.hpVisible=true;lastZaku.combatActive=true;}
    else if(ace.storyStep==='crown'){ace.storyStep='scream';api.storyVoice('stage5CrownScream');lastZaku.hp=0;if(!lastZaku.paid){lastZaku.paid=true;api.score(1600);}enter('burnup');}
    else ace.storyStep='done';
   }
   if(ace.storyStep==='crownReady'&&lastZaku?.defeated){ace.storyStep='crown';api.storyVoice('stage5CrownFinal');}
   if(ace.storyStep==='boarding'&&ace.recovered){ace.storyStep='afterRetreatGap';ace.afterRetreatGap=5;}
   else if(ace.storyStep==='afterRetreatGap'){ace.afterRetreatGap-=dt;if(ace.afterRetreatGap<=0){ace.storyStep='amuro';api.storyVoice('stage5TellAmuro');}}
  }
  if(heated()&&ace&&!ace.recovered){
   if(!api.storyVoice&&!ace.recoveryDone)ace.recoveryDone=api.recoveryFinished?api.recoveryFinished(ace.recovery,dt):entryAge>=11.5;
   if(ace.recoveryDone){ace.boarding=Math.min(1,ace.boarding+dt/4);const t=ace.boarding,k=t*t*(3-2*t);ace.x=ace.recoveryX+(W-180-ace.recoveryX)*k;ace.y=ace.recoveryY+(130-ace.recoveryY)*k;if(t>=1)ace.recovered=true;}
  }
  if(shipCoolingTime>=0)shipCoolingTime+=dt;
  if(ace?.storyStep==='amuro'){const position=api.storyPosition?.(ace.recovery,'stage5TellAmuro')||0;if(position>=27.6)shipCoolingTime=Math.max(0,position-27.6);}
  if(phase==='lastZaku'&&lastZaku?.defeated){lastZaku.age+=dt;moveCrown(lastZaku,dt);}
  pod.inv=Math.max(0,(pod.inv||0)-dt);updateWingDeath(dt);
  updateCrownScene(dt);
  updateKomScene(dt);
  updateEarlyChar(dt);
  updateMissileWaves(dt);
  if(capsuleResponse.started&&!capsuleResponse.done) capsuleResponse.done=api.storyFinished?api.storyFinished(capsuleResponse.voice,'stage5CapsuleMissiles',dt):true;
  if(capsuleResponse.done)capsuleResponse.lowerAge=Math.min(2,capsuleResponse.lowerAge+dt);
  budget=Math.min(4,budget+7*dt);updateProjectiles(dt);
  if(heated())entryAge+=dt;
  if(['lastZaku','burnup','descent','cooling','breakthrough'].includes(phase))updateRocks(dt);
  if(phase==='escort'){
   if(pod.boarding===undefined){advanceArrival(dt);capsuleClock+=dt;const t=clamp(capsuleClock/6,0,1),k=t*t*(3-2*t),lower=clamp(capsuleResponse.lowerAge/2,0,1);pod.x=-90+(W*.5+90)*k;pod.y=H*.56+Math.sin(total*.8)*22+55*lower*lower*(3-2*lower);}
   waveClock-=dt;
   if(waveClock<=0&&age<22){spawnWave();waveClock=4.8;}
   const ready=pod.rescue||age>=26&&(!capsuleResponse.started||capsuleResponse.lowerAge>=2);
   if(ready){
    if(!capsuleResponse.recovery&&!(wingDeath?.playing&&!wingDeath.done)&&!api.voiceBusy?.()&&(pod.rescue||!api.storyVoice||missileWaves.number>=1&&capsuleResponse.done)){capsuleResponse.recovery={};api.storyVoice?.('stage5CapsuleRecovery');}
    if(capsuleResponse.recovery&&!capsuleResponse.recoveryDone)capsuleResponse.recoveryDone=api.storyFinished?api.storyFinished(capsuleResponse.recovery,'stage5CapsuleRecovery',dt):true;
    if(capsuleResponse.recoveryDone){
     if(pod.boarding===undefined){pod.boarding=0;pod.boardX=pod.x;pod.boardY=pod.y;}
     pod.boarding=Math.min(1,pod.boarding+dt/3);const t=pod.boarding,k=t*t*(3-2*t);pod.x=pod.boardX+(35-pod.boardX)*k;pod.y=pod.boardY+(205-pod.boardY)*k;
     if(t>=1){pod.rescued=true;if(!pod.failed){api.score(1500);for(const y of [-25,0,25])api.capsule(210,H*.45+y);}say(pod.failed?'カプセル緊急収容完了':'護衛成功 — カプセル収容完了');phase='waves';age=0;waveClock=missileClock=1;}
    }
   }
  }else if(phase==='waves'){
   waveClock-=dt;missileClock-=dt;
   if(waveClock<=0){spawnWave();waveClock=4.6;}

   if(age>=32&&(!api.storyVoice||missileWaves.voiceDone&&crownScene?.voiceDone&&komScene?.defeated&&wingDeath?.done&&earlyCue.retreatDone&&!earlyChar))enter('char');
  }else if(phase==='char'){if(!ace)enter('char');updateDuelVoice(dt);}
  else if(phase==='reentryPrep'){const c=crownScene,t=clamp(age/4,0,1),k=t*t*(3-2*t);c.x=c.prep.x+(W*.78-c.prep.x)*k;c.y=c.prep.y+(H*.76-c.prep.y)*k;c.scale=c.prep.scale+(1-c.prep.scale)*k;if(age>=4)enter('lastZaku');}
  else if(phase==='retreat'){ace.x+=430*dt;ace.y-=65*dt;if(ace.x>W+110)enter('lastZaku');}
  else if(phase==='lastZaku'){if(lastZaku.defeated&&!api.storyVoice)enter('burnup');}
  else if(phase==='burnup'){if(api.storyVoice){const position=api.storyPosition?.(ace.recovery,'stage5CrownScream')||0;if(position>=2.2&&!lastZaku.burstShown){lastZaku.burstShown=true;api.explode(lastZaku.x,lastZaku.y,'#ffb56b',80,'silent');}if(ace.storyStep==='done')enter('descent');}else if(age>=4.5)enter('descent');}
  else if(phase==='descent'){
   if(!coolingCue.started&&age>=COOLING_START){coolingCue.started=true;api.storyVoice?.('stage5AmuroCooling');say('耐熱フィルム準備 — 隕石回避を継続',4);}
   if(coolingCue.started&&!coolingCue.done)coolingCue.done=api.storyFinished?api.storyFinished(coolingCue,'stage5AmuroCooling',dt):age>=COOLING_START+28;
   if(coolingProgress()>=1&&coolingCue.done)enter('cooling');
  }
  else if(phase==='cooling'){
   if(!coolingCue.afterCharDone)coolingCue.afterCharDone=api.storyFinished?api.storyFinished(coolingCue.afterChar,'stage5CharAfterCooling',dt):true;
   if(coolingCue.afterCharDone&&!coolingCue.countdown){coolingCue.countdown={};api.storyVoice?.('stage5MiraiCountdown');say('大気圏突破 — 姿勢を維持',4);}
   if(coolingCue.countdown&&!coolingCue.countdownDone)coolingCue.countdownDone=api.storyFinished?api.storyFinished(coolingCue.countdown,'stage5MiraiCountdown',dt):true;
   if(age>=COOLING_SECONDS&&coolingCue.countdownDone)enter('breakthrough');
  }
  else if(phase==='breakthrough'){if(age>=24)enter('blueSky');}
  else if(phase==='blueSky'){
   if(age>=3)fuelClock-=dt;
   if(fuelClock<=0){const x=W*(.06+Math.pow(Math.random(),1.6)*.52),value=x<W*.25?3:x<W*.45?2:1;fuelDrops.push({x,y:-22,age:0,value,speed:95+Math.random()*35});fuelClock=2.8+Math.random()*1.2;}
   for(const item of fuelDrops){item.age+=dt;item.y+=item.speed*dt;
    if(Math.hypot(item.x-api.player().x,item.y-api.player().y)<30){item.taken=true;landingFuel+=item.value;api.fuelPickup?.();say('推進用素材 +'+item.value+' — 落下速度 '+Math.round(100/(1+landingFuel*.12))+'%',2);}
   }
   fuelDrops=fuelDrops.filter(item=>!item.taken&&item.y<H+30);

   if(age>=3&&!coolingCue.skyVoice){coolingCue.skyVoice={};api.storyVoice?.('stage5AfterReentry');}
   if(coolingCue.skyVoice&&(api.storyFinished?api.storyFinished(coolingCue.skyVoice,'stage5AfterReentry',dt):true))enter('landing');
  }
  else if(phase==='landing'){
   const p=api.player(),target=landingTarget(),previous=landingY;
   if(age>.65)landingY+=(220+(age-.65)*100)*dt/(1+landingFuel*.12);p.y=landingY;
   if(previous<=target.y&&landingY>=target.y){
    if(Math.abs(p.x-target.x)<=target.w/2){p.y=target.y;enter('finish');return;}
    completed=true;api.fail?.('着艦位置を外しました。');return;
   }
   }else if(phase==='finish'){
   if(age>=EARTH_VOICE_START&&!earthCue.started){earthCue.started=true;api.storyVoice?.('stage5EarthDescent');}
   if(earthCue.started&&!earthCue.done)earthCue.done=api.storyFinished?api.storyFinished(earthCue,'stage5EarthDescent',dt):age>=25.45;
   if(earthCue.done&&earthClock()>=EARTH_RISE_SECONDS)finishFade+=dt;
   if(finishFade>=4){completed=true;api.score(3000);api.complete();}
  }
 }
 function updateDuelVoice(dt){
  const d=ace.duel;if(!api.storyVoice)return;if(ace.sortieAge<4)return;if(!d.cue){d.cue={};api.storyVoice('stage5DuelFinish');}
  if(!d.introDone){d.introDone=api.storyFinished(d.cue,'stage5DuelFinish',dt);return;}
  const names=['stage5DuelDefy','stage5DuelPilot','stage5DuelTime','stage5DuelCrown'],thresholds=[.75,.5,.3,.12];
  if(d.active){if(api.storyFinished(d.cue,d.active,dt)){d.active=null;d.index++;}return;}
  if(d.index<names.length&&ace.hp<=ace.max*thresholds[d.index]+.00001&&!api.voiceBusy?.()){d.active=names[d.index];d.cue={};api.storyVoice(d.active);}
 }
 function moveCrown(e,dt){e.x+=(W*.74-e.x)*Math.min(1,dt*2);e.y=H*.48+Math.sin(e.age*1.4)*125;}
 function updateEnemy(e,dt){
  if(!e.stage5Kind)return false;
  e.age+=dt;e.shot-=dt;
  if(e.stage5Kind==='char'){
   if(phase!=='char')return true;if(e.sortieAge<4){e.sortieAge=Math.min(4,e.sortieAge+dt);const t=e.sortieAge/4,k=t*t*(3-2*t);e.x=W-180+(W*.78-(W-180))*k;e.y=130+(H*.36-130)*k;return true;}if(!e.duel.introDone)return true;
   e.trail=(e.trail||[]).filter(segment=>total-segment.age<.55);
   if(e.attackState==='volley'){
    e.hold-=dt;
    if(e.shot<=0&&e.volley.length){
     const angle=e.volley.shift(),x=e.x,y=e.y,range=300;
     projectiles.push({kind:'bazooka',x,y,vx:Math.cos(angle)*420,vy:Math.sin(angle)*420,
      age:0,fuse:range/420,targetX:x+Math.cos(angle)*range,targetY:y+Math.sin(angle)*range});
     e.shot=.16;e.flash=.18;
    }
    if(e.hold<=0){e.attackState='move';e.goal=null;}
   }else{
    if(!e.goal){
     e.goal={x:130+Math.random()*(W-260),y:100+Math.random()*(H-240)};
     if(Math.hypot(e.goal.x-e.x,e.goal.y-e.y)<240){
      e.goal.x=e.x<W/2?W-150:150;e.goal.y=e.y<H/2?H-155:115;
     }
    }
    const dx=e.goal.x-e.x,dy=e.goal.y-e.y,distance=Math.hypot(dx,dy);
    const travel=Math.min(1,1060*dt/(distance||1)),oldX=e.x,oldY=e.y;
    e.x+=dx*travel;e.y+=dy*travel;
    if(Math.hypot(e.x-oldX,e.y-oldY)>1)e.trail.push({x:oldX,y:oldY,toX:e.x,toY:e.y,age:total});
    if(distance<=1060*dt){e.attackState='volley';e.hold=1.05;e.shot=0;planBazookaVolley(e);}
   }
   e.flash=Math.max(0,(e.flash||0)-dt);
  }else if(e.stage5Kind==='charWing'){
   e.guard=Math.max(0,(e.guard||0)-dt);if(e.retreated)return true;if(e.komMode){updateKomAttack(e,dt);return true;}
   if(!['escort','waves'].includes(phase)||!earlyChar){e.x+=260*dt;if(e.x>W+110)e.retreated=true;return true;}
   const leaving=phase==='waves'&&age>27&&(!api.storyVoice||missileWaves.voiceDone&&crownScene?.voiceDone&&komScene?.defeated&&wingDeath?.done),hunting=e.capsuleHunter&&phase==='escort'&&!pod.rescued,tx=hunting?Math.min(W-85,pod.x+155):earlyChar.x+65+(e.wingIndex%2)*55,ty=clamp(hunting?pod.y-75:earlyChar.y+(e.wingIndex-1)*75,95,H-130);
   const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy),step=Math.min(1,(leaving?380:250)*dt/(d||1));e.x+=dx*step;e.y+=dy*step;
   if(leaving){if(e.x>W+110)e.retreated=true;return true;}
   if(e.guard>0)return true;
   if(e.shot<=0&&e.x<W-30){if(hunting&&api.fireCapsule)api.fireCapsule(e.x-24,e.y,210,Math.atan2(pod.y-e.y,pod.x-e.x));else api.fire(e.x-24,e.y,210,1);e.shot=hunting?1.6:2.5+e.wingIndex*.25;}
  }else if(e.stage5Kind==='lastZaku'){
   moveCrown(e,dt);
   if(e.shot<=0){if(api.fireSingle)api.fireSingle(e.x-25,e.y,230);else api.fire(e.x-25,e.y,230,1);e.shot=.38+Math.random()*.17;}

  }else{
   e.x-=125*dt;e.y=e.base+Math.sin(e.age*1.5+e.wing)*30;
   if(e.shot<=0&&e.x<W-25){
    e.burstLeft=(e.burstLeft||3)-1;
    api.fire(e.x-25,e.y,230,2);
    e.shot=e.burstLeft>0?.2:2.7;
   }
  }
  if(Math.hypot(e.x-api.player().x,e.y-api.player().y)<30+api.hitRadius()&&!api.meleeSafe(e))api.hit(23,1,e);
  return true;
 }
 function planBazookaVolley(e){
  const p=api.player(),base=Math.atan2(p.y-e.y,p.x-e.x);
  e.volley=Array.from({length:5},(_,i)=>base+(i-2)*.43+(Math.random()-.5)*.24);

 }
 function filterDamage(e,amount){
  if(!e.stage5Kind)return amount;
  if(e.stage5Kind==='charWing'&&!e.defeated&&(e.wingIndex===0?api.storyVoice&&!pod.rescued:e.wingIndex===2?!komScene?.praiseDone:true)){e.guard=.6;return 0;}
  if(e.stage5Kind==='lastZaku'){if(phase!=='lastZaku'||e.defeated||!e.combatActive)return 0;const n=Math.min(amount,budget);budget-=n;return n;}
  if(e.stage5Kind==='char'){
   if(!['char','lastZaku'].includes(phase))return 0;
   if(api.storyVoice){const d=e.duel;if(!d.introDone||d.active)return 0;const thresholds=[.75,.5,.3,.12];if(d.index<thresholds.length)amount=Math.min(amount,Math.max(0,e.hp-e.max*thresholds[d.index]));}
   const n=Math.min(amount,budget);budget-=n;return n;
  }return amount;
 }
 function onKilled(e){
  if(!e.stage5Kind)return false;
  if(e.paid)return true;e.paid=true;
  if(e.stage5Kind==='char'){api.score(1800);api.material(e.x,e.y,3,2);enter('reentryPrep');say('クラウン移動 — 大気圏突入準備',4);return true;}
  if(e.stage5Kind==='charWing'&&e.wingIndex===2&&komScene?.active){e.hp=0;e.stage5Disabled=true;e.komMode=null;komScene.defeated=true;wingDeath={e,age:0,playing:false,done:false,burst:false,fired:[],voiceName:'stage5KomDeath',duration:9.6,burstAt:5};api.score(300);api.material(e.x,e.y,2,1);return true;}
  if(e.stage5Kind==='charWing'&&e.capsuleHunter){e.hp=0;e.stage5Disabled=true;wingDeath={e,age:0,playing:false,done:false,burst:false,fired:[]};api.score(120);api.material(e.x,e.y,1,1);return true;}
  if(e.stage5Kind==='lastZaku'){e.hp=0;e.defeated=true;e.stage5Disabled=true;api.score(1600);if(!api.storyVoice)enter('burnup');return true;}
  api.explode(e.x,e.y,'#ffc48c',24,'zaku');api.score(120);
  if(e.wing===0)api.capsule(e.x,e.y);else api.material(e.x,e.y,1,1);
  return true;
 }
 function intercept(s,previous=s){
  if(earlyChar&&Math.abs(s.x-earlyChar.x)<30+(s.w||8)/2&&Math.abs(s.y-earlyChar.y)<32){earlyChar.guard=Math.max(earlyChar.guard,.45);earlyChar.burst=0;earlyChar.shot=.3;s.life=0;api.explode(s.x,s.y,'#b2e8ff',5,'silent');return true;}

  s.stage5RockHits ||= new Set();
  for(const r of rocks){
   if(r.small||r.erased||s.stage5RockHits.has(r))continue;
   const dx=s.x-previous.x,dy=s.y-previous.y,t=clamp(((r.x-previous.x)*dx+(r.y-previous.y)*dy)/(dx*dx+dy*dy||1),0,1);
   if(Math.hypot(r.x-previous.x-dx*t,r.y-previous.y-dy*t)>r.r+(s.w||8)/2)continue;
   s.stage5RockHits.add(r);r.hp=(r.hp??3)-(s.damage||1);api.explode(r.x,r.y,'#ffcf9a',r.hp<=0?26:7,'silent');if(r.hp<=0)destroyRock(r);
   if(s.kind!=='laser'){s.life=0;return true;}
  }
  for(const q of projectiles){
   if(q.kind==='bazooka'||q.dead||Math.hypot(q.x-s.x,q.y-s.y)>18+s.w/2)continue;
   q.dead=true;if(s.kind!=='laser')s.life=0;
   api.explode(q.x,q.y,'#ffd193',8,'silent');return s.life<=0;
  }return false;
 }
 function atlas(name,index,x,y,width,angle=0,alpha=1){
  const a=images['stage5_'+name];if(!a)return;
  // Remove faint alpha noise in atlas padding without changing sprite dimensions.
  if(name!=='earth'&&!a.cleanAtlas&&typeof document!=='undefined'){const c=document.createElement('canvas');c.width=a.im.width;c.height=a.im.height;c.src=a.im.src;const g=c.getContext('2d'),data=(g.drawImage(a.im,0,0),g.getImageData(0,0,c.width,c.height));for(let i=3;i<data.data.length;i+=4){const v=data.data[i];if(v<=12)data.data[i]=0;else if(v<32)data.data[i]=Math.round(v*(v-12)/20);}g.putImageData(data,0,0);a.cleanAtlas=c;}
  const [,columns,rows]=root.StageFiveArt[name];
  const sheet=columns*rows>1,sw=sheet?a.im.width/columns:a.sw,sh=sheet?a.im.height/rows:a.sh;
  const sx=sheet?Math.floor(index%columns)*sw:a.sx,sy=sheet?Math.floor(index/columns)*sh:a.sy;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;
  const body={entryWhiteBase:[.142,.18,.76,.66],shipCooling:[.22,.02,.70,.94],shipRecover:[.21,.03,.70,.94]}[name];
  if(body){const [bx,by,bw,bh]=body,height=width*210/405,dx=width/(sw*bw),dy=height/(sh*bh);ctx.drawImage(a.cleanAtlas||a.im,sx,sy,sw,sh,-width/2-sw*bx*dx,-height/2-sh*by*dy,sw*dx,sh*dy);}
  else ctx.drawImage(a.cleanAtlas||a.im,sx,sy,sw,sh,-width/2,-width*sh/sw/2,width,width*sh/sw);ctx.restore();
 }
 function label(text,x,y,size=18,color='#edf6ff'){ctx.save();ctx.fillStyle=color;ctx.font=size+'px sans-serif';ctx.textAlign='center';ctx.fillText(text,x,y);ctx.restore();}
 function heated(){return ['lastZaku','burnup','descent','cooling','breakthrough'].includes(phase);}
 function coolingClock(){
  if(phase!=='descent'||!coolingCue.started)return 0;
  const position=api.storyPosition?api.storyPosition(coolingCue,'stage5AmuroCooling'):Math.max(0,age-COOLING_START);
  return Math.max(0,position-COOLING_VOICE_CUE);
 }
 function coolingProgress(){
  if(['cooling','breakthrough'].includes(phase))return 1;
  return phase==='descent'?clamp(coolingClock()/COOLING_TRANSITION,0,1):0;
 }
 function drawRegisteredSuit(name,index,x,y,height,angle,alpha){
  const a=images['stage5_'+name];if(!a)return;
  const [,columns,rows]=root.StageFiveArt[name],sw=a.im.width/columns,sh=a.im.height/rows;
  const [cx,cy,bodyHeight]=bodyFrames[name][index],scale=height/bodyHeight;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(a.im,index%columns*sw,Math.floor(index/columns)*sh,sw,sh,-cx*scale,-cy*scale,sw*scale,sh*scale);
  ctx.restore();
 }
 function entryBlend(){const t=clamp(entryAge/10,0,1);return t*t*(3-2*t);}
 function entryMotion(){
  const countdown=phase==='cooling'&&coolingCue.countdown&&!coolingCue.countdownDone;
  const strength=heated()?entryBlend()*(countdown?4:phase==='descent'?1:.55):0;
  return {x:(Math.sin(total*63)+Math.sin(total*97)*.35)*1.8*strength,
   y:(Math.sin(total*79)+Math.sin(total*111)*.3)*2.2*strength};
 }
 function gravitySpeed(){
  if(['breakthrough','blueSky'].includes(phase))return 110;
  return {escort:78,waves:90,char:100,retreat:95,reentryPrep:100,lastZaku:105,burnup:105,descent:110,cooling:110}[phase]||0;
 }
 function hotZoneStrength(){if(phase==='breakthrough')return 1-clamp(age/10,0,1);return gravitySpeed()>0&&phase!=='blueSky'?1:0;}
 function applyGravity(dt){
  const p=api.player();
  if(phase==='landing'){p.y=landingY;return;}
  if(p.dying>0)return;
  p.y=clamp(p.y+gravitySpeed()*dt,35,H-35);
  const bodyHalfHeight=images.zaku?65*images.zaku.sh/images.zaku.sw/2:25;
  if(hotZoneStrength()>0&&p.y+Math.max(api.hitRadius(),bodyHalfHeight)>=H-HOT_ZONE_HEIGHT)api.hit(18,1);
 }
 function heatStrength(){const t=phase==='breakthrough'?clamp(age/10,0,1):0,clear=t*t*(3-2*t);return heated()?entryBlend()*(.12+.34*clamp((entryAge-18)/25,0,1))*(1-clear):0;}
 function drawSkyScene(offset,clock){
  ctx.save();ctx.translate(0,offset);const gradient=ctx.createLinearGradient(0,0,0,H);gradient.addColorStop(0,'#487eaf');gradient.addColorStop(1,'#c3dced');ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#ffffff35';for(let i=0;i<14;i++){const x=((i*151-clock*70)%(W+360)+W+360)%(W+360)-180,y=((i*83-clock*19.6)%(H+160)+H+160)%(H+160)-80;ctx.beginPath();ctx.ellipse(x,y,150,12,.27,0,Math.PI*2);ctx.fill();}ctx.restore();
 }
 function drawBackdrop(){
  const sky=['blueSky','landing','finish'].includes(phase);
  const blend=heated()?entryBlend():0;
  const fog=heated()?clamp(heatStrength()/.46,0,1):0;
  const bottom=heated()?'rgb('+Math.round(2+104*fog)+','+Math.round(8+44*fog)+','+Math.round(23+22*fog)+')':'#16475d';
  ctx.save();const gradient=ctx.createLinearGradient(0,0,0,H);gradient.addColorStop(0,sky?'#487eaf':'#020817');gradient.addColorStop(1,sky?'#c3dced':bottom);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
  if(api.launching?.()){ctx.fillStyle='#030914';ctx.fillRect(0,0,W,H);api.drawLaunchStars?.();}
  if(phase==='breakthrough'){ctx.save();ctx.globalAlpha=clamp(age/10,0,1)*.55;ctx.fillStyle='#d6e6ff';for(let i=0;i<38;i++)ctx.fillRect((i*137+63)%W,(i*79+45)%H,1.5,1.5);ctx.restore();}
  if(phase==='breakthrough'&&age>=12){const t=clamp((age-12)/12,0,1),k=t*t*(3-2*t);drawSkyScene(H*(1-k),age-12);}
  if(sky)drawSkyScene(0,12+skyAge);
  if(sky){const t=clamp(skyAge/40,0,1),drift=t*t*(3-2*t);atlas('moon',0,W+70-(W*.22+70)*drift,H*.23,95,0,.48); }
  if(!sky&&phase!=='breakthrough'&&!api.launching?.()){ctx.fillStyle='#32668b';ctx.beginPath();ctx.ellipse(W*.5,H+380,W*.9,460,0,Math.PI,Math.PI*2);ctx.fill();ctx.strokeStyle='#6ea8ca';ctx.lineWidth=8;ctx.stroke();}
  if((phase==='escort'||phase==='waves')&&!api.launching?.()){const t=clamp(arrivalClock/6,0,1),k=t*t*(3-2*t);sprite('whiteBase',phase==='waves'?supportShipX():-220+310*k,190,350,.72);}
  if(['escort','waves'].includes(phase)&&!api.launching?.()){
   sprite('charMusaiBackground',W-180,130,240,.66);
   const a=images.stage5_musaiLaunch,flash=projectiles.some(q=>q.kind==='depthMissile'&&q.age<.25);
   if(a&&flash){const x=W-180-240*.284,y=130+240*200/380*.375;ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(a.im,400,170,45,45,x-14,y-14,28,28);ctx.restore();}
  }
  if(phase==='char'||heated()&&ace&&!ace.recovered)sprite('charMusaiBackground',W-180,130,270,.55);
  if(crownScene&&['waves','char','reentryPrep'].includes(phase)){
   const c=crownScene;if(['char','reentryPrep'].includes(phase))sprite('whiteBase',supportShipX(),190,350,.72);
   const fight=Math.max(0,(c.moveAge||0)-4),fx=phase==='reentryPrep'?c.prep.x+Math.sin(fight*1.1+1)*105-age*180:c.x+Math.sin(fight*1.1+1)*105,fy=phase==='reentryPrep'?c.prep.y-25+Math.cos(fight*1.7)*65:c.y-25+Math.cos(fight*1.7)*65;
   sprite('zaku',c.x,c.y,65*c.scale,.9);
   if((c.moveAge||0)>=4){ctx.save();ctx.translate(fx,fy);if(Math.cos(fight*1.1)<0)ctx.scale(-1,1);sprite('coreFighter',0,0,34,.9);ctx.restore();}
   if((c.moveAge||0)>=4&&phase!=='reentryPrep'){const tick=fight%1.5,targetX=supportShipX()-90,targetY=205;if(tick<.3){ctx.save();ctx.strokeStyle='#ffe7a5';ctx.globalAlpha=.7;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x+(targetX-c.x)*clamp(tick/.3,0,1),c.y+(targetY-c.y)*clamp(tick/.3,0,1));ctx.stroke();ctx.restore();}if(tick>.3&&tick<.46){ctx.fillStyle='#ffd68e99';ctx.beginPath();ctx.arc(targetX,targetY,5,0,Math.PI*2);ctx.fill();}}
  }
  if(heated()){
   const approach=clamp(entryAge/9,0,1),arrival=approach*approach*(3-2*approach);
   const x=W+180-(W*.18+180)*arrival,y=H*.76+Math.sin(total*.65)*4;
   const opacity=phase==='breakthrough'?1-clamp(age/10,0,1):1;
   atlas('komusai',0,x,y,210,.12,.85*opacity);
  }
  if(heated()){
   const arrival=clamp(entryAge/9,0,1),shipX=-220+370*(arrival*arrival*(3-2*arrival));
   const shipY=150+Math.min(entryAge*1.2,H*.5-150);
   const normal=phase==='breakthrough'?clamp((age-8)/16,0,1):0,cool=shipCoolingTime>=0?clamp(shipCoolingTime/15,0,1):0;
   sprite('whiteBase',shipX,shipY,350,.7*(1-blend));
   if(phase==='breakthrough'&&age>=8){const settle=clamp((age-22)/2,0,1);atlas('shipRecover',Math.min(11,Math.floor(normal*12)),shipX,shipY,350,.15*blend*(1-normal),.7*blend*(1-settle));sprite('whiteBase',shipX,shipY,350,.7*blend*settle);}
   else if(shipCoolingTime<0)atlas('entryWhiteBase',Math.floor(total*8)%4,shipX,shipY,350,.15*blend,.7*blend*(1-normal));
   else atlas('shipCooling',Math.min(11,Math.floor(cool*12)),shipX,shipY,350,.15*blend,.7*blend);
  }
  if(!sky&&phase!=='breakthrough')for(let i=0;i<14;i++){
   const speed=sky?70:14+blend*(phase==='descent'?790:420);
   const x=((i*151-total*speed)%(W+360)+W+360)%(W+360)-180;
   const y=((i*83-total*speed*.28)%(H+160)+H+160)%(H+160)-80;
   ctx.fillStyle=sky?'#ffffff35':heated()?'#441d2480':'#8aa4b566';
   if(heated()||sky){ctx.globalAlpha=sky?1:blend*(phase==='breakthrough'?1-clamp(age/10,0,1):1);ctx.beginPath();ctx.ellipse(x,y,150,12,.27,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
   else ctx.fillRect(x,100+(i*71)%(H-150),2,2);
  }
  if(heated()){
   ctx.strokeStyle='#ffcfad';ctx.lineWidth=1.2;
   for(let i=0;i<35;i++){
    const speed=650+(i%5)*145;
    const x=((i*131-total*speed)%(W+260)+W+260)%(W+260)-130;
    const y=((i*67-total*speed*.28)%(H+180)+H+180)%(H+180)-90;
    ctx.globalAlpha=blend*(.07+(i%4)*.025)*(phase==='breakthrough'?1-clamp(age/10,0,1):1);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+55+(i%4)*15,y+18);ctx.stroke();
   }
   ctx.globalAlpha=1;
  }
  if(earlyChar&&!api.launching?.()){const e=earlyChar;ctx.save();ctx.translate(e.x,e.y);if(api.player().x>e.x)ctx.scale(-1,1);atlas('earlyCharArt',e.guard>0?4:e.flash>0?1:0,0,0,80);ctx.restore();}
  if(phase==='escort'&&(!pod.failed||pod.rescue&&!pod.rescued)&&!api.launching?.()&&pod.x>-34){sprite('stage5_capsule',pod.x,pod.y,68*(1-(pod.boarding||0)*.85),1-(pod.boarding||0)**2);if(pod.boarding===undefined){ctx.fillStyle='#18303d';ctx.fillRect(pod.x-30,pod.y-38,60,5);ctx.fillStyle='#7bf3b7';ctx.fillRect(pod.x-30,pod.y-38,60*pod.hp/pod.max,5);}}
  if(heated()&&ace&&!ace.recovered)atlas('bazookaChar',9,ace.x,ace.y,78*(1-ace.boarding),0,1-ace.boarding);
  if(phase==='reentryPrep'&&ace)atlas('bazookaChar',9,ace.x,ace.y,78);
  if(phase==='retreat'&&ace)atlas('bazookaChar',9,ace.x,ace.y,78);
  if(phase==='burnup'&&lastZaku)atlas('burningZaku',Math.min(11,Math.floor((api.storyVoice?(api.storyPosition?.(ace.recovery,'stage5CrownScream')||0)/4.85:age/4.5)*12)),lastZaku.x+Math.sin(age*80)*3,lastZaku.y,130,.2);
  if(['blueSky','landing','finish'].includes(phase)){
   if(phase==='finish'){const earth=earthPose();atlas('earth',0,earth.x,earth.y,earth.w);}
   const ship=landingShipPose();sprite('whiteBase',ship.x,ship.y,ship.w);
   if(phase==='landing'){const t=landingTarget();ctx.save();ctx.globalAlpha=.45+.4*Math.sin(total*9)**2;ctx.fillStyle='#268fff88';ctx.shadowColor='#50cfff';ctx.shadowBlur=14;ctx.fillRect(t.x-t.w/2,t.y-t.h/2,t.w,t.h);ctx.strokeStyle='#82ddff';ctx.lineWidth=2;ctx.strokeRect(t.x-t.w/2,t.y-t.h/2,t.w,t.h);ctx.restore();label('着艦',t.x,t.y-22,16,'#8bdfff');}
  }
  if(phase==='blueSky')for(const item of fuelDrops){ctx.save();ctx.translate(item.x,item.y);ctx.fillStyle=['','#f7cf57','#7af0a0','#cf91ff'][item.value];ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(11,0);ctx.lineTo(0,11);ctx.lineTo(-11,0);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#12302a';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText(String(item.value),0,4);ctx.restore();}

  for(const r of rocks){
   if(r.small){
    ctx.save();ctx.translate(r.x,r.y);ctx.rotate(Math.atan2(r.vy,r.vx)-Math.PI);
    sprite('stage5_hotRocks'+r.variant,0,0,27);ctx.restore();continue;
   }
   atlas('lingeringBlast',4+Math.floor(total*9)%4,r.x+12,r.y+4,r.r*3.1,0,.8);
   sprite('asteroidArt'+Math.floor(r.r)%6,r.x,r.y,r.r*2);
  }
  for(const q of projectiles){if(q.kind==='depthMissile'){ctx.save();ctx.strokeStyle='#cbd7dc';ctx.globalAlpha=.28;ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<q.trail.length;i++){const p=q.trail[i];if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}ctx.stroke();ctx.restore();atlas('depthMissile',Math.min(7,Math.floor(q.age/q.duration*8)),q.x,q.y,50);continue;}ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle='#ffaa5b';ctx.fillRect(-16,-3,27,6);ctx.fillStyle='#fff0ba';ctx.fillRect(6,-2,7,4);ctx.restore();}
  for(const h of hazards){
   if(h.kind==='musaiBlast'){const a=images.stage5_musaiLaunch;if(a){const sw=a.im.width/2,sh=a.im.height/2,size=h.r*2.4*Math.min(1,h.age/.15);ctx.save();ctx.globalAlpha=clamp((1.1-h.age)/.3,0,1);ctx.drawImage(a.im,sw,sh+330,180,180,h.x-size/2,h.y-size/2,size,size);ctx.restore();}continue;}
   const frame=h.age<.3?Math.min(3,Math.floor(h.age/.075)):h.age<4.4?4+Math.floor(h.age*10)%4:8+Math.min(3,Math.floor((h.age-4.4)/.125));
   const radius=h.age<.18?h.r*h.age/.18:h.r;atlas('lingeringBlast',frame,h.x,h.y,radius*2.35,0,h.age<4.4?1:1-(h.age-4.4)/.5);
  }ctx.restore();
 }
 function drawEnemy(e){
  if(!e.stage5Kind)return false;
  if(e.stage5Kind==='charWing'){if(e.retreated)return true;const axe=['windup','dialogue'].includes(e.komMode)?'groundZakuAction4':e.komMode==='rush'?'groundZakuAction5':null,pose=e.guard>0?'zakuShield':axe&&images[axe]?axe:'zaku';sprite(pose,e.x,e.y,images[pose]&&images.zaku?65*images.zaku.sh/images.zaku.sw*images[pose].sw/images[pose].sh:65);if(wingDeath?.e===e&&!wingDeath.burst)api.drawDamageSparks?.(e.x,e.y,images.zaku?65*images.zaku.sh/images.zaku.sw:50,41,total);if(e.x<W+20){ctx.fillStyle='#152638';ctx.fillRect(e.x-20,e.y-39,40,5);ctx.fillStyle='#ffc07a';ctx.fillRect(e.x-20,e.y-39,40*Math.max(0,e.hp)/e.max,5);}return true;}
  if(e.stage5Kind==='char'){
   ctx.save();ctx.strokeStyle='#ff605d';ctx.shadowColor='#ff2626';ctx.shadowBlur=9;ctx.lineWidth=2.5;
   for(const segment of e.trail||[]){
    ctx.globalAlpha=clamp(1-(total-segment.age)/.55,0,1)*.8;
    ctx.beginPath();ctx.moveTo(segment.x,segment.y);ctx.lineTo(segment.toX,segment.toY);ctx.stroke();
   }
   ctx.restore();
   const dy=api.player().y-e.y,frame=Math.abs(dy)<60?(e.flash>0?1:0):dy<0?(e.flash>0?5:4):(e.flash>0?7:6);
   ctx.save();ctx.translate(e.x,e.y);if(api.player().x>e.x)ctx.scale(-1,1);
   atlas('bazookaChar',frame,0,0,78*(.2+.8*clamp(e.sortieAge/4,0,1)));ctx.restore();
  }else if(e.stage5Kind==='lastZaku'){
   sprite('zaku',e.x,e.y,65,1-entryBlend());
   atlas('entryZaku',Math.floor(total*8)%4,e.x,e.y,125,0,entryBlend());
  }
  else sprite('zaku',e.x,e.y,65);
  return true;
 }
 function drawPlayer(alpha){
  if(phase==='finish'){const fade=clamp(age/1.2,0,1),ship=landingShipPose(),height=images.zaku?65*images.zaku.sh/images.zaku.sw:50;const normal=api.playerSuit?.()||'gundamUnarmed',a=images[normal];if(fade<1&&a)sprite(normal,ship.x-130*ship.w/540,ship.y-35*ship.w/540,height*a.sw/a.sh*(1-fade),alpha*(1-fade));return true;}
  if(['blueSky','landing'].includes(phase))return false;
  if(!heated())return false;
  const p=api.player(),blend=entryBlend(),normal=api.playerSuit?.()||'gundamUnarmed',a=images[normal],z=images.zaku;
  const height=z?65*z.sh/z.sw:50,angle=['descent','cooling'].includes(phase)?.28:0;
  const normalMix=phase==='breakthrough'?clamp((age-8)/16,0,1):0;
  const progress=coolingProgress(),coolAlpha=['cooling','breakthrough'].includes(phase)?1:phase==='descent'?clamp(coolingClock()/1.5,0,1):0;
  if(phase==='breakthrough'&&age>=8){drawRegisteredSuit('suitRecover',Math.min(11,Math.floor(normalMix*12)),p.x,p.y,height,0,alpha);return true;}
  if(a&&z)sprite(normal,p.x,p.y,65*z.sh/z.sw*a.sw/a.sh,alpha*(1-blend));
  drawRegisteredSuit('entryGundam',Math.floor(total*8)%4,p.x,p.y,height,angle,alpha*blend*(1-coolAlpha)*(1-normalMix));
  if(coolAlpha>0)drawRegisteredSuit('coolingNew',Math.min(11,Math.floor(progress*12)),p.x,p.y,height,angle,alpha*coolAlpha*(1-normalMix));
  return true;
 }
 // At low frame rates the capped simulation step can lag behind the voice.
 // Keep the rise in sync without waiting for audio when muted or unavailable.
 function earthClock(){
  const voiceTime=earthCue.started?EARTH_VOICE_START+(earthCue.voiceCue?.position||0):0;
  return Math.max(age,voiceTime);
 }
 function earthPose(){
  const a=images.stage5_earth,w=W*1.12,h=a?w*a.sh/a.sw:w*536/1672;
  const t=clamp(earthClock()/EARTH_RISE_SECONDS,0,1),k=t*t*(3-2*t);
  // The premeasured sprite begins at the horizon, below the transparent sky.
  const top=(H+8)*(1-k)+H*.4*k;
  return {x:W/2,y:top+h/2,w,h,top};
 }
 function startEarthForTest(){
  skyAge=52;
  const p=api.player(),target=landingTarget();
  p.x=target.x;p.y=target.y;
  api.stopTarget(p);enter('finish');
 }
 function landingShipPose(){
  if(phase==='blueSky'){const t=clamp(age/12,0,1),k=t*t*(3-2*t);return {x:skyShipStart.x+(W*.68-skyShipStart.x)*k,y:skyShipStart.y+(H*.82+35*350/540-skyShipStart.y)*k,w:350};}
  if(phase==='finish'){const t=clamp(age/4,0,1),k=t*t*(3-2*t),drift=Math.max(0,(age-4)/17.45);return {x:W*.68+(W*.58-W*.68)*k+W*.07*drift,y:landingDeckY+35*350/540+(H*.4-landingDeckY-35*350/540)*k+H*.25*drift,w:Math.max(120,350-90*k-95*drift)};}
  const t=clamp(age/.65,0,1),k=t*t*(3-2*t);return {x:W*.68,y:landingShipStart+(landingDeckY+35*350/540-landingShipStart)*k,w:350};
 }
 function landingTarget(){return {x:W*.68-130*350/540,y:landingDeckY,w:56,h:22};}
 function drawOverlay(){
  ctx.save();const heat=heatStrength();
  if(heat){
   const glow=ctx.createLinearGradient(0,0,W,H);glow.addColorStop(0,'rgba(115,42,30,'+heat*.7+')');glow.addColorStop(.6,'rgba(204,72,40,'+heat+')');glow.addColorStop(1,'rgba(235,105,46,'+heat+')');
   ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  }
  if(hotZoneStrength()>0){
   ctx.save();ctx.globalAlpha=hotZoneStrength();
   const hot=ctx.createLinearGradient(0,H-HOT_ZONE_HEIGHT,0,H);
   hot.addColorStop(0,'rgba(255,45,15,0)');hot.addColorStop(.45,'rgba(245,42,16,.40)');hot.addColorStop(1,'rgba(255,60,12,.85)');
   ctx.fillStyle=hot;ctx.fillRect(0,H-HOT_ZONE_HEIGHT,W,HOT_ZONE_HEIGHT);ctx.restore();
  }
  label('第5話 大気圏突入 / '+names[phase],W/2,42,20);
  const target=phase==='char'?ace:phase==='lastZaku'&&lastZaku?.hpVisible?lastZaku:null;
  if(target&&(target.hp>0||target.stage5Kind==='lastZaku')){
   ctx.fillStyle='#182c40';ctx.fillRect(W*.3,61,W*.4,8);
   ctx.fillStyle='#ffa68b';ctx.fillRect(W*.3,61,W*.4*target.hp/target.max,8);
   label((target.stage5Kind==='lastZaku'?'クラウン HP ':'HP ')+Math.max(0,Math.ceil(target.hp))+' / '+target.max,W/2,87,16);
  }
  if(['blueSky','landing'].includes(phase))label('推進用素材 '+landingFuel+'  /  落下速度 '+Math.round(100/(1+landingFuel*.12))+'%',W/2,76,18,'#a8ffc0');
  if(phase==='descent')label('着艦準備まで '+Math.max(0,Math.ceil(DESCENT_SECONDS-age)),W/2,76,20,'#ffdca3');
  if(noticeUntil>total)label(notice,W/2,H-90,18,'#ffdfa5');

  if(phase==='finish'){ctx.fillStyle='rgba(0,0,0,'+clamp(finishFade/4,0,1)+')';ctx.fillRect(0,0,W,H);}ctx.restore();
 }
 reset();
 return {startEarthForTest,get horizontalOnly(){return phase==='landing';},reset,hitCapsuleBullet,advanceArrival,finishLaunch:()=>{arrivalClock=0;},update,updateEnemy,filterDamage,onKilled,intercept,drawBackdrop,drawEnemy,drawPlayer,drawOverlay,entryMotion,applyGravity,
  saveState,loadState,
  get playerHidden(){return phase==='finish';},
  get weaponBlocked(){return ['retreat','blueSky','landing','finish'].includes(phase);},
  get zone(){return names[phase];},
  snapshot:()=>({earth:phase==='finish'?earthPose():null,phase,age,total,earlyChar:earlyChar?{...earlyChar}:null,wingDeath:wingDeath?{playing:wingDeath.playing,done:wingDeath.done,burst:wingDeath.burst,afterAge:wingDeath.afterAge||0}:null,komScene:komScene?{active:komScene.active,introDone:komScene.introDone,firstStrikeStarted:!!komScene.firstStrikeStarted,praisePlayed:komScene.praisePlayed,defeated:komScene.defeated}:null,crownScene:crownScene?{...crownScene}:null,earlyMissilesEnabled:earlyCue.missiles,missileWaves:{...missileWaves},capsuleResponse:{...capsuleResponse},atmospheric:heated(),shipCoolingTime,finishFade,ship:['blueSky','landing','finish'].includes(phase)?landingShipPose():null,skyAge,landingFuel,landingSpeedFactor:1/(1+landingFuel*.12),fuelDrops:fuelDrops.map(item=>({...item})),descentSeconds:DESCENT_SECONDS,coolingSeconds:COOLING_SECONDS,coolingProgress:coolingProgress(),pod:{...pod},hazards:hazards.map(h=>({...h})),projectiles:projectiles.length,depthMissiles:projectiles.filter(q=>q.kind==='depthMissile').map(q=>({...q})),rockCount:rocks.length,rocks:rocks.map(r=>({...r})),gravity:gravitySpeed(),entryBlend:entryBlend(),heat:heatStrength(),landing:phase==='landing'?landingTarget():null,completed})};
};
})(window);
