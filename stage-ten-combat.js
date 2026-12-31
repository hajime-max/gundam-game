// Episode 10. All flight paths, firing cycles and the raid schedule use the
// saved stage clock and enemy list, including a pending lock when saving.
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t);}
const live=e=>e.stage10Kind&&e.hp>0&&!e.retreated;
// Three carpet bombing passes, then pairs of Zakus at different altitudes.
const PASS=7,FALL=1.55,BLAST=62;
const raid=[
 [21,315],[22,170],[25.7,383],[27,232],[31,0],
 [32.5,163],[33.8,403],[37.1,230],[38.6,365],[41.4,340],[42.6,165]
];
const CHARGE=1.15;

root.createTenCombat=function(api){
 const {W,H,ctx,sprite}=api;
 function add(kind,x,y,hp,size,extra){
  api.add({stage10Kind:kind,type:kind==='zaku'?'zaku':'fighter',
   x,y,hp,max:hp,size,age:0,flash:0,...extra});
 }
 function schedule(s){
  s.wave??=0;
  while(s.wave<raid.length&&s.t>=raid[s.wave][0]){
   const index=s.wave++,[,lane]=raid[index];
   if(lane)add('zaku',W+50,lane,4,68,{lane,index,salvos:0,next:2.45});
   else add('char',W+50,225,1,80,{next:1.8,burst:0});
  }
 }
 // The bomber flies in the background. Its release position, the forecast
 // line and the bomb itself share one trajectory.
 function bomber(pass,age){
  const dir=pass%2?1:-1;
  return {x:W/2+dir*(age/PASS-.5)*(W+280),y:117+14*Math.sin(age*1.1+pass),dir};
 }
 function bombPoint(b,u){
  return {x:b.x+b.dx*u,y:b.y+(b.ty-b.y)*u*u};
 }
 function roofHit(q,ahead=0){
  const roof=api.roofY(q.x,ahead);
  if(q.y+8<roof)return false;
  q.y=roof;return true;
 }
 function bombing(s){
  s.bombs??=[];s.bombIndex??=0;
  while(s.bombIndex<27){
   const pass=Math.floor(s.bombIndex/9),slot=s.bombIndex%9;
   const age=1.22+slot*.56+[0,.26,-.18][pass],at=PASS*pass+age;
   if(s.t<at-.95)break;
   const {x,y,dir}=bomber(pass,age);
   s.bombs.push({at,x:x-dir*37,y:y+29,dx:dir*114,ty:650});
   if(!slot)api.warning();
   s.bombIndex++;
  }
  const p=api.player();
  for(const b of s.bombs){
   if(s.t<b.at||b.done)continue;
   const u=clamp((s.t-b.at)/FALL,0,1),q=bombPoint(b,u);
   const impact=roofHit(q)||u===1;
   const d=Math.hypot(p.x-q.x,p.y-q.y),hitRadius=api.hitRadius?.()??13;
   if(!impact&&(p.dying||d>9+hitRadius))continue;
   if(d<BLAST+hitRadius)api.hit(18,1,q);
   b.done=s.t;b.impact=q;
   api.explode(q.x,q.y,'#ffae4e',30);
  }
  s.bombs=s.bombs.filter(b=>!b.done||s.t-b.done<.32);
 }
 function shoot(x,y,angle,speed,damage,beam=false){
  const b={type:'bullet',x,y,r:5,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),damage};
  // The shared laser collision rotates the rectangle for charBeam.
  if(beam)Object.assign(b,{type:'laser',charBeam:true,angle,w:105,h:14});
  api.addBullet(b);
 }
 function salvo(e){
  const p=api.player();
  if(p.dying||Math.hypot(p.x-e.x,p.y-e.y)<155)return;
  const x=e.x+e.facing*29,y=e.y+4;
  const bearing=Math.atan2(p.y-y,p.x-x);
  const spread=(e.index+e.salvos)%2?.27:-.27;
  shoot(x,y,bearing,235,11);
  shoot(x,y,bearing+spread,235,11);
  if(api.attackLevel()>=3)shoot(x,y,bearing-spread,235,11);
  e.flash=.11;
 }
 function zaku(e){
  const t=e.age,approach=ease(t/2.15),depart=ease((t-6.6)/1.55);
  e.x=W+50-approach*(540+115*Math.sin(t*.76+e.index))+depart*760;
  e.y=e.lane+approach*75*Math.sin(t*1.25)-depart*140;
  e.y=Math.min(e.y,(api.roofY?.(e.x)??650)-e.size/2);
  e.facing=depart>0||api.player().x>e.x?1:-1;
  if(t>=e.next&&e.salvos<2){
   salvo(e);e.salvos++;
   e.next+=2.45-(api.attackLevel()-1)*.13;
  }
  if(t>=8.15)e.retreated=true;
 }
 function commander(e,s){
  const p=api.player(),t=e.age;
  if(s.t>=46&&!e.exit)e.exit={x:e.x,y:e.y};
  if(e.exit){
   const u=ease((s.t-46)/1.9);
   e.x=e.exit.x+(W+80-e.exit.x)*u;e.y=e.exit.y-160*u;e.facing=1;
   if(u===1)e.retreated=true;
   return;
  }
  const approach=ease(t/1.55);
  const kickback=e.recoilAt==null?0:Math.sin(Math.PI*clamp((t-e.recoilAt)/1.25,0,1));
  e.x=W+50-approach*(602+142*Math.sin(t*1.37))+148*kickback;
  e.y=241+approach*(47+124*Math.sin(t*1.64))-55*kickback;
  e.y=Math.min(e.y,(api.roofY?.(e.x)??650)-e.size/2);
  e.facing=p.x>e.x?1:-1;
  if(t>=e.next){
   if(!e.burst){
    e.burst=3;
    e.bearing=Math.atan2(p.y-e.y,p.x-e.x);
   }
   if(!p.dying&&Math.hypot(p.x-e.x,p.y-e.y)>150){
    shoot(e.x+e.facing*34,e.y+4,e.bearing,310,13);
    e.flash=.11;
   }
   e.burst--;
   e.next=t+(e.burst?.125:2.2);
  }
 }
 // The enemy position is the bridge, not the centre of the wings. The
 // ordinary shot, melee and guided weapon tests can all use this target.
 function cannons(e){
  return [{x:e.x-60,y:e.y+10},{x:e.x+79,y:e.y+22}];
 }
 function battery(e){
  const gun=cannons(e)[e.volley++%2],p=api.player();
  if(p.dying||Math.hypot(p.x-gun.x,p.y-gun.y)<140)return;
  const bearing=Math.atan2(p.y-gun.y,p.x-gun.x);
  const count=api.attackLevel()>=3?5:3;
  for(let i=0;i<count;i++){
   shoot(gun.x,gun.y,bearing+(i-(count-1)/2)*.27,222,13);
  }
  e.flash=.12;
 }
 function gaw(e,dt){
  // Stop at the start of a charge. The two traces, later laser sprites
  // and their collision rectangles share the same frozen bearings.
  if(e.charge){
   e.charge.left-=dt;
   if(e.charge.left<=0){
    for(const b of e.charge.beams)shoot(b.x,b.y,b.angle,458,27,true);
    e.charge=null;
    e.beamIn=e.hp<=e.max/2?4.45:5.7;
    e.gunIn=1.35;
   }
   return;
  }
  e.flight+=dt;
  // As the decoy draws the carrier in, close the distance gradually.
  // Never shift the guns while the fixed warning traces are visible.
  e.lure=Math.min(1-e.hp/e.max,e.lure+dt*.3);
  const entry=ease(e.flight/2.85),t=Math.max(0,e.flight-2.85);
  e.x=W+135+(734+Math.sin(t*.62)*83-105*e.lure-W-135)*entry;
  e.y=208+entry*(77+Math.sin(t*.8)*116);
  e.beamIn-=dt;e.gunIn-=dt;
  const p=api.player();
  if(e.beamIn<=0&&!p.dying){
   e.charge={left:CHARGE,beams:cannons(e).map(b=>({
    ...b,angle:Math.atan2(p.y-b.y,p.x-b.x)
   }))};
   api.warning();
  }else if(e.gunIn<=0&&e.beamIn>.9){
   battery(e);e.gunIn=1.95;
  }
 }
 function update(s,dt){
  if(s.phase==='raid'){if(s.t<22)bombing(s);schedule(s);}
  else if(s.phase==='gaw'&&s.gawHP==null){
   s.gawHP=s.gawMax=60;
   add('gaw',W+135,208,s.gawHP,96,{width:404,flight:0,lure:0,beamIn:4.15,gunIn:2.65,volley:0});
  }
  const p=api.player();
  for(const e of api.enemies()){
   if(!live(e))continue;
   e.age+=dt;e.flash=Math.max(0,e.flash-dt);
   if(e.stage10Kind==='char')commander(e,s);
   else if(e.stage10Kind==='zaku')zaku(e);
   else gaw(e,dt);
   if(!e.retreated&&!e.exit&&Math.hypot(e.x-p.x,e.y-p.y)<e.size*.33+11&&!api.meleeSafe(e))api.hit(20,1,e);
  }
 }
 function filterDamage(e,s,damage){
  if(!live(e)||e.x>W+e.size*.3||e.exit)return 0;
  // Char breaks off on a hit and regroups. He cannot be shot down and
  // must never count toward kills, drops, explosions or the Gaw gauge.
  if(e.stage10Kind==='char'){
   if(damage>0){
    e.hitAt=e.age;
    if(e.recoilAt==null||e.age-e.recoilAt>1.7)e.recoilAt=e.age;
   }
   return 0;
  }
  if(e.stage10Kind==='gaw'){
   // A spread plus several options can all touch the bridge on one
   // frame. Group simultaneous hits; single Vulcan rounds keep full DPS.
   if(e.age>=(e.resetAt||0)){e.resetAt=e.age+.26;e.received=0;}
   damage=Math.min(4-e.received,damage);
   e.received+=damage;
   s.gawHP=Math.max(0,e.hp-damage);
  }
  if(damage>0)e.hitAt=e.age;
  return damage;
 }
 function onKilled(e,s){
  if(!e.stage10Kind)return false;
  if(e.retreated)return true;
  if(e.stage10Kind==='char'){e.hp=e.max;return true;}
  e.retreated=true;
  if(e.stage10Kind==='gaw'){
   s.gawHP=0;
   api.score(2500);api.finish(e);
   return true;
  }
  api.score(300);api.material(e,2);
  api.explode(e.x,e.y,'#ffb262',26,'zaku');
  s.kills++;
  if(s.kills%2===1)api.capsule(e.x,e.y);
  return true;
 }

 function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#fff');g.addColorStop(.2,color);g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 function drawBomb(b,t){
  ctx.save();
  if(b.done){
   const u=(t-b.done)/.32;
   ctx.globalAlpha=1-u;
   ctx.strokeStyle='#ffbc69';ctx.lineWidth=4;
   ctx.beginPath();ctx.arc(b.impact.x,b.impact.y,BLAST*(.5+.5*u),0,Math.PI*2);ctx.stroke();
   ctx.restore();return;
  }
  const u=clamp((t-b.at)/FALL,0,1),q=bombPoint(b,u);
  let end;
  ctx.lineWidth=2;ctx.strokeStyle='#ff8978';
  ctx.setLineDash([7,7]);
  ctx.beginPath();ctx.moveTo(q.x,q.y);
  for(let i=1;i<=12;i++){
   end=bombPoint(b,u+(1-u)*i/12);
   const blocked=roofHit(end,Math.max(0,b.at-t+FALL*(u+(1-u)*i/12)));
   ctx.lineTo(end.x,end.y);
   if(blocked)break;
  }
  ctx.stroke();ctx.setLineDash([]);
  ctx.beginPath();ctx.arc(end.x,end.y,BLAST,0,Math.PI*2);
  ctx.fillStyle=u>.8?'#ff584859':'#ed473327';ctx.fill();ctx.stroke();
  ctx.strokeStyle='#ffe1af';
  ctx.beginPath();ctx.arc(end.x,end.y,BLAST*(1-u),0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#ffecb0';ctx.fillRect(end.x-7,end.y-1,14,2);ctx.fillRect(end.x-1,end.y-7,2,14);
  if(t>=b.at){
   ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(2*u*(b.ty-b.y),b.dx));
   glow(0,0,24,'#ff754f');
   ctx.fillStyle='#171726';ctx.strokeStyle='#ffc47d';
   ctx.beginPath();ctx.ellipse(0,0,13,6,0,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fb5542';ctx.fillRect(-14,-7,5,14);ctx.fillRect(4,-5,4,10);
  }
  ctx.restore();
 }
 function drawBackdrop(s){
  if(s.phase!=='raid'||s.t>22)return;
  const pass=Math.floor(s.t/PASS);
  if(pass<3){
   const ship=bomber(pass,s.t%PASS);
   ctx.save();ctx.translate(ship.x,ship.y);ctx.scale(-ship.dir,1);
   sprite('stage6_gaw',0,0,242);ctx.restore();
  }
  for(const b of s.bombs||[])drawBomb(b,s.t);
 }
 function brackets(x,y,r,color){
  ctx.save();ctx.translate(x,y);
  ctx.beginPath();
  for(let i=0;i<4;i++){
   ctx.moveTo(r-12,-r);ctx.lineTo(r,-r);ctx.lineTo(r,12-r);ctx.rotate(Math.PI/2);
  }
  ctx.lineWidth=5;ctx.strokeStyle='#140c21b0';ctx.stroke();
  ctx.lineWidth=2.5;ctx.strokeStyle=color;ctx.stroke();ctx.restore();
 }
 function drawGaw(e){
  sprite('stage6_gaw',e.x+e.width*.195,e.y+e.width*.008,e.width);
  if(e.flash>0){
   const gun=cannons(e)[(e.volley-1)%2];
   glow(gun.x,gun.y,28,'#ffb85b');
  }
  if(e.charge){
   const u=1-e.charge.left/CHARGE;
   ctx.save();
   ctx.setLineDash([14,7]);ctx.lineDashOffset=-e.age*100;
   ctx.lineWidth=1.7+u;ctx.strokeStyle=u>.7?'#ffb0ba':'#fc667fc9';
   for(const b of e.charge.beams){
    ctx.beginPath();ctx.moveTo(b.x,b.y);
    ctx.lineTo(b.x+1450*Math.cos(b.angle),b.y+1450*Math.sin(b.angle));ctx.stroke();
    glow(b.x,b.y,12+u*(32+5*Math.sin(40*e.age)),'#ff4271');
   }
   ctx.restore();
  }
  const flash=e.age-e.hitAt<.1;
  if(flash)glow(e.x,e.y,42,'#ffbf72');
  brackets(e.x,e.y,36+2*Math.sin(e.age*5),flash?'#fff':'#ffda75');
 }
 function drawEnemy(e){
  if(!e.stage10Kind)return false;
  if(!live(e))return true;
  if(e.stage10Kind==='gaw'){drawGaw(e);return true;}
  const red=e.stage10Kind==='char';
  ctx.save();ctx.translate(e.x,e.y);
  if(e.facing>0)ctx.scale(-1,1);
  if(red){
   const name=e.flash>0?'charFire':'charZaku';
   sprite(name,0,0,e.size*(name==='charFire'?395/350:1));
  }else sprite('zaku',0,0,e.size);
  if(e.flash>0)glow(red?-34:-29,4,15,'#ffac62');
  if(e.age-e.hitAt<.09)glow(0,0,19,'#ffb666');
  ctx.restore();
  return true;
 }
 function drawOverlay(s){
  if(!s.gawMax||s.phase!=='gaw'&&!(s.phase==='ending'&&s.t<1.1))return;
  const x=W-530,y=87,w=300,progress=clamp(1-s.gawHP/s.gawMax,0,1);
  ctx.save();
  ctx.fillStyle='#050f25cf';ctx.fillRect(x-10,y-21,w+20,43);
  ctx.textAlign='left';ctx.font='bold 18px sans-serif';ctx.fillStyle='#f5f5ff';
  ctx.fillText('ガウ誘導',x,y);
  ctx.textAlign='right';ctx.font='bold 18px monospace';
  ctx.fillText(Math.floor(progress*100)+'%',x+w,y);
  ctx.fillStyle='#243d51';ctx.fillRect(x,y+6,w,8);
  ctx.fillStyle='#72e9f4';ctx.fillRect(x,y+6,w*progress,8);
  ctx.restore();
 }
 return {update,drawBackdrop,drawEnemy,drawOverlay,filterDamage,onKilled};
};
})(window);
