// Episode 9. Combat state belongs to the stage save; no attack timers run in a cutscene.
(function (root) {
'use strict';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{ t=clamp(t,0,1); return t*t*(3-2*t); };
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=e=>e.stage9Kind && e.hp>0 && !e.retreated && !e.hidden9;
const hp={dopp:2,garma:40};
// The red and green variants share the same airframe and hit area.
const DOPP=root.StageNineDopp={size:48,width:49,extra:4.5};
const points={dopp:100,garma:2000};

// Two staggered three-ship elements share a single formation and attack run.
const raidDelays=[0,.33,.46,1.02,1.35,1.48];
// Repeat the approved ten-wave cadence while the full conversation runs.
const raidWaveTime=i=>70*Math.floor(i/10)+.8+6.75*(i%10);

root.createNineCombat=function(api,muzzleOffsets,carrierPose){
 const {W,H}=api;
 // Aircraft climb into the new combat band at a finite rate. Ground units
 // and projectiles always stay on their own world trajectories.
 function followBand(e,s,dt){
  const band=e.band||0;
  e.band=band+clamp((s.camera||0)-band,-400*dt,400*dt);
 }
 const visible=e=>live(e)&&e.x>10&&e.x<W-10;
 const add=(kind,x,y,options={})=>{
  const size=DOPP.size;
  const e={stage9Kind:kind,type:'fighter',x,y,age:0,
   hp:hp[kind],max:hp[kind],size,r:size*.35,facing:-1,depth:1,bank:0,burst:0,...options};
  if(!e.hidden9)api.add(e);
  return e;
 };
 function schedule(s,dt){
  if(s.phase==='counter'){interceptions(s);return;}
  s.raidWave??=0;
  while(raidWaveTime(s.raidWave)<=s.t+1e-6){
   const index=s.raidWave++;
   if(raidWaveTime(index)<s.t-dt-1e-6)continue;
   const lane=s.top+[33,68,9,51,25][index%5],offset=[0,-112,78,-62][index%4];
   for(const [slot,lag] of raidDelays.entries()){
    const raid={formation:'defense-'+index,raid:true,pass:0,slot,lag,lane,offset};
    const start=raidPosition(raid,0);
    add('dopp',start.x,start.y,{...raid,depth:start.depth});
   }
  }
 }
 // Every burst locks its bearing once. Never re-aim pellets at the moving player.
 function beginBurst(e,count,speed,interval,damage,p=api.player()){
  e.burst=count;e.burstClock=0;e.interval=interval;e.bulletDamage=damage;
  e.aim=Math.atan2(p.y-e.y,p.x-e.x);e.bulletSpeed=speed;
 }
 function burst(e,dt){
  if(!e.burst)return;
  e.burstClock-=dt;
  while(e.burst>0&&e.burstClock<=1e-6){
   const dx=Math.cos(e.aim),dy=Math.sin(e.aim);
   if(e.x>0&&e.x<W)api.addBullet({type:'bullet',x:e.x+dx*e.r,y:e.y+dy*e.r,
    r:4,vx:dx*e.bulletSpeed,vy:dy*e.bulletSpeed,damage:e.bulletDamage,stage9Bullet:true,tankRun:e.tankRun});
   e.burst--;e.burstClock+=e.interval;
  }
 }
 function towards(e,x,y,speed,dt){
  const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);
  const t=Math.min(1,speed*dt/(d||1));
  e.x+=dx*t;e.y+=dy*t;
  return t===1;
 }
 // Count aircraft by the order they go down, never by their spawn slot.
 function speakCount(s,name){
  if(!api.countVoiceFinished)return;
  s.countCue={name};
  api.countVoiceFinished(s.countCue,0);
 }
 function filterDamage(e,s,damage){
  if(s.phase!=='counter'||!e.escort||e.stage9Kind!=='dopp')return damage;
  // A blast, beam or option can overlap several targets in the same frame.
  if(s.countCue||damage<=0)return 0;
  if(s.kills!==6)return damage;
  if(e.tailSmoke)return e.hp;
  e.hp=1;e.tailSmoke=[];e.smokeClock=0;
  emitSmoke(e,0);
  speakCount(s,'stage9Next7');
  return 0;
 }
 function emitSmoke(e,dt){
  const smoke=e.tailSmoke;
  for(const p of smoke){p.age+=dt;p.x-=70*dt;p.y+=p.vy*dt;}
  while(smoke.length&&smoke[0].age>.68)smoke.shift();
  e.smokeClock-=dt;
  if(e.smokeClock>0)return;
  e.smokeClock=.035;
  const tail=-e.facing*DOPP.width*.34*e.depth;
  smoke.push({x:e.x+tail*Math.cos(e.bank),y:e.y+tail*Math.sin(e.bank)-2,
   vy:-29+10*Math.sin(e.age*33),age:0});
 }
 function interceptions(s){
  // Each slot is issued once. Missing a pass never removes a required target.
  while(s.sent<7&&s.t>=.5+s.sent*.74){
   const slot=s.sent++,band=s.camera||0;
   add('dopp',W+34,85-band,{escort:true,slot,band,shot:2.7+slot*.21,
    formation:'escort-'+Math.floor(slot/3)});
  }
  if(s.kills===7&&!s.countCue&&s.commandAt!=null&&s.t>=s.commandAt){
   s.commandAt=null;s.commandStart=s.t;
   s.deepGarma=add('garma',W*.88,90-s.camera,{band:s.camera,hidden9:true,depth:.19,mode:'arrive',clock:0,pass:0});
  }
 }
 function escort(e,s,dt){
  followBand(e,s,dt);
  const t=e.age,i=e.slot,u=t*(.66+(i%3)*.043)+i*.84;
  const inbound=1-smooth(t/2.2);
  const rise=smooth(e.band/170);
  const lane=184+(i%3)*35+Math.sin(u*1.37+i)*103;
  const altitude=Math.min(s.top-96+rise*69,lane+rise*33);
  const x=W*(.64+.24*Math.cos(u)),oldX=e.x,oldY=e.y;
  e.x=mix(x,W+34,inbound);
  // Scroll altitude with the pilot, crossing the firing line on each pass.
  e.y=mix(altitude,85,inbound)-e.band;
  if(Math.abs(e.x-oldX)>.1)e.facing=e.x>oldX?1:-1;
  e.bank=clamp((e.y-oldY)/(dt*440||1),-.52,.52)*e.facing;
  if(e.tailSmoke)emitSmoke(e,dt);
  e.shot-=dt;
  if(e.shot<=0&&visible(e)&&e.y+s.camera>20&&e.y+s.camera<H-28&&distance(api.player(),e)>140){
   beginBurst(e,3,260,.16,12);
   e.shot=6.6+(i%3)*.35;
  }
 }
 // One pass: descend in echelon, strafe the front, climb into the
 // background, fire on the carrier, then bank out above the battlefield.
 // The same curve is used for leading shots and for the actual aircraft.
 const PASS=10.2;
 const cubic=(a,b,c,d,u)=>{const v=1-u;return a*v*v*v+3*u*v*(v*b+u*c)+d*u*u*u;};
 function raidPosition(e,t){
  const wing=[0,-1,1][e.slot%3],shift=wing*56;
  const x0=W*.842+e.offset+shift,top=-72,low=e.lane+wing*48+(e.slot>=3?18:0);
  if(t<=0)return {x:x0,y:top,depth:.62};
  const k=wing*14;
  if(t<3.1){
   const u=t/3.1;
   return {x:cubic(x0,x0-54,877+shift,697+k,u),y:cubic(top,35,low-54,low,u),depth:mix(.62,1,smooth(u))};
  }
  if(t<4.5){
   const u=(t-3.1)/1.4;
   return {x:mix(697+k,459+k,u),y:low+Math.sin(u*Math.PI)*17-19*u,depth:1};
  }
  if(t<6.2){
   const u=(t-4.5)/1.7;
   return {x:cubic(459+k,375+k,368+k,289+k*.66,u),y:cubic(low-19,low-88,249+wing*29,173+wing*22,u),depth:mix(1,.52,smooth(u))};
  }
  if(t<7.45){
   const u=(t-6.2)/1.25;
   return {x:cubic(289+k*.66,225+k*.66,222+k*.66,320+k,u),y:cubic(173+wing*22,108+wing*22,92+wing*22,92+wing*22,u),depth:.52};
  }
  const u=clamp((t-7.45)/(PASS-7.45),0,1);
  return {x:cubic(320+k,511+k,x0-180,x0,u),y:cubic(92+wing*22,92+wing*22,60,top,u),depth:.52};
 }
 function raidTime(e){return e.age-(e.lag??e.slot*.34)-(e.pass||0)*PASS;}
 function carrierRun(e,s,dt){
  let t=raidTime(e);
  if(t>=PASS){
   if(e.pass||s.phase!=='defense'){e.hp=0;e.retreated=true;return;}
   e.pass++;t-=PASS;
  }
  const q=raidPosition(e,t),dx=q.x-e.x,dy=q.y-e.y;
  if(Math.abs(dx)>.001)e.facing=dx>0?1:-1;
  e.bank=clamp(Math.atan2(dy,Math.abs(dx))*e.facing,-1.1,1.1);
  Object.assign(e,q);
  e.r=e.size*.35*e.depth;
  if(s.phase!=='defense')return;
  const position=e.slot%3,fireAt=2.12+position*.085;
  if(t>=fireAt&&t-dt<fireAt){
   const tankRun=(e.slot+e.pass)%2===1;
   beginBurst(e,3,274,.15,12,tankRun?s.tank:api.player());
   e.tankRun=tankRun;
  }
  // Carrier fire travels in depth and cannot hit the foreground pilot.
  for(const at of [5.11,5.34,5.57]){
   if(t<at||t-dt>=at)continue;
   const ship=carrierPose(s);
   (s.carrierShots??=[]).push({x:e.x,y:e.y,tx:ship.x+ship.width*(position-1)*.24,
    ty:ship.y+(at-5.34)*44,age:0,flight:.38+(2-position)*.04});
   e.flash=.09;
  }
  e.flash=Math.max(0,(e.flash||0)-dt);
 }
 function interceptRaid(){
  // Prioritize an attacking wingman. Lock the point once, a second ahead.
  const incoming=api.enemies().filter(e=>e.raid&&visible(e)&&raidTime(e)>=.65&&raidTime(e)<3.53);
  const target=incoming.find(e=>e.slot===1)||incoming[0];
  return target?raidPosition(target,raidTime(target)+1):null;
 }
 // Garma leaves the ordinary target list only when physically behind the battle.
 function expose(s,e,first){
  s.deepGarma=null;
  e.hidden9=false;e.mode='patrol';e.depth=1;e.r=e.size*.35;e.bank=0;
  e.gunsIn=first?1:.8;e.turnIn=first?5:10;
  e.crossIn=first?8:Math.max(e.crossIn,1.9);
  e.goal=null;e.evade=0;
  api.add(e);
 }
 function deepTurn(s,dt){
  const e=s.deepGarma;
  if(!e)return;
  e.clock+=dt;e.age+=dt;
  if(e.mode==='arrive'){
   followBand(e,s,dt);
   const u=smooth(e.clock/1.5);
   e.depth=mix(.19,1,u);e.x=W*(.88-.15*u);e.y=90+158*u-e.band;e.bank=-.2*(1-u);
   if(e.clock>=1.5-1e-6)expose(s,e,true);
   return;
  }
  if(e.clock<2){
   const u=(e.clock-.6)/1.4;
   e.x=mix(e.origin.x,W*.68,smooth(u))+Math.sin(u*Math.PI*2)*135;
   e.y=mix(e.origin.y,e.returnY-60,smooth(u))-Math.sin(u*Math.PI)*60;
   e.depth=.41-.17*Math.sin(u*Math.PI);
   e.bank=-.48*Math.cos(u*Math.PI);
   e.facing=u>.72?-1:1;
  }else{
   const u=smooth(e.clock-2);
   e.x=mix(W*.68,W*.81,u);e.y=mix(e.returnY-60,e.returnY,u);
   e.depth=mix(.41,1,u);e.bank=.48*(1-u);e.facing=-1;
   if(e.clock>=3-1e-6)expose(s,e,false);
  }
 }
 function threatened(e){
  return api.shots().some(q=>{
   if(q.life<=0)return false;
   const t=(e.x-q.x)/(q.vx||1);
   return t>=0&&t<=.52&&Math.abs(q.y+(q.vy||0)*t-e.y)<e.r+32+(q.h||0)/2;
  });
 }
 function flightLine(s){return Math.min(s.top-100,310-(s.camera||0));}
 function patrol(e,p,s,dt){
  const band=s.camera||0,screenY=e.y+band;
  const incoming=threatened(e);
  if(e.goal&&(e.goal.y+band<35||e.goal.y>flightLine(s)+5))e.goal=null;
  if(e.turnIn<=0&&incoming&&e.gunsIn>.5){
   e.mode='depart';e.clock=0;e.origin={x:e.x,y:e.y};
   e.turnBand=band;e.returnY=(screenY>H*.36?H*.2:300)-band;
   return;
  }
  const lined=Math.abs(p.y-e.y)<38&&e.x>p.x;
  if(e.evade<=0&&e.gunsIn>.9&&(incoming||lined)){
   e.goal={x:clamp(e.x+(e.x>W*.8?-130:130),W*.42,W*.9),
    y:(screenY>H*.33?H*.2:298)-band};
   e.evade=1;
  }
  // Before every other salvo, close on the pilot's altitude.
  if(e.gunsIn<1.25&&e.pass%2===1){
   e.goal={x:clamp(p.x+375,W*.47,W*.87),y:clamp(p.y,35-band,flightLine(s))};
  }
  if(!e.goal){
   e.goal={x:e.x>W*.72?W*.47:W*.88,y:(screenY>H*.33?H*.16:294)-band};
  }
  const {x,y}=e.goal;
  if(Math.abs(x-e.x)>8)e.facing=x>e.x?1:-1;
  e.bank=clamp((y-e.y)/450,-.35,.35)*e.facing;
  if(towards(e,x,y,300,dt))e.goal=null;
 }
 function garma(e,p,s,dt){
  e.clock+=dt;e.gunsIn-=dt;e.crossIn-=dt;e.turnIn-=dt;e.evade-=dt;
  if(e.mode==='depart'){
   const u=smooth(e.clock/.6);
   e.x=mix(e.origin.x,W*.72,u*.4);e.y=mix(e.origin.y,H*.22-(e.turnBand||0),u*.43);
   e.depth=1-.59*u;e.bank=-.48*Math.sin(u*Math.PI*.5);
   if(e.clock>=.6-1e-6){
    const list=api.enemies(),index=list.indexOf(e);
    if(index>=0)list.splice(index,1);
    e.hidden9=true;e.mode='deep';e.bank=-.48;e.origin={x:e.x,y:e.y};s.deepGarma=e;
   }
  }else if(e.mode==='sweepIn'){
   const u=smooth(e.clock/.78);
   e.x=mix(e.origin.x,e.edge,u);e.y=mix(e.origin.y,e.crossY,u);
   e.bank=.35*Math.sin(u*Math.PI);
   if(e.clock>=.78){
    e.mode='sweep';e.clock=0;
    beginBurst(e,8,280,.1,14);
   }
  }else if(e.mode==='sweep'){
   e.x=mix(e.edge,W-e.edge,clamp(e.clock/1.26,0,1));
   if(e.clock>=1.26){e.mode='recover';e.clock=0;e.facing=-e.facing;}
  }else if(e.mode==='recover'||e.mode==='shoot'){
   e.x=clamp(e.x+e.facing*dt*35,64,W-64);
   e.bank=0;
   if(e.clock>=1){e.mode='patrol';e.goal=null;}
  }else if(e.y+(s.camera||0)<25||e.y>flightLine(s)+10){
   // Rejoin smoothly after a steep climb or dive before starting a new attack.
   e.goal=null;
   const y=clamp(p.y,55-(s.camera||0),flightLine(s));
   const x=clamp(e.x,W*.35,W*.88);
   e.bank=clamp((y-e.y)/450,-.35,.35)*e.facing;
   towards(e,x,y,490,dt);
  }else if(e.crossIn<=0){
   e.mode='sweepIn';e.clock=0;e.crossIn=9;e.gunsIn=4;
   e.crossY=clamp(p.y,85-(s.camera||0),flightLine(s));e.origin={x:e.x,y:e.y};
   e.edge=e.x>W*.5?W-105:105;e.facing=e.edge>W*.5?-1:1;
  }else if(e.gunsIn<=0){
   e.facing=p.x>e.x?1:-1;
   e.mode='shoot';e.clock=0;e.gunsIn=3;e.pass++;
   beginBurst(e,6,300,.12,14);
  }else patrol(e,p,s,dt);
 }
 // A short turn keeps the damaged aircraft on its original screen position
 // before the view pulls alongside it. Smoke is emitted off the rotated tail.
 function retreatWidth(e,turn,track){
  const profile=e.startFacing<0&&turn<1?1-.57*Math.sin(Math.PI*turn):1;
  return DOPP.width*mix(e.startDepth,1,track)*profile;
 }
 function restoreAircraft(s){
  // A pre-v459 save may be in combat, circling in the distance, or escaping.
  const g=s.deepGarma||api.enemies().find(e=>e.stage9Kind==='garma');
  if(g){g.size=DOPP.size;g.r=g.size*.35*(g.depth??1);}
  const r=s.retreat;
  if(r)r.width=retreatWidth(r,smooth(r.age/.78),smooth((r.age-.36)/1.38));
 }
 // Fire aft, alternating the two sides of the exhaust. The existing Dopp
 // missile turns for 1.05 s, then follows its last heading without reacquiring.
 function rearMissiles(e,dt){
  e.flash=Math.max(0,(e.flash||0)-dt);
  const i=e.launched||0,fireAt=2.35+i*1.35;
  if(i>=4||e.age<fireAt||!e.chasing)return;
  // Skip elapsed launch slots when continuing a pre-missile escape save.
  if(e.age-dt>fireAt+1e-6){e.launched=i+1;return;}
  const sign=i%2?1:-1;
  const x=e.x-e.width*.39,y=e.y+sign*7;
  const p=api.player(),slope=Math.atan2(y-p.y,Math.max(1,x-p.x));
  const angle=Math.PI+clamp(slope,-.42,.42)+sign*.18,speed=330;
  api.addBullet({type:'missile',stage6Missile:true,garmaMissile:true,
   age:0,trail:[],x,y,angle,speed,turn:.8,vx:Math.cos(angle)*speed,
   vy:Math.sin(angle)*speed,r:5,damage:15});
  e.launched=i+1;e.flash=.14;e.side=sign;
 }
 function escape(s,dt){
  const e=s.retreat;
  e.age+=dt;
  const t=e.age,exit=t-(s.chaseExtra??DOPP.extra),turn=smooth(t/.78),track=smooth((t-.36)/1.38);
  if(t>=.38&&!e.called){e.called=true;api.communication?.();}
  e.facing=t<.38?e.startFacing:1;
  e.bank=e.startBank*(1-turn)+.35*Math.sin(turn*Math.PI)+Math.sin(t*4.2)*.07*track;
  e.width=retreatWidth(e,turn,track);
  e.x=mix(e.startX+e.startFacing*54*Math.sin(Math.PI*turn),W*.53,track)
   +W*.13*clamp((t-1.74)/2.3,0,1)+W*.52*smooth((exit-3.9)/1.94);
  e.y=mix(e.startY,H*.44,track)+track*(Math.sin(t*3.1)*10+36*smooth((exit-3.6)/2));
  const weave=smooth((t-1.8)/1.15)*(1-smooth((exit-2.9)/1.2));
  e.y+=weave*H*.105*Math.sin((t-2.35)*1.54);
  e.bank+=weave*.12*Math.cos((t-2.35)*1.54);
  rearMissiles(e,dt);
  for(const a of e.smoke){
   a.age+=dt;a.x-=(115+315*track)*dt;a.y+=a.vy*dt;
  }
  e.smoke=e.smoke.filter(a=>a.age<1.32&&a.x>-90);
  e.smokeClock-=dt;
  if(e.smokeClock<=0&&e.x<W+e.width){
   const x=-e.facing*e.width*.37,y=-e.width*.06,c=Math.cos(e.bank),n=Math.sin(e.bank);
   e.smoke.push({x:e.x+x*c-y*n,y:e.y+x*n+y*c,vy:-24+15*Math.sin(t*45),age:0});
   e.smokeClock=.033;
  }
  if(exit>=6.45){s.retreat=null;s.garmaGone=true;}
 }

 function firePair(s,actor,owner,target){
  const tank=owner==='tank',manual=owner==='player';
  if(!manual)actor.firedAt=s.age;
  // Keep the original trajectories, including point-blank hits. Only the first
  // few rendered frames bridge the gap from the new guns to the old arc.
  const muzzles=tank?[[12,-27],[27,-21]]:[[16,-23],[31,-19]];
  const tips=muzzleOffsets?.(tank)||muzzles;
  for(let i=0;i<2;i++){
   // Ground fire stays level with each barrel. It has no airborne target or sound cue.
   if(s.phase==='counter'){
    const x=actor.x+tips[i][0],y=actor.y+tips[i][1],vx=(tank?680:770)+i*36;
    const range=W*(.85+.07*Math.sin(s.age*3+i))-x;
    s.shells.push({x,y,vx,vy:0,gravity:0,age:0,flight:range/vx,owner,
     groundOnly:true,radius:tank?24:19,damage:0});
    continue;
   }
   const x=actor.x+muzzles[i][0],y=actor.y+muzzles[i][1];
   let targetX,targetY,flight,gravity;
   if(manual){
    targetX=x+500;targetY=y+(i?58:6);flight=500/420;gravity=196;
   }else{
    targetX=target.x+(i?10:-10);targetY=target.y;
    flight=tank?1:Math.max(.1,Math.hypot(targetX-x,targetY-y)/420);
    gravity=tank?980:Math.min(380,470/flight);
   }
   const vx=(targetX-x)/flight,vy=(targetY-y)/flight-gravity*flight/2;
   if(manual&&targetY>s.bottom+16){
    targetY=s.bottom+16;
    flight=(Math.sqrt(vy*vy+2*gravity*(targetY-y))-vy)/gravity;
    targetX=x+vx*flight;
   }
   s.shells.push({x,y,vx,vy,gravity,r:5,age:0,flight,targetX,targetY,owner,
    muzzleDX:tips[i][0]-muzzles[i][0],muzzleDY:tips[i][1]-muzzles[i][1],
    radius:manual?55:tank?65:50,damage:manual?3:2});
  }
  if(s.phase==='defense')api.supportShot?.();
 }
 function fire(s){
  const p=api.player();
  if(s.phase!=='defense'||p.dying>0||s.cooldown>1e-6)return false;
  s.cooldown=.9;
  firePair(s,p,'player');
  return true;
 }
 function artillery(s,dt){
  s.rings=(s.rings||[]).filter(b=>(b.age+=dt)<.32);
  for(const b of s.shells){
   const step=Math.min(dt,b.flight-b.age);
   b.age+=step;
   b.x+=b.vx*step;b.y+=(b.vy+b.gravity*step/2)*step;b.vy+=b.gravity*step;
   if(b.age<b.flight-1e-6&&(b.groundOnly||!api.enemies().some(e=>live(e)&&distance(b,e)<=e.r+b.r)))continue;
   b.spent=true;
   s.rings.push({x:b.x,y:b.y,r:b.radius,age:0});
   if(b.groundOnly)continue;
   api.explode?.(b.x,b.y,'#ffbb5c',12,'silent');
   // Snapshot before the first hit can spawn a Magella Top. Direct hits are in this list once.
   const victims=api.enemies().filter(e=>live(e)&&distance(e,b)<=b.radius+e.r);
   for(const e of victims)api.damage(e,b.damage,b);
  }
  s.shells=s.shells.filter(b=>!b.spent);
 }
 function support(s){
  if(s.phase==='counter'){
   if(!s.supportIntense)return;
   s.cannon.groundAt??=s.age;
   s.tank.groundAt??=s.age+.27;
   if(s.age>=s.cannon.groundAt){firePair(s,s.cannon,'cannon');s.cannon.groundAt=s.age+.54;}
   if(s.age>=s.tank.groundAt){firePair(s,s.tank,'tank');s.tank.groundAt=s.age+.73;}
   return;
  }
  s.tankAt??=2.85;
  if(s.age<s.tankAt-1e-6)return;
  const target=interceptRaid();
  if(target){firePair(s,s.tank,'tank',target);s.tankAt=s.age+8;}
 }
 function onKilled(e,s){
  const kind=e.stage9Kind;
  if(!kind)return false;
  if(e.rewarded||e.retreated||e.hidden9)return true;
  e.rewarded=true;e.hp=0;e.retreated=true;
  api.score(points[kind]);api.material(e);
  if(kind==='garma'){
   api.explode?.(e.x,e.y,'#ffbd71',14,'zaku');
   s.retreat={x:e.x,y:e.y+s.camera,age:0,startX:e.x,startY:e.y+s.camera,
    startDepth:e.depth,startFacing:e.facing,startBank:e.bank,bank:e.bank,
    facing:e.facing,width:DOPP.width*e.depth,smoke:[],smokeClock:0};
   for(const dx of [-44,0,44])api.capsule(e.x+dx,e.y);
   return true;
  }
  api.explode?.(e.x,e.y,'#ffaf60',16,'zaku');
  if(s.phase==='counter'&&e.escort){
   s.kills++;
   if([1,3,6,7].includes(s.kills))speakCount(s,'stage9Count'+s.kills);
   if(s.kills===7)s.commandAt=s.t+1.1;
   s.formationKills??={};
   const n=s.formationKills[e.formation]=(s.formationKills[e.formation]||0)+1;
   if(n===3)api.capsule(e.x,e.y);
  }
  return true;
 }
 function update(s,dt){
  if(s.phase!=='defense'&&s.phase!=='counter')return;
  if(s.countCue&&api.countVoiceFinished(s.countCue,dt))s.countCue=null;
  const p=api.player();
  s.cooldown=Math.max(0,s.cooldown-dt);
  if(s.cooldown<1e-6)s.cooldown=0;
  if(s.carrierShots?.length)s.carrierShots=s.carrierShots.filter(b=>(b.age+=dt)<b.flight+.38);
  if(s.tankSpark>0)s.tankSpark=Math.max(0,s.tankSpark-dt);

  deepTurn(s,dt);
  for(const e of [...api.enemies()]){
   if(!live(e))continue;
   e.age+=dt;
   if(e.stage9Kind==='garma')garma(e,p,s,dt);
   else if(e.raid)carrierRun(e,s,dt);
   else if(e.escort)escort(e,s,dt);
   if(e.hidden9||e.retreated)continue;
   if(e.stage9Kind==='garma')e.r=e.size*.35*e.depth;
   burst(e,dt);
   if(distance(p,e)<e.r+11&&!api.meleeSafe?.(e))api.hit(20,1,e);
  }
  if(s.phase==='defense'||s.shells.length||s.rings?.length)artillery(s,dt);
  schedule(s,dt);
  support(s);
 }
 // All clocks, shells, formation tallies and off-plane sprites are serialized with s.
 return {update,fire,filterDamage,onKilled,escape,restoreAircraft};
};
})(window);
