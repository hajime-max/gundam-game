(function(root){
'use strict';
// Stage 9 has one continuous battlefield and two different player machines.
// All clocks, positions and pending shells live in the run-store snapshot.
root.createStageNine=function(api){
 const art=root.createNineArt(api),combat=root.createNineCombat(api,art.muzzleOffsets);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
 const blend=(a,b,t)=>a+(b-a)*t;
 const gear=['laser','missile','double','spread','hammer','javelin','javelinVertical','options','evolved','shield','rapid','equipmentHistory'];
 const DEFENSE=70, SWAP=4.5, FUEL=12, END=8, SKY=1000;
 // Let the player reach full scroll without disappearing under the mobile HUD.
 const CEILING=170-SKY;
 let s;
 function reset(){
  s={phase:'defense',t:0,age:0,top:396,bottom:635,camera:0,scroll:0,walk:0,moving:false,
   tank:{x:92,y:514},cannon:{x:168,y:430},shells:[],cooldown:0,retreat:null,garmaGone:false,
   fuel:FUEL,flying:false,falling:false,dropSpeed:0,grounded:0,lowFuel:false,
   defenseLosses:0,stowed:null};
  combat.reset?.();
 }
 function floor(){
  s.bottom=Math.min(635,api.floor()-30);
  s.top=Math.min(396,s.bottom-110);
 }
 // Bodies and target positions stay in world space. Ease into and out of
 // the tracking range, keeping the combat area centred while climbing.
 function track(){
  const ramp=x=>x<=-90?0:x>=90?x:(x+90)**2/360;
  const rise=ramp(s.top-90-api.player().y);
  s.camera=SKY-ramp(SKY-rise);
 }
 function place(p,x,y){p.x=x;p.y=clamp(y,s.top,s.bottom);}
 function begin(part='defense'){
  floor();
  const p=api.player();
  s.tank.y=s.bottom-22;
  s.cannon.y=s.top+32;
  p.hp=100;p.inv=part==='defense'?0:2;p.melee=null;p.backBoost=0;
  place(p,240,s.top+(s.bottom-s.top)*.54);
  if(part==='defense'){
   s.stowed=Object.fromEntries(gear.map(k=>[k,p[k]]));
   for(const k of gear)p[k]=k==='equipmentHistory'?[]:k==='options'||k==='shield'?0:false;
   p.maxHp=100;
  }else{
   s.phase='counter';s.t=part==='garma'?34:0;
   s.age=DEFENSE+s.t;
  }
  api.resetTrail();
 }
 function clearActions(){
  const p=api.player();
  p.melee=null;p.meleeCooldown=0;p.backBoost=0;p.inv=0;
  api.clearInput();api.resetTrail();
 }
 function exchange(){
  const p=api.player();
  s.phase='swap';s.t=0;
  s.cannon={x:p.x,y:p.y};
  s.departure={x:p.x,y:p.y};
  Object.assign(p,s.stowed);s.stowed=null;
  api.restoreStats();p.hp=100;
  p.x=275;p.y=270;s.fuel=FUEL;
  clearActions();api.communication();
 }
 function launch(){
  const p=api.player(),u=clamp((s.t-.75)/2.9,0,1);
  s.cannon.x=blend(s.departure.x,168,ease(s.t/3.4));
  s.cannon.y=blend(s.departure.y,s.top+32,ease(s.t/3.4));
  p.x=275+133*(1-(1-u)**2);
  p.y=blend(270,s.top+55,u*u)-Math.sin(Math.PI*u)*50;
  if(s.t<SWAP)return;
  s.phase='counter';s.t=0;s.cooldown=0;s.grounded=0;s.walk=0;s.moving=false;
  clearActions();p.inv=2;
 }
 function returnHome(){
  const p=api.player();
  s.phase='ending';s.t=0;s.flying=false;s.falling=false;s.moving=false;
  s.home=[p,s.tank,s.cannon].map(({x,y})=>({x,y}));
  clearActions();api.ceaseFire();api.communication();
  s.shells=[];s.rings=[];
 }
 function rendezvous(dt){
  const u=ease((s.t-.75)/3.6);
  [api.player(),s.tank,s.cannon].forEach((body,i)=>{
   body.x=blend(s.home[i].x,[551,426,676][i],u);
   body.y=blend(s.home[i].y,Math.min(452,s.bottom),u);
  });
  track();
  s.moving=u>0&&u<1;
  if(s.moving)s.walk+=dt;
  if(s.t>=1.4&&!s.cleared){s.cleared=true;api.clearDrops();}
  if(s.t>=END&&!s.done){s.done=true;api.complete();}
 }
 function update(dt){
  floor();
  s.t+=dt;
  if(s.phase==='swap'){launch();return;}
  if(s.phase==='ending'){rendezvous(dt);return;}
  s.age+=dt;
  const p=api.player(),defense=s.phase==='defense';
  s.tank.y=s.bottom-22;s.cannon.y=s.top+32;
  s.scroll+=(defense?12:70)*dt;
  if(!defense){
   if(s.flying){
    s.fuel=Math.max(0,s.fuel-dt);
    if(s.fuel<=3&&!s.lowFuel){s.lowFuel=true;api.warning();}
    if(s.fuel===0)descend();
   }else if(!s.falling){
    const prior=s.grounded;
    s.grounded+=dt;
    const charge=Math.max(0,s.grounded-Math.max(prior,.5));
    s.fuel=Math.min(FUEL,s.fuel+charge*4);
    if(s.fuel>3)s.lowFuel=false;
   }
  }
  if(!defense||s.t<=DEFENSE+1e-7)combat.update(s,dt);
  if(p.dying>0)return;
  if(defense&&s.t>=DEFENSE-1e-7){exchange();return;}
  if(!defense&&s.t>=55&&s.garmaGone&&!api.enemies().some(e=>e.hp>0&&!e.retreated)){
   s.quiet=(s.quiet||0)+dt;
   if(s.quiet>=1.5)returnHome();
  }else s.quiet=0;
 }
 function descend(){
  s.flying=false;s.falling=api.player().y<s.top;
  s.dropSpeed=0;s.grounded=0;s.lift=false;
 }
 function flight(){
  if(s.phase!=='counter'||api.player().dying>0||!api.gundamFlightUnlocked())return false;
  if(s.flying){descend();return true;}
  if(s.fuel<=0)return false;
  s.lift=!s.falling;
  s.flying=true;s.falling=false;s.grounded=0;
  if(s.fuel<=3&&!s.lowFuel){s.lowFuel=true;api.warning();}
  return true;
 }
 function afterMove(dt,oldX,oldY){
  const p=api.player();
  if(s.falling){
   s.dropSpeed=Math.min(390,s.dropSpeed+680*dt);
   p.y=Math.min(s.top,oldY+s.dropSpeed*dt);
   if(p.y>=s.top){s.falling=false;s.grounded=0;api.land();}
   api.clampTarget(p.y,p.y);
  }else if(s.flying){
   // A tap lifts off smoothly. Any vertical input takes control immediately.
   if(Math.abs(p.y-oldY)>.001)s.lift=false;
   if(s.lift){
    p.y=Math.max(s.top-290,p.y-245*dt);
    api.clampTarget(p.y,p.y);
    if(p.y<=s.top-290)s.lift=false;
   }
  }
  const minY=s.flying||s.falling?CEILING:s.top;
  p.y=clamp(p.y,minY,s.bottom);
  track();
  api.clampTarget(minY,s.bottom);
  s.moving=Math.hypot(p.x-oldX,p.y-oldY)>.01;
  if(s.phase==='defense')s.reverse=p.x<oldX-.01;
  if(s.moving&&!s.flying&&!s.falling)s.walk+=dt;
 }
 function respawn(){
  const p=api.player();
  if(s.phase==='defense')p.hp=p.maxHp=100;
  place(p,195,s.top+68);
  s.camera=0;s.lift=false;
  s.flying=s.falling=false;s.dropSpeed=0;s.grounded=0;
  s.cooldown=0;p.melee=null;
 }
 function shoot(){
  if(s.phase!=='defense'||api.player().dying>0||s.cooldown>0)return false;
  return combat.fire(s);
 }
 reset();
 return {
  reset,begin,update,afterMove,respawn,shoot,flight,
  onKilled:e=>combat.onKilled(e,s),
  lost(){if(s.phase==='defense')s.defenseLosses++;},
  get defense(){return s.phase==='defense';},
  get counter(){return s.phase==='counter';},
  get locked(){return s.phase==='swap'||s.phase==='ending';},
  get camera(){return s.camera;},
  get skyTop(){return -SKY;},
  get ceiling(){return CEILING;},
  get flying(){return s.flying;},
  get itemAlpha(){return s.phase==='ending'?1-ease(s.t/1.4):1;},
  get musicGain(){return s.phase==='ending'?1-ease((s.t-6)/2):1;},
  get falling(){return s.falling;},
  get cooldown(){return s.cooldown;},
  get bonus(){return 3000+(s.defenseLosses===0?1000:0);},
  get zone(){return s.phase==='defense'?'ガンキャノン / 防衛 '+Math.max(0,Math.ceil(DEFENSE-s.t))+'秒':s.phase==='swap'?'ガンダム出撃':s.phase==='ending'?'ホワイトベース帰還':s.garmaGone?'残存部隊掃討':s.t>=35?'ガルマ専用ドップ':'ガンダム / 反撃';},
  get progress(){return s.phase==='ending'?1:s.phase==='counter' ? .54+Math.min(.44,s.t/125):s.phase==='swap' ? .54:s.t/130;},
  drawBackdrop:()=>art.drawBackdrop(s),
  drawEnemy:e=>art.drawEnemy(e,s),
  drawPlayer:alpha=>art.drawPlayer(s,alpha),
  drawArtillery:()=>art.drawArtillery(s),
  drawOverlay:()=>art.drawOverlay(s),
  saveState:()=>s,
  loadState(saved){s=saved;floor();s.camera=0;if(s.flying||s.falling||s.phase==='ending')track();},
  snapshot:()=>({...s,stowed:s.stowed?{...s.stowed}:null})
 };
};
})(window);
