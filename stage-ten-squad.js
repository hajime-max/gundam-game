// Episode 10. The city and its concealed ambushes live in the stage save.
// Only visible suits use the common enemy list and weapon collision system.
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const approach=(v,to,step)=>v+clamp(to-v,-step,step);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=e=>e.hp>0&&!e.retreated&&(e.stage10Kind==='zaku'||e.stage10Kind==='char');
// Episode 1's groundEnemyFire / enemyBulletFan. Extra rounds only come
// from the telegraphed anti-air attack, never from higher bullet speeds.
const PERIOD=6,ROUND_SPEED=210,ROUND_RADIUS=6,SPREAD=.22;
const INTERVAL=.22,ROUNDS=3,AIR_PERIOD=2.05,SHOT_CAP=30;
const ROCKET_SPEED=420,COMMANDER_HP=60;
const FORMATIONS=['line','cross','retreat','pincer','weave','cross','cover','pincer','weave','retreat'];
const BEAT=8,JOIN=FORMATIONS.length*BEAT;
// The road is a walkable strip in perspective, just like the player's
// grounded movement. Its upper edge stays fixed in world space during jumps.
const streets=root.TenStreets,ROAD=streets.top,NEAR=584;
const lane=y=>clamp(396-295*Math.round((396-y)/295),-489,396);
const AXE=154,WIND=.44,STRIKE=.19,STAGGER=.79,FLASH=.13;
const WARNING=.45,ARM=.68,RELOAD=1.58,FIREBALL=1.55;
const SCROLL=77,SEARCH_TIME=5.5,CONTACT_TIME=2.6;
const epsilon=1e-7;

// Use the same rectangular hit volumes and remaining range as updateShot.
// Only the first target on a non-piercing path needs to evade.
function arrival(s,e){
 if(s.life<=0||s.hitTargets?.has?.(e))return Infinity;
 const speed=Math.hypot(s.vx,s.vy);
 if(!speed)return Infinity;
 let start=0,end=Math.min(s.life,((s.range||Infinity)-(s.travel||0))/speed);
 for(const [d,v,r] of [[e.x-s.x,s.vx,e.size*.4+s.w*.5],[e.y-s.y,s.vy,e.size*.36+s.h*.5]]){
  if(!v){if(Math.abs(d)>r)return Infinity;continue;}
  const a=(d-r)/v,b=(d+r)/v;
  start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
 }
 return start<=end?start:Infinity;
}
function swept(p,x,y,b,r){
 const dx=b.x-x,dy=b.y-y;
 const t=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
 return Math.hypot(p.x-x-dx*t,p.y-y-dy*t)<r;
}
// A window reveals the suit to the player. For the combat AI the entire
// building still provides cover, including the ground floor and its ends.
function sheltered(q,p,f){
 return !f?.flying&&!f?.falling&&q.buildings.some(b=>streets.inside(b,b.x,p)&&Math.abs(p.x-b.x)<=b.w*.5);
}
function obstructed(q,a,b,shift=0,r=0){
 return q.buildings.some(c=>c.hp&&streets.intercept(c,c.x,shift,a.x,a.y,b.x-a.x,b.y-a.y,r));
}

root.createTenSquad=function(api){
 const {W,H,ctx:g,images,sprite}=api;
 function initial(){
  return {t:0,charIn:false,shots:[],blasts:[],barrage:null,warning:false,
   highTime:0,crossReady:0,pauseUntil:0,axeReady:0,kills:0,depart:null,
   wave:0,serial:0,buildings:[],seed:streets.seed(),plot:0,nextX:0,ambushes:0,noise:null,hidden:false};
 }
 function reportShot(q,p){
  // Copy the position. The search follows the street, never a hidden player.
  q.noise={x:p.x,y:p.y,until:q.t+SEARCH_TIME};
 }
 function scrollPoint(point,q,dt){
  if(!point||point.until<=q.t)return null;
  point.x-=SCROLL*dt;
  return point.x< -60?null:point;
 }
 function canSee(q,e,p,f){
  if(q.hidden||p.dying||e.reveal||e.x<0||e.x>W||sheltered(q,e))return false;
  // Above the rooftops the suit is exposed to the existing anti-air teams.
  if(f.airborne&&p.y<=f.top-180)return true;
  const reach=(e.red?510:280)+(e.aware?65:0);
  if(dist(e,p)>reach||Math.abs(e.y-p.y)>reach*.74)return false;
  if(!e.aware&&(p.x-e.x)*e.facing< -115)return false;
  return !obstructed(q,e,p);
 }
 function observe(q,e,p,f,dt){
  e.lastSeen=scrollPoint(e.lastSeen,q,dt);
  const saw=e.aware,wasSearching=e.searching;
  e.aware=canSee(q,e,p,f);
  if(e.aware){
   if(!saw){
    e.noticeUntil=q.t+.72;
    e.next=Math.max(e.next,q.t+.38+.14*e.slot);
   }
   e.lastSeen={x:p.x,y:p.y,until:q.t+CONTACT_TIME};
  }else{
   e.brace=0;
   if(e.axe){e.axe=null;e.recover=.25;}
  }
  const sound=q.noise&&dist(e,q.noise)<1180?q.noise:null;
  const target=sound&&(!e.lastSeen||sound.until-SEARCH_TIME>=e.lastSeen.until-CONTACT_TIME)?sound:e.lastSeen;
  e.searching=!!(!e.aware&&target&&!e.reveal);
  if(e.searching&&!wasSearching)e.noticeUntil=q.t+.95;
  return e.searching?target:null;
 }
 function add(q,kind,x,y,slot=0,supply=false){
  const red=kind==='char',index=q.serial++;
  // A grunt has only the engine's alive flag. Any damaging hit removes it.
  const e={type:'zaku',stage10Kind:red?'char':'zaku',red,index,kind,slot,supply,
   x,y,fromX:x,fromY:y,speed:105,age:0,size:red?86:76,hp:red?COMMANDER_HP:1,
   entry:red?.85:0,flash:0,hit:0,facing:-1,mode:'enter',next:q.t+2+.8*slot,
   dodge:null,evaded:[],evadeAt:0,recover:0,burst:null,axe:null,
   gun:0,reload:0,brace:0,aimAt:1.56,shots:0,dodges:0,grounded:true};
  if(red)e.max=COMMANDER_HP;
  api.add(e);
  return e;
 }
 function wave(q,street){
  const n=q.wave++,kind=FORMATIONS[n];
  if(kind==='cover'||api.enemies().filter(valid).length>=9)return;
  // Thin the three non-supply patrols. Keep both pincers and all capsule carriers.
  const supply=n%3!==2;
  const count=!supply||n===FORMATIONS.length-1?2:3;
  for(let i=0;i<count;i++){
   const flank=kind==='pincer'&&i===2;
   const x=n===0?[484,855,1110][i]:flank?-57:W+54+115*i;
   const y=street+(flank?70:[0,82,25][i]);
   const e=add(q,flank?'flank':kind,x,y,i,i===count-1&&supply);
   e.street=street;
   e.speed=[105,146,185][(n+i)%3];
   if(flank)e.facing=1;
  }
 }
 // The seed and the still-visible, damaged blocks are checkpoint data.
 function blocksAhead(q){
  q.seed??=streets.seed();
  while(q.nextX<W+170){
   const n=q.plot++;
   q.buildings.push(...streets.district(q,n,q.nextX));
   q.nextX+=streets.length;
  }
 }
 function emerge(q,b){
  b.ambush=false;q.ambushes++;
  const e=add(q,'ambush',b.x-b.w*.26,Math.min(NEAR,b.base-59));
  e.coverId=b.id;e.reveal=.45;e.next=q.t+2.5;e.speed=160;
 }
 function blocks(q,b,friendly){
  const radius=Math.min(14,(b.w||10)/2);
  for(const c of q.buildings){
   if(!c.hp||Math.abs(b.x-c.x)>(c.passage?.5:.41)*c.w+radius||b.y<c.base-c.h*.92-4||b.y>c.base-(c.passage?0:5))continue;
   if(friendly){
    c.hp=Math.max(0,c.hp-(b.damage||1));c.flash=.1;
    if(!c.hp){
     api.explode(c.x,c.base-c.h*.45,'#ffb262',18,'silent');api.score(150);
     if(c.ambush)emerge(q,c);
    }
   }
   return true;
  }
  return false;
 }
 function street(q,dt,p,flight){
  const shift=dt*SCROLL;
  q.noise=scrollPoint(q.noise,q,dt);
  q.nextX-=shift;
  for(const b of q.buildings){
   b.x-=shift;b.flash=Math.max(0,b.flash-dt);
   if(!flight.flying&&!flight.falling)streets.resolve(p,b,b.x,W,api);
  }
  q.hidden=sheltered(q,p,flight);
  for(const b of q.buildings){
   const nearby=!q.hidden&&!flight.airborne&&Math.abs(b.x-p.x)<365&&Math.abs(p.y-b.base+59)<233;
   const heard=q.noise&&Math.hypot(q.noise.x-b.x,q.noise.y-b.base+59)<660;
   if(b.ambush&&b.x>65&&b.x<W-40&&(nearby||heard)){
    b.alert=(b.alert||0)+dt;
    if(b.alert>=.55)emerge(q,b);
   }else b.alert=0;
  }
  q.buildings=q.buildings.filter(b=>b.x>-b.w*.6);
  blocksAhead(q);
 }
 function reinforce(q,street=lane(api.player().y)){
  if(q.t>=JOIN&&!q.charIn){
   q.charIn=true;
   add(q,'char',W+68,street+30);
  }else if(!q.charIn&&q.wave<FORMATIONS.length&&q.t+epsilon>=BEAT*q.wave)wave(q,street);
 }
 function begin(q,withChar){
  blocksAhead(q);
  if(withChar){
   q.t=JOIN;q.wave=FORMATIONS.length;
   add(q,'line',735,396);add(q,'cross',980,464,1,true);
  }
  reinforce(q);
 }
 function dodge(e,units){
  if(!e.red||e.age<e.evadeAt||e.axe||e.dodge||e.reload>0||e.brace>0||e.recover>0)return;
  let threat,soon=.34;
  for(const s of api.shots()){
   if(s.volley10!=null&&e.evaded.includes(s.volley10))continue;
   const t=arrival(s,e);
   if(t>soon||t<.001||s.kind!=='laser'&&units.some(o=>o!==e&&arrival(s,o)<t))continue;
   soon=t;threat=s;
  }
  if(!threat)return;
  const lane=threat.y+threat.vy*soon;
  const dir=lane>e.y?-1:1;
  // Dodge across the firing lane without chaining retreats out of range.
  const dx=e.x-api.player().x>270||e.x>W-170?-73:65;
  for(const sign of [dir,-dir]){
   const x=e.x+dx,y=clamp(e.y+sign*79,ROAD,NEAR);
   if(Math.abs(y-e.y)<48||x<65||x>W-60)continue;
   if(units.some(o=>o!==e&&Math.hypot(x-o.x,y-o.y)<81))continue;
   e.dodge={x:e.x,y:e.y,toX:x,toY:y,age:0,time:.22};
   e.dodges++;
   if(threat.volley10!=null)e.evaded.push(threat.volley10);
   if(e.evaded.length>24)e.evaded.shift();
   return;
  }
 }
 function move(e,p,dt,street,search){
  if(e.dodge){
   const d=e.dodge,u=ease((d.age+=dt)/d.time);
   e.x=mix(d.x,d.toX,u);e.y=mix(d.y,d.toY,u);
   if(u===1){
    e.dodge=null;e.recover=.18;
    e.evadeAt=e.age+1;
    e.aimAt=Math.min(e.aimAt,e.age+.18);
   }
   return;
  }
  if(e.recover>0||e.burst||e.brace>0)return;
  if(search&&!e.reveal&&e.age>=e.entry){
   // Approach the last clue from different sides, leaving an escape lane.
   const i=e.index%3;
   const x=clamp(search.x+[46,110,-64][i],30,W-30);
   const y=clamp(search.y+[0,-62,57][i],ROAD,NEAR);
   e.x=approach(e.x,x,dt*(e.red?241:175+e.slot*10));
   e.y=approach(e.y,y,dt*(e.red?192:137));
   if(!e.red&&e.age>15)e.retreated=true;
   return;
  }
  if(e.reload>0){
   if(e.reload>RELOAD-.18){e.x=clamp(e.x-e.facing*100*dt,56,W-60);return;}
   // Reposition during the reload instead of camping behind the cover.
   e.x=approach(e.x,clamp(p.x+263,180,W-64),210*dt);
   e.y=approach(e.y,clamp(p.y,ROAD,NEAR),155*dt);
   return;
  }
  const t=e.age;
  if(e.red){
   const x=clamp(p.x+272+40*Math.sin(t*1.24),210,W-65);
   const y=clamp(p.y+30,ROAD,NEAR);
   if(t<e.entry){
    e.x=mix(e.fromX,x,ease(t/e.entry));e.y=mix(e.fromY,y,ease(t/e.entry));return;
   }
   // Keep the commander on the road and in front of a right-facing player.
   e.x=approach(e.x,x,dt*245);e.y=approach(e.y,y,dt*212);
   return;
  }
  if(e.reveal>0){
   e.reveal=Math.max(0,e.reveal-dt);
   e.x=e.fromX-77*t-104*ease(1-e.reveal/.45);
   e.y=e.fromY-25*ease(1-e.reveal/.45);
   return;
  }
  // Patrol the original street until the pilot is spotted or a shot is heard.
  let row=street+e.fromY-(e.street??lane(e.fromY)),dir=-1;
  switch(e.kind){
   case 'cross':row=street+(e.slot===1?1-ease((t-1)/3):ease((t-1)/3))*103;break;
   case 'retreat':if(t>4.5)dir=1;break;
   case 'flank':dir=1;row=clamp(p.y,ROAD,NEAR);break;
   case 'weave':row=street+63+63*Math.sin(t*2+e.slot*1.9);break;
   case 'ambush':row=clamp(p.y,ROAD,NEAR);break;
  }
  e.x+=dir*dt*e.speed;
  e.y=approach(e.y,clamp(row,ROAD,NEAR),(e.kind==='ambush'?129:Math.abs(row-e.y)>140?156:91)*dt);
  if(e.x< -75||dir>0&&e.x>W+90||t>15)e.retreated=true;
 }
 function startAxe(q,e,p){
  const angle=Math.atan2(p.y-e.y,p.x-e.x);
  e.swings=(e.swings||0)+1;
  e.burst=null;e.next=q.t+WIND+STRIKE+STAGGER+.3;
  e.axe={age:0,x:e.x,y:e.y,angle,tx:p.x,ty:p.y,hit:false};
  q.axeReady=e.next;
 }
 function swing(e,p,dt){
  const a=e.axe;
  a.age+=dt;
  if(a.age<WIND){e.mode='windup';return;}
  const u=ease((a.age-WIND)/STRIKE);
  e.x=mix(a.x,a.tx-Math.cos(a.angle)*39,u);
  e.y=mix(a.y,clamp(a.ty-Math.sin(a.angle)*39,ROAD,NEAR),u);
  e.mode='slash';
  if(!a.hit&&u>.56&&Math.hypot(p.x-a.tx,p.y-a.ty)<51+(api.hitRadius?.()||13)){
   api.hit(24,1,e);a.hit=true;
  }
  if(u===1){e.axe=null;e.recover=STAGGER;e.mode='recover';}
 }
 function muzzle(e){
  const r=e.red?44:34;
  return {x:e.x+r*Math.cos(e.gun),y:e.y+(e.red?0:4)+r*Math.sin(e.gun)};
 }
 function aim(e,p){
  const dy=p.y-e.y-(e.red?0:4);
  e.gun=Math.atan2(dy,p.x-e.x);
  e.facing=p.x>e.x?1:-1;
 }
 function round(q,e,m,angle,high,flank){
  if(q.shots.length>=SHOT_CAP)return;
  q.shots.push({...m,kind:high?'cross':'tracer',vx:Math.cos(angle)*ROUND_SPEED,
   vy:Math.sin(angle)*ROUND_SPEED,age:0,source:e.index,flank});
 }
 function groundFire(q,e,p){
  aim(e,p);
  const m=muzzle(e);
  // Give a grounded player room to see a round. At melee range the axe
  // wind-up is the warning, not a shot spawned inside the player's hull.
  if(dist(e,p)<=AXE+12)return;
  const count=clamp(api.attackLevel?.(5)||1,1,4);
  const side=q.fanSide=-(q.fanSide||1);
  for(let i=0;i<count;i++){
   const offset=Math.ceil(i/2)*SPREAD*(i%2?side:-side);
   round(q,e,m,e.gun+offset,false,i!==0);
  }
  e.next=q.t+PERIOD;e.shots++;e.flash=.065;
 }
 function fireCross(q,e){
  const b=e.burst;
  if(!b||q.t+epsilon<b.at)return;
  const m=muzzle(e);
  // The side rounds differ in direction only. At a longer range the wall
  // of fire arrives later, even on the diagonal to the top of the camera.
  round(q,e,m,e.gun,true,false);
  if(b.lanes>=2)round(q,e,m,e.gun+b.spread*b.side,true,true);
  if(b.lanes>=3)round(q,e,m,e.gun-b.spread*b.side,true,true);
  e.shots++;e.flash=.065;b.at+=INTERVAL;
  if(--b.left===0)e.burst=null;
 }
 function startCross(q,p,units){
  const team=units.filter(e=>e.aware&&!e.red&&!e.reveal&&e.x>20&&e.x<W-20&&!e.axe&&e.recover<=0&&e.y>p.y+45).slice(0,2);
  if(!team.length)return;
  const lanes=q.highTime>=2*AIR_PERIOD?3:q.highTime>=AIR_PERIOD?2:1;
  // Reserve an entire volley before showing the warning. At the ceiling,
  // earlier diagonal shots may still be crossing the playfield.
  if(q.shots.length+team.length*lanes*ROUNDS>SHOT_CAP){q.crossReady=q.t+.15;return;}
  const b=q.barrage={at:q.t+WARNING,lock:q.t+.30,x:p.x,y:p.y,lanes,ids:team.map(e=>e.index)};
  for(const e of team){e.burst=null;aim(e,b);}
  q.crossReady=q.t+AIR_PERIOD;
  q.pauseUntil=Math.max(q.pauseUntil,b.at+1.41);
 }
 function antiAir(q,p,units,flight,dt){
  const high=flight.airborne&&p.y<=flight.top-180&&!flight.falling&&!p.dying;
  q.highTime=high?(q.highTime||0)+dt:0;
  if(!q.barrage&&q.t>=q.crossReady&&high){
   startCross(q,p,units);
  }
  const b=q.barrage;
  if(!b)return;
  // Lock before the muzzle flash ends, or immediately on a B descent.
  // All three pulses share the same aim, even while the pilot strafes.
  if(!high)b.lock=q.t;
  if(q.t<b.lock){b.x=p.x;b.y=p.y;}
  const release=q.t+epsilon>=b.at;
  for(const e of units){
   if(!b.ids.includes(e.index))continue;
   // Stay on the shooter's own side of the descent lane whenever possible.
   const side=b.x>W-130||e.x<b.x&&b.x>130?-1:1;
   if(Math.abs(e.x-b.x)<177)e.x=approach(e.x,clamp(b.x+side*207,20,W-20),dt*480);
   aim(e,b);
   if(release&&Math.abs(e.x-b.x)>105&&e.y>b.y+39){
    const spread=Math.min(.14,Math.atan2(42,dist(muzzle(e),b)));
    e.burst={at:q.t,left:ROUNDS,high:true,lanes:b.lanes,spread,side:b.ids[0]===e.index?-1:1};
    e.next=q.t+PERIOD;
   }
  }
  if(release||!units.some(e=>b.ids.includes(e.index)))q.barrage=null;
 }
 function commander(q,e,p,dt){
  if(e.brace>0){
   aim(e,p);e.brace=Math.max(0,e.brace-dt);
   if(e.brace>0)return;
   // Episode 5 bazooka speed. Keep the single aimed airburst and cap
   // the speed further at point-blank range, never snap to the target.
   if(dist(e,p)<105){e.aimAt=e.age+.35;return;}
   if(q.shots.length>=SHOT_CAP){e.brace=.1;return;}
   const m=muzzle(e),ttl=Math.max(.45,dist(m,p)/ROCKET_SPEED);
   q.shots.push({...m,kind:'rocket',tx:p.x,ty:p.y,age:0,ttl,
    vx:(p.x-m.x)/ttl,vy:(p.y-m.y)/ttl});
   e.shots++;e.flash=FLASH;e.reload=RELOAD;e.aimAt=e.age+3.14;
   return;
  }
  if(!e.dodge&&!e.reload&&!e.recover&&e.age>=e.aimAt&&!p.dying&&!q.warning){
   e.brace=ARM;
   q.pauseUntil=Math.max(q.pauseUntil,q.t+ARM+.58);
  }
 }
 function projectiles(q,p,dt,flight){
  const radius=api.hitRadius?.()||13;
  for(const h of q.blasts){
   h.age+=dt;
   if(!q.hidden&&!h.hit&&h.age<FIREBALL&&dist(h,p)<radius+67*clamp(h.age/.2,0,1)&&!obstructed(q,h,p)){
    h.hit=true;api.hit(21,1,h);
   }
  }
  q.blasts=q.blasts.filter(h=>h.age<FIREBALL+.35);
  for(const b of q.shots){
   const rocket=b.kind==='rocket',x=b.x,y=b.y;
   const travel=rocket?Math.min(dt,b.ttl-b.age):dt;
   b.age+=travel;b.x+=b.vx*travel;b.y+=b.vy*travel;
   if(obstructed(q,{x,y},b,SCROLL*dt,rocket?10:ROUND_RADIUS)){b.dead=true;continue;}
   const direct=!q.hidden&&swept(p,x,y,b,radius+(rocket?10:ROUND_RADIUS));
   if(rocket&&(direct||b.age+epsilon>=b.ttl)){
    // One damage token for both the direct hit and its lingering fire.
    if(direct)api.hit(26,1,b);
    q.blasts.push({x:b.x,y:b.y,age:0,hit:direct});
    b.dead=true;
   }else if(direct){api.hit(b.kind==='cross'?18:13,1,b);b.dead=true;}
  }
  // The road-to-ceiling diagonal is longer than four seconds at 210 px/s.
  const top=-flight.camera-88;
  q.shots=q.shots.filter(b=>!b.dead&&b.age<13&&b.x>-80&&b.x<W+80&&b.y>streets.ceiling-135&&b.y<H+90&&
   (b.kind!=='cross'||b.y>top));
 }
 function update(q,dt,flight){
  q.t+=dt;
  if(q.depart)return;
  const p=api.player();
  street(q,dt,p,flight);
  const level=lane(flight.airborne?flight.top:p.y);
  reinforce(q,level);
  const units=api.enemies().filter(valid);
  // Don't let a gap between formations turn the ceiling into a safe spot.
  if(flight.airborne&&p.y<=flight.top-180&&!flight.falling&&q.t>=q.crossReady&&!q.barrage){
   const count=units.filter(e=>!e.red&&e.x>20&&e.x<W-20&&!e.axe&&!e.reveal&&e.recover<=0&&e.y>p.y+45&&!sheltered(q,e)).length;
   for(let i=count;i<2;i++){
    const guard=add(q,'line',p.x>W-490?40+88*i:W-42-89*i,level+17*i);
    guard.speed=140;guard.guard=true;units.push(guard);
   }
  }
  projectiles(q,p,dt,flight);
  if(q.hidden)q.barrage=null;
  const searches=new Map();
  for(const e of units){
   e.oldX=e.x;e.oldY=e.y;
   e.age+=dt;e.flash=Math.max(0,e.flash-dt);e.hit=Math.max(0,e.hit-dt);
   e.recover=Math.max(0,e.recover-dt);e.reload=Math.max(0,e.reload-dt);
   if(q.hidden||sheltered(q,e))e.burst=null;
   searches.set(e,observe(q,e,p,flight,dt));
  }
  const char=units.find(e=>e.red);
  if(char?.aware&&char.age>=char.entry)commander(q,char,p,dt);
  antiAir(q,p,units,flight,dt);q.warning=!!q.barrage;
  const busy=units.some(e=>e.axe);
  if(!busy&&!p.dying&&q.t>=Math.max(q.axeReady,q.pauseUntil)&&!q.warning){
   const near=units.filter(e=>e.aware&&!e.red&&!e.reveal&&(e.swings||0)<(e.kind==='ambush'?2:1)&&
    e.age>=e.entry&&!e.dodge&&!e.recover&&p.y>=flight.top-42&&dist(e,p)<=AXE);
   near.sort((a,b)=>dist(a,p)-dist(b,p));
   if(near.length)startAxe(q,near[0],p);
  }
  for(const e of units){
   if(e.axe){swing(e,p,dt);continue;}
   const charging=q.barrage?.ids.includes(e.index);
   if(!charging){
    if(e.age>=e.entry&&!e.burst?.high)dodge(e,units);
    const search=searches.get(e);
    const route=e.street??lane(e.fromY);
    // Without a sighting, the commander sweeps the streets. Do not feed
    // the pilot's live coordinates to any patrol or search movement.
    const patrol=e.red?{x:198+163*Math.sin(e.age*.7),y:e.age<4?route:40+500*Math.sin(e.age*.36)}:
     {x:e.x+e.facing*80,y:e.fromY};
    const goal=e.aware?p:search||patrol;
    move(e,goal,dt,e.aware?level:route,search);
    if(e.retreated)continue;
    if(!e.reveal&&!e.burst&&!e.dodge){
     for(const b of q.buildings){
      // Cross a passage in the open lane, clear of the window lintel.
      if(b.passage&&b.hp&&Math.abs(e.x-b.x)<b.w*.47+28&&e.y>=b.base-88&&e.y<b.base-5){
       e.y=approach(e.oldY,clamp(b.base-46,ROAD,NEAR),dt*180);
       continue;
      }
      const upper=b.base-.91*b.h-26,lower=b.base+(b.passage?-71:15);
      if(b.hp&&Math.abs(e.x-b.x)<b.w*.4+34&&e.y>upper&&e.y<lower)
       e.y=approach(e.oldY,lower<=NEAR&&lower-e.y<e.y-upper?lower:upper,dt*240);
     }
    }
    if(!e.burst){
     if(e.aware||search)aim(e,goal);
     else if(e.x!==e.oldX)e.facing=Math.sign(e.x-e.oldX);
    }
   }
   e.running=Math.hypot(e.x-e.oldX,e.y-e.oldY)>dt*8;
   if(e.aware&&!e.red&&p.y>flight.top-180&&e.y+flight.camera>18&&e.y+flight.camera<H-18&&Math.abs(e.x-p.x)>75&&e.x>8&&e.x<W-8&&!charging&&!e.burst&&!e.reveal&&!e.recover&&!p.dying&&
      q.t+epsilon>=e.next&&q.t>=q.pauseUntil){
    groundFire(q,e,p);
   }
   fireCross(q,e);
   e.mode=e.reveal?'emerge':e.age<e.entry?'enter':e.dodge?'evade':e.brace>0?'brace':e.reload>0?'reload':
    e.recover>0?'recover':charging?'warning':e.burst?.high?'cross':e.burst?'fire':'move';
   if(e.aware&&!e.reveal&&!e.swings&&e.age>=e.entry&&!e.recover&&dist(e,p)<e.size*.31+11&&!api.meleeSafe?.(e))api.hit(18,1,e);
  }
 }
 function withdraw(q,e){
  if(q.depart)return;
  q.depart={x:e.x,y:e.y};
  for(const o of api.enemies())if(o.stage10Kind)o.retreated=true;
  q.warning=false;q.barrage=null;q.shots=[];q.blasts=[];
 }
 function checkRetreat(q){
  // Earlier saves may already be below the new threshold.
  if(!q.charIn||q.depart)return;
  const e=api.enemies().find(o=>o.red&&valid(o));
  if(e&&e.hp<=(e.max||COMMANDER_HP)/3)withdraw(q,e);
 }
 function filterDamage(q,e,damage){
  if(!valid(e)||e.x>W+20||e.reveal>.29||!(damage>0))return 0;
  e.hit=FLASH;
  if(e.red){
   const threshold=(e.max||COMMANDER_HP)/3;
   if(e.hp-damage<=threshold+epsilon){
    // The commander escapes alive even if a heavy shot crosses the limit.
    e.hp=Math.min(e.hp,threshold);
    withdraw(q,e);
    return 0;
   }
  }
  return e.red?damage:1;
 }
 function killed(q,e){
  if(!e.stage10Kind||e.retreated||q.depart)return;
  if(e.red){withdraw(q,e);return;}
  e.retreated=true;
  api.explode(e.x,e.y,'#ffb262',26,'zaku');
  if(e.guard)return;
  q.kills++;api.score(100);
  if(e.supply)api.capsule(e.x,e.y);else api.material(e,e.kind==='ambush'?2:1);
 }
 function glow(x,y,r,c){
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,'#fff');grad.addColorStop(.22,c);grad.addColorStop(1,c+'00');
  g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);
 }
 function atlas(key,frame,x,y,w){
  const a=images['stage5_'+key],im=a.cleanAtlas||a.im,sw=im.width/4,sh=im.height/3;
  const h=w*sh/sw;
  g.drawImage(im,(frame%4)*sw,Math.floor(frame/4)*sh,sw,sh,x-w/2,y-h/2,w,h);
 }
 function basePose(e){
  const running=e.running||e.exit||e.dodge;
  if(e.red){
   if(e.brace>0||e.flash>0||e.reload>0&&!running){
    // Frame 8 has both feet planted. Trim the baked-in jet and muzzle flash.
    const a=images.stage5_bazookaChar,im=a.cleanAtlas||a.im,k=61/212;
    g.save();g.beginPath();g.rect(-156*k,30-275*k,226*k,275*k);g.clip();
    g.drawImage(im,0,724,362,362,-232*k,30-275*k,362*k,362*k);g.restore();
   }else if(running){
    // Same eight-beat gait as the platoon. Anchor on the torso and the
    // lowest boot rather than the changing muzzle and helmet extents.
    const i=Math.floor(e.age*(e.dodge?14:9))%8;
    const a=images['charZakuRun'+i],k=.200;
    const hip=[198,199,194,199,201,196,194,198][i];
    g.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,-hip*k,32-a.sh*k,a.sw*k,a.sh*k);
   }else{
    const a=images.stage7_charLanding7,k=61/276;
    g.save();g.translate(0,30);
    g.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,(a.sx-1586.5)*k,(a.sy-816)*k,a.sw*k,a.sh*k);
    g.restore();
   }
   return;
  }
  const key=e.axe?(e.mode==='windup'?'groundZakuAction4':'groundZakuAction5'):
   running?'groundZakuRun'+(Math.floor(e.age*(e.dodge||e.exit?14:9))%8):'groundZakuAction0';
  const a=images[key],k=55/(a.bodyHeight||a.sh);
  if(key==='groundZakuAction5'){
   const scale=55/239;
   g.drawImage(a.im,353,452,356,251,(353-567)*scale,27.5-251*scale,356*scale,251*scale);
  }else sprite(key,0,27.5-a.sh*k/2,a.sw*k);
 }
 function suit(e){
  // Only the barrel rises. Keep the boots and the ground pose on the road.
  if(e.axe||e.exit||e.dodge||Math.sin(e.gun)>-.22||
      !(e.brace>0||e.flash>0||e.mode==='warning'||e.burst))return basePose(e);
  const hand=e.red?-18:-15,base=e.red?0:4,tip=muzzle(e);
  const dx=(tip.x-e.x)*-e.facing-hand,dy=tip.y-e.y-base;
  g.save();g.beginPath();
  g.rect(-100,-100,200,200);g.rect(-91,base-8,91+hand,16);
  g.clip('evenodd');basePose(e);g.restore();
  const length=Math.hypot(dx,dy),r=e.red?5:3;
  g.save();g.translate(hand,base);g.rotate(Math.atan2(dy,dx));
  g.fillStyle='#070a14';g.fillRect(-3,-r-2,length+4,2*r+4);
  g.fillStyle='#525468';g.fillRect(0,-r,length,2*r);
  g.fillStyle='#999fb1';g.fillRect(1,r-1,length-2,1);
  g.fillStyle='#10111b';g.fillRect(length-5,-r-1,4,r*2+2);
  g.fillStyle='#76798a';g.fillRect(length-4,-r,2,2*r);
  g.restore();
 }
 function unit(e){
  g.save();g.translate(e.x,e.y);
  const foot=e.red?30:27.5;
  g.fillStyle='#010615ac';g.beginPath();g.ellipse(0,foot,27,4,0,0,Math.PI*2);g.fill();
  if(e.facing>0)g.scale(-1,1);
  if(e.running||e.dodge||e.exit||e.mode==='slash'){
   const dir=(e.x-e.oldX)*e.facing<0?-1:1;
   for(let n=0;n<6;n++){
    const k=(e.age*3+n*.167)%1;
    g.fillStyle='rgba(141,151,176,'+(.45*(1-k))+')';
    g.fillRect(dir*(13+39*k),foot-10*k*(n%3)-1,5+n,2+n%3);
   }
  }
  suit(e);
  if(e.hit>0){
   g.globalCompositeOperation='lighter';g.globalAlpha=.95*e.hit/FLASH;suit(e);suit(e);
  }
  g.restore();
  if(e.exit)return;
  if(e.supply){
   g.save();g.strokeStyle='#ffb53c';g.lineWidth=2.5;
   g.beginPath();g.arc(e.x,e.y,37,0,2*Math.PI);g.stroke();g.restore();
  }
  if(e.mode==='windup'){
   const a=e.axe;
   g.save();g.strokeStyle='#ff824b';g.setLineDash([9,7]);g.lineWidth=3;
   g.beginPath();g.moveTo(e.x,e.y);g.lineTo(a.tx,a.ty);g.stroke();g.setLineDash([]);
   g.beginPath();g.arc(a.tx,a.ty,48-a.age*38,0,Math.PI*2);g.stroke();g.restore();
  }
  if(e.mode==='slash'){
   g.save();g.strokeStyle='#ffd173';g.lineWidth=6;
   g.beginPath();g.arc(e.x,e.y,61,e.axe.angle-1,e.axe.angle+1);g.stroke();g.restore();
  }
  if(e.mode==='warning'||e.brace>0||e.flash>0){
   const m=muzzle(e),r=e.brace>0?12+25*(1-e.brace/ARM):e.flash>0?23:27+9*Math.sin(e.age*44);
   glow(m.x,m.y,r,e.red?'#ff385f':'#ffc434');
  }
 }
 // Use the existing landing poses and the same boot and torso anchors
 // as episode 7. The shadow stays on the pavement throughout each hop.
 const landingAnchors=[[261,330],[707,345],[1142,374],[1580,381],[248,826],[688.5,829],[1141,816]];
 function runner(x,y,t,running,pose=-1,lift=0){
  if(pose<0){
   unit({x,y,red:true,oldX:x+(running?1:0),facing:-1,age:t,running,gun:Math.PI});
   return;
  }
  const [cx,foot]=landingAnchors[pose],a=images['stage7_charLanding'+pose],k=61/276;
  g.save();g.translate(x,y+30);
  g.fillStyle=lift>0?'#01061577':'#010615ac';
  g.beginPath();g.ellipse(0,0,27-lift*.13,4,0,0,Math.PI*2);g.fill();
  g.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,(a.sx-cx)*k,(a.sy-foot)*k-lift,a.sw*k,a.sh*k);
  g.restore();
 }
 function draw(q){
  g.save();g.imageSmoothingEnabled=false;
  for(const e of api.enemies())if(valid(e)&&e.reveal)unit(e);
  for(const b of q.buildings){
   if(b.x>W+b.w)continue;
   api.drawBlock(b,b.x,q.t);
   if(b.ambush&&b.alert){
    const x=b.x-b.w*.27,y=b.base-59;
    glow(x,y,14+5*Math.sin(b.alert*26),'#ff175f');
    g.fillStyle='#ffb4cf';g.fillRect(x-9,y-1,18,2);
   }
  }
  for(const e of api.enemies())if(valid(e)&&!e.reveal)unit(e);
  if(q.depart)runner(q.depart.x,q.depart.y,0,false);
  for(const b of q.buildings){
   if(b.passage&&(streets.inside(b,b.x,q.depart)||api.enemies().some(e=>valid(e)&&!e.reveal&&streets.inside(b,b.x,e))))
    api.drawWall(b,b.x);
  }
  for(const h of q.blasts){
   const frame=h.age<.2?Math.floor(h.age*20):h.age<FIREBALL?4+Math.floor(h.age*10)%4:Math.min(11,8+Math.floor((h.age-FIREBALL)*11));
   g.globalAlpha=clamp((FIREBALL+.35-h.age)/.35,0,1);
   atlas('lingeringBlast',frame,h.x,h.y,163*clamp(h.age/.2,.18,1));g.globalAlpha=1;
  }
  for(const b of q.shots){
   if(b.kind==='rocket'){
    g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.vy,b.vx));
    glow(-16,0,29,'#ff7b2b');g.fillStyle='#521631';g.fillRect(-16,-7,30,14);
    g.fillStyle='#ffc286';g.fillRect(-14,-5,26,10);g.fillStyle='#ca3b2a';g.fillRect(6,-5,6,10);
    g.restore();
   }else{
    g.fillStyle='#ffb193';g.beginPath();g.arc(b.x,b.y,ROUND_RADIUS,0,Math.PI*2);g.fill();
    g.fillStyle='#ffe6b0';g.fillRect(b.x-2,b.y-2,4,4);
   }
  }
  g.restore();
 }
 function drawHud(q,flight,status){
  if(q.depart)return;
  g.save();
  for(const e of api.enemies())if(valid(e)){
   if(!e.reveal&&q.t<e.noticeUntil&&(e.aware||e.searching)&&!e.burst&&!q.warning){
    const x=Math.round(e.x),y=Math.round(e.y+flight.camera-42),mark=e.aware?'!':'?';
    g.save();g.textAlign='center';g.font='bold 25px sans-serif';g.lineWidth=5;
    g.strokeStyle='#070c1d';g.fillStyle=e.aware?'#ff775c':'#ffda79';
    g.strokeText(mark,x,y);g.fillText(mark,x,y);g.restore();
   }
   if(e.red){
    const max=e.max||COMMANDER_HP,ratio=clamp(e.hp/max,0,1);
    const state=e.reload>0?'再装填中  ':e.brace>0?'照準中  ':'';
    status('シャア専用ザク',state+Math.ceil(e.hp)+' / '+max+'  '+Math.ceil(ratio*100)+'%',ratio,e.hit>0?'#fff':'#ff9d76',366);
   }
   if((e.mode==='warning'||e.brace>0)&&e.y+flight.camera>H-28){
    const y=H-24,x=clamp(e.x,35,W-35);
    glow(x,y,34+7*Math.sin(q.t*42),'#ff7a36');
    g.save();g.translate(x,y);g.rotate(e.gun);g.fillStyle='#ffdf82';
    g.beginPath();g.moveTo(26,0);g.lineTo(5,10);g.lineTo(5,-10);g.fill();g.restore();
   }
  }
  g.restore();
 }
 return {initial,begin,update,draw,drawHud,killed,filterDamage,checkRetreat,blocks,runner,reportShot,sheltered,join:JOIN};
};
})(window);
