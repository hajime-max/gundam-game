(function(root){
'use strict';
root.StageTenArt={
 city:'assets/stage10-city.png',highway:'assets/stage10-highway.png',
 bridge:'assets/stage10-bridge.png',port:'assets/stage10-port.png',sky:'assets/stage10-sky.png'
};
// World coordinates in the near plane. A single, non-looping route:
// stadium, broken expressway, river crossings and the industrial waterfront.
const route=[
 // centre, width, height, frame, flipped
 [600,644,278,-1], [1335,218,200,0], [1630,175,133,5],
 [2180,222,274,3], [2670,184,185,9], [3020,198,128,2,1],
 [3530,205,227,8], [4110,167,143,0,1], [4810,214,186,4],
 [5370,186,241,3,1], [5790,254,168,7], [6280,220,180,1],
 [6750,166,212,9,1], [7210,241,199,6], [7740,228,146,2],
 [8150,239,178,1,1], [8510,198,216,6,1]
];
const join=154,travel=7600,base=650;
const clamp=v=>Math.max(0,Math.min(1,v));
root.createTenCity=function(api){
 const {W,H,ctx,images,raidTime}=api,drawDome=root.createTenDome(api);
 let strips,atlas={};
 function layout(){
  let x=0;
  return ['city','highway','bridge','port'].map((key,i)=>{
   const im=images['stage10_'+key].im;
   const width=i?Math.round(im.width*H/im.height):W;
   const panel={im,x,width};
   // Blend the overlap only. Keep the rest of each plate at source resolution.
   if(i){
    const edge=document.createElement('canvas');edge.width=join;edge.height=H;
    const g=edge.getContext('2d');
    g.drawImage(im,0,0,width,H);
    const grad=g.createLinearGradient(0,0,join,0);
    grad.addColorStop(0,'#0000');grad.addColorStop(1,'#000');
    g.globalCompositeOperation='destination-in';g.fillStyle=grad;g.fillRect(0,0,join,H);
    panel.edge=edge;
   }
   x+=width-join;
   return panel;
  });
 }
 function panorama(u){
  strips??=layout();
  const last=strips[strips.length-1],offset=Math.round((last.x+last.width-W)*clamp(u));
  for(const strip of strips){
   const {im,width,edge}=strip,x=strip.x-offset;
   if(x>=W||x+width<=0)continue;
   if(edge&&x+join>0)ctx.drawImage(edge,x,0);
   const left=Math.max(edge?join:0,-x),right=Math.min(width,W-x);
   if(right>left)ctx.drawImage(im,im.width*left/width,0,im.width*(right-left)/width,im.height,x+left,0,right-left,H);
  }
 }
 function initial(){
  return route.map(([worldX,w,h,art,flip])=>({
   worldX,w,h,art,flip:!!flip,dome:art===-1,hp:art===-1?null:8,flash:0
  }));
 }
 function update(s,dt){
  s.scroll=travel*clamp(s.t/raidTime);
  for(const b of s.buildings)b.flash=Math.max(0,b.flash-dt);
 }
 function top(b,distance){
  if(!b.dome)return base-b.h+Math.min(22,b.h*.11);
  // The opening and the cylindrical walls sit under an elliptical roof.
  return 480-104*Math.sqrt(Math.max(0,1-(distance/(b.w*.5))**2));
 }
 function contact(s,x,half=0,ahead=0){
  if(s.phase!=='raid')return null;
  const scroll=Math.min(travel,s.scroll+ahead*travel/raidTime);
  for(const b of s.buildings){
   if(b.hp===0)continue;
   const cx=b.worldX-scroll,d=Math.max(0,Math.abs(cx-x)-half),radius=b.w*(b.dome?.49:.43);
   if(d<radius)return {b,cx,roof:top(b,d),radius};
  }
  return null;
 }
 function roofY(s,x,ahead){return contact(s,x,0,ahead)?.roof??base;}
 function obstructed(s,from,to){
  if(s.phase!=='raid')return false;
  const steps=Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/12);
  for(let i=1;i<steps;i++){
   const x=from.x+(to.x-from.x)*i/steps,y=from.y+(to.y-from.y)*i/steps;
   if(y>=roofY(s,x))return true;
  }
  return false;
 }
 function constrain(s,p,halfW,halfH){
  const c=contact(s,p.x,halfW);
  if(!c||p.y+halfH<=c.roof)return;
  // The left screen edge must never pin the suit against a scrolling wall.
  const edge=c.cx+(p.x<c.cx?-1:1)*(c.radius+halfW+.25);
  const side=edge>=40&&edge<=W-45&&Math.abs(p.x-edge)<p.y+halfH-c.roof;
  if(side){
   p.x=edge;
  }else p.y=c.roof-halfH;
  if(p===api.player())api.stopTarget(p,side?'x':'y');
 }
 function block(s,shot,friendly){
  const c=contact(s,shot.x,shot.r||Math.min(15,(shot.w||0)*.5));
  if(!c||shot.y+(shot.r||shot.h*.5||0)<c.roof)return false;
  const b=c.b;
  if(friendly&&!b.dome){
   b.hp=Math.max(0,b.hp-shot.damage);b.flash=.1;
   if(b.hp===0){
    api.explode(c.cx,base-b.h*.45,'#cfaa8d',32);
    api.score(150);
   }
  }
  return true;
 }
 // Match the cool night lighting on the ten existing building sprites.
 function ruin(art){
  if(atlas[art])return atlas[art];
  const a=images['ruinedCover'+art],c=document.createElement('canvas');
  c.width=a.sw;c.height=a.sh;
  const g=c.getContext('2d');g.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,0,0,a.sw,a.sh);
  g.globalCompositeOperation='source-atop';
  const tint=g.createLinearGradient(0,0,0,a.sh);
  tint.addColorStop(0,'#254ba852');tint.addColorStop(.4,'#1229737c');tint.addColorStop(1,'#050f33c7');
  g.fillStyle=tint;g.fillRect(0,0,c.width,c.height);
  return atlas[art]=c;
 }
 function drawBlock(b,x,t){
  ctx.save();ctx.translate(Math.round(x),base);
  if(b.flip)ctx.scale(-1,1);
  const im=ruin(b.art),w=b.w,h=b.h;
  ctx.fillStyle='#000418b5';ctx.beginPath();ctx.ellipse(0,-6,w*.56,11,0,0,2*Math.PI);ctx.fill();
  if(b.hp===0){
   ctx.drawImage(im,0,im.height*.8,im.width,im.height*.2,-w/2,-24,w,24);
  }else{
   ctx.drawImage(im,-w/2,-h,w,h);
   if(b.flash>0){ctx.globalAlpha=b.flash*5;ctx.globalCompositeOperation='lighter';ctx.drawImage(im,-w/2,-h,w,h);}
   if(b.hp<5){
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    ctx.fillStyle='#ff9955';ctx.fillRect(-w*.16,-.4*h,5,4+Math.cos(23*t)*2);
    ctx.fillStyle='#ffdc85';ctx.fillRect(-w*.16,-.4*h+4,5,2);
   }
  }
  ctx.restore();
 }
 function draw(s){
  ctx.save();
  if(s.scroll===0)ctx.drawImage(images.stage10_city.im,0,0,W,H);
  else panorama(s.scroll/travel);
  ctx.imageSmoothingEnabled=false;
  // Low retaining wall in front of the distant skyline, behind the cover.
  if(s.scroll>0){
   ctx.save();ctx.globalAlpha=clamp(s.scroll/450);
   ctx.fillStyle='#071025';ctx.fillRect(0,638,W,37);
   for(let x=-s.scroll%128;x<W;x+=128){
    ctx.fillStyle='#263760';ctx.fillRect(x,638,126,5);
    ctx.fillStyle='#131f3d';ctx.fillRect(x,644,124,12);
    ctx.fillStyle='#c38c50';ctx.fillRect(x+48,640,11,2);
   }
   ctx.restore();
  }
  for(const b of s.buildings){
   const x=b.worldX-s.scroll;
   if(x< -b.w*.64||x>W+b.w*.64)continue;
   if(b.dome){ctx.save();ctx.translate(x-600,0);drawDome(s.age);ctx.restore();}
   else drawBlock(b,x,s.age);
  }
  ctx.restore();
 }
 function ambush(t){
  ctx.drawImage(images.stage10_city.im,0,0,W,H);
  ctx.save();ctx.translate(285,0);drawDome(8+t,Math.max(0,t-.6));ctx.restore();
 }
 return {initial,update,draw,ambush,roofY,constrain,block,obstructed};
};
})(window);

