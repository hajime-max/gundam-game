(function(root){
'use strict';
// Walking scrolls the street without consuming propellant. A jump has a
// separate launch level so that B can return the pilot to the same street.
const TANK=12,{top:STREET,sky:SKY,ceiling:CEILING}=root.TenStreets;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ramp=x=>x<=-90?0:x>=90?x:(x+90)**2/360;
root.createTenFlight=function(api){
 const {W,ctx:g}=api;
 const art=root.createNineArt(api);
 function camera(f){
  const {x,y}=api.player();
  const streetPan=y=>675-ramp(675-ramp(306-y));
  f.groundCamera=streetPan(f.flying||f.falling?f.top:y);
  const climb=Math.max(0,STREET-y);
  f.camera=streetPan(y)+SKY-675-ramp(SKY-675-climb);
  // The common phone controls sit on the playfield. Pan a little farther
  // down at the near curb instead of blocking access to its underpasses.
  const safe=api.hudFloor?.()??675;
  if(safe<675){
   const margin=(675-safe)*.58*clamp((x-W*.56)/(W*.16),0,1);
   f.camera-=Math.max(0,y-(safe-30-margin));
  }
 }
 function bounds(f){
  f.bottom=Math.min(635,api.floor()-30);
  f.street=STREET;
  f.top??=Math.min(396,f.bottom-110);
 }
 function initial(){
  const f={phase:'counter',age:0,t:0,walk:0,moving:false,camera:0,groundCamera:0,
   fuel:TANK,lowFuel:false,grounded:0,flying:false,falling:false,
   dropSpeed:0,lift:false,airborne:false,facing:1};
  bounds(f);
  return f;
 }
 function descend(f){
  f.flying=false;f.falling=api.player().y<f.top;f.airborne=f.falling;
  f.dropSpeed=0;f.grounded=0;f.lift=false;
 }
 function checkFuel(f){
  if(f.fuel<=3&&!f.lowFuel){f.lowFuel=true;api.warning();}
 }
 function toggle(f){
  const p=api.player();
  if(p.dying>0)return false;
  if(f.flying){descend(f);return true;}
  if(!f.fuel)return false;
  // Re-igniting while dropping cancels the fall without starting a second jump.
  f.lift=!f.falling;
  if(f.lift)f.top=Math.min(396,Math.max(STREET,p.y));
  f.flying=true;f.falling=false;f.grounded=0;f.airborne=p.y<f.top;
  checkFuel(f);
  return true;
 }
 function update(f,dt){
  bounds(f);f.age+=dt;f.t+=dt;
  const p=api.player(),oldX=p.x,oldY=p.y;
  // Same order as stage-nine.js: fuel, ordinary movement, then vertical flight.
  if(f.flying){
   f.fuel=Math.max(0,f.fuel-dt);
   checkFuel(f);
   if(f.fuel===0)descend(f);
  }else if(!f.falling){
   const prior=f.grounded;
   f.grounded+=dt;
   f.fuel=Math.min(TANK,f.fuel+4*Math.max(0,f.grounded-Math.max(prior,.5)));
   if(f.fuel>3)f.lowFuel=false;
  }
  p.backBoost=Math.max(0,(p.backBoost||0)-dt);
  api.move(dt,f.falling);
  // Episode 4 exploration turns on lateral input only, before any building
  // can push the pilot sideways. A vertical swipe retains the previous side.
  if(Math.abs(p.x-oldX)>.1)f.facing=Math.sign(p.x-oldX);
  if(f.falling){
   f.dropSpeed=Math.min(390,f.dropSpeed+680*dt);
   p.y=Math.min(f.top,oldY+f.dropSpeed*dt);
   if(p.y>=f.top){f.falling=false;f.grounded=0;api.land();}
   api.clampTarget(p.y,p.y);
  }else if(f.flying){
   if(Math.abs(p.y-oldY)>.001)f.lift=false;
   if(f.lift){
    p.y=Math.max(f.top-290,p.y-245*dt);
    api.clampTarget(p.y,p.y);
    if(p.y<=f.top-290)f.lift=false;
   }
  }
  const minY=f.flying||f.falling?CEILING:STREET;
  p.y=clamp(p.y,minY,f.bottom);
  if(!f.flying&&!f.falling)f.top=Math.min(396,p.y);
  f.airborne=(f.flying||f.falling)&&p.y<f.top;
  camera(f);
  api.clampTarget(minY,f.bottom);
  f.moving=Math.hypot(p.x-oldX,p.y-oldY)>.01;
  if(f.moving&&!f.flying&&!f.falling)f.walk+=dt;
 }
 function respawn(f,left){
  const p=api.player();
  bounds(f);f.top=396;f.groundCamera=0;p.x=left?W*.7:195;p.y=f.top+68;p.melee=null;
  f.camera=0;f.lift=false;f.moving=false;f.facing=left?-1:1;
  f.flying=f.falling=f.airborne=false;f.dropSpeed=0;f.grounded=0;
 }
 function draw(f,left=false,exit=0){
  const p=api.player();
  if(!p||p.dying>0||exit>=1)return;
  const alpha=p.inv>0&&Math.floor(p.inv*12)%2===0?.35:1;
  let pose=f;
  g.save();
  if(exit>0){
   const u=clamp(exit*1.15,0,1),v=Math.min(1,u*1.5);
   // Depart in screen space without moving the player's saved position.
   g.translate((W+100-p.x)*u*(.42+.58*u),(184-f.camera-p.y)*v*v*(3-2*v));
   pose={...f,phase:'escape',flying:true,falling:false,age:f.age+u};
  }
  if(left){g.translate(2*p.x,0);g.scale(-1,1);}
  // Reuse the Episode 9 pose selection, anchors, equipment and landing shadow.
  if(!art.drawPlayer(pose,alpha))api.sprite(api.playerSuit(),p.x,p.y,art.suitHeight,alpha);
  g.restore();
 }
 function drawHud(f,warning=false,remaining=0){
  g.save();
  art.jumpMeter({...f,bottom:Math.min(f.bottom,(api.hudFloor?.()??675)-30)});
  if(warning&&f.flying&&!f.falling){
   const x=W/2-130;
   art.panel(x,92,260,42,'#ff834e');
   art.label('対空射撃予告   B ↓ 降下',W/2,110,'#ffdd95',19,'center');
   art.progress(x+12,123,236,remaining/.45,'#ff834e');
  }
  g.restore();
 }
 return {initial,toggle,update,draw,drawHud,respawn,camera,art};
};
})(window);
