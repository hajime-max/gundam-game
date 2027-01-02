(function(root){
'use strict';
// The chase shares the pilot's world coordinates with the Zaku fight.
// Zoom and camera translation are display-only, including during the pullback.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
const mix=(a,b,u)=>a+(b-a)*u;
const advance=(x,target,step)=>x+clamp(target-x,-step,step);
const lead=.45,scrollSpeed=136,ground=650;
// Episode 9 escort and strafing runs, and the original city Gaw battery.
// Distance changes the time to impact, never the projectile's speed.
const DOPP=260,STRAFE=274,GAW=222,BEAT=.16;
// One three-beat burst, then over a second clear of new shots.
const HIGH_PERIOD=1.44,SHOT_LIMIT=36;
const pattern=[1,0,2,0,1,2];
const radius=kind=>kind==='fan'?5:4;
root.createTenDecoy=function(api){
 const {ctx:g,W,H}=api;
 function initial(){
  return {t:0,age:8.4,scroll:0,zoom:1,exit:0,wall:false,buildings:[],index:0,nextBlock:0,
   seed:root.TenStreets.seed(),streetCamera:0,
   shots:[],bursts:[],planes:[{x:128,y:405,bank:0,flash:0},{x:276,y:289,bank:0,flash:0}],
   gawX:155,gawY:163,gawCharge:0,gawFlash:0,
   warm:null,warning:false,nextWave:.04,wave:0,nextHigh:0,highTime:0,highCount:0,fanCount:0};
 }
 function terrain(d,p,f,dt){
  d.seed??=root.TenStreets.seed();
  d.scroll+=scrollSpeed*dt;
  while(d.nextBlock-d.scroll<W+145){
   const n=d.index++,x=d.nextBlock;
   d.buildings.push(...root.TenStreets.district(d,n,x,true));
   d.nextBlock+=root.TenStreets.length;
  }
  d.buildings=d.buildings.filter(b=>b.worldX-d.scroll>=-170);
  d.wall=false;
  if(p.dying>0||f.flying||f.falling||f.airborne)return;
  for(const b of d.buildings){
   b.base??=ground;
   if(root.TenStreets.resolve(p,b,b.worldX-d.scroll,W,api)==='x')d.wall=true;
  }
 }
 function schedule(d,p,f,dt){
  const high=f.top-180;
  d.highTime=f.flying!==false&&p.y<=high&&!f.falling?(d.highTime||0)+dt:0;
  const lanes=d.highTime>=2*HIGH_PERIOD?3:d.highTime>=HIGH_PERIOD?2:1;
  if(!d.warning&&d.highTime>0&&d.t>=d.nextHigh&&d.shots.length+6*lanes<=SHOT_LIMIT){
   // Replace the ordinary wave. Do not fire a second pattern into the landing lane.
   // Lock at the muzzle flash, including the peak of an unsteered jump.
   d.warm={kind:'high',fire:d.t+lead,x:p.x,y:f.lift?f.top-290:p.y,lanes};
   d.bursts.length=0;d.warning=true;
   d.nextHigh=d.t+HIGH_PERIOD;
   // At escort speed the crossing shots stay in flight longer. Leave room to
   // land before a normal burst can overlap them.
   d.nextWave=d.t+2.45;
  }
  if(!d.warm&&p.y>high&&d.t>=d.nextWave&&!p.dying){
   const pilot=pattern[d.wave++%pattern.length];
   d.warm={kind:pilot===2?'fan':'gun',pilot,fire:d.t+lead};
   d.nextWave=d.t+mix(1.04,.95,clamp((d.t-7)/33));
  }
 }
 function formation(d,p,f,dt){
  const w=d.warm;
  // Patrol the pilot's street. During a long climb the escorts follow up to
  // one screen below the camera, leaving time to dodge without faster shots.
  const street=Math.max(f.groundCamera??0,f.camera-H),shift=(d.streetCamera??0)-street;
  d.streetCamera=street;
  d.gawY=163+6*Math.sin(d.t*1.9)-f.camera;
  d.gawCharge=w?.kind==='fan'?clamp(1-(w.fire-d.t)/lead):0;
  d.gawFlash=Math.max(0,d.gawFlash-dt);
  for(let i=0;i<2;i++){
   const a=d.planes[i],aim=w&&(w.kind==='high'||w.kind==='gun'&&w.pilot===i);
   const fired=d.bursts.find(b=>b.pilot===i);
   let x=118+153*i+28*Math.sin(d.t*1.28+i*2.7);
   let y=i?287+51*Math.cos(d.t*1.85):424+56*Math.sin(d.t*1.46);
   a.flash=Math.max(0,a.flash-dt);
   a.charge=aim?clamp(1-(w.fire-d.t)/lead):0;
   if(aim){
    if(w.kind==='high'){
     // Separate the firing positions, and leave a column under the suit free.
     x=w.x>=534?73+i*242:w.x<=288?512+i*202:63+i*695;
     y=i?548:357;
    }else{
     x=clamp(p.x-275,42,x);
     if(i===0)y=clamp(p.y+street-6,297,598);
    }
   }
   if(fired)continue; // The entire burst keeps the first round's bearing.
   const speed=aim&&w.kind==='high'?1210:aim?520:205;
   a.x=advance(a.x,x,speed*dt);a.y=advance(a.y+shift,y-street,speed*dt);
   const angle=aim?Math.atan2((d.warning?w.y:p.y)-a.y,(d.warning?w.x:p.x)-a.x):0;
   a.bank=advance(a.bank,aim?clamp(angle,-1.2,.84):.055*Math.cos(d.t*4+i),3.8*dt);
  }
 }
 function muzzle(a){
  return {x:a.x+35*Math.cos(a.bank)-4*Math.sin(a.bank),y:a.y+35*Math.sin(a.bank)+4*Math.cos(a.bank)};
 }
 function launch(d,p){
  const w=d.warm;if(!w||d.t<w.fire)return;
  if(w.kind==='fan'){
   const x=d.gawX+83,y=d.gawY+24;
   d.bursts.push({pilot:-1,x,y,angle:Math.atan2(p.y-y,p.x-x),
    kind:'fan',next:d.t,left:d.t>=18?2:1,second:false});
   d.fanCount++;
  }else{
   const high=w.kind==='high',target=high?w:p;
   if(high)d.highCount++;
   for(let i=0;i<2;i++){
    if(!high&&i!==w.pilot)continue;
    const {x,y}=muzzle(d.planes[i]),dx=target.x-x,dy=target.y-y;
    if(high&&Math.abs(dx)<135)continue;
    d.bursts.push({pilot:i,x,y,angle:Math.atan2(dy,dx),dx,dy,street:d.streetCamera,lanes:w.lanes||1,
     kind:w.kind,next:d.t,left:3});
   }
  }
  d.warm=null;d.warning=false;
 }
 function volleys(d,f){
  for(let j=d.bursts.length-1;j>=0;j--){
   const b=d.bursts[j];if(d.t<b.next)continue;
   const fan=b.kind==='fan',high=b.kind==='high',n=fan?(b.second?1.5:2):high&&b.lanes>1?1:0;
   // The Gaw follows the camera. Its second fan retains the first bearing.
   if(fan)b.y=d.gawY+24;
   if(!high){
    const y=ground+(b.y-ground+f.camera)*d.zoom;
    if(y<84||y>H-12){d.bursts.splice(j,1);continue;}
   }
   const speed=fan?GAW:high?STRAFE:DOPP;
   // At the middle tier each pilot fires down the centre and to one side.
   // At the top tier add the opposite flank. All three beats keep their bearing.
   for(let i=high&&b.lanes===2?0:-n;i<=n&&d.shots.length<SHOT_LIMIT;i++){
    let theta=b.angle+i*.27;
    if(high){
     const unit=i*(b.pilot?-1:1)*67/Math.hypot(b.dx,b.dy);
     const lateral=clamp(-unit*b.dy,-Math.abs(b.dx)*.42,Math.abs(b.dx)*.42);
     theta=Math.atan2(Math.min(-30,312-(b.street??0)-b.y,b.dy+unit*b.dx),b.dx+lateral);
    }
    d.shots.push({x:b.x,y:b.y,vx:speed*Math.cos(theta),vy:speed*Math.sin(theta),
     flank:high&&i!==0,kind:b.kind,life:high?Math.hypot(b.dx,b.dy)/speed+1:6});
   }
   if(fan){d.gawFlash=.14;b.second=true;}
   else d.planes[b.pilot].flash=.08;
   b.next+=fan?.36:BEAT;
   if(--b.left<=0)d.bursts.splice(j,1);
  }
 }
 function projectiles(d,p,dt,f){
  const hitbox=api.hitRadius?.()||13;
  const walls=d.buildings.filter(b=>b.passage&&b.hp>0);
  const sheltered=!f.flying&&!f.falling&&!f.airborne&&walls.some(b=>{
   const cx=b.worldX-d.scroll;
   return Math.abs(p.x-cx)<=b.w/2&&root.TenStreets.inside(b,cx,p);
  });
  for(let j=d.shots.length-1;j>=0;j--){
   const s=d.shots[j],x=s.x,y=s.y,dx=s.vx*dt,dy=s.vy*dt;
   const r=radius(s.kind);
   if(walls.some(b=>root.TenStreets.intercept(b,b.worldX-d.scroll,scrollSpeed*dt,x,y,dx,dy,r,true))){
    d.shots.splice(j,1);continue;
   }
   s.x+=dx;s.y+=dy;s.life-=dt;
   // Swept test, including at the game's 40ms frame cap and the flight ceiling.
   const k=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1));
   const fan=s.kind==='fan';
   if(!p.dying&&Math.hypot(x+k*dx-p.x,y+k*dy-p.y)<=hitbox+r){
    if(!sheltered)api.hit(fan?32:s.kind==='high'?34:25);
    d.shots.splice(j,1);
   }else if(s.life<=0||s.x< -80||s.x>W+80||s.y< -root.TenStreets.sky-50||s.y>H+60)d.shots.splice(j,1);
  }
 }
 function update(d,dt,flight){
  if(d.exit>0)return;
  const p=api.player();d.t+=dt;d.age=8.4+d.t;
  terrain(d,p,flight,dt);schedule(d,p,flight,dt);formation(d,p,flight,dt);
  launch(d,p);volleys(d,flight);projectiles(d,p,dt,flight);
 }
 function oval(x,y,w,h,c){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();
 }
 function line(x,y,u,v,w,c){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 function star(x,y,r){
  oval(x,y,r,r,'#ff4e1199');oval(x,y,r*.48,r*.48,'#ffde59');
  line(x-r*1.45,y,x+r*1.45,y,3,'#fff4b8');line(x,y-r,x,y+r,2,'#fffbe7');
 }
 function plane(a,i,d,f){
  const e=d.exit||0;
  const t=e*(.4+.6*e);
  const y=d.t===0?a.y-(f.groundCamera??0):a.y;
  g.save();g.translate(mix(a.x,W+140,t),mix(y,199+108*i-f.camera,clamp(2*t)));
  g.rotate(e?mix(a.bank,0,clamp(6*e))-.19*Math.sin(e*Math.PI):a.bank);
  const flame=15+4*Math.sin(d.t*34+i)+12*e;
  oval(-32,4,flame,4,'#00bcff99');oval(-30,4,flame*.7,2,'#d0fcff');
  g.scale(-1,1);api.sprite('stage6_dopp',0,0,95);
  if(!e&&(a.charge>0||a.flash>0))star(-35,4,a.flash>0?22:5+a.charge*16);
  g.restore();
 }
 function draw(d,f){
  g.save();
  for(const b of d.buildings)api.drawBlock(b,b.worldX-d.scroll,d.t);
  for(let i=0;i<2;i++)plane(d.planes[i],i,d,f);
  if(!d.exit){
   if(d.gawFlash||d.gawCharge)star(d.gawX+83,d.gawY+24,d.gawFlash?32:10+21*d.gawCharge);
   for(const s of d.shots){
    const r=radius(s.kind);
    oval(s.x,s.y,r,r,'#ffb193');
    g.fillStyle='#ffe6b0';g.fillRect(s.x-2,s.y-2,4,4);
   }
  }
  g.restore();
 }
 function drawHud(d,f){
  if(!d.warning||d.exit||!d.warm)return;
  g.save();
  const z=d.zoom||1,offset=f.camera||0;
  for(const a of d.planes){
   const from=muzzle(a),x=W+(from.x-W)*z,y=ground+(from.y-ground+offset)*z;
   if(y<H-18)continue;
   const dx=(d.warm.x-from.x)*z,dy=(d.warm.y-from.y)*z;
   const u=clamp((H-12-y)/dy);
   g.save();g.translate(clamp(x+u*dx,32,W-32),H-12);g.rotate(Math.atan2(dy,dx));
   star(0,0,17+4*Math.sin(24*d.t));
   for(const at of [24,40]){
    line(at-11,-10,at,0,5,'#ffb342');line(at-11,10,at,0,5,'#ffb342');
   }
   g.restore();
  }
  g.restore();
 }
 return {initial,update,draw,drawHud};
};
})(window);
