(function(root){
'use strict';
// Existing artwork only. H/W below are the actual displayed transport dimensions.
root.StageEightArt={...root.StageEightSuccessArt,gunperry:'assets/sd-gunperry-closed.png',gunperryOpen:'assets/sd-gunperry-open.png',gunperryOpenGundam:'assets/gunperry-open-gundam-door-width-v3.png',recon:'assets/sd-luggun-zaku-green.png',civilians:'assets/stage8-civilian-families-walk-v416.png',lake:'assets/episode8-large-lake-houses-v2.png',saintAnge:'assets/episode8-saint-ange-ruins-day.png',farewell:'assets/sd-episode8-mother-child-farewell.png',cry:'assets/sd-episode8-mother-child-cry-12frames.png',pilot:'assets/sd-luggun-crew-pilot.png',observer:'assets/sd-luggun-crew-observer.png',windowWide:'assets/white-base-side-approved-v425.png',porthole:'assets/sd-episode8-amuro-fraw-haro-porthole.png',campBackground:"assets/episode8-campfire-layers/background.png",campPilot:"assets/episode8-campfire-layers/crew-left-sd-no-helmet.png",campObserver:"assets/episode8-campfire-layers/crew-right-sd-no-helmet.png",firewood:"assets/episode8-campfire-layers/firewood.png",flame:"assets/episode8-campfire-layers/flame.png",smoke:"assets/episode8-campfire-layers/smoke.png"};
// The first cue retains its original timing. The gap starts when playback finishes.
const KAI_RADIO=root.StageEightKaiRadio=[
 {key:'stage8KaiTargeted',file:'stage8-kai-targeted',seconds:6.5},
 {key:'stage8Kai01',file:'stage8-kai-01',seconds:1.8},
 {key:'stage8Kai02',file:'stage8-kai-02',seconds:2.97},
 {key:'stage8Kai03',file:'stage8-kai-03',seconds:1.76},
 {key:'stage8Kai04',file:'stage8-kai-04',seconds:4.65},
 {key:'stage8Kai05',file:'stage8-kai-05',seconds:3.1},
 {key:'stage8Kai06',file:'stage8-kai-06',seconds:2.5},
 {key:'stage8Kai07',file:'stage8-kai-07',seconds:2.6}
];
const [LAKE_REPORT,AMURO_CALL,GAW_FINAL]=root.StageEightHandoffRadio=[
 {key:'stage8CharGarmaLake',file:'stage8-char-garma-lake',seconds:32.57},
 {key:'stage8KaiCallsAmuro',file:'stage8-kai-calls-amuro',seconds:18},
 {key:'stage8GawFinal',file:'stage8-gaw-final',seconds:42.2}
];
root.createStageEight=function(api){
 const {W,H,ctx,images}=api,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 const GW=84,GH=56,CONTACT_X=GW*.32,CONTACT_Y=GH*.28,RECON_RADIUS=0,SCOUT_WIDTH=27,TRANSPORT_SECONDS=60,GROUND_SECONDS=112;
 const WAVES=Array.from({length:8},(_,i)=>({at:i*14,dopp:i===2||i===5?18:9,tanks:18,roles:Array.from({length:3},()=>i%2?['gun','hawk','leg']:['hawk','leg','gun']).flat()}));
 let phase,phaseAge,flightAge,groundAge,started,alert,hits,contactInv,dangerAge,scouts,serial,result,reason,needle,wobble,settle,oldWobble,bank,notice,noticeTime,groupIndex,pending,nextSpawn,airQueue,support,pressure,cooldown,scroll,stats,complete,groundGrace,endingStart,scoutPlan,transportLayout,story,sceneShot,kai,handoff;
 const AMURO_WAVE=WAVES.length-2,RELAY_AT=WAVES[AMURO_WAVE].at,PAN_SECONDS=1.85,PAN_DISTANCE=W*1.95;
 const playTop=54,playBottom=()=>Math.min(H-100,(api.floor?.()||H)-82),dangerY=()=>playBottom()-(playBottom()-playTop)*.1,groundBottom=()=>Math.min(H,(api.floor?.()||H))-8,groundTop=()=>H*.47;
 const successRoute=root.createStageEightSuccess?.({...api,voiceClock,people,walker,crew,drawTerrain,drawTransportGaw,drawTransportHull,drawSuitFrame,suitHeight,groundCenter:()=>(groundTop()+groundBottom())/2});
 function newTransportLayout(random=api.random||Math.random){const points=[];function point(at,index){const edge=random(),side=edge<.65?'left':edge<.825?'top':'bottom',x=side==='left'?(at===null?90+random()*620:-45):80+random()*(W-340),base=side==='top'?playTop-40:side==='bottom'?playBottom()+40:playTop+35+random()*(dangerY()-playTop-70);const pace=random();points.push({at,x,base,side,speed:(pace<.4?42:pace<.85?62:84)+random()*4-2,motion:'aimed'});}for(let i=0;i<6;i++)point(null,i);for(let at=1.5+random();at<BREAK_OFF;at+=at<15?2+random():at<40?1.3+random()*.7:1+random()*.7)point(at,points.length);return {revision:416,points};}

 function reset(){story=null;kai=null;handoff=null;sceneShot=null;transportLayout=api.layoutCandidate||newTransportLayout();phase='brief';phaseAge=flightAge=groundAge=0;started=false;alert=hits=contactInv=dangerAge=0;scouts=[];scoutPlan=[];serial=0;result=null;reason='';needle=0;wobble=null;settle=0;oldWobble=bank=0;notice='';noticeTime=0;groupIndex=0;pending=[];airQueue=[];nextSpawn=0;support=null;pressure=cooldown=scroll=0;complete=false;groundGrace=1.6;endingStart=null;stats={reconContacts:0,spawned:{dopp:0,tank:0,zaku:0,top:0},roles:{hawk:0,leg:0,gun:0},supportWaves:0,supportKills:0,materialDrops:0};}
 function begin(){if(started)return;started=true;const p=api.player();p.x=W-170;p.y=(playTop+playBottom())/2;}
 function announce(text,seconds=3){notice=text;noticeTime=seconds;}
 function shipCenter(){return (playTop+playBottom())/2;}
 function addScout(x,side,mode,formation=0){const speed={straight:60,formation:90,diagonal:75,hover:20,patrol:60,crossing:75}[mode],e={id:serial++,x,y:0,side,mode,speed,age:0,formation,base:0};e.y=shipCenter();e.base=e.y;scouts.push(e);return e;}
 function safeCorridor(){for(let x=80;x<=W-80;x+=80){let safe=false;for(let y=84;y<dangerY()-42;y+=8){if(!scouts.some(e=>e.age>=2&&Math.hypot(Math.max(0,Math.abs(x-scoutX(e))-CONTACT_X),Math.max(0,Math.abs(y-e.y)-CONTACT_Y))<RECON_RADIUS+12)){safe=true;break;}}if(!safe)return false;}return true;}
 function layoutIsSafe(candidate){const probe=root.createStageEight({W,H,ctx:{},images:{},player:()=>({x:W-170,y:shipCenter()}),enemies:()=>[],floor:api.floor,layoutProbe:true,layoutCandidate:candidate});probe.skipIntro();for(let i=0;i<600;i++){probe.update(0,.1);if(!probe.safeCorridor())return false;}return true;}
 function seedScouts(){api.preloadApproach?.();scouts=[];scoutPlan=[];for(const p of transportLayout.points){if(p.at===null){const e=addScout(0,1,'aimed');configureScout(e,p);}else scoutPlan.push({...p,birth:p.at});}scoutPlan.sort((a,b)=>a.birth-b.birth);}
 function aimScout(e){const p=api.player(),dx=p.x-scoutX(e),dy=p.y-e.y,length=Math.hypot(dx,dy)||1;e.vx=dx/length*e.speed;e.vy=dy/length*e.speed;e.aimed=true;}
 function steerScout(e,dt){if(e.age>=18)return;const p=api.player(),dx=p.x-scoutX(e),dy=p.y-e.y;if(Math.hypot(dx,dy)<1)return;const heading=Math.atan2(e.vy,e.vx),target=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(target-heading),Math.cos(target-heading)),angle=heading+clamp(delta,-.7*dt,.7*dt);e.vx=Math.cos(angle)*e.speed;e.vy=Math.sin(angle)*e.speed;}
 function configureScout(e,p){e.speed=p.speed||60;e.motion='aimed';e.x=transportLayout.revision===416?W-p.x:p.x;e.y=p.base||shipCenter();e.age=0;aimScout(e);}
 // Peel off in stages. Store the departure schedule with the flight so a
 // resumed game keeps the same gaps and headings.
 const BREAK_OFF=46, LAST_EXIT=57.2;
 function scheduleExit(){
  scoutPlan.length=0;
  const byEdge=scouts.slice().sort((a,b)=>edgeDistance(a)-edgeDistance(b)||a.id-b.id);
  for(const [i,e] of byEdge.entries()){
   const until=Math.max(.1,LAST_EXIT-flightAge);
   e.leaveBy=flightAge+until*(.22+.78*(i+1)/byEdge.length);
  }
 }
 function edgeDistance(e){
  return Math.min(e.x,W-e.x,e.y,H-e.y);
 }
 function leaveSky(e,dt){
  const left=e.leaveBy-flightAge;
  if(!e.exit){
   const x=scoutX(e),y=e.y;
   if(left>clamp((edgeDistance(e)+45)/e.speed,2,5.5))return false;
   // Choose a nearby edge, favouring the current direction. Blend into a
   // straight outward run with the current velocity as the initial tangent.
   const exits=[[-26-x,0],[W+26-x,0],[0,-26-y],[0,H+26-y]];
   const cost=([dx,dy])=>Math.hypot(dx,dy)-(Math.sign(dx)*e.vx+Math.sign(dy)*e.vy)*1.25;
   const [dx,dy]=exits.sort((a,b)=>cost(a)-cost(b))[0];
   const duration=Math.max(dt,left+dt);
   e.exit={x,y,dx:dx||e.vx*duration*.56,dy:dy||e.vy*duration*.56,
    vx:e.vx,vy:e.vy,duration};
  }
  const r=e.exit,u=clamp(1-left/r.duration,0,1),a=u*(1-u)*r.duration;
  e.x=W-(r.x+a*r.vx+u*u*r.dx);
  e.y=r.y+a*r.vy+u*u*r.dy;
  e.vx=(1-2*u)*r.vx+2*u*r.dx/r.duration;
  e.vy=(1-2*u)*r.vy+2*u*r.dy/r.duration;
  return true;
 }
 function startApproachForTest(){
  reset();begin();phase='transport';phaseAge=flightAge=BREAK_OFF;scroll=-40*flightAge;
  api.preloadApproach?.();
  // A repeatable approach with the usual controls and a clear path at spawn.
  for(const [x,y,speed] of [[.06,.25,60],[.14,.66,62],[.23,.44,42],[.33,.19,84],[.41,.72,62],
     [.45,.48,42],[.57,.27,62],[.65,.64,60],[.79,.23,42],[.92,.78,62]]){
   const e=addScout(W*(1-x),1,'aimed');e.y=H*y;e.speed=speed;e.age=3;aimScout(e);
  }
  contactInv=TRANSPORT_SECONDS-flightAge+.1;
 }
 function updateScouts(dt){
  if(flightAge>=BREAK_OFF&&(scoutPlan.length||scouts.some(e=>e.leaveBy==null)))scheduleExit();
  while(scoutPlan.length&&scoutPlan[0].birth<=flightAge){
   const q=scoutPlan.shift(),e=addScout(0,1,'aimed');configureScout(e,q);e.justAdded=true;
  }
  for(const e of scouts){
   if(!e.aimed)aimScout(e);
   if(e.justAdded){e.justAdded=false;continue;}
   e.age+=dt;
   if(e.leaveBy!=null&&leaveSky(e,dt))continue;
   steerScout(e,dt);e.x-=e.vx*dt;e.y+=e.vy*dt;
  }
  scouts=scouts.filter(e=>e.exit?edgeDistance(e)>-22:scoutX(e)>-100&&scoutX(e)<W+100&&e.y>playTop-100&&e.y<playBottom()+100);
 }

 function scoutX(e){return W-e.x;}
 function rangeOf(e){return {x:scoutX(e)-RECON_RADIUS,y:e.y-RECON_RADIUS,w:RECON_RADIUS*2,h:RECON_RADIUS*2,cx:scoutX(e),cy:e.y,r:RECON_RADIUS};}
 function insideRecon(){const p=api.player();return scouts.some(e=>e.age>=2&&Math.abs(scoutX(e)-p.x)<CONTACT_X+10&&Math.abs(e.y-p.y)<CONTACT_Y+5);}
 function activateB(){if(phase!=='transport'||wobble)return false;const duration=needle*4;needle=0;if(duration<=.001)return true;wobble={age:0,duration,startOffset:oldWobble};return true;}
 function finishTransport(success,why=''){if(result!==null)return;result=success;reason=why;story=success&&successRoute?successRoute.begin({x:api.player().x,y:api.player().y,scroll,observerIncoming:flightAge>=TRANSPORT_SECONDS-1e-8}):{kind:'landing',landingRevision:427,talk:0,cue:{},hold:0};phase='unload';phaseAge=0;endingStart={x:api.player().x,y:api.player().y};wobble=null;oldWobble=bank=0;api.clearInput?.();announce(success?'搬送成功 — 民間人を上陸、敵後方へ':'搬送中止 — ガンダムを緊急投入',5);if(success)api.score?.(1500);}
 // Kai's collection run shares the radio timeline with the main battle.
 // One saved cursor covers patrols and pickups, even if playback stalls.
 const kaiEvents=[];
 for(let i=0;i<AMURO_WAVE;i++){
  const at=WAVES[i].at;
  kaiEvents.push({at,kind:'tank',lane:i%3,group:i},
   {at:at+4.5,kind:'zaku',lane:(i+1)%3,group:i},
   {at:at+9,kind:'tank',lane:(i+2)%3,group:i});
  if(i%2)kaiEvents.push({at:at+2,kind:'dopp',group:i});
 }
 // Leave enough time for the last trail to cross all the way to the player.
 kaiEvents.push({at:0,kind:'trail',lane:1,x:W*.34},{at:0,kind:'trail',lane:2,x:W*.67});
 for(let i=0;i<14;i++)kaiEvents.push({at:i*5,kind:'trail',lane:[1,0,1,2,1,2,0][i%7]});
 kaiEvents.sort((a,b)=>a.at-b.at);
 function skipPastKaiEvents(){
  kai.nextEvent=0;
  while(kaiEvents[kai.nextEvent]?.at<groundAge)kai.nextEvent++;
 }
 // The whole Kai world is mirrored at render time. Low x is behind him.
 // The tank and its salvo clock belong to this battle, not an option slot.
 function makeTank(){
  return {x:-42,y:(groundTop()+groundBottom())/2-64,side:-1,drive:0,reverse:false,nextAim:4.75,aim:null};
 }
 function tankTarget(tank){
  let best=null;
  for(const e of api.enemies()){
   if(!e.kaiPatrol||e.hp<=0||e.retreated||e.x<tank.x+255||e.x>W-15)continue;
   if(!best||e.x<best.x)best=e;
  }
  if(!best)return null;
  const speed=best.stage8Kind==='dopp'?175:best.stage8Kind==='tank'?106:120;
  return {x:best.x,y:best.y,speed};
 }
 function tankVolley(tank,aim){
  const tips=root.GroundSupportArt.muzzles('tankFire',suitHeight());
  const height=suitHeight()*.93,scale=height/365;
  const duration=clamp((aim.x-tank.x-24)/(aim.speed+500),.46,1.48);
  const targetX=aim.x-aim.speed*duration;
  const rounds=[];
  for(const [i,[mx,my,spread]] of [[340,135,-9],[390,164,9]].entries()){
   const x=tank.x+(mx-201)*scale,y=tank.y+height/2+(my-403)*scale;
   const dy=aim.y-y,gravity=Math.max(290,(Math.max(0,dy)+80)*2/(duration*duration));
   rounds.push({kind:'cannon',support:true,x,y,vx:(targetX+spread-x)/duration,
    vy:dy/duration-gravity*duration/2,kaiGravity:gravity,w:12,h:6,life:duration,
    muzzleDX:tips[i][0]-(x-tank.x),muzzleDY:tips[i][1]-(y-tank.y),muzzleLife:duration,
    blastRadius:32,damage:1,travel:0});
  }
  api.tankVolley?.(rounds);api.supportShot?.();
 }
 function updateTank(dt){
  const tank=kai.tank??=makeTank(),p=api.player();
  const tx=clamp(p.x-110,36,W*.31);
  // Keep the tracks clear of the touch button in the rear corner. Switch
  // lanes only at the edges, so small swipes cannot reverse the tank's path.
  const top=groundTop()+36,low=groundBottom()-38;
  const bottom=lerp(Math.min(low,H*.735),low,smooth((tank.x-100)/95));
  if(p.y<top+45)tank.side=1;
  else if(p.y>bottom-45)tank.side=-1;
  const ty=clamp(p.y+tank.side*64,top,bottom);
  const dx=clamp(tx-tank.x,-210*dt,155*dt),dy=clamp(ty-tank.y,-112*dt,112*dt);
  tank.x+=dx;tank.y+=dy;
  tank.drive+=Math.max(dt/.14,Math.hypot(dx,dy)/10);
  tank.reverse=dx<-.05;
  if(!tank.aim&&groundAge>=tank.nextAim){
   const target=tankTarget(tank);
   if(target)tank.aim={...target,start:groundAge,fired:false};
  }
  const aim=tank.aim;
  if(!aim)return;
  const elapsed=groundAge-aim.start;
  if(!aim.fired&&elapsed>=.73){
   aim.fired=true;tank.nextAim=aim.start+6.2;
   tankVolley(tank,tankTarget(tank)||{...aim,x:aim.x-aim.speed*elapsed});
  }
  if(elapsed>=1.86)tank.aim=null;
 }
 function drawTank(){
  const tank=kai?.tank;
  if(!tank||!successRoute)return;
  const h=suitHeight(),foot=tank.y+h/2;
  if(tank.aim){
   const t=groundAge-tank.aim.start;
   const i=[.3,.48,.73,.83,.96,1.16,1.36,1.86].findIndex(end=>t<end);
   successRoute.poseSprite('tankFire',i<0?7:i,tank.x,foot,h);
  }else{
   successRoute.poseSprite(tank.reverse?'tankReverse':'tankDrive',Math.floor(tank.drive)%8,tank.x,foot,h);
  }
 }
 function trackKai(p){
  const dx=p.x-(kai.lastX??p.x),dy=p.y-(kai.lastY??p.y);
  kai.lastX=p.x;kai.lastY=p.y;
  if(Math.abs(dx)>.05)kai.reverse=dx<0;
  else if(Math.abs(dy)<.05)kai.reverse=false;
  kai.stride=((kai.stride||0)+Math.min(8,Math.hypot(dx,dy))/14)%8;
 }
 function updateKaiBonus(){
  const top=groundTop()+50,bottom=groundBottom()-50;
  while(kai.nextEvent<kaiEvents.length&&kaiEvents[kai.nextEvent].at<=groundAge){
   const {kind,lane,group,x=W+12}=kaiEvents[kai.nextEvent++];
   if(kind==='trail'){
    const y=lerp(top,bottom,lane/2);
    for(let i=0;i<3;i++){
     // materialDrop offsets its source by 20px. Keep the whole arc reachable.
     api.material?.(x+i*46,y+20+(i===1?-16:0),i===1?3:2,1);
     kai.trailDrops=(kai.trailDrops||0)+1;
    }
    continue;
   }
   groupIndex=group+1;
   if(kind==='dopp'){
    for(let i=0;i<3;i++)addEnemy(kind,{group,slot:i,x:W+50+i*92,y:groundTop()-6-i*24,hp:2,kaiPatrol:true});
   }else{
    addEnemy(kind,{group,slot:lane,y:lerp(top,bottom,lane/2),role:kind==='zaku'?'gun':undefined,
     hp:kind==='zaku'?4:3,kaiPatrol:true});
   }
  }
 }
 function updateKaiEnemy(e,dt){
  const p=api.player(),air=e.stage8Kind==='dopp';
  e.age+=dt;
  if(e.stage8Kind==='top'){
   e.x+=55*dt;e.y-=110*dt;
   if(e.age>3||e.x>W+100||e.y< -40)e.retreated=true;
   return;
  }
  e.facing=-1;
  e.x-=(air?175:e.stage8Kind==='tank'?106:120)*dt;
  e.y+=Math.sin(e.age*1.25+(e.slot||0))*10*dt;
  if(e.x< -55){e.retreated=true;return;}
  // One telegraphed shot per ground unit or lead aircraft. Survivors pass
  // straight through instead of turning back and accumulating behind Kai.
  const dx=e.x-p.x;
  if(e.kaiPatrol&&(!air||e.slot===0)&&!e.fired&&e.x<W-45&&dx<490&&dx>95){
   e.aware=true;e.aimTime=(e.aimTime||0)+dt;
   if(e.aimTime>=.8){e.fired=true;emit(e,targetAngle(e),175);}
  }
  if(groundAge>groundGrace&&Math.hypot(dx,e.y-p.y)<e.size*.28+13)api.hit?.(4,1,e);
 }
 function startGround(success,asKai=false){
  handoff=null;
  kai=asKai?{tank:makeTank(),bonusStart:api.pendingMaterials?.()||0,nextEvent:0,lineIndex:0,nextLineAt:3,line:{talk:0,cue:{}},shotAt:-2,cannonAt:-2}:null;
  if(kai)scroll=0;
  story=null;sceneShot=null;api.clearInput?.();begin();result=success;phase='ground';phaseAge=groundAge=0;scouts=[];groupIndex=0;pending=[];airQueue=[];support=null;pressure=cooldown=0;groundGrace=1.6;api.clearThreats?.();const p=api.player();p.x=160;p.y=(groundTop()+groundBottom())/2;p.dying=0;p.inv=Math.max(p.inv||0,1.6);api.resetTrail?.();announce(kai?'奇襲成立　素材回収ボーナス　Aで二連砲':success?'奇襲成立 — 敵の背後から突破！':'奇襲失敗 — 敵は最初から警戒、猛攻に備えろ！',5);}
 function tremorPose(){const strength=phase==='transport'?(wobble?smooth(wobble.age/.2):smooth(settle/.3)):0;return {x:2*Math.sin(flightAge*71)*strength,y:1.4*Math.sin(flightAge*89+.7)*strength,angle:.01*Math.sin(flightAge*67)*strength};}
 function afterMove(dt){const p=api.player();if(story?.kind==='successLanding'){if(story.stage==='snipe')successRoute.clampReticle();return;}if(phase==='transport'){if(wobble?.inputOrigin){const speedIndex=clamp(p.speed||0,0,4),speeds=[120,230,350,520,780],ratio=speeds[Math.max(0,speedIndex-3)]/speeds[speedIndex],origin=wobble.inputOrigin;p.x=origin.x+(p.x-origin.x)*ratio;p.y=origin.y+(p.y-origin.y)*ratio;wobble.inputOrigin=null;}
   p.x=clamp(p.x,GW/2,W-GW/2);p.y=clamp(p.y,playTop+GH/2,playBottom()-GH/2);const late=smooth((flightAge-45)/10),warm=smooth(flightAge/8),rate=wobble?-2.5:(3+3*warm+late)*.85;alert=clamp(alert+rate*dt,0,100);contactInv=Math.max(0,contactInv-dt);if(contactInv===0&&insideRecon()){hits++;stats.reconContacts++;alert=clamp(alert+30,0,100);contactInv=2;api.contact?.(p.x,p.y);announce('機体接触！ 警戒心＋30 — Bで警戒を下げろ',2);}dangerAge=p.y>dangerY()?dangerAge+dt:0;if(alert>=100)finishTransport(false,'敵警戒心100');else if(dangerAge>=1-1e-8)finishTransport(false,'危険高度に連続1秒');else if(flightAge>=60-1e-8)finishTransport(true);
  }else if(phase==='ground'){constrain(p);if(kai)trackKai(p);}}
 function constrain(p,pad=28){if(phase==='ground'){p.x=clamp(p.x,40,W-45);p.y=clamp(p.y,groundTop()+pad,groundBottom()-pad);}else if(phase==='transport'){p.x=clamp(p.x,GW/2,W-GW/2);p.y=clamp(p.y,playTop+GH/2,playBottom()-GH/2);}}
 function suitHeight(){return images.zaku?65*images.zaku.sh/images.zaku.sw:44;}
 function drawSuitFrame(a,x,y,height,alpha=1,flip=false){const scale=height/(a.bodyHeight||a.sh),width=a.sw*scale,fullHeight=a.sh*scale,dx=a.bodyX===undefined?-width/2:(a.sx-a.bodyX)*scale,dy=a.bodyBottom===undefined?height/2-fullHeight:height/2+(a.sy-a.bodyBottom)*scale;ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(a.im,a.sx||0,a.sy||0,a.sw,a.sh,dx,dy,width,fullHeight);ctx.restore();}
 function addEnemy(kind,extra={}){const e={type:'zaku',stage8Kind:kind,x:W+80,y:groundTop()+90,hp:kind==='zaku'?12:kind==='tank'?6:kind==='top'?2:4,size:kind==='zaku'?suitHeight():kind==='tank'?52:40,age:0,aware:!result,awareAge:0,propagated:false,shot:.2+(serial++%5)*.17,burst:0,facing:result?1:-1,...extra};api.add(e);stats.spawned[kind]++;if(e.role)stats.roles[e.role]++;return e;}
 function addWave(index,reinforce=false){const w=WAVES[index];let lane=0;const kinds=[];for(let i=0;i<w.tanks;i++)kinds.push({kind:'tank',row:index===1?i%2:i%3});for(let i=0;i<w.roles.length;i++)kinds.splice(Math.min(kinds.length,1+i*2),0,{kind:'zaku',role:w.roles[i],row:i%3});for(const e of kinds)pending.push({...e,group:index,slot:lane++});for(let i=0;i<w.dopp/3;i++)airQueue.push({group:index,at:groundAge+1.5+i*6,formation:i});if(!reinforce)announce('第'+(index+1)+'防衛線'+(index===2?' — 敵最大密度':''),3);}
 function spawnPending(dt){nextSpawn-=dt;if(pending.length&&nextSpawn<=0){const count=api.enemies().filter(e=>e.stage8Kind&&['zaku','tank'].includes(e.stage8Kind)&&e.hp>0&&!e.retreated&&e.x> -80&&e.x<W+200).length;if(count<30){const q=pending.shift(),rowHeight=(groundBottom()-groundTop()-70)/5;addEnemy(q.kind,{...q,x:W+50+(q.slot%3)*25,y:groundTop()+35+(q.slot%5)*rowHeight});nextSpawn=.5;}}
  if(airQueue.length&&groundAge>=airQueue[0].at){const q=airQueue.shift();for(let i=0;i<3;i++)addEnemy('dopp',{group:q.group,slot:i,x:result?-100-i*100:W+100+i*100,y:125+q.formation*75+i*13,fromRight:!result,unawarePass:!!result});}}
 function noticeEnemy(e){if(e.aware)return;e.aware=true;e.awareAge=0;e.propagated=false;e.burst=0;e.prepared=false;e.shot=0;}
 function prepDelay(e){if(!result)return e.role==='hawk'||e.role==='leg'?1.1:.9;return e.stage8Kind==='dopp'?1.5:e.role==='hawk'||e.role==='leg'?2.5:2;}
 function emit(e,angle,speed=240){api.addBullet({x:e.x+e.facing*20,y:e.y-5,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:4,type:'bullet',damage:kai?3:result?18:15,stage8Bullet:true});}
 function targetAngle(e){const p=api.player();return e.aware?Math.atan2(p.y-e.y,p.x-e.x):Math.atan2(H*.55-e.y,W+240-e.x);}
 function burst(e,n,speed,interval=.18){e.burst=n;e.burstSpeed=speed;e.burstInterval=interval;e.aim=targetAngle(e);e.burstClock=0;}
 function updateEnemy(e,dt){if(!e.stage8Kind)return false;if(kai&&phase==='ground'){updateKaiEnemy(e,dt);return true;}if(phase!=='ground'){if(e.stage8Kind!=='wreck'){e.retreatAge=(e.retreatAge||0)+dt;e.legFlash=Math.max(0,(e.legFlash||0)-dt);if(e.burst>0){e.burstClock-=dt;if(e.burstClock<=0){emit(e,e.aim,e.burstSpeed);e.burst--;e.burstClock=e.burstInterval;}}if(!e.burst&&e.retreatAge>.7)e.facing=1;const speed=lerp(40,170,smooth(e.retreatAge/2));e.x+=speed*dt;e.y-=e.stage8Kind==='dopp'||e.stage8Kind==='top'?90*smooth(e.retreatAge/2)*dt:0;if(e.x>W+150||e.y< -100){e.retreated=true;e.hp=0;}}return true;}e.age+=dt;const p=api.player();if(!e.aware&&Math.hypot(e.x-p.x,e.y-p.y)<=300&&e.x<W+80)noticeEnemy(e);if(e.aware){e.awareAge+=dt;e.facing=p.x>e.x?1:-1;if(!e.propagated&&e.awareAge>=1.5){e.propagated=true;for(const n of api.enemies())if(n!==e&&n.stage8Kind&&n.hp>0&&n.x>=-40&&n.x<=W+100&&Math.hypot(n.x-e.x,n.y-e.y)<=180)noticeEnemy(n);}}const ready=groundAge>=groundGrace&&(!e.aware||e.awareAge>=prepDelay(e));
  if(e.stage8Kind==='top'){e.x-=60*dt;e.y-=e.age<.8?70*dt:12*dt;if(e.age>=.8&&!e.fired){e.fired=true;burst(e,result?3:2,240);}if(e.age>2){e.x+=260*dt;e.y-=160*dt;}if(e.age>7||e.y< -80||e.x>W+100)e.retreated=true;}
  else if(e.stage8Kind==='dopp'){if(e.unawarePass&&!e.aware){e.x+=150*dt;e.facing=1;if(e.x>W+80){e.unawarePass=false;e.aware=true;e.awareAge=0;e.fromRight=true;e.x=W+90;}}else{e.x-=155*dt;e.y=clamp(e.y+Math.sin(e.age*.8+e.slot)*12*dt,85,H*.43);e.facing=-1;}if(ready&&e.age>1+e.slot*.4&&!e.fired){e.fired=true;burst(e,result?3:2,280,.15);}if(e.x< -180){e.retreated=true;}}
  else {if(e.stage8Kind==='zaku'&&e.aware&&e.role!=='hawk'){const tx=clamp(p.x+235,110,W-80),ty=clamp(p.y+Math.sin(e.age*1.5+(e.slot||0))*115,groundTop()+35,groundBottom()-30);e.x+=clamp(tx-e.x,-145*dt,100*dt);e.y+=clamp(ty-e.y,-85*dt,85*dt);}else{if(!(e.role==='hawk'&&e.aware))e.x-=e.stage8Kind==='tank'?80*dt:95*dt;e.y=clamp(e.y+Math.sin(e.age*.8+(e.slot||0))*8*dt,groundTop()+35,groundBottom()-30);}if(e.role==='hawk'&&e.aware&&ready){if(!e.hawkMode||e.hawkMode==='wait'){e.shot-=dt;if(e.shot<=0){e.hawkMode='windup';e.hawkClock=result?.6:.75;e.target={x:p.x,y:p.y};}}else if(e.hawkMode==='windup'){e.hawkClock-=dt;if(e.hawkClock<=0){e.hawkMode='dash';e.hawkClock=.42;e.origin={x:e.x,y:e.y};}}else if(e.hawkMode==='dash'){e.hawkClock-=dt;const u=smooth(1-e.hawkClock/.42);e.x=lerp(e.origin.x,e.target.x,u);e.y=lerp(e.origin.y,e.target.y,u);if(e.hawkClock<=0){e.hawkMode='recover';e.hawkClock=1;e.lunges=(e.lunges||0)+1;e.reposition={x:clamp(p.x+(e.lunges%2?210:-210),90,W-90),y:clamp(p.y+((e.slot||0)%2?65:-65),groundTop()+35,groundBottom()-30)};}}else {const d=Math.hypot(e.reposition.x-e.x,e.reposition.y-e.y),step=Math.min(d,250*dt);if(d>0){e.x+=(e.reposition.x-e.x)/d*step;e.y+=(e.reposition.y-e.y)/d*step;}if((e.hawkClock-=dt)<=0){e.hawkMode='wait';e.shot=result?.7:1.5;}}}
   else if(ready){e.shot-=dt;if(e.shot<=0){if(e.role==='leg'){e.legFlash=.55;const aim=targetAngle(e);if(e.aware&&api.legMissile)api.legMissile(e);else emit(e,aim,240);e.shot=result?3.6:5.4;}else if(e.stage8Kind==='tank'){emit(e,targetAngle(e),230);e.shot=result?3.5:5.2;}else{burst(e,result?4:3,240);e.shot=result?2.8:4.2;}}}if(e.x< -150)e.retreated=true;}
  e.legFlash=Math.max(0,(e.legFlash||0)-dt);if(e.burst>0){e.burstClock-=dt;if(e.burstClock<=0){emit(e,e.aim,e.burstSpeed);e.burst--;e.burstClock=e.burstInterval;}}if(groundAge>groundGrace&&e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<e.size*.28+13&&!api.meleeSafe?.(e))api.hit?.(25,1,e);return true;}
 function filterDamage(e,damage){if(!e.stage8Kind)return damage;if(phase!=='ground'||e.retreated)return 0;noticeEnemy(e);return damage;}
 function onKilled(e){if(!e.stage8Kind)return false;if(e.rewarded)return true;e.rewarded=true;e.hp=0;e.retreated=true;api.explode?.(e.x,e.y,'#ffb66a',e.stage8Kind==='zaku'?26:20,'zaku');api.score?.(e.stage8Kind==='zaku'?180:e.stage8Kind==='tank'?120:100);const high=e.stage8Kind==='zaku'||e.stage8Kind==='tank';
  const value=kai?(high?3:2):(e.stage8Kind==='zaku'?2:1);
  const y=kai?clamp(e.y,groundTop()+55,groundBottom()-18):e.y;
  api.material?.(e.x,y,value,1);
  stats.materialDrops++;
  if(stats.materialDrops%6===0&&e.stage8Kind!=='top')api.capsule?.(e.x,e.y);
  if(e.stage8Kind==='tank')addEnemy('top',{x:e.x,y:e.y-12,hp:kai?1:2,aware:e.aware,awareAge:5,facing:e.facing});
  return true;
 }
 function updateSupport(dt){const turned=api.enemies().filter(e=>e.stage8Kind&&e.aware&&e.hp>0&&!e.retreated&&e.x>20&&e.x<W+30);if(support){support.age+=dt;for(const at of [0,2,4])if(support.age>=at&&!support.fired.has(at)){support.fired.add(at);const targets=turned.filter(e=>e.hp>0&&!e.retreated).sort((a,b)=>b.x-a.x).slice(0,2);for(const e of targets){e.hp=0;onKilled(e);stats.supportKills++;}support.flash=.3;api.supportShot?.();}support.flash=Math.max(0,support.flash-dt);if(support.age>=4.4){support=null;cooldown=12;pressure=0;}return;}const beforeCooldown=cooldown;cooldown=Math.max(0,cooldown-dt);const activeTime=Math.max(0,dt-beforeCooldown);pressure=activeTime>0&&turned.length>=6?pressure+activeTime:0;const initialFailure=!result&&stats.supportWaves===0;if((initialFailure?groundAge>=25:cooldown===0&&pressure>=3)&&(!initialFailure||cooldown===0)){support={age:0,fired:new Set(),flash:0};stats.supportWaves++;pressure=0;announce(handoff?.call?'援護射撃！ 敵を挟撃する':'ホワイトベース：援護射撃！ 敵を挟撃する',4);api.communication?.();}}
 function endGround(){phase='rout';phaseAge=0;api.clearInput?.();const p=api.player();p.melee=null;p.backBoost=0;endingStart={x:p.x,y:p.y};story={kind:'ending',gawExit:!!handoff?.final,musicRebased:false,cutRevision:422,sceneRevision:423,stage:'wait',age:0,quiet:0,talk:0,cue:{},hold:0};for(const e of api.enemies())if(e.stage8Kind){e.retreatAge=0;e.noNewAttack=true;}if(story.gawExit)noticeTime=0;else announce('敵の攻撃が収まっていく……',3);}
 function voiceClock(name,duration,dt,clock=story,offset=0){if(!clock.voiceStarted){clock.voiceStarted=true;clock.talk=Math.max(clock.talk||0,offset);api.startStoryVoice?.(name,offset);}const actual=api.storyVoiceTime?.(clock.cue,dt,name);clock.talk=actual==null?Math.min(duration,clock.talk+dt):Math.max(clock.talk,actual);return clock.talk>=duration-.01;}
 function endingMusicClock(dt){if(!story.musicStarted)return;const status=api.endingMusicTime?.();story.musicDuration=status?.duration>0?status.duration:45.839183673469385;const before=story.musicTime||0;if(status){story.musicTime=Math.max(before,Number.isFinite(status.time)?status.time:0);story.musicStall=story.musicTime>before+.002?0:(story.musicStall||0)+dt;if(story.musicStall>=12)story.musicFallback=true;if(story.musicFallback)story.musicTime+=dt;story.musicDone=!!status.ended||story.musicTime>=story.musicDuration-.015;}else{story.musicTime=before+dt;story.musicDone=story.musicTime>=story.musicDuration;}story.fade=story.fade||0;}
 function updateEnding(dt){if(!story)story={kind:'ending',stage:'wait',age:0,quiet:0,talk:0,cue:{},hold:0};const previousMusic=story.musicTime||0;endingMusicClock(dt);const musicStep=story.musicStarted&&!story.musicDone?Math.max(0,(story.musicTime||0)-previousMusic):dt;story.age+=['lookUp','windowZoom','cabinFade','shipDeparture'].includes(story.stage)?musicStep:dt;const p=api.player();p.x=endingStart.x;p.y=endingStart.y;
  if(story.stage==='wait'){for(const e of api.enemies())if(e.stage8Kind&&e.hp>0&&!e.retreated)updateEnemy(e,dt);api.coast?.(dt);const remaining=api.threatCount?.()??api.enemies().filter(e=>e.stage8Kind&&e.hp>0&&!e.retreated&&e.x<W+150).length;story.quiet=remaining===0?story.quiet+dt:0;api.settleEndingPickups?.(dt,1-smooth(story.age/3));if(story.gawExit){endGawBattle();return;}if(story.age>=4&&story.quiet>=1.5){api.clearEndingPickups?.();story.stage='battleFadeOut';story.age=0;sceneShot=api.captureFrame?.()||null;}return;}
  if(story.stage==='battleFadeOut'){if(story.age>=2){story.stage='epilogueFadeIn';story.age=0;}return;}
  if(story.stage==='epilogueFadeIn'){if(story.age>=2){story.stage='conversation';story.age=0;}return;}
  if(story.stage==='pan'){if(story.age>=2){story.stage='conversation';story.age=0;}return;}
  if(story.stage==='conversation'){if(story.age>=6){const finished=voiceClock('stage8Epilogue',33.25,Math.min(dt,story.age-6));if(story.talk>=21.25&&!story.musicStarted){story.musicStarted=true;story.musicTime=0;}if(finished){story.hold+=musicStep;if(story.hold>=1){story.stage='lookUp';story.age=0;story.windowReached=true;}}}return;}
  if(story.stage==='lookUp'){if(story.age>=4){story.stage='windowZoom';story.age-=4;}return;}
  if(story.stage==='windowZoom'){if(story.age>=9.57){story.stage='cabin';story.age-=9.57;}return;}
  if(story.stage==='cabin'){if(!story.cabinEntered){story.cabinEntered=true;story.voiceStarted=false;story.cue={};story.talk=0;}if(voiceClock('stage8Cabin',9.97,dt)){story.cabinDone=true;story.stage='cabinFade';story.age=0;}return;}
  if(story.stage==='cabinFade'){if(story.age>=.8){story.stage='shipDeparture';story.age-=.8;}return;}
  if(story.stage==='shipDeparture'){if(story.age>=6){story.stage='musicTail';story.age-=6;story.shipGone=true;}return;}
  if(story.stage==='musicTail'){const songFade=clamp(((story.musicTime||0)-((story.musicDuration||45.839183673469385)-2))/2,0,1);story.fade=Math.min(songFade,(story.fade||0)+musicStep/2);if(story.musicDone&&story.fade>=.999){complete=true;api.complete?.();}return;}
  if(story.stage==='fade'&&story.age>=4.5){complete=true;api.complete?.();}
 }

 // Failed transport: finish the passenger inspection, report the exposed Gundam,
 // then resume the unmodified civilian/farewell recording at its saved source position.
 function updateLandingStory(dt){story??={kind:'landing',landingRevision:427,talk:0,cue:{},hold:0};if(story.report&&!story.report.done){if(voiceClock('stage8MsReport',4.15,dt,story.report)){story.report.done=true;story.voiceStarted=false;story.cue={};}return;}const finished=voiceClock('stage8Landing',34.05,dt,story,story.resumeAt||0);if(result===false&&!story.reportHandled&&story.talk>=19.2&&!finished){story.reportHandled=true;story.resumeAt=story.talk;api.stopStoryVoice?.('stage8Landing');story.report={talk:0,cue:{},voiceStarted:false,done:false};return;}if(finished){story.hold+=dt;if(story.hold>=2.5)startGround(result);}}
 function update(t,dt){if(complete)return;begin();phaseAge+=dt;noticeTime=Math.max(0,noticeTime-dt);if(phase==='handoff'){updateHandoff();return;}scroll+=dt*(handoff?.call?-1:1)*(phase==='ground'?50:phase==='transport'?-40:phase==='rout'&&story?.stage==='wait'?50*(1-smooth(story.age/2.5)):0);if(phase==='brief'){if(phaseAge>=3){phase='launch';phaseAge=0;}return;}if(phase==='launch'){const p=api.player(),u=smooth(phaseAge/4);p.x=lerp(W+GW,W-170,u);p.y=lerp(groundBottom()-45,shipCenter(),u);if(phaseAge>=4){phase='transport';phaseAge=0;flightAge=0;seedScouts();}return;}if(phase==='transport'){flightAge=Math.min(60,flightAge+dt);if(wobble){wobble.age+=dt;if(wobble.age>=wobble.duration){wobble=null;settle=.3;}}else{settle=Math.max(0,settle-dt);needle=(needle+dt/3)%1;}if(wobble)wobble.inputOrigin={x:api.player().x,y:api.player().y};updateScouts(dt);return;}if(story?.kind==='successLanding'&&successRoute){const outcome=successRoute.update(story,dt);if(story.stage==='snipe'||story.stage==='snipeResult')phase='snipe';if(outcome)startGround(outcome.success,outcome.kai);return;}if(phase==='unload'){for(const e of scouts){e.x-=(e.vx||e.speed)*dt;e.y+=(e.vy||0)*dt;}const p=api.player(),u=smooth(phaseAge/5);p.x=lerp(endingStart.x,W-300,u);const landY=H*.91-GH/2;p.y=lerp(endingStart.y,landY,u);if(phaseAge>=11.5)updateLandingStory(Math.min(dt,phaseAge-11.5));return;}if(phase==='ground'){groundAge+=dt;
  updateKaiRadio(dt);
  if(updateHandoffRadio(dt))return;
  if(kai){updateKaiBonus();updateTank(dt);return;}
  if(groupIndex<WAVES.length&&groundAge>=WAVES[groupIndex].at)addWave(groupIndex++);
  spawnPending(dt);updateSupport(dt);
  if(handoff?.call)updateFinalCall(dt);
  else if(!kai&&groupIndex===WAVES.length&&!pending.length&&!airQueue.length&&groundAge>=GROUND_SECONDS)endGround();
  return;}if(phase==='rout'){updateEnding(dt);return;}if(phase==='civilians'){if(phaseAge>=4){phase='fade';phaseAge=0;}return;}if(phase==='fade'&&phaseAge>=4){complete=true;api.complete?.();}}
 function paint(key,x,y,width,flip=false,angle=0){const a=images['stage8_'+key];if(!a)return;ctx.save();ctx.translate(x,y);ctx.rotate(angle);if(flip)ctx.scale(-1,1);ctx.drawImage(a.im,a.sx||0,a.sy||0,a.sw,a.sh,-width/2,-width*a.sh/a.sw/2,width,width*a.sh/a.sw);ctx.restore();}
 const CIVILIAN_FRAMES=[[[73, 24, 197, 324], [435, 24, 197, 324], [797, 24, 197, 324]], [[67, 395, 190, 319], [429, 395, 190, 319], [791, 395, 190, 319]], [[83, 752, 176, 361], [445, 752, 176, 361], [807, 752, 176, 361]], [[103, 1202, 130, 226], [465, 1202, 130, 226], [827, 1202, 130, 226]]];
 function walker(row,frame,px,feet,scale,bob){
  const art=images.stage8_civilians;if(!art)return;
  const [sx,sy,sw,sh]=CIVILIAN_FRAMES[row][frame],height=[31,30,34,22][row]*scale,width=height*sw/sh;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.fillStyle='rgba(36,32,23,.18)';
  ctx.beginPath();ctx.ellipse(px,feet+1,width*.48,1.5,0,0,Math.PI*2);ctx.fill();
  ctx.drawImage(art.im,sx,sy,sw,sh,px-width/2,feet-height+bob,width,height);ctx.restore();
 }
 function people(age,x,y,scale=1,count=8){
  const rows=[0,1,2,3,2,3,0,1,3];
  for(let i=0;i<count;i++){
   const elapsed=age-i*.36;if(elapsed<0)continue;
   const u=clamp(elapsed/3,0,1),frame=u<1?Math.floor(elapsed*7)%3:1;
   walker(rows[i],frame,x+u*(100+i*14)*scale,y+7+(i%3)*3,scale,u<1?Math.sin(elapsed*14)*.4:0);
  }
 }

 // The distant carrier crosses the sky without joining the patrol or
 // affecting alert/contact checks. t=0 is the first line of the radio.
 function drawTransportGaw(t){
  const a=images.stage6_gaw;
  if(!a)return;
  const w=W*.09,h=w*a.sh/a.sw,x=W*(1.06-.0167*(t+14)),y=H*.137+3*Math.sin(.24*t);
  if(x+w/2<=0||x-w/2>=W)return;
  ctx.drawImage(a.im,a.sx||0,a.sy||0,a.sw,a.sh,x-w/2,y-h/2,w,h);
 }
 // All three paintings use the same 1536 x 1024 canvas as the landing
 // animation. Keep their transparent padding so the airframe stays aligned.
 function drawTransportHull(key,x,y,angle=0,opacity=1){
  const a=images['stage8_'+key];
  if(!a)return;
  ctx.save();ctx.globalAlpha*=opacity;ctx.translate(x,y);ctx.rotate(angle);
  ctx.drawImage(a.im,0,0,a.im.width,a.im.height,-GW/2,-GH/2,GW,GH);
  ctx.restore();
 }
 function drawBackdrop(){const ground=phase==='ground'||['unload','rout','civilians','fade'].includes(phase);drawTerrain(ground?images.stage6_wilderness:images.stage6_sky,ground,ground?scroll:scroll*.45,!!handoff?.call);if(phase==='transport'){drawTransportGaw(flightAge-TRANSPORT_SECONDS);if(!scouts.length&&flightAge>=58.5)successRoute?.drawObserver(flightAge-TRANSPORT_SECONDS);for(const e of scouts)paint('recon',scoutX(e),e.y,SCOUT_WIDTH,(e.vx||1)>0,Math.atan2(e.vy||0,Math.abs(e.vx||1))*.4);const dy=dangerY();ctx.fillStyle='rgba(210,45,32,.14)';ctx.fillRect(0,dy,W,playBottom()-dy);ctx.strokeStyle='#ee9982';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,dy);ctx.lineTo(W,dy);ctx.stroke();if(dangerAge>0){ctx.fillStyle='#ffb3a5';ctx.font='bold 19px sans-serif';ctx.fillText('高度低下！ '+dangerAge.toFixed(1)+' / 1.0秒',W/2-110,dy-10);}}if(phase==='unload'){for(const e of scouts)paint('recon',scoutX(e),e.y,SCOUT_WIDTH,(e.vx||1)>0,Math.atan2(e.vy||0,Math.abs(e.vx||1))*.4);if(result&&phaseAge>5.5)people(phaseAge-5.5,api.player().x+25,groundBottom()-30);}if(phase==='civilians')people(phaseAge+2,W*.3,groundBottom()-30);if(phase==='ground'||phase==='rout'){drawGroundShips();if(support?.flash>0){ctx.fillStyle='rgba(255,240,170,'+support.flash*2+')';ctx.fillRect(W-55,0,55,H);ctx.strokeStyle='#cffaff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(W,H*.3);ctx.lineTo(W*.45,H*.6);ctx.stroke();}}}
 function drawEnemy(e){if(!e.stage8Kind)return false;if(e.retreated||e.hp<=0)return true;const name=e.stage8Kind==='tank'?'stage6_magella':e.stage8Kind==='top'?'stage6_magellaTop':e.stage8Kind==='dopp'?'stage6_dopp':e.role==='hawk'&&e.hawkMode==='dash'?'groundZakuAction5':e.role==='hawk'&&e.aware?'groundZakuAction4':e.role==='leg'&&(e.aware||e.legFlash>0)?'groundZakuAction8':e.role==='gun'&&e.burst>0?'groundZakuAction0':'groundZakuRun'+Math.floor(e.age*8)%8,a=images[name]||images.zaku;if(!a)return true;
  const magella=e.stage8Kind==='tank'||e.stage8Kind==='top';
  const width=magella?root.GroundSupportArt.magellaWidth(suitHeight(),e.stage8Kind==='top'):28*a.sw/a.sh;
  const height=magella?width*a.sh/a.sw:e.stage8Kind==='zaku'?suitHeight():28;
  if(e.stage8Kind==='zaku')drawSuitFrame(a,e.x,e.y,height,1,e.facing>0);else{ctx.save();ctx.translate(e.x,e.y);if(e.facing>0)ctx.scale(-1,1);ctx.drawImage(a.im,a.sx||0,a.sy||0,a.sw,a.sh,-width/2,-height/2,width,height);ctx.restore();}if(e.role==='hawk'&&e.hawkMode==='windup'){ctx.setLineDash([7,7]);ctx.strokeStyle='#ffc96b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.target.x,e.target.y);ctx.stroke();ctx.setLineDash([]);}if(e.aware){ctx.fillStyle='#ffb79a';ctx.font='14px sans-serif';ctx.fillText('!',e.x-3,e.y-height/2-8);}return true;}

 // Hold back the last two lines until the camera reaches Amuro. Audio is
 // authoritative here: a slow device must not cut off the last syllable.
 function tickRadio(clip,clock,dt){
  if(!clock.done){
   voiceClock(clip.key,clip.seconds,dt,clock);
   clock.done=clock.talk>=clip.seconds;
  }
  return clock.done;
 }
 function updateHandoffRadio(dt){
  if(!kai){
   if(handoff?.call)tickRadio(AMURO_CALL,handoff.call,dt);
   return false;
  }
  if(kai.line||groundAge<RELAY_AT-LAKE_REPORT.seconds||groundAge<kai.nextLineAt)return false;
  handoff??={report:{talk:0,cue:{}}};
  if(!tickRadio(LAKE_REPORT,handoff.report,dt)||api.player().dying>0)return false;

  // The outgoing battle stays at its world location. Only the strip of the
  // previous frame still inside the camera is drawn. No live actor follows.
  sceneShot=api.captureFrame?.()||null;
  phase='handoff';phaseAge=noticeTime=0;
  Object.assign(handoff,{origin:scroll-50*dt,x:160,y:(groundTop()+groundBottom())/2});
  pending=[];airQueue=[];support=null;pressure=cooldown=nextSpawn=0;
  api.clearInput?.();api.clearThreats?.();api.clearEndingPickups?.();api.clearHandoffEffects?.();
  const p=api.player();p.melee=null;p.backBoost=p.meleeCooldown=0;
  api.resetTrail?.();
  return true;
 }
 function updateHandoff(){
  if(phaseAge<PAN_SECONDS)return;
  const p=api.player();
  kai=null;phase='ground';phaseAge=0;sceneShot=null;
  groundAge=RELAY_AT;groundGrace=groundAge+1.6;
  p.x=handoff.x;p.y=handoff.y;p.inv=Math.max(p.inv||0,1.6);
  api.clearInput?.();api.resetTrail?.();
  // Leave the terrain mirrored, but move it left as the new pilot advances.
  scroll=handoff.origin+PAN_DISTANCE;
  handoff.call={talk:0,cue:{}};
  tickRadio(AMURO_CALL,handoff.call,0);
  // Old Kai-only saves may already have passed this point in the wave list.
  groupIndex=AMURO_WAVE;
  addWave(groupIndex++);
 }
 function startHandoffForTest(){
  reset();startGround(true,true);
  kai.line=null;kai.lineIndex=KAI_RADIO.length;
  groundAge=phaseAge=RELAY_AT-LAKE_REPORT.seconds;
  skipPastKaiEvents();groupIndex=WAVES.findIndex(w=>w.at>groundAge);
  scroll=groundAge*50;
 }
 function drawTerrain(art,ground,offset,reverse){
  ctx.fillStyle='#5b9ed9';ctx.fillRect(0,0,W,H);
  if(!art)return;
  const width=ground?W*2.2:W*1.5;
  ctx.save();
  if(reverse){ctx.translate(W,0);ctx.scale(-1,1);}
  if(!ground||(!kai&&!handoff)){
   for(let i=-2;i<3;i++)ctx.drawImage(art.im,0,0,art.im.width,art.im.height,i*width-offset%width,0,width,H);
   ctx.restore();return;
  }
  // The left and right cliffs have different horizons. Join matching edges
  // at each boundary, including the accelerated trip between the pilots.
  const first=Math.floor(offset/width);
  for(let i=first;i<=first+1;i++){
   const x=Math.round(i*width-offset);
   if(x>=W||x+width<=0)continue;
   ctx.save();
   if(i%2){ctx.translate(x+width,0);ctx.scale(-1,1);}
   else ctx.translate(x,0);
   ctx.drawImage(art.im,0,0,art.im.width,art.im.height,0,0,width,H);
   ctx.restore();
  }
  ctx.restore();
 }

 // The final call and the escort belong to the playable battle. A save contains
 // both their clocks and the escort position; the previous pilot is never a weapon slot.
 function startGawForTest(){
  reset();startGround(true);
  groundAge=RELAY_AT+AMURO_CALL.seconds+1.2;phaseAge=groundAge-RELAY_AT;
  scroll=RELAY_AT*50+PAN_DISTANCE-phaseAge*50;
  handoff={call:{done:true,talk:AMURO_CALL.seconds},gap:1.2};
  groupIndex=WAVES.length;addWave(groupIndex-1);
 }
 function followAmuro(dt){
  const p=api.player(),e=handoff.escort;
  const tx=Math.max(22,p.x-88),top=groundTop()+32,bottom=groundBottom()-30;
  // Pass on a different ground lane, leaving room for the player's equipment.
  const separation=clamp((100-p.x)/60,0,1);
  const side=p.y<top+80?1:-1;
  if(p.y<top+46||p.y>bottom-46)e.side=side;
  const ty=clamp(p.y+e.side*(42+separation*26),top,bottom);
  const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy);
  const step=Math.min(1,1-Math.exp(-dt*(e.joined?6:3.8)),(e.joined?520:330)*dt/(d||1));
  e.x+=dx*step;e.y+=dy*step;
  if(!e.joined&&dx> -12)e.joined=true;
  e.walk=(e.walk||0)+d*step*.078;
 }
 function updateFinalCall(dt){
  if(!handoff?.call?.done)return;
  if(!handoff.final){
   handoff.gap=(handoff.gap||0)+dt;
   if(handoff.gap<1.2)return;
   const p=api.player(),side=p.y<groundTop()+112?1:-1;
   handoff.escort={x:W+45,y:p.y+side*55,walk:0,side,joined:false};
   handoff.final={cue:{},talk:0,reserves:0};
  }
  const radio=handoff.final;
  const done=tickRadio(GAW_FINAL,radio,dt);
  followAmuro(dt);
  if(done){
   if(api.player().dying>0)return;
   pending=[];airQueue=[];support=null;endGround();return;
  }
  // Keep the existing final line occupied through the longer conversation.
  // Never stack a new formation on top of a crowded screen.
  if(radio.reserves<2&&radio.talk>=9+14*radio.reserves){
   radio.reserves++;
   if(!pending.length&&api.enemies().filter(e=>e.stage8Kind&&e.hp>0&&!e.retreated).length<24)
    addWave(WAVES.length-1,true);
  }
 }
 function drawEscort(){
  const e=handoff?.escort;
  if(!e||!successRoute)return;
  const h=suitHeight(),frame=Math.floor(e.walk)%8;
  ctx.save();ctx.translate(e.x,e.y);
  if(!e.joined)ctx.scale(-1,1);
  successRoute.poseSprite('kaiWalk',frame,0,h/2,h);
  ctx.restore();
 }
 const GAW_EXIT=6;
 function drawGaw(offset=0){
  const sheet=images.stage6_gawRetreat,frames=root.StageSixGawRetreatFrames;
  const departing=phase==='rout'&&story?.gawExit;
  const age=departing?story.age:0;
  const t=phase==='handoff'?0:Math.max(0,groundAge-RELAY_AT);
  const turn=clamp(age/2.35,0,1),away=smooth((age-2.35)/3.3);
  if(away>=1)return;
  const x=W*.68-86*Math.sin(t*.063)+offset-24*Math.sin(Math.PI*turn)+60*away;
  const y=H*.24+4*Math.sin(t*.66)-10*turn-48*away;
  const size=190*(1-.90*away);
  if(x< -size/2)return;
  ctx.save();ctx.globalAlpha*=1-smooth((away-.74)/.26);ctx.imageSmoothingEnabled=false;
  if(sheet&&frames){
   const index=turn<1?Math.min(4,Math.floor(turn*5)):4+Math.min(3,Math.floor(away*4));
   const {sx,sy,sw,sh}=frames[index],scale=size/frames[0].sw;
   ctx.drawImage(sheet.im,sx,sy,sw,sh,x-sw*scale/2,y-sh*scale/2,sw*scale,sh*scale);
  }else{
   const a=images.stage6_gaw;
   if(a)ctx.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,x-size/2,y-size*.2,size,size*.4);
  }
  ctx.restore();
 }
 function drawGroundShips(){
  if(kai)drawTank();
  if(handoff?.call){
   drawGaw();drawEscort();
  }else{
   const ship=images.stage7_ship;
   // Let the distant ship leave before the camera starts travelling.
   const depart=handoff?.report?smooth((handoff.report.talk-LAKE_REPORT.seconds+3)/3):0;
   if(ship&&depart<1)ctx.drawImage(ship.im,ship.sx,ship.sy,ship.sw,ship.sh,W-145+160*depart,H*.16,125,125*ship.sh/ship.sw);
  }
 }
 function endGawBattle(){
  if(story.age<GAW_EXIT)return;
  api.clearThreats?.();api.clearEndingPickups?.();api.clearHandoffEffects?.();
  story.stage='epilogueFadeIn';story.age=0;
 }
 function drawDuskSky(){
  drawSky();
  const dusk=ctx.createLinearGradient(0,0,0,H);
  dusk.addColorStop(0,'#392449c7');dusk.addColorStop(.4,'#bb48559c');
  dusk.addColorStop(.82,'#ff9747e6');dusk.addColorStop(1,'#ffd480');
  ctx.fillStyle=dusk;ctx.fillRect(0,0,W,H);
  ctx.save();
  const x=W*.22,y=H*.77;
  const halo=ctx.createRadialGradient(x,y,0,x,y,W*.33);
  halo.addColorStop(0,'#fff4c7');halo.addColorStop(.20,'#ffbe5da8');halo.addColorStop(1,'#ff9e4300');
  ctx.fillStyle=halo;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#ffefb4';ctx.beginPath();ctx.arc(x,y,32,0,Math.PI*2);ctx.fill();
  const cloud=images.stage6_clouds;
  if(cloud){
   ctx.globalAlpha=.23;
   ctx.drawImage(cloud.im,-120,H*.68,750,120);
   ctx.drawImage(cloud.im,W*.42,H*.54,930,144);
  }
  ctx.restore();
 }
 function drawHandoff(){
  const travel=PAN_DISTANCE*smooth(phaseAge/PAN_SECONDS);
  drawTerrain(images.stage6_wilderness,true,handoff.origin+travel,true);
  if(sceneShot&&travel<W)ctx.drawImage(sceneShot,travel,0);
  drawGaw(travel-PAN_DISTANCE);
  const x=handoff.x-PAN_DISTANCE+travel;
  if(x< -suitHeight())return;
  const a=images[api.player().laser?'rifleWalk0':'groundGundamRun0']||images.gundamUnarmed;
  if(a)drawSuitFrame(a,x,handoff.y,suitHeight());
 }
 function updateKaiRadio(dt){
  if(!kai?.line||groundAge<kai.nextLineAt)return;
  const {key,seconds}=KAI_RADIO[kai.lineIndex];
  if(!voiceClock(key,seconds,dt,kai.line)||kai.line.talk<seconds)return;
  kai.lineIndex++;
  kai.nextLineAt=groundAge+2;
  kai.line=kai.lineIndex<KAI_RADIO.length?{talk:0,cue:{}}:null;
 }
 function cannonCooldown(){return kai?Math.max(0,.9-(groundAge-kai.cannonAt)):0;}
 function kaiVolley(){
  if(!kai||phase!=='ground'||api.player().dying>0||cannonCooldown()>1e-6)return false;
  kai.shotAt=kai.cannonAt=groundAge;
  return true;
 }
 function drawKai(p,alpha=1,still=false){
  const h=suitHeight(),t=groundAge-kai.cannonAt;
  // A fires immediately. Start at the muzzle flash, then recoil and recover
  // during the same 0.9 s reload. Walking never delays a shot.
  if(!still&&t>=0&&t<.58){
   const frame=root.GroundSupportArt.fireFrame(t);
   successRoute.poseSprite('kaiFire',frame,p.x,p.y+h/2,h,alpha);
  }else{
   const frame=still?0:Math.floor(groundAge/.14+(kai.stride||0))%8;
   successRoute.poseSprite(kai.reverse?'kaiReverse':'kaiWalk',frame,p.x,p.y+h/2,h,alpha);
  }
  const m=!still&&p.melee;
  // Keep an equipped close attack visible without swapping the suit back.
  if(m&&m.target&&m.age<.3){
   const u=clamp(m.age/.3,0,1),swing=Math.sin(Math.PI*u);
   const angle=m.javelin?(m.axis==='y'?m.direction*Math.PI/2:m.direction<0?Math.PI:0):Math.atan2(m.target.y-p.y,m.target.x-p.x)+(u-.4)*1.7;
   const reach=m.javelin?Math.max(140,Math.hypot(m.target.x-p.x,m.target.y-p.y)):105;
   ctx.save();ctx.translate(p.x,p.y+5);ctx.rotate(angle);
   ctx.globalAlpha=swing*alpha;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(20+reach*swing,0);
   ctx.lineWidth=9;ctx.strokeStyle=m.javelin?'#6ebeff':'#ff4385';ctx.stroke();
   ctx.lineWidth=3;ctx.strokeStyle='#fff7ed';ctx.stroke();ctx.restore();
  }
 }
 function drawPlayer(alpha=1){const p=api.player();if(['brief','launch','transport','unload'].includes(phase)){
   const open=phase==='unload'&&phaseAge>=5;
   const key=open?(result===false?'gunperryOpenGundam':'gunperryOpen'):'gunperry';
   const blink=phase==='transport'&&hits>0&&contactInv>0&&Math.floor(contactInv*12)%2===0;
   const tremor=tremorPose();
   drawTransportHull(key,p.x+tremor.x,p.y+tremor.y,tremor.angle,blink?.45:1);
   return true;
  }if(['civilians','fade'].includes(phase))return true;if(phase==='rout'){drawStanding();return true;}if(kai){drawKai(p,alpha);return true;}if(p.melee)return false;const frame=Math.floor(groundAge*8)%8,name=p.laser?'rifleWalk'+frame:'groundGundamRun'+frame,a=images[name];if(!a)return false;drawSuitFrame(a,p.x,p.y,suitHeight(),alpha);return true;}
 function backdropArt(key){const a=images['stage8_'+key];if(!a)return;const scale=Math.max(W/a.sw,H/a.sh),w=a.sw*scale,h=a.sh*scale;ctx.drawImage(a.im,a.sx||0,a.sy||0,a.sw,a.sh,(W-w)/2,(H-h)/2,w,h);}
 function croppedArt(key,box,x,feet,height,flip=false,alpha=1){const a=images['stage8_'+key];if(!a)return;const [sx,sy,sw,sh]=box,width=height*sw/sh;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,feet);if(flip)ctx.scale(-1,1);ctx.drawImage(a.im,sx,sy,sw,sh,-width/2,-height,width,height);ctx.restore();}
 const CAMP_BOXES={"campBackground":[0,0,2172,724],"campPilot":[328,130,699,1033],"campObserver":[376,154,503,988],"firewood":[279,287,992,464],"flame":[377,656,269,743],"smoke":[1031,91,127,561]};
 function crew(key,x,feet,height,flip=false,bob=0){const art=key==='pilot'?'campPilot':'campObserver';croppedArt(art,CAMP_BOXES[art],x,feet+bob,height,flip);}
 function drawCampfire(){const t=phaseAge,x=W*.30,y=H*.85;ctx.save();ctx.fillStyle='rgba(255,151,60,.13)';ctx.beginPath();ctx.ellipse(x,y+1,24,7,0,0,Math.PI*2);ctx.fill();croppedArt('firewood',CAMP_BOXES.firewood,x,y,8);const pulse=1+.045*Math.sin(t*8)+.025*Math.sin(t*15);croppedArt('flame',CAMP_BOXES.flame,x+Math.sin(t*2)*.6,y-3,28*pulse,false,.9);for(const shift of [0,1.5]){const u=((t+shift)%3)/3;croppedArt('smoke',CAMP_BOXES.smoke,x+Math.sin(t*1.2)*2+u*6,y-18-u*20,38+u*12,false,.24*Math.sin(Math.PI*u));}ctx.restore();}

 function mother(frame,x,feet,size=36){const a=images.stage8_cry;if(!a)return;const cell=a.im.width/4;frame=clamp(frame,0,11);ctx.save();ctx.translate(x,feet);ctx.scale(-1,1);ctx.drawImage(a.im,(frame%4)*cell,Math.floor(frame/4)*cell,cell,cell,-size/2,-size*350/362,size,size);ctx.restore();}
 function drawStanding(){const p=api.player(),a=images.gundamUnarmed;if(kai){drawKai(p,1,true);return;}if(a)drawSuitFrame(a,p.x,p.y,suitHeight(),1);}
 function drawFarewell(){const opacity=smooth(((story?.talk||0)-20.4)/.8);croppedArt('farewell',[67,230,1412,673],W*.84,H*.925,34,false,opacity);}
 function drawLandingScene(){backdropArt('lake');drawTransportGaw(Math.max(-14,flightAge-TRANSPORT_SECONDS)+phaseAge);drawPlayer();const talk=story?.talk||0,close=smooth((talk-20.4)/.8);if(phaseAge>5.5&&close<1){ctx.save();ctx.globalAlpha=1-close;people(phaseAge-5.5,api.player().x+25,H*.925-7);ctx.restore();}if(phaseAge>=2)successRoute?.watchLanding(W-300,H*.91-GH/2,phaseAge-5,(phaseAge-2)/3.3);if(talk>=20.4)drawFarewell();}
 function drawEpilogueScene(background=true){if(background)backdropArt('campBackground');drawCampfire();const age=story?.stage==='conversation'?story.age:story?.stage==='epilogueFadeIn'||story?.stage==='pan'?0:999,talk=story?.talk||0,walk=smooth((age-1)/4.5),leaving=smooth((talk-11.1)/18),sx=lerp(W*.26,W*.19,walk)-W*.68*leaving,ox=lerp(W*.335,W*.235,walk)-W*.68*leaving,heading=age>=5.5&&talk<=11.1,bob=(age>1&&walk<1||leaving>0&&leaving<1)?Math.sin(age*12)*.4:0;if(sx> -60)crew('pilot',sx,H*.84,34,heading||age<1,bob);if(ox> -60)crew('observer',ox,H*.84+2,36,heading,-bob);let frame=talk<13.75?0:Math.min(11,Math.floor((talk-13.75)/.65));if(talk>=21.55)frame=10+Math.floor((talk-21.55)/.65)%2;mother(frame,W*.38,H*.84,36);}

 // One world: the ship is above the ground viewport before the camera looks up.
 // Reflect only the top 24 sky pixels to extend the existing sunset, without a hard horizon seam.
 function drawSky(pan=H){const a=images.stage8_campBackground;if(!a){ctx.fillStyle='#bd8c9a';ctx.fillRect(0,0,W,H);return;}const scale=Math.max(W/a.sw,H/a.sh),w=a.sw*scale,h=a.sh*scale,x=(W-w)/2;ctx.save();ctx.translate(0,pan);ctx.scale(1,-1);ctx.drawImage(a.im,a.sx||0,a.sy||0,a.sw,24,x,0,w,H);ctx.restore();if(pan<H){ctx.save();ctx.translate(0,pan);backdropArt('campBackground');ctx.restore();}}
 // The approved transparent hull is shared by the distant view and porthole approach.
 function drawHull(left,top,scale){const a=images.stage8_windowWide;if(!a)return;ctx.save();ctx.translate(left,top);ctx.scale(scale,scale);ctx.drawImage(a.im,0,0);for(const x of [281,286,291,296,301]){ctx.fillStyle='#b4bdc4';ctx.beginPath();ctx.arc(x,190,1.25,0,Math.PI*2);ctx.fill();ctx.fillStyle='#612c29';ctx.beginPath();ctx.arc(x,190,.9,0,Math.PI*2);ctx.fill();}ctx.restore();}
 function drawSmallShip(x=W*.58,y=H*.42,width=180){const a=images.stage8_windowWide;if(!a)return;const scale=width/a.im.width;drawHull(x-width/2,y-a.im.height*scale/2,scale);}
 function drawShipDeparture(){drawDuskSky();const age=story?.stage==='musicTail'?6:story?.age||0;if(!root.WhiteBaseArt?.drawDeparture(ctx,images,age,{x:W*.58,y:H*.42,w:180},6))drawSmallShip(W*.58,H*.42,180);if(story?.stage==='shipDeparture'&&story.age<.6){ctx.fillStyle='rgba(0,0,0,'+(1-smooth(story.age/.6))+')';ctx.fillRect(0,0,W,H);}}
 // Feather the close-up plate while it is still smaller than the viewport.
 // This is a cached drawing surface, not a replacement artwork or pixel readback.
 let windowDetailCanvas=null;
 function windowDetail(image){if(windowDetailCanvas||!root.document?.createElement)return windowDetailCanvas||image;const canvas=root.document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const c=canvas.getContext('2d');c.drawImage(image,0,0);c.globalCompositeOperation='destination-in';for(const horizontal of [true,false]){const length=horizontal?canvas.width:canvas.height,g=c.createLinearGradient(0,0,horizontal?length:0,horizontal?0:length);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.15,'#000');g.addColorStop(.85,'#000');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,canvas.width,canvas.height);}windowDetailCanvas=canvas;return canvas;}
 function drawWindowZoom(age){const a=images.stage8_windowWide;if(!a)return;drawSky();const u=smooth(age/9.57),initial=180/a.im.width,scale=initial*Math.exp(Math.log((H/1.8)/initial)*u),startX=W*.58+(291-a.im.width/2)*initial,startY=H*.42+(190-a.im.height/2)*initial,cx=lerp(startX,W/2,u),cy=lerp(startY,H/2,u);drawHull(cx-291*scale,cy-190*scale,scale);const close=images.stage8_porthole,blend=smooth((age-5.8)/1.8);if(close&&blend>0){const height=1.8*scale,width=height*close.im.width/close.im.height;ctx.save();ctx.globalAlpha=blend;ctx.drawImage(windowDetail(close.im),0,0,close.im.width,close.im.height,cx-width/2,cy-height/2,width,height);const full=smooth((age-9)/.57);if(full>0){ctx.globalAlpha=blend*full;ctx.drawImage(close.im,0,0,close.im.width,close.im.height,cx-width/2,cy-height/2,width,height);}ctx.restore();}}
 function drawLookUp(){const pan=H*smooth(story.age/4);drawSky(pan);ctx.save();ctx.translate(0,pan);drawEpilogueScene(false);ctx.restore();drawSmallShip(W*.58,-H*.58+pan,180);}

 function drawScene(){if(phase==='handoff'){drawHandoff();return;}if(story?.kind==='successLanding'&&successRoute){successRoute.draw(story);return;}ctx.save();ctx.fillStyle='#0b1420';ctx.fillRect(0,0,W,H);if(phase==='unload'){drawLandingScene();if(story?.hold>0){ctx.fillStyle='rgba(0,0,0,'+clamp(story.hold/2.5,0,1)+')';ctx.fillRect(0,0,W,H);}}else if(story?.stage==='battleFadeOut'){if(sceneShot)ctx.drawImage(sceneShot,0,0);else{ctx.save();if(kai){ctx.translate(W,0);ctx.scale(-1,1);}drawBackdrop();drawStanding();ctx.restore();}ctx.fillStyle='rgba(0,0,0,'+smooth(story.age/2)+')';ctx.fillRect(0,0,W,H);}else if(story?.stage==='epilogueFadeIn'){drawEpilogueScene();ctx.fillStyle='rgba(0,0,0,'+(1-smooth(story.age/2))+')';ctx.fillRect(0,0,W,H);}else if(story?.stage==='pan'){const u=smooth(story.age/2);if(sceneShot)ctx.drawImage(sceneShot,-W*u,0);else{ctx.save();ctx.translate(-W*u,0);const a=images.stage6_wilderness;if(a)ctx.drawImage(a.im,0,0,W,H);drawStanding();ctx.restore();}ctx.save();ctx.translate(W*(1-u),0);drawEpilogueScene();ctx.restore();}else{if(story?.stage==='lookUp')drawLookUp();else if(['windowZoom','cabin','cabinFade'].includes(story?.stage)||story?.stage==='fade'&&story.windowReached)drawWindowZoom(story.stage==='windowZoom'?story.age:9.57);else if(['shipDeparture','musicTail'].includes(story?.stage))drawShipDeparture();else drawEpilogueScene();if(story?.stage==='cabinFade'){ctx.fillStyle='rgba(0,0,0,'+smooth(story.age/.8)+')';ctx.fillRect(0,0,W,H);}if(story?.stage==='fade'){ctx.fillStyle='rgba(0,0,0,'+smooth(story.age/4.5)+')';ctx.fillRect(0,0,W,H);}}if(story?.musicStarted&&story.fade>0){ctx.fillStyle='rgba(0,0,0,'+story.fade+')';ctx.fillRect(0,0,W,H);}ctx.fillStyle='#030910dd';ctx.fillRect(0,0,W,42);ctx.fillRect(0,H-42,W,42);ctx.textAlign='center';ctx.fillStyle='#dce4e9';ctx.font='16px sans-serif';ctx.fillText(phase==='unload'?(story?.talk>=20.4?'民間人との別れ':result?'湖畔への上陸':'湖畔への緊急着陸'):story?.windowReached?'ホワイトベース':'セントアンジェ跡地',W/2,27);ctx.restore();}
 function drawOverlay(){ctx.save();if(phase==='rout'&&story?.gawExit&&story.stage==='wait'){const u=clamp(story.age/GAW_EXIT,0,1);ctx.fillStyle='rgba(0,0,0,'+(.32*u+.68*u*u)+')';ctx.fillRect(0,0,W,H);ctx.restore();return;}if(handoff?.report&&!handoff.call)ctx.globalAlpha*=smooth((LAKE_REPORT.seconds-handoff.report.talk)/.4);ctx.textAlign='center';if(phase==='transport'){const base=playBottom()+12,bw=W*.7,x=(W-bw)/2;ctx.fillStyle='#071b2ee8';ctx.fillRect(0,playBottom(),W,H-playBottom());ctx.fillStyle='#284355';ctx.fillRect(x,base,bw,10);ctx.fillStyle=wobble?'#e6bb71':'#89e5df';ctx.fillRect(x,base,bw*(wobble?clamp(1-wobble.age/wobble.duration,0,1)*(wobble.duration/4):needle),10);ctx.fillStyle='#e5f7ff';ctx.font='bold 19px sans-serif';ctx.fillText('↓',x+bw*(wobble?clamp(1-wobble.age/wobble.duration,0,1)*(wobble.duration/4):needle),base-2);ctx.font='13px sans-serif';ctx.fillText(wobble?'B 低速飛行中 / 再入力不可':'B 低速飛行 — 右端ほど長く発動（最大4秒）',W/2,base+28);ctx.fillStyle='#253544';ctx.fillRect(x,base+39,bw,22);ctx.fillStyle=alert>=70?'#ff6959':'#e5bd67';ctx.fillRect(x,base+39,bw*alert/100,22);ctx.fillStyle='#fff';ctx.font='bold 17px sans-serif';if(alert>=70){ctx.save();ctx.globalAlpha=.65+.35*Math.sin(flightAge*7);ctx.fillStyle='#ffb096';ctx.font='bold 20px sans-serif';ctx.fillText(alert>=90?'作戦察知寸前！ 偵察機を避けてBで警戒を下げろ':'敵が警戒している！',W/2,base-30);ctx.restore();}ctx.fillText('敵警戒心 '+Math.floor(alert)+' / 100   接触 '+hits+'回   残り '+Math.ceil(60-flightAge)+'秒',W/2,base+56);}if(phase==='brief'){ctx.fillStyle='#07192bd9';ctx.fillRect(100,H*.3,W-200,180);ctx.fillStyle='#f0f6ff';ctx.font='bold 28px sans-serif';ctx.fillText('第8話  民間人搬送作戦',W/2,H*.4);ctx.font='20px sans-serif';ctx.fillText('上陸を望む民間人を運ぶため、一時休戦を申し入れる。',W/2,H*.48);ctx.fillText('接触で警戒心＋30。偵察機を避け、Bで警戒心を下げよう。',W/2,H*.54);}if(noticeTime>0){ctx.fillStyle='#081a2edb';ctx.fillRect(100,62,W-200,42);ctx.fillStyle='#f6e3b9';ctx.font='bold 20px sans-serif';ctx.fillText(notice,W/2,90);}if(phase==='ground'){ctx.textAlign='left';ctx.font='16px sans-serif';ctx.fillStyle=result?'#a9eed2':'#ffb39f';if(kai){
    const bonus=(api.pendingMaterials?.()||0)-(kai.bonusStart||0);
    ctx.fillStyle='#081a2ed9';ctx.fillRect(16,76,218,28);
    ctx.fillStyle='#ffe085';ctx.font='bold 16px sans-serif';
    ctx.fillText('素材回収ボーナス　+'+bonus+' pt',26,96);
   }else ctx.fillText(result?'奇襲成立 / 背後から突破':'奇襲失敗 / 敵の猛攻',25,92);}if(phase==='unload'&&phaseAge>(result?10:3)){ctx.fillStyle='rgba(0,0,0,'+clamp((phaseAge-(result?Infinity:3))/2,0,1)+')';ctx.fillRect(0,0,W,H);}if(phase==='fade'){ctx.fillStyle='rgba(0,0,0,'+clamp(phaseAge/3,0,1)+')';ctx.fillRect(0,0,W,H);}ctx.restore();}
 // 搬送時の配置と援護射撃の発射済み時刻は再抽選や再生成をせずに復元する。
 function saveState(){
  return {
   phase,phaseAge,flightAge,groundAge,started,complete,stats,endingStart,story,kai,handoff,
   alert,hits,contactInv,dangerAge,scouts,scoutPlan,transportLayout,serial,result,reason,
   needle,wobble,settle,oldWobble,bank,notice,noticeTime,
   groupIndex,pending,nextSpawn,airQueue,support,pressure,cooldown,scroll,groundGrace
  };
 }
 function loadState(s){
  kai=s.kai||null;handoff=s.handoff||null;sceneShot=null;
  if(kai&&kai.lineIndex===undefined){
   // Earlier saves stored only the first cue. Preserve its current position if active.
   kai.lineIndex=kai.line?0:1;
   kai.nextLineAt=kai.line?3:s.groundAge+2;
   kai.line??={talk:0,cue:{}};
  }
  ({
   phase,phaseAge,flightAge,groundAge,started,complete,stats,endingStart,story,
   alert,hits,contactInv,dangerAge,scouts,scoutPlan,transportLayout,serial,result,reason,
   needle,wobble,settle,oldWobble,bank,notice,noticeTime,
   groupIndex,pending,nextSpawn,airQueue,support,pressure,cooldown,scroll,groundGrace
  }=s);
  if(kai&&kai.nextEvent==null){
   // An older save may have a queue full of reinforcements. Keep all live
   // actors and collected materials, without replaying any part of the run.
   pending=[];airQueue=[];support=null;pressure=cooldown=nextSpawn=0;
   skipPastKaiEvents();
   kai.bonusStart=api.pendingMaterials?.()||0;
  }
  if(phase==='unload'&&story?.kind==='landing'&&story.landingRevision!==427){if(story.talk>=19.2)story.reportHandled=true;story.landingRevision=427;}
  if(phase==='rout'&&story?.kind==='ending'){
   if(story.sceneRevision!==423){if(story.stage==='pan'){story.stage='epilogueFadeIn';story.age=clamp(story.age,0,2);}if(story.stage==='conversation'&&(story.voiceStarted||story.talk>0))story.age=Math.max(story.age,6+(story.talk||0));story.sceneRevision=423;}

   story.musicRebased=false;
   if(story.cutRevision!==422){
    const offsets={lookUp:13+(story.age||0),windowZoom:17+(story.age||0),cabin:26.57,cabinFade:36.54,shipDeparture:37.34+(story.age||0),musicTail:36.54};
    if(story.stage==='conversation'){story.musicStarted=story.talk>=21.25;story.musicTime=Math.max(0,story.talk-21.25);story.musicRebased=true;}
    else if(story.stage in offsets){story.musicStarted=true;story.musicTime=offsets[story.stage];story.musicRebased=true;if(story.stage==='cabin'){story.age=0;story.talk=0;story.voiceStarted=false;story.cabinEntered=false;story.cue={};}else if(story.stage==='musicTail'){story.stage='cabinFade';story.age=0;}story.fade=0;story.musicDone=false;}
    story.cutRevision=422;
   }
  }

 }
 reset();return {drawKaiTrail:(p,alpha)=>drawKai(p,alpha,true),startApproachForTest,startHandoffForTest,startGawForTest,kaiVolley,get cannonMuzzles(){return root.GroundSupportArt.muzzles('kaiFire',suitHeight());},get cannonCooldown(){return cannonCooldown();},get kaiActive(){return !!kai;},get scopeVisible(){return story?.kind==='successLanding'||phase==='handoff'||phase==='rout'&&(story?.gawExit||story?.stage!=='wait');},get sniperWaiting(){return !!story?.sniperComms;},get sniperActive(){return story?.kind==='successLanding'&&story.stage==='snipe';},activateSnipeShot(){return successRoute?.shoot(story)||false;},startSuccessForTest(part='approach'){reset();begin();finishTransport(true);if(part==='family')successRoute.startFamilyPreview(story);if(part==='forced-landing')successRoute.startForcedLanding(story);if(part==='snipe')successRoute?.startSnipe(story);if(part==='cannon'){phase='snipe';successRoute.order(story);}},get endingMusicActive(){return phase==='rout'&&!!story?.musicStarted;},get endingMusicRebased(){return !!story?.musicRebased;},get endingMusicOffset(){return story?.musicTime||0;},get endingPickupAlpha(){return phase==='rout'?story?.stage==='wait'?1-smooth((story.age-1)/3):0:1;},get battleMusicGain(){return phase==='rout'&&story?.stage==='wait'?1-smooth(story.age/3):1;},get storyMusicOff(){return phase==='unload'||phase==='snipe'||phase==='rout'&&story?.stage!=='wait'||['civilians','fade'].includes(phase);},get sceneActive(){return phase==='handoff'||phase==='unload'||phase==='snipe'||phase==='rout'&&!!story&&story.stage!=='wait';},drawScene,startWindowForTest(){startGround(true);endGround();story.stage='lookUp';story.age=0;story.talk=33.25;story.windowReached=true;story.musicStarted=true;story.musicTime=13;},startLandingForTest(success=true){begin();finishTransport(success);},startEndingForTest(){startGround(true);endGround();},saveState,loadState,safeCorridor,reset,update,afterMove,activateB,constrain,updateEnemy,filterDamage,onKilled,drawBackdrop,drawEnemy,drawPlayer,drawOverlay,startGroundForTest(success=true){startGround(success,success&&!!successRoute);},skipIntro(){begin();phase='transport';phaseAge=flightAge=0;seedScouts();},get locked(){return !['transport','ground'].includes(phase);},get weaponBlocked(){return phase!=='ground'||!!kai;},get transport(){return phase==='transport';},get progress(){
  if(phase==='rout')return 1;
  if(phase!=='ground'&&phase!=='handoff')return flightAge/60;
  if(!kai&&!handoff)return groundAge/GROUND_SECONDS;
  const finalAt=RELAY_AT+AMURO_CALL.seconds+1.2;
  const elapsed=kai?Math.min(groundAge,RELAY_AT):RELAY_AT+Math.min(AMURO_CALL.seconds,handoff.call.talk)+Math.min(1.2,handoff.gap||0)+(handoff.final?.talk||0);
  return Math.min(1,elapsed/(finalAt+GAW_FINAL.seconds));
 },get zone(){return phase==='transport'?'休戦 / 民間人搬送':phase==='ground'?(kai?'奇襲成立 / 素材回収ボーナス':result?'奇襲成立 / 第'+groupIndex+'防衛線':'奇襲失敗 / 高難度突破'):({brief:'第8話 / 民間人搬送作戦',launch:'ガンペリー発進',unload:result?'搬送成功 / 民間人上陸':'搬送失敗 / 緊急投入',handoff:'アムロへ交代',rout:'敵陣突破 / 総崩れ',civilians:'上陸した民間人',fade:'作戦終了'}[phase]||'第8話');},snapshot(){return {kaiActive:!!kai,story:story?JSON.parse(JSON.stringify(story)):null,tremor:tremorPose(),transportLayout:JSON.parse(JSON.stringify(transportLayout)),phase,phaseAge,flightAge,groundAge,alert,hits,contactInv,dangerAge,dangerY:dangerY(),playTop,playBottom:playBottom(),gunWidth:GW,gunHeight:GH,contactHalfWidth:CONTACT_X,contactHalfHeight:CONTACT_Y,inside:insideRecon(),needle,wobble:wobble?{...wobble}:null,settle,bank,result,reason,groupIndex,pending:pending.length,airPending:airQueue.length,pressure,cooldown,support:support?{age:support.age,shots:support.fired.size}:null,scouts:scouts.map(e=>({...e,pathX:e.x,x:scoutX(e),vx:e.vx,range:rangeOf(e)})),stats:JSON.parse(JSON.stringify(stats)),complete};}};
};
})(window);
