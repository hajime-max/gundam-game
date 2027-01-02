(function(root){
'use strict';
// Ground support sheets are already loaded with the Episode 8 artwork.
root.StageNineArt={medea:'assets/sd-medea-left-v1.png',garma:'assets/sd-dopp-garma-red-anime-v4.png'};
root.createNineArt=function(api){
 const {W,H,ctx,images}=api;
 const TAU=Math.PI*2,SUIT=55,clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>{const u=clamp(x);return u*u*(3-2*u);};
 const mix=(a,b,t)=>a+(b-a)*t;
 // Explicit body centers keep the hit position stable when a weapon extends
 // to the next atlas cell. The original frames are never sampled off-canvas.
 const POSES={
  groundGundamAction4:{sx:42,sy:381,sw:256,sh:321,bodyX:183,bodyHeight:255},
  groundGundamAction5:{sx:390,sy:452,sw:355,sh:254,bodyX:501,bodyHeight:249},
  groundGundamAction6:{sx:775,sy:442,sw:324,sh:266,bodyX:888,bodyHeight:259},
  groundZakuAction5:{sx:353,sy:452,sw:356,sh:251,bodyX:567,bodyHeight:239}
 };
 function ellipse(x,y,rx,ry,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill();
 }
 function streak(x1,y1,x2,y2,color,width){
  ctx.lineWidth=width;ctx.strokeStyle=color;
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 }
 function image(key,x,y,width,flipped=false,angle=0,alpha=1){
  const f=images[key];if(!f?.im||!(f.sw>1&&f.sh>1)||width<.1||alpha<=0)return false;
  const h=width*f.sh/f.sw;
  ctx.save();ctx.translate(x,y);if(angle)ctx.rotate(angle);if(flipped)ctx.scale(-1,1);
  ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=f.sw>width*3;
  ctx.drawImage(f.im,f.sx,f.sy,f.sw,f.sh,-width/2,-h/2,width,h);
  ctx.restore();return true;
 }
 // Body anchors keep the feet stable across flame, raised axe and rifle poses.
 function suit(key,x,y,height,flip=false,frame){
  const im=images[key]?.im,f=frame||POSES[key]||images[key];
  if(!im||!(f?.sw>1&&f.sh>1))return false;
  const k=height/(f.bodyHeight||f.sh),cx=f.bodyX??f.sx+f.sw*.5,base=f.bodyBottom??f.sy+f.sh;
  ctx.save();ctx.imageSmoothingEnabled=k<.3;ctx.translate(x,y+height/2);if(flip)ctx.scale(-1,1);
  ctx.drawImage(im,f.sx,f.sy,f.sw,f.sh,(f.sx-cx)*k,(f.sy-base)*k,f.sw*k,f.sh*k);
  ctx.restore();return true;
 }
 function shadow(x,y,w,amount=1){
  if(amount<=0)return;
  ctx.save();ctx.globalAlpha*=amount;
  ellipse(x,y,w,5,'#38252355');ellipse(x,y,w*.66,3,'#30232170');ctx.restore();
 }
 function dust(x,y,t,span=32){
  ctx.save();
  for(let i=0;i<5;i++){
   const u=(t*1.8+i*.2)%1;
   ctx.globalAlpha=.4*(1-u);
   ellipse(x-span*u,y-(i%3+2)*u,2+u*7,1+3*u,'#ffeab4');
  }
  ctx.restore();
 }
 function flare(x,y,r){
  if(!(r>0))return;
  ellipse(x,y,r*1.6,r,'#ff862d77');ellipse(x,y,r*.87,r*.6,'#ffdb51');
  ellipse(x,y,r*.5,r*.36,'#fffde6');
 }
 function supportPose(key,index,x,y){
  return root.GroundSupportArt.draw(ctx,images,key,index,x,y+SUIT/2,SUIT);
 }
 function cannon(unit,s,player){
  const {x,y}=unit,swap=s.phase==='swap';
  // Both units travel with the convoy even while holding their screen position.
  const moving=player||swap||s.phase==='counter';
  const reverse=player?s.reverse:swap&&s.t<3.4&&s.departure.x>168;
  const since=player ? .9-s.cooldown : s.age-unit.firedAt;
  const firing=(player||s.phase==='counter')&&since>=0&&since<.58;
  const key=firing?'kaiFire':moving&&reverse?'kaiReverse':'kaiWalk';
  const frame=firing?root.GroundSupportArt.fireFrame(since):moving?Math.floor(s.scroll/8)%8:0;
  shadow(x,y+26,24);
  if(moving)dust(x+(reverse?15:-15),y+24,s.t);
  if(!supportPose(key,frame,x,y))suit('guncannon',x,y,SUIT);
  if(player){
   // Two illuminated cartridge slots close to the sightline. Readiness changes
   // only with the actual reload, including when firing as soon as it finishes.
   const fill=1-clamp(s.cooldown/.9),ready=s.cooldown<=0;
   ctx.save();ctx.translate(Math.round(x),Math.round(y)-42);
   ctx.fillStyle='#071925de';ctx.fillRect(-22,-4,44,8);
   for(const dx of [-20,1]){
    ctx.fillStyle=ready?'#83ffcf':'#ffd35c';ctx.fillRect(dx,-2,19*fill,4);
   }
   ctx.restore();
  }
 }
 function tank(unit,s){
  const {x,y}=unit,moving=s.phase==='defense'||s.phase==='swap'||s.phase==='counter';
  const since=s.age-unit.firedAt;
  const firing=(s.phase==='defense'||s.phase==='counter')&&since>=0&&since<1.13;
  const key=firing?'tankFire':'tankDrive';
  const frame=firing?(since<.1?3:since<.23?4:since<.43?5:since<.63?6:7):moving?Math.floor(s.scroll/7)%8:0;
  shadow(x,y+26,30);
  if(moving)dust(x-20,y+24,s.t);
  if(!supportPose(key,frame,x,y))suit('guntank',x,y,SUIT);
 }
 // The far sky and two cloud layers move at different depths. All positions
 // below are world coordinates; the caller has already translated the camera.
 function highSky(lift){
  const sky=images.stage6_sky?.im;
  if(sky){
   const top=-lift-180+Math.min(180,lift*.18);
   // Keep the painted horizon out of frame at all altitudes.
   const height=Math.min(-top+1,H+182);
   ctx.drawImage(sky,0,0,sky.width,sky.height*.55*height/(H+182),0,top,W,height);
  }else{
   ctx.fillStyle='#287feb';ctx.fillRect(0,-lift,W,Math.min(lift,H)+1);
  }
 }
 function airLayers(s,lift){
  // Blend both paintings into the same blue over the top of the cliffs.
  if(lift<H+300){
   const depth=Math.min(48,lift);
   const haze=ctx.createLinearGradient(0,-300,0,depth);
   haze.addColorStop(0,'#2882eb00');
   haze.addColorStop(295/(300+depth),'#2882eb');
   haze.addColorStop((300+depth*.1)/(300+depth),'#2882eb');
   haze.addColorStop(1,'#2882eb00');
   ctx.fillStyle=haze;ctx.fillRect(0,-300,W,300+depth);
  }
  for(let layer=0;layer<2;layer++){
   const near=layer===1,period=W+660;
   const travel=s.scroll*(near?.62:.21)+s.age*(near?33:14);
   for(let i=0;i<(near?6:8);i++){
    const y=(near?-145-i*158:-58-i*76)-lift*(near?.1:.55);
    const w=(near?420:175)+(i*83)%(near?220:130);
    if(y+lift<-w*.2||y+lift>H+w*.2)continue;
    const x=((i*719+layer*463-travel)%period+period)%period-330;
    image('stage6_clouds',x,y,w,i%2===0,0,near?.58:.32);
   }
  }
  for(let i=0;i<36;i++){
   const y=-32-i*33;
   if(y+lift<0||y+lift>H)continue;
   const x=(i*359-(s.scroll*1.3+s.age*(74+i%4*19))%(W+80)+W+80)%(W+80)-40;
   streak(x,y,x+8+i%5*6,y,'#f2fcff44',1.4);
  }
 }
 function terrain(s){
  const lift=s.camera||0;
  if(lift>0)highSky(lift);
  const texture=images.stage6_wilderness?.im;
  if(!texture){ctx.fillStyle='#84c8ec';ctx.fillRect(0,0,W,H);}
  // Mirror successive sections to keep the cliffs continuous at their joins.
  if(texture&&lift<H){
   const w=Math.round(H*texture.width/texture.height);
   const travel=s.scroll+270,offset=Math.floor(travel%w),base=Math.floor(travel/w);
   for(let i=0;i<2;i++){
    const reverse=(base+i)%2!==0;
    ctx.save();ctx.translate(i*w-offset+(reverse?w:0),0);if(reverse)ctx.scale(-1,1);
    ctx.drawImage(texture,0,0,w,H);ctx.restore();
   }
  }
  if(lift>0)airLayers(s,lift);
  for(let i=0;i<3;i++){
   const period=W+600,travel=s.age*(i===1?11:7)+s.scroll*.15;
   const x=(period+(i*630+430-travel)%period)%period-300;
   image('stage6_clouds',x,115-(i%2)*70,420-i*50,false,0,.48);
  }
  // A low wind layer follows ground speed. Keep it below the sightlines.
  for(let i=0;i<16;i++){
   const x=(i*173-(s.scroll*1.65+s.age*16)%(W+80)+W+80)%(W+80)-40;
   const y=s.top+74+(i*37)%160;
   streak(x,y,x+10+i%5*6,y,'#fff0b338',1.4);
  }
 }
 function carrierPose(s){
  const swap=s.phase==='swap',far=s.phase==='defense'||swap?1:0;
  const depart=swap?310*smooth(s.t/1.05):0;
  const arrive=s.phase==='counter'&&s.departure?330*(1-smooth(s.t/2.45)):0;
  return {x:187-12*far-depart-arrive,y:252-54*far+Math.sin(s.age*1.4)*2.8,
   width:232-28*far,far};
 }
 function catapult(deck){
  const f=images.whiteBaseCatapult;
  if(!f?.im||deck.lip<=0)return;
  const w=1050,scale=w/f.sw;
  // y=605 in the original sheet is the top surface of the forward rail.
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(f.im,f.sx,f.sy,f.sw,f.sh,deck.lip-w,deck.y-(605-f.sy)*scale,w,f.sh*scale);
  ctx.restore();
 }
 function carrier(s){
  if(s.phase==='swap'&&s.t>=1.05){catapult(s.deck);return;}
  const {x,y,width,far}=carrierPose(s);
  ellipse(x+12,s.top-55,width*.44,6,'rgba(51,34,43,'+(.19-.13*far)+')');
  const thrust=14+Math.sin(s.age*19)*2;
  ellipse(x-width*.465-6,y+width*.119,thrust,4,'#74dfff88');
  ellipse(x-width*.465-3,y+width*.119,thrust*.7,2,'#e8fdff');
  image(images.whiteBase?'whiteBase':'stage7_ship',x,y,width);
 }
 // Keep the distant hills and their silhouette in the same coordinates as
 // the painted wilderness. Only the upper sky blends into the chase clouds.
 let hills;
 function ridge(t){
  const im=images.stage6_wilderness?.im;
  if(!im||t<2.6)return;
  if(!hills){
   hills=document.createElement('canvas');hills.width=im.width;hills.height=im.height;
   const c=hills.getContext('2d'),fog=c.createLinearGradient(0,0,0,im.height*.235);
   fog.addColorStop(0,'#fff0');fog.addColorStop(1,'#fff');
   c.drawImage(im,0,0);c.globalCompositeOperation='destination-in';
   c.fillStyle=fog;c.fillRect(0,0,hills.width,hills.height);
  }
  const k=H/724;
  const x=W*(.804+.46*(1-clamp((t-2.6)/4.36))**2),y=H*(.435-.255*smooth((t-5.65)/5.1));
  ctx.save();ctx.globalAlpha=smooth((t-2.6)/1.25);
  ctx.translate(x-1100*k,y);ctx.scale(k,k);
  if(x>1100*k){
   ctx.save();ctx.scale(-1,1);ctx.drawImage(hills,-.5,0,2172,724);ctx.restore();
  }
  ctx.drawImage(hills,0,0,2172,724);
  // Mask the lower hull behind the actual shoulder of the peak, not a
  // rectangular crop. The ship stays fixed to the range during the pan.
  ctx.beginPath();ctx.moveTo(1020,150);
  const edge=[275,276,278,278,277,279,276,269,262,258,244,230,227,225,216,212,217];
  edge.forEach((h,i)=>ctx.lineTo(1020+10*i,h));
  ctx.lineTo(1180,150);ctx.closePath();ctx.clip();
  image('stage6_gaw',1100,244,118);
  ctx.restore();
 }
 function landingView(s,t){
  if(t<5.72)return;
  // The aircraft enters just after the smoking tail leaves the right edge.
  // It follows the suit's descent with a delay, then holds a low hover.
  const u=clamp((t-5.72)/7.1),fall=smooth((t-8)/4.45);
  const x=W*mix(1.13,.621,1-(1-u)**2);
  const floor=Math.min(H*.743,s.bottom-14)+SUIT/2;
  const y=mix(.205*H,floor-129,fall)+2*Math.sin(t*2.4);
  shadow(x,floor-18,85,.42*fall);
  image('stage9_medea',x,y,252,false,-.057*Math.sin(fall*Math.PI));
  if(s.phase!=='ending')return;
  const p=api.player(),air=s.t<4.6;
  shadow(p.x,floor,24,.84*smooth((s.t-3)/1.6));
  drawGundam(p,{phase:'ending',t:s.t,age:t,falling:air});
  if(!air&&s.t<5.14){
   ctx.save();ctx.globalAlpha=1-smooth((s.t-4.6)/.54);
   dust(p.x+8,floor-1,s.t-4.6,27);ctx.restore();
  }
  const fadeAt=s.fadeAt??(s.comms?.cue?Infinity:6);
  if(s.t>=fadeAt){ctx.fillStyle='rgba(0,0,0,'+smooth((s.t-fadeAt)/2)+')';ctx.fillRect(0,0,W,H);}
 }
 function escapeView(s){
  const e=s.retreat,extra=s.chaseExtra??root.StageNineDopp.extra;
  const t=s.phase==='ending'?6.45+extra+s.t:e.age,exit=t-extra;
  ctx.save();
  // Same horizontal tracking scale and sky crop as the Core Fighter chase.
  const im=images.stage7_sky?.im||images.stage6_sky?.im;
  const travel=Math.max(0,t-.46),cruise=2.6+extra,brake=clamp((travel-cruise)/4.3);
  const x=1500*(Math.min(travel,cruise)+4.3*(brake-brake*brake/2))+8*travel;
  const blend=smooth((t-.45)/.74);
  ctx.globalAlpha=blend;
  if(im)for(let i=0;i<2;i++){
   const mirror=(i+Math.floor(x/W))%2;
   ctx.save();ctx.translate(i*W-x%W+mirror*W,0);if(mirror)ctx.scale(-1,1);
   ctx.drawImage(im,0,0,im.width,im.height*.64,-1,0,W+2,H);ctx.restore();
  }else{ctx.fillStyle='#4495dd';ctx.fillRect(0,0,W,H);}
  ctx.globalAlpha=1;
  ridge(exit);
  let prev;
  ctx.lineCap='round';
  for(const p of e?.smoke||[]){
   const u=clamp(p.age/1.32),r=2.6+u*12;
   ctx.globalAlpha=(1-u)*.86*(1-smooth((exit-5.9)/.55));
   if(prev)streak(prev.x,prev.y,p.x,p.y,'#292d38',r*1.55);
   ellipse(p.x,p.y,r*1.4,r,'#202634');
   ellipse(p.x-1,p.y-3*u,r,r*.8,'#494a51');
   if(u<.115)flare(p.x,p.y,2.4*(1-u/.115));
   prev=p;
  }
  ctx.globalAlpha=1;
  if(e)aircraft(e,true);
  if(e?.flash>0)flare(e.x-e.width*.39,e.y+e.side*7,8*e.flash/.14);
  landingView(s,exit);
  ctx.restore();
 }
 function aircraft(e,retreat=false){
  const leader=e.stage9Kind==='garma'||retreat,depth=e.depth??1;
  const w=retreat?e.width:root.StageNineDopp.width*depth;
  if(w<.5)return;
  const sign=e.facing>0?1:-1;
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.bank||0);
  if(sign>0)ctx.scale(-1,1);
  if(!retreat&&!e.tailSmoke){
   const r=w*(.1+.015*Math.sin(26*e.age));
   ellipse(.25*w,.051*w,r*1.9,r*.44,leader?'#ff6d2bb8':'#36dfffcd');
   ellipse(.24*w,.051*w,r,r*.23,'#fff9c9');
  }
  image(leader?'stage9_garma':'stage6_dopp',0,0,w);
  if(!retreat&&(e.burst>0||e.flash>0))flare(-w*.36,.077*w,w*.08);
  ctx.restore();
 }
 function carrierFire(s){
  for(const b of s.carrierShots||[]){
   const t=b.age/b.flight;
   if(t<1){
    const u=Math.max(0,t-.12),x=mix(b.x,b.tx,t),y=mix(b.y,b.ty,t);
    const x0=mix(b.x,b.tx,u),y0=mix(b.y,b.ty,u);
    streak(x0,y0,x,y,'#d63719cc',5-2*t);
    streak(x0,y0,x,y,'#fffbb2',2.6-t);
    ellipse(x,y,3,3,'#fffde2');
   }else{
    const u=clamp((b.age-b.flight)/.38);
    ctx.save();ctx.globalAlpha*=1-u;
    ellipse(b.tx-9*u,b.ty-21*u,5+13*u,4+12*u,'#4a3831b3');
    flare(b.tx,b.ty,14*(1-u));
    for(let i=0;i<6;i++){
     const a=i*TAU/6+b.tx,r=6+u*18;
     streak(b.tx+Math.cos(a)*r,b.ty+Math.sin(a)*r,b.tx+Math.cos(a)*(r+6),b.ty+Math.sin(a)*(r+6),'#ffda74',2);
    }
    ctx.restore();
   }
  }
 }
 function drawBackdrop(s){
  if(s.phase==='ending')return;
  if(s.phase==='escape'){
   // Draw the chase behind actual projectiles and the steerable player.
   if(s.retreat.age<1.2)battlefield(s);
   ctx.save();ctx.translate(0,-s.camera);escapeView(s);ctx.restore();
   return;
  }
  battlefield(s);
 }
 function battlefield(s){
  ctx.save();terrain(s);carrier(s);carrierFire(s);
  if(s.deepGarma)aircraft(s.deepGarma);
  if(s.outgoing)for(const e of s.outgoing)aircraft(e);
  if(s.tank)tank(s.tank,s);
  if(s.tankSpark>0)flare(s.tank.x+14,s.tank.y-10,15*s.tankSpark/.2);
  if(s.phase!=='defense'&&s.cannon)cannon(s.cannon,s,false);
  ctx.restore();
 }
 function drawEnemy(e,s){
  if(!e.stage9Kind)return false;
  if(e.retreated||e.hp<=0)return true;
  const right=e.facing>0;
  switch(e.stage9Kind){
   case 'tank':{
    const width=root.GroundSupportArt.magellaWidth(SUIT,false);
    shadow(e.x,e.y+Math.round(width*.23),width*.41);
    image('stage6_magella',e.x,e.y,width,right);
    break;
   }
   case 'top':
    image('stage6_magellaTop',e.x,e.y,root.GroundSupportArt.magellaWidth(SUIT,true),right,e.bank||0);
    break;
   case 'dopp':case 'garma':
    if(e.tailSmoke){
     ctx.save();
     for(const p of e.tailSmoke){
      const u=clamp(p.age/.68),r=3.2+u*8;
      ctx.globalAlpha=.9*(1-u*u);
      ellipse(p.x,p.y,1.25*r,r,'#212532');
      ellipse(p.x-r*.28,p.y-r*.27,r*.86,r*.72,'#595964');
     }
     ctx.restore();
    }
    aircraft(e);break;
   case 'zaku':{
    const windup=e.hawkMode==='windup',slash=e.hawkMode==='dash';
    const pose=windup?'groundZakuAction4':slash?'groundZakuAction5':e.legFlash>0?'groundZakuAction8':e.burst>0?'groundZakuAction0':'groundZakuRun'+(Math.floor(e.age*8)%8);
    shadow(e.x,e.y+26,23);
    if(slash)dust(e.x,e.y+24,e.age,65);
    if(windup&&e.target){
     ctx.save();ctx.setLineDash([7,7]);ctx.lineDashOffset=-s.age*64;
     streak(e.x,e.y,e.target.x,e.target.y,'#841812bb',4);
     streak(e.x,e.y,e.target.x,e.target.y,'#ffe07e',2);ctx.restore();
    }
    suit(pose,e.x,e.y,SUIT,right);break;
   }
  }
  return true;
 }
 function drawGundam(p,s){
  const swap=s.phase==='swap',ending=s.phase==='ending';
  const airborne=swap?s.deck.falling:s.phase==='escape'||s.flying||s.falling;
  const running=swap?s.deck.release>0&&!s.deck.landed:s.moving;
  const gear=p.laser&&p.shield>0?'armed':'';
  const kind=airborne?(gear?'armedFlight':'flight'):(gear?'armedWalk':'walk');
  const step=swap?s.deck.release||0:ending?s.t:s.walk;
  let index=running?Math.floor(step*9)%8:0;
  if(airborne){
   index=s.falling||ending||swap?6:p.backBoost>0?4+Math.floor(s.age*11)%2:3;
  }
  const frame=root.StageSixSuitFrames?.[kind]?.[index];
  if(!airborne&&running&&!swap)dust(p.x-10,p.y+25,s.t);
  if(p.melee){
   if(p.melee.javelin)return false;
   return suit('groundGundamAction'+(p.melee.age<.12?4:5),p.x,p.y,SUIT);
  }
  // The loaded flight/walk sheets use a shared body origin, independent of
  // thruster length. Keep the equipped rifle visible on its own walking cycle.
  if(!airborne&&p.laser&&!p.shield&&images['rifleWalk'+index])return suit('rifleWalk'+index,p.x,p.y,SUIT);
  if(!airborne&&p.missile&&!p.laser&&images.groundGundamAction6)return suit('groundGundamAction6',p.x,p.y,SUIT);
  if(frame&&suit('stage6_'+kind,p.x,p.y,SUIT,false,frame))return true;
  return suit(api.playerSuit?.()||'gundamUnarmed',p.x,p.y,SUIT);
 }
 function drawPlayer(s,alpha=1){
  if(s.phase==='ending')return true;
  const p=api.player();if(!p)return false;
  ctx.save();
  ctx.globalAlpha*=alpha;
  if(s.phase==='defense'){cannon(p,s,true);ctx.restore();return true;}
  if(s.phase==='swap'){
   if(s.deck.falling||s.deck.landed){
    const floor=s.top+55+SUIT/2;
    shadow(p.x,floor,23,clamp(1-(floor-p.y-SUIT/2)/142));
    if(s.deck.landed)dust(p.x+7,floor,s.deck.release-1.7,24);
   }
  }else if(s.phase!=='escape'){
   const altitude=clamp((s.top-p.y)/285);
   shadow(p.x,Math.max(s.top,p.y)+26,23-altitude*11,1-altitude*.69);
  }
  const drew=drawGundam(p,s);ctx.restore();return drew;
 }
 function artillery(s){
  if(s.phase!=='defense'&&s.phase!=='counter')return;
  ctx.save();ctx.lineCap='round';
  for(const b of s.shells){
   if(!b.groundOnly&&b.owner!=='player'&&Number.isFinite(b.targetX)&&Number.isFinite(b.targetY)){
    const x=b.targetX,y=b.targetY;
    const r=12+22*(1-clamp(b.age/(b.flight||1)));
    ctx.strokeStyle='#fff6bcce';ctx.lineWidth=2;
    for(let i=0;i<4;i++){
     const a=i*TAU/4;
     ctx.beginPath();ctx.arc(x,y,r,a+.31,a+1.2);ctx.stroke();
    }
    streak(x-4,y,x+4,y,'#fff1b8',2);
    streak(x,y-4,x,y+4,'#fff1b8',2);
   }
   const blend=1-clamp(b.age/.08);
   const x=b.x+(b.muzzleDX||0)*blend,y=b.y+(b.muzzleDY||0)*blend;
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b.vy,b.vx));
   const color=b.owner==='player'?'#ffb32d':'#7debff';
   streak(-25,0,0,0,b.owner==='player'?'#ff58097f':'#24a1ff81',7);
   streak(-17,0,0,0,color,4);
   ellipse(0,0,8,5,'#6d341c');ellipse(1,0,7,4,color);ellipse(2,0,4,2.6,'#fffde6');
   ctx.restore();
  }
  for(const b of s.rings||[]){
   const u=clamp(b.age/.32),r=b.r*(.2+.8*(1-(1-u)**3));
   ctx.save();ctx.globalAlpha*=1-u;
   ellipse(b.x,b.y,r,r,'#ffb64250');
   ctx.strokeStyle='#ffefad';ctx.lineWidth=1+3*(1-u);
   ctx.beginPath();ctx.arc(b.x,b.y,r,0,TAU);ctx.stroke();
   for(let i=0;i<9;i++){
    const a=TAU*i/9,x=Math.cos(a)*r,y=Math.sin(a)*r;
    streak(b.x+x*.6,b.y+y*.6,b.x+x,b.y+y,'#ffe48c',2.1);
   }
   ctx.restore();
  }
  ctx.restore();
 }
 // Keep the centerline above the scenery, between HP and the mobile menu.
 function panel(x,y,w,h,color){
  ctx.fillStyle='#071a2ee8';
  ctx.beginPath();ctx.moveTo(x+7,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h-7);
  ctx.lineTo(x+w-7,y+h);ctx.lineTo(x,y+h);ctx.lineTo(x,y+7);ctx.closePath();ctx.fill();
  ctx.fillStyle=color;ctx.fillRect(x+6,y,42,2);
 }
 function label(value,x,y,color='#fff',size=17,align='left'){
  ctx.font='700 '+size+'px "Yu Gothic", "Hiragino Kaku Gothic ProN", sans-serif';
  ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillStyle=color;
  ctx.fillText(value,x,y);
 }
 function progress(x,y,w,ratio,color){
  ctx.fillStyle='#365168';ctx.fillRect(x,y,w,5);
  ctx.fillStyle=color;ctx.fillRect(x,y,Math.round(w*clamp(ratio)),5);
 }
 function communication(time,begin,end,speaker,line,y=92){
  if(time<begin||time>=end)return;
  ctx.save();
  ctx.globalAlpha*=Math.min(clamp((time-begin)*6),clamp((end-time)*4));
  ctx.font='700 19px "Yu Gothic", "Hiragino Kaku Gothic ProN", sans-serif';
  const measure=str=>Math.ceil(ctx.measureText?.(str)?.width??str.length*19);
  const prefix=measure(speaker)+36;
  const width=prefix+measure(line)+25,x=Math.round((W-width)/2);
  panel(x,y,width,39,'#82e1ff');
  label(speaker,x+15,y+20,'#82e1ff',17);
  streak(x+prefix-8,y+10,x+prefix-8,y+29,'#6da3ba',1);
  label(line,x+prefix+4,y+20,'#fffef5',19);
  ctx.restore();
 }
 function topPanelY(){
  // On landscape phones SAVE and full-screen sit beside the Gaw, above this panel.
  let y=34;
  if(api.radio?.showingGaw?.()&&api.phoneLandscape?.()){
   const button=root.document.getElementById('fullscreen')?.getBoundingClientRect();
   const screen=ctx.canvas.getBoundingClientRect();
   if(button?.bottom&&screen.height)y=Math.max(y,Math.ceil((button.bottom+6-screen.top)*H/screen.height));
  }
  return y;
 }
 function defenseHUD(s){
  const duration=s.dialogue?.duration||root.StageNineDialogue?.duration||198.625;
  const left=W/2-149,remaining=Math.max(0,duration-(api.radio?s.dialogue?.position||0:s.t));
  const color=remaining<=10?'#ffcc60':'#76eeff';
  const y=topPanelY();
  panel(left,y,298,46,color);
  label(s.t<4?'第9話  翔べ！ガンダム':'ガンキャノン防衛戦',left+13,y+20,'#f6fcff',17);
  label(Math.ceil(remaining)+' 秒',left+284,y+20,color,21,'right');
  progress(left+13,y+35,272,remaining/duration,color);
  if(!api.radio)communication(s.t,0,2.8,'ブライト','アムロ、まだ出撃できないのか？');
  if(!api.radio)communication(s.t,2.8,5.45,'アムロ','今は……少し待ってください。');
  if(!api.radio)communication(s.t,5.45,8.5,'カイ','ハヤト、俺たちで食い止めるぞ！');
  communication(s.t,8.5,12.1,'二連砲','射撃ボタンか左クリックで２発同時に発射');
  communication(s.t,24,26.8,'ハヤト','ドップが回り込むぞ！ ホワイトベースを守れ！');
  if(!api.radio)communication(s.t,64.8,68.6,'ブライト','もう持たんぞ。ガンダムを出すんだ！');
 }
 function jumpMeter(s){
  const fuel=Math.max(0,s.fuel),low=fuel<=3;
  const color=low?'#ffb061':s.flying?'#93fbff':'#a8fd9a';
  const x=W-230,y=Math.min(461,s.bottom-93);
  ctx.save();
  const p=api.player();const nearMeter=u=>Math.abs(u.y+(s.camera||0)-y-20)<58&&u.x>x-27;
  if(nearMeter(p)||api.enemies().some(nearMeter))ctx.globalAlpha*=.42;
  panel(x,y,204,42,color);
  if(s.jumpPulse>0){
   ctx.save();
   const glow=.5+.5*Math.cos(s.jumpPulse*Math.PI*3);
   ctx.strokeStyle='#fff77b';ctx.lineWidth=2+glow*2;ctx.globalAlpha*=.35+.65*glow;
   ctx.strokeRect(x-2,y-2,208,46);
   ctx.fillStyle='rgba(255,213,37,.16)';ctx.fillRect(x,y,204,42);
   ctx.restore();
  }
  label(s.flying?'B  噴射中':s.falling?'B  降下中':fuel<12&&s.grounded>=.5?'B  燃料回復':'B  ジャンプ',x+11,y+17,color,16);
  label(fuel.toFixed(1)+' 秒',x+191,y+17,'#fff',16,'right');
  progress(x+11,y+30,180,fuel/12,color);
  if(low&&s.flying){
   ctx.globalAlpha*=.65+.35*Math.sin(s.age*11);ctx.fillStyle='#ff984d';ctx.fillRect(x-6,y+8,4,27);
  }
  ctx.restore();
 }
 function flightHUD(s){
  const ready=!s.jumpDialogue||s.jumpDialogue.done;
  if(ready)jumpMeter(s);
  const boss=s.deepGarma||api.enemies().find(e=>e.stage9Kind==='garma'&&e.hp>0);
  if(boss){
   ctx.save();
   if(Math.abs(boss.x-W/2)<196&&Math.abs(boss.y+(s.camera||0)-57)<49)ctx.globalAlpha*=.35;
   panel(W/2-155,34,310,46,'#ffa688');
   label('ガルマ専用ドップ',W/2-141,54,'#ffe9d6',17);
   label(s.deepGarma?(s.deepGarma.mode==='arrive'?'接近中':'旋回中'):'HP  '+Math.ceil(boss.hp),W/2+139,54,s.deepGarma?'#ffdd88':'#fff4ec',17,'right');
   progress(W/2-141,69,280,boss.hp/(boss.max||40),'#ff9d76');
   ctx.restore();
  }
  if(!boss){
   const x=W/2-112,y=topPanelY();
   panel(x,y,224,46,'#80eeff');
   label('ドップ撃墜',x+14,y+19,'#d5efff',17);
   label(s.kills+' / 7',x+210,y+19,'#fff7ba',20,'right');
   for(let i=0;i<7;i++){ctx.fillStyle=i<s.kills?'#7deeda':'#385875';ctx.fillRect(x+14+28*i,y+34,24,5);}
  }
  if(boss)communication(s.t-s.commandStart,0,3.1,'ガルマ','私が相手だ！');
  if(!ready)return;
  if(!s.flying&&!s.falling&&(!boss||s.t-s.commandStart>=3.1)){
   communication(s.t,0,Infinity,'対空戦','Bでジャンプ　空中でA・左クリックで射撃');
  }else if(!boss&&s.t<6.5)communication(s.t,0,6.5,'射撃','A・左クリックを押すたびに発射');
 }
 function drawOverlay(s){
  if(s.phase==='ending'){escapeView(s);return;}
  if(s.phase==='escape'){
   const t=s.retreat.age;
   communication(t,.65,2.28,'ガルマ','エンジンが……。各機、離脱しろ！',53);
   communication(t,2.28,4.55,'追撃','誘導ミサイルをかわせ！',53);
   return;
  }
  ctx.save();
  if(s.phase==='defense')defenseHUD(s);
  if(s.phase==='counter')flightHUD(s);
  ctx.restore();
 }
 return {suitHeight:SUIT,carrierPose,jumpMeter,panel,label,progress,communication,drawBackdrop,drawEnemy,drawPlayer,drawArtillery:artillery,drawOverlay,
  muzzleOffsets:tank=>root.GroundSupportArt.muzzles(tank?'tankFire':'kaiFire',SUIT)};
};
})(window);
