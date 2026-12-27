// Episode 9. Combat state belongs to the stage save; no attack timers run in a cutscene.
(function (root) {
'use strict';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{ t=clamp(t,0,1); return t*t*(3-2*t); };
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=e=>e.stage9Kind && e.hp>0 && !e.retreated && !e.hidden9;
const hp={tank:3,top:1,zaku:6,dopp:2,garma:40};
const sizes={tank:52,top:34,zaku:60,dopp:48,garma:68};
const points={tank:100,top:50,zaku:180,dopp:100,garma:2000};

// [time in current half, tank count, Zaku roles, aircraft]. 'dopp' = one formation.
const waves={
 defense:[
  [2,3], [8,3], [14,3],
  [22,3,['gun']], [26,0,[],'dopp'], [30,3,['gun']], [38,3,['gun'],'dopp'],
  [46,2,['hawk']], [48,0,[],'dopp'], [54,2,['hawk']], [60,0,[],'dopp'], [62,2,['hawk']]
 ],
 counter:[
  [1,0,['hawk']], [8,0,['hawk']], [16,0,[],'dopp'], [20,3],
  [24,0,[],'dopp'], [32,0,[],'dopp'], [35,0,[],'garma'],
  [36,3,['gun','leg']], [46,3,['gun','leg']], [55,0,['hawk','hawk','gun'],'dopp']
 ]
};

root.createNineCombat=function(api,muzzleOffsets){
 const {W,H}=api;
 // Aircraft climb into the new combat band at a finite rate. Ground units
 // and projectiles always stay on their own world trajectories.
 function followBand(e,s,dt){
  const band=e.band||0;
  e.band=band+clamp((s.camera||0)-band,-400*dt,400*dt);
 }
 const visible=e=>live(e)&&e.x>10&&e.x<W-10;
 const add=(kind,x,y,options={})=>{
  const size=sizes[kind];
  const e={stage9Kind:kind,type:kind==='zaku'?'zaku':'fighter',x,y,age:0,
   hp:hp[kind],max:hp[kind],size,r:size*.35,facing:-1,depth:1,bank:0,burst:0,...options};
  if(!e.hidden9)api.add(e);
  return e;
 };
 function spawn(s,index,wave){
  const [,tanks,roles=[],air]=wave;
  const lane=[.47,.17,.8,.4,.74,.23,.6][index%7];
  const y=mix(s.top,s.bottom,lane);
  for(let i=0;i<tanks;i++){
   const row=clamp(y+[0,30,-32][i],s.top+5,s.bottom-4);
   add('tank',W+34+43*i,row,{slot:i,lane:row,shot:2.25+i*.37});
  }
  roles.forEach((role,i)=>{
   const row=clamp(y+(y>H*.76?-1:1)*(85+i*80),s.top,s.bottom);
   add('zaku',W+65+tanks*42+76*i,row,{role,slot:i,shot:2+i*.65,lane:row,hawkMode:'approach'});
  });
  if(air==='dopp'){
   const formation=s.phase+'-'+index;
   for(let i=0;i<3;i++){
    const laneY=128+(index%3)*55+[0,-50,45][i];
    const diveY=s.top+36+[0,-67,59][i];
    add('dopp',W+40+78*i,laneY-(s.camera||0),{band:s.camera||0,slot:i,formation,lane:laneY,diveY,vx:-186});
   }
  }else if(air==='garma'){
   s.deepGarma=add('garma',W*.88,90-(s.camera||0),{band:s.camera||0,hidden9:true,depth:.19,mode:'arrive',clock:0,pass:0});
  }
 }
 function schedule(s,dt){
  const list=waves[s.phase],key=s.phase+'Wave';
  s[key]??=0;
  while(s[key]<list.length && list[s[key]][0]<=s.t+1e-6){
   const i=s[key]++;
   // Starting from an intermediate test point must not dump all prior waves into view.
   if(list[i][0]>=s.t-dt-1e-6)spawn(s,i,list[i]);
  }
 }

 // Every burst locks its bearing once. Never re-aim pellets at the moving player.
 function beginBurst(e,count,speed,interval,damage){
  const p=api.player();
  e.burst=count;e.burstClock=0;e.interval=interval;e.bulletDamage=damage;
  e.aim=Math.atan2(p.y-e.y,p.x-e.x);e.bulletSpeed=speed;
 }
 function burst(e,dt){
  if(!e.burst)return;
  e.burstClock-=dt;
  while(e.burst>0&&e.burstClock<=1e-6){
   const dx=Math.cos(e.aim),dy=Math.sin(e.aim);
   if(e.x>0&&e.x<W)api.addBullet({type:'bullet',x:e.x+dx*e.r,y:e.y+dy*e.r,
    r:4,vx:dx*e.bulletSpeed,vy:dy*e.bulletSpeed,damage:e.bulletDamage,stage9Bullet:true});
   e.burst--;e.burstClock+=e.interval;
  }
 }
 function towards(e,x,y,speed,dt){
  const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);
  const t=Math.min(1,speed*dt/(d||1));
  e.x+=dx*t;e.y+=dy*t;
  return t===1;
 }
 function hawk(e,p,s,dt){
  e.clock=(e.clock||0)-dt;
  if(e.hawkMode==='approach'){
   const ty=clamp(p.y,s.top,s.bottom);
   towards(e,clamp(p.x+212,120,W-70),ty,174,dt);
   if(e.x<W-32&&Math.abs(e.x-p.x)<355&&e.clock<=0&&p.y>=s.top-40){
    e.target={x:p.x,y:ty};e.hawkMode='windup';e.clock=.7;
   }
  }else if(e.hawkMode==='windup'){
   if(e.clock<=0){e.hawkMode='dash';e.clock=.42;e.start={x:e.x,y:e.y};}
  }else if(e.hawkMode==='dash'){
   const u=smooth(1-e.clock/.42);
   e.x=mix(e.start.x,e.target.x,u);e.y=mix(e.start.y,e.target.y,u);
   if(e.clock<=0){e.hawkMode='recover';e.clock=1.3;}
  }else{
   towards(e,clamp(p.x+244,140,W-60),e.lane,192,dt);
   if(e.clock<=0){e.hawkMode='approach';e.clock=.82;}
  }
 }
 function ground(e,p,s,dt){
  if(e.hawkMode!=='dash'&&e.hawkMode!=='windup')e.facing=p.x>e.x?1:-1;
  if(e.role==='hawk' && (e.age<17||['dash','windup'].includes(e.hawkMode))){
   hawk(e,p,s,dt);
   return;
  }
  if(e.stage9Kind==='tank'){
   // Short firing halts keep the column within reach of fixed-point friendly artillery.
   const halt=e.shot<.65||e.shot>3.05;
   e.x-=(halt?18:110)*dt;
   e.y=clamp(e.lane+5*Math.sin(e.age*1.55+e.slot),s.top,s.bottom);
  }else if(e.age<15){
   const tx=clamp(p.x+295+e.slot*122,175,W-68);
   const ty=clamp(e.lane+Math.sin(e.age*1.3)*50,s.top,s.bottom);
   towards(e,tx,ty,149,dt);
  }else{
   e.x-=186*dt;
   return;
  }
  e.legFlash=Math.max(0,(e.legFlash||0)-dt);
  e.shot-=dt;
  if(e.shot>0||e.x>W-24||e.x<20)return;
  if(e.role==='leg'){
   e.legFlash=.55;api.legMissile(e);e.shot=4.4;
  }else if(e.role==='gun'){
   beginBurst(e,4,240,.18,14);e.shot=3.2;
  }else{
   beginBurst(e,1,230,.1,16);e.shot=3.5;
  }
 }
 function doppHeight(e,t){
  const u=clamp((t-.95-e.slot*.22)/5.25,0,1);
  return mix(e.lane,e.diveY,Math.sin(u*Math.PI)**2)-(e.band||0);
 }
 function aircraft(e,s,dt){
  if(e.stage9Kind==='dopp'){
   followBand(e,s,dt);
   e.x+=e.vx*dt;
   const y=doppHeight(e,e.age);
   e.bank=-Math.atan2(y-e.y,Math.max(1,490*dt));
   e.y=y;
   if(e.age>=2.25+e.slot*.4&&!e.fired){
    e.fired=true;beginBurst(e,3,274,.15,12);
   }
  }else{
   e.x+=dt*(e.age<1.9?-56:196);
   e.y-=dt*(e.age<.8?108:e.age<1.9?18:145);
   if(e.age>=.8&&!e.fired){e.fired=true;beginBurst(e,3,234,.18,12);}
   if(e.age>1.9)e.facing=1;
  }
 }

 // Garma leaves the ordinary target list only when physically behind the battle.
 function expose(s,e,first){
  s.deepGarma=null;
  e.hidden9=false;e.mode='patrol';e.depth=1;e.bank=0;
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
 function patrol(e,p,s,dt){
  const band=s.camera||0,screenY=e.y+band;
  const incoming=threatened(e);
  if(e.goal&&(e.goal.y+band<35||e.goal.y+band>s.bottom))e.goal=null;
  if(e.turnIn<=0&&incoming&&e.gunsIn>.5){
   e.mode='depart';e.clock=0;e.origin={x:e.x,y:e.y};
   e.turnBand=band;e.returnY=(screenY>H*.45?H*.21:s.top+46)-band;
   return;
  }
  const lined=Math.abs(p.y-e.y)<38&&e.x>p.x;
  if(e.evade<=0&&e.gunsIn>.9&&(incoming||lined)){
   e.goal={x:clamp(e.x+(e.x>W*.8?-130:130),W*.42,W*.9),
    y:(screenY>H*.44?H*.2:s.top+70)-band};
   e.evade=1;
  }
  // Before every other salvo, close on the pilot's altitude.
  if(e.gunsIn<1.25&&e.pass%2===1){
   e.goal={x:clamp(p.x+375,W*.47,W*.87),y:clamp(p.y,band?35-band:s.top,s.bottom-12)};
  }
  if(!e.goal){
   e.goal={x:e.x>W*.72?W*.47:W*.88,y:(screenY>H*.42?H*.16:s.top+80)-band};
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
  }else if(e.y+(s.camera||0)<25||e.y+(s.camera||0)>s.bottom+5){
   // Rejoin smoothly after a steep climb or dive before starting a new attack.
   e.goal=null;
   const y=clamp(p.y,55-(s.camera||0),s.bottom-12);
   const x=clamp(e.x,W*.35,W*.88);
   e.bank=clamp((y-e.y)/450,-.35,.35)*e.facing;
   towards(e,x,y,490,dt);
  }else if(e.crossIn<=0){
   e.mode='sweepIn';e.clock=0;e.crossIn=9;e.gunsIn=4;
   e.crossY=clamp(p.y,s.camera?35-s.camera:85,s.bottom);e.origin={x:e.x,y:e.y};
   e.edge=e.x>W*.5?W-105:105;e.facing=e.edge>W*.5?-1:1;
  }else if(e.gunsIn<=0){
   e.facing=p.x>e.x?1:-1;
   e.mode='shoot';e.clock=0;e.gunsIn=3;e.pass++;
   beginBurst(e,6,300,.12,14);
  }else patrol(e,p,s,dt);
 }
 function retreat(s,dt){
  const e=s.retreat;
  if(!e)return;
  e.age+=dt;
  if(e.age<1){
   const u=e.age;
   e.x=clamp(e.startX+e.facing*82*(2*u-u*u),70,W-70);
   e.y=e.startY+17*smooth(u);e.bank=.54*Math.sin(u*Math.PI)*e.facing;
  }else{
   if(!e.called){
    api.communication?.();e.called=true;
    e.startX=e.x;e.startY=e.y;e.facing=e.x>W*.58?-1:1;
   }
   const u=smooth((e.age-1)/3);
   e.bank=-.48*e.facing*Math.sin(u*Math.PI);
   e.x=e.startX+e.facing*W*.36*u;
   e.y=mix(e.startY,e.endY??55,u);e.depth=e.startDepth*(1-u);
  }
  for(const a of e.smoke){a.age+=dt;a.y-=dt*18;a.x-=dt*32;}
  e.smoke=e.smoke.filter(a=>a.age<1.5);
  if((e.smokeClock-=dt)<=0&&e.depth>.06){
   e.smoke.push({x:e.x-e.facing*e.depth*21,y:e.y,age:0});
   e.smokeClock+=.065;
  }
  if(e.age>=4-1e-6){s.retreat=null;s.garmaGone=true;}
 }

 function firePair(s,actor,owner,target){
  const tank=owner==='tank',manual=owner==='player';
  if(!manual)actor.firedAt=s.age;
  // Keep the original trajectories, including point-blank hits. Only the first
  // few rendered frames bridge the gap from the new guns to the old arc.
  const muzzles=tank?[[12,-27],[27,-21]]:[[16,-23],[31,-19]];
  const tips=muzzleOffsets?.(tank)||muzzles;
  for(let i=0;i<2;i++){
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
  api.supportShot?.();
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
   if(b.age<b.flight-1e-6&&!api.enemies().some(e=>live(e)&&distance(b,e)<=e.r+b.r))continue;
   b.spent=true;
   s.rings.push({x:b.x,y:b.y,r:b.radius,age:0});
   api.explode?.(b.x,b.y,'#ffbb5c',12,'silent');
   // Snapshot before the first hit can spawn a Magella Top. Direct hits are in this list once.
   const victims=api.enemies().filter(e=>live(e)&&distance(e,b)<=b.radius+e.r);
   for(const e of victims)api.damage(e,b.damage,b);
  }
  s.shells=s.shells.filter(b=>!b.spent);
 }
 function tankTarget(){
  const ground=api.enemies().filter(e=>visible(e)&&['zaku','tank'].includes(e.stage9Kind));
  let best=null,score=-1;
  for(const e of ground){
   const cluster=ground.filter(o=>o!==e&&distance(e,o)<82).length;
   const weight=distance(api.player(),e)+cluster*240;
   if(weight>score){score=weight;best=e;}
  }
  return best;
 }
 function cannonTarget(s){
  const all=api.enemies().filter(visible);
  const d=all.find(e=>e.stage9Kind==='dopp'&&e.x>s.cannon.x+24);
  if(d){
   // Lead the formation once at launch. In contrast, never predict Garma's manoeuvres.
   let t=distance(d,s.cannon)/420;
   const q={};
   for(let i=0;i<5;i++){
    q.x=d.x+d.vx*t;q.y=doppHeight(d,d.age+t);
    t=distance(q,s.cannon)/420;
   }
   return q;
  }
  return all.find(e=>e.stage9Kind==='dopp')||all.find(e=>e.stage9Kind==='garma')||
   all.find(e=>e.stage9Kind==='zaku');
 }
 function support(s,dt){
  s.tankAt??=8;
  if(s.age>=s.tankAt-1e-6){
   const target=tankTarget();
   if(target){firePair(s,s.tank,'tank',target);s.tankAt=s.age+8;}
  }
  if(s.phase!=='counter')return;
  s.cannonAt??=5;
  if(s.t>=s.cannonAt-1e-6){
   const target=cannonTarget(s);
   if(target){firePair(s,s.cannon,'cannon',target);s.cannonAt=s.t+6;}
  }
 }
 function onKilled(e,s){
  const kind=e.stage9Kind;
  if(!kind)return false;
  if(e.rewarded||e.retreated||e.hidden9)return true;
  e.rewarded=true;e.hp=0;e.retreated=true;
  api.score(points[kind]);api.material(e);
  if(kind==='garma'){
   api.explode?.(e.x,e.y,'#ffbd71',14,'zaku');
   s.retreat={x:e.x,y:e.y,startX:e.x,startY:e.y,endY:Math.min(e.y,55-(s.camera||0)),depth:e.depth,startDepth:e.depth,
    bank:e.bank,facing:e.facing,age:0,smoke:[],smokeClock:0,stage9Kind:'garma',size:e.size};
   for(const dx of [-44,0,44])api.capsule(e.x+dx,e.y);
   return true;
  }
  api.explode?.(e.x,e.y,'#ffaf60',kind==='zaku'?26:16,'zaku');
  if(kind==='tank')add('top',e.x,e.y-12);
  if(kind==='dopp'){
   s.formationKills??={};
   s.formationKills[e.formation]=(s.formationKills[e.formation]||0)+1;
  }
  if(s.phase==='counter'&&(
    kind==='dopp'&&s.formationKills[e.formation]===3 ||
    kind==='tank'&&Math.random()<.25 ||
    kind==='zaku'&&Math.random()<.5
  ))api.capsule(e.x,e.y);
  return true;
 }
 function update(s,dt){
  if(!waves[s.phase])return;
  const p=api.player();
  s.cooldown=Math.max(0,s.cooldown-dt);
  if(s.cooldown<1e-6)s.cooldown=0;
  retreat(s,dt);
  deepTurn(s,dt);
  for(const e of [...api.enemies()]){
   if(!live(e))continue;
   e.age+=dt;
   if(e.stage9Kind==='garma')garma(e,p,s,dt);
   else if(e.stage9Kind==='dopp'||e.stage9Kind==='top')aircraft(e,s,dt);
   else ground(e,p,s,dt);
   if(e.hidden9)continue;
   if(e.x< -70||e.stage9Kind==='top'&&(e.y< -60-(s.camera||0)||e.x>W+70)){
    e.retreated=true;e.hp=0;
    continue;
   }
   burst(e,dt);
   if(distance(p,e)<e.r+11&&!api.meleeSafe?.(e))api.hit(e.hawkMode==='dash'?26:20,1,e);
  }
  artillery(s,dt);
  schedule(s,dt);
  support(s,dt);
 }
 // All clocks, shells, formation tallies and off-plane sprites are serialized with s.
 return {reset(){},update,fire,onKilled};
};
})(window);
