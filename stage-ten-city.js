(function(root){
'use strict';
root.StageTenArt={
 city:'assets/stage10-city.png',highway:'assets/stage10-highway.png',
 bridge:'assets/stage10-bridge.png',port:'assets/stage10-port.png',sky:'assets/stage10-sky.png'
};
// Coordinates stay in the same 1200 x 675 units as the engine's shots and
// drag targets. The second street screen extends upwards into negative Y.
const STREET=-515,SKY=1000+396-STREET;
function seed(){return Math.floor(Math.random()*4294967296);}
const length=656;
function district(state,n,origin,chase=false){
 // Pack footprints in continuous two-dimensional space. Check the previous
 // district too, so diagonal clusters and crossings extend across seams.
 let v=(state.seed^Math.imul(n+1,0x9e3779b1))>>>0;
 const rnd=()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};
 const pick=(min,max)=>min+Math.floor(rnd()*(max-min+1));
 const count=chase?pick(5,7):pick(8,10);
 const out=[],field=chase?'worldX':'x';
 const neighbors=state.buildings.filter(b=>b[field]>origin-255);
 const first=n===0&&!chase;
 const gate=first?0:pick(1,count+1);
 for(let i=0;i<count;i++){
  const passage=i===gate;
  for(let tries=0;tries<95;tries++){
   const w=passage?pick(153,193):pick(90,tries<45?184:124);
   const h=passage?pick(166,190):pick(82,tries<45?188:123);
   const x=origin+(first&&passage?pick(369,481):pick(0,length-1));
   const base=first&&passage?pick(614,650):pick(STREET+64+h,650);
   const top=base-h;
   // The first crossing is accessible from the initial position. Do not
   // spawn on the pilot, in the red suit's entry lane or on the test route.
   if(!passage&&first&&x<655&&base>350&&top<611)continue;
   // In the left-facing chase the turn ends on this open avenue.
   // Keep the landing lane clear between successive Dopp salvos.
   if(chase&&top<420&&base>373)continue;
   if(chase&&n<2&&Math.abs(x-840)<158)continue;
   if(first&&x<310&&base>108&&top<370&&tries<65)continue;
   if(neighbors.some(b=>{
    const dx=Math.abs(x-b[field]);
    if(dx<(w+b.w)*.5+49&&base>b.base-b.h-59&&top<b.base+59)return true;
    // Avoid neighboring facades on a single baseline, even across streets.
    return dx<520&&Math.abs(base-b.base)<56||dx<51&&Math.abs(base-b.base)<480;
   }))continue;
   // Derive durability without consuming another draw from the layout RNG.
   const maxHp=[16,22,30,40][(v>>>11)&3];
   const b={id:n*32+i,[field]:x,art:passage?[0,3,9][pick(0,2)]:pick(0,9),
    flip:rnd()<.5,w,h,base,hp:maxHp,maxHp,flash:0,passage};
   if(!chase)b.ambush=!passage&&x>85&&rnd()<.34;
   out.push(b);neighbors.push(b);
   break;
  }
 }
 return out.sort((a,b)=>a.base-b.base);
}
function resolve(p,b,cx,W,api){
 const side=b.w*.39+20,dx=p.x-cx;
 if(!b.hp||Math.abs(dx)>=side)return null;
 const roof=b.base-.9*b.h-20,foot=b.base+(b.passage?-71:19);
 if(p.y<=roof||p.y>=foot)return null;
 const edge=cx+(dx<0?-side:side);
 // At either screen edge, slide along the shorter face instead of pinning
 // the player. A street can be approached from above as well as below.
 const y=foot<=635&&foot-p.y<p.y-roof?foot:roof;
 const axis=edge<40||edge>W-45||Math.abs(p.y-y)<side-Math.abs(dx)?'y':'x';
 p[axis]=axis==='x'?edge:y;
 api.stopTarget?.(p,axis);
 return axis;
}
function inside(b,cx,p){
 return !!(b.passage&&b.hp>0&&p&&Math.abs(p.x-cx)<b.w*.5+18&&p.y>=b.base-74&&p.y<b.base-2);
}
// Intersect a moving projectile or a line of sight with a street block.
// The near plane moves during the frame, so use coordinates relative to it.
function intercept(b,cx,scrollStep,x,y,dx,dy,r=0,facadeOnly=false){
 const half=b.w*(b.passage?.5:.41)+r;
 x-=cx+scrollStep;dx+=scrollStep;
 const top=b.base-(facadeOnly?100:b.h*.92)-r,bottom=b.base-(b.passage?0:5)+r;
 if(Math.abs(x)>half+Math.abs(dx)||y<top-Math.abs(dy)||y>bottom+Math.abs(dy))return false;
 let enter=0,leave=1;
 if(dx){
  const a=(-half-x)/dx,z=(half-x)/dx;
  enter=Math.max(enter,Math.min(a,z));leave=Math.min(leave,Math.max(a,z));
 }
 if(dy){
  const a=(top-y)/dy,z=(bottom-y)/dy;
  enter=Math.max(enter,Math.min(a,z));leave=Math.min(leave,Math.max(a,z));
 }
 return enter<=leave;
}
root.TenStreets={top:STREET,sky:SKY,ceiling:170-SKY,seed,length,district,resolve,inside,intercept};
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
 // Trial night palette. Bake each plate once; don't run pixel filters on the
 // ships, tracers, moon, HUD or the public game's original backgrounds.
 const plates={};
 function plate(key){
  const im=images['stage10_'+key].im;
  if(!api.blackout)return im;
  if(plates[key])return plates[key];
  const c=document.createElement('canvas'),w=c.width=Math.round(im.width*H/im.height),h=c.height=H;
  const g=c.getContext('2d');
  g.drawImage(im,0,0,w,h);
  const frame=g.getImageData(0,0,w,h),p=frame.data;
  const horizon={city:.44,highway:.17,bridge:.20,port:.36}[key];
  for(let y=Math.floor(h*horizon);y<h;y++){
   const k=clamp((y/h-horizon)*11),row=y*w;
   for(let x=0;x<w;x++){
    const i=4*(row+x),r=p[i],v=p[i+1],b=p[i+2];
    // Preserve the fire in the wrecked tanks at the far end of the harbor.
    const burn=key==='port'&&x>w*.722&&y<h*(x<w*.86?.642:.71)&&r>120&&r>b*1.36&&r>v*1.05
     &&p[i-8]+p[i+8]+p[i-8*w]+p[i+8*w]>498;
    if(burn)continue;
    const warm=clamp((r-b*.92)/42)*clamp((r-42)/36);
    const lit=Math.max(warm,clamp((v-92)/36),clamp((r-104)/44));
    const level=(1-lit)*Math.min(91,b*.54+v*.17)+lit*Math.min(44,20+.16*b);
    const a=Math.max(warm,k);
    p[i]=r*(1-a)+level*.235*a;
    p[i+1]=v*(1-a)+level*.49*a;
    p[i+2]=b*(1-a)+level*a;
   }
  }
  g.putImageData(frame,0,0);
  // Jagged tops of abandoned blocks, with empty window openings, broken
  // slab edges and reinforcing rods silhouetted against the skyline.
  function ruin(x,y,wide,seed){
   g.save();g.translate(x,y);
   const r=i=>Math.abs(Math.sin((seed*12+i)*13.827)*43758)%1;
   g.rotate((r(8)-.5)*.16);
   const steps=Math.ceil(wide/14),pitch=wide/steps,top=[];
   for(let a=0;a<steps;a++)top.push(Math.floor(r(a)*2.8)*11+Math.round(Math.abs(a-steps*.4)*3));
   for(let a=0;a<steps;a++){
    const l=Math.floor(a*pitch),z=top[a],wid=Math.ceil(pitch)+1;
    g.fillStyle='#070f23';g.fillRect(l,z,wid,h-y+60);
    g.fillStyle=a===0?'#1b2c46':'#101e38';g.fillRect(l,z,3,h-y+56);
    g.fillStyle='#3d5570';g.fillRect(l,z,wid,2);
    if(r(3+a)>.46){
     const t=8+r(71+a)*20;
     g.fillStyle='#0b1932';g.fillRect(l+2,z-t,3,t);g.fillRect(l+9,z-t*.7,1,t*.7);
     g.fillStyle='#344c68';g.fillRect(l+4,z-t,1,t);
    }
    for(let j=z+11;j<h-y+26;j+=11){
     g.fillStyle='#14223e';g.fillRect(l,j,wid,3);
     if(r(a+j)>.65){g.fillStyle='#091125';g.fillRect(l-1,j-4,wid*.56,11);}
    }
   }
   g.restore();
  }
  const ruins={city:[[.09,.60,69],[.17,.65,117],[.74,.63,118],[.84,.58,58]],
   highway:[[.05,.57,87],[.21,.66,117],[.36,.55,86],[.47,.61,101],[.73,.59,58],[.9,.59,118]],
   bridge:[[.018,.5,128],[.11,.66,74],[.79,.65,94],[.9,.51,133]],
   port:[[.023,.65,84],[.3,.61,81],[.51,.69,63]]};
  for(const [i,[x,y,width]] of ruins[key].entries())ruin(w*x,h*y,width,5+i);
  return plates[key]=c;
 }
 function layout(){
  let x=0;
  return ['city','highway','bridge','port'].map((key,i)=>{
   const im=plate(key);
   const width=i?Math.round(im.width*H/im.height):(api.firstPanelWidth||W);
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
 // A bombed-through ground floor: rear columns stand on the far side of
 // the roadway. Leave a clear band under the broken reinforced slab.
 function underpass(im,w,h,flash){
  const l=-Math.round(w/2),r=l+w;
  function rect(x,y,width,height,c){ctx.fillStyle=c;ctx.fillRect(x,y,width,height);}
  const shade=ctx.createLinearGradient(0,-104,0,1);
  shade.addColorStop(0,'#030817');shade.addColorStop(.45,'#050a19df');shade.addColorStop(1,'#11192d55');
  rect(l,-104,w,105,shade);
  for(let x=l+8;x<r-1;x+=30){
   rect(x,-97,8,23,'#0a101f');rect(x,-96,3,22,'#34415b');
   rect(x,-84,20,4,'#1b293e');
  }
  for(let x=l+22;x<r-26;x+=28)rect(x,-47,14,2,'#b6a67780');
  ctx.drawImage(im,0,0,im.width,im.height*.57,l,-h,w,h-97);
  rect(l,-102,w,5,'#141b2e');
  for(const [x,side] of [[l,1],[r,-1]]){
   ctx.save();ctx.translate(x,0);ctx.scale(side,1);
   // Broken concrete buttresses are behind the playable opening.
   rect(6,-99,16,93,'#0a1224');rect(7,-96,6,86,'#25334d');
   rect(1,-21,26,15,'#172339');rect(1,-21,25,2,'#435165');
   rect(-3,-10,33,8,'#273248');rect(-2,-9,12,3,'#4c5264');
   rect(0,-102,15,26,'#253047');rect(0,-102,4,27,'#546278');
   rect(-3,-82,22,6,'#1c2539');rect(12,-100,5,16,'#0c1528');
   rect(24,-96,2,9,'#070e1f');rect(28,-96,2,14,'#0a0f1c');
   ctx.restore();
  }
  if(flash>0)rect(l,-h,w,h-96,'#ffcf8f55');
 }
 // Render the street-facing wall separately. Its three glassless openings
 // are real holes in the foreground, so they reveal the moving suit behind it.
 const facades=new WeakMap();
 function facade(b){
  let tile=facades.get(b);
  if(tile)return tile;
  const w=b.w,im=ruin(b.art);
  tile=document.createElement('canvas');tile.width=w;tile.height=100;
  const c=tile.getContext('2d');
  c.imageSmoothingEnabled=false;
  function rect(x,y,a,h,color){c.fillStyle=color;c.fillRect(x,y,a,h);}
  const stone=c.createLinearGradient(0,0,0,100);
  stone.addColorStop(0,'#41465e');stone.addColorStop(.24,'#2d364e');stone.addColorStop(1,'#19253c');
  rect(0,0,w,100,stone);
  c.globalAlpha=.53;c.drawImage(im,im.width*.17,im.height*.39,im.width*.66,im.height*.46,0,0,w,100);c.globalAlpha=1;
  let v=851+b.art*37+w;
  const rnd=()=>((v=Math.imul(v,1664525)+1013904223)>>>0)/4294967296;
  for(let y=5;y<100;y+=8){
   rect(0,y,w,1,'#11182c9b');
   for(let x=(y%16)-11;x<w;x+=17){
    rect(x,y+1,1,7,'#11182c99');
    if(rnd()<.65)rect(x+2,y+1,14,6,rnd()<.58?'#74647248':'#1b263d80');
   }
  }
  for(let i=0;i<150;i++)rect(Math.floor(rnd()*w),Math.floor(rnd()*99),1+Math.floor(rnd()*4),1+rnd()*2,rnd()<.6?'#1218279e':'#8c93aa70');
  rect(0,1,w,3,'#545c76');rect(0,4,w,3,'#111b32');
  rect(0,95,w,5,'#080f21');rect(2,93,w-4,2,'#34415d');
  const pitch=(w-8)/3;
  for(let i=0;i<3;i++){
   const x=Math.round(4+i*pitch)+10,width=Math.round(pitch)-20;
   const top=20+(i===1?0:Math.floor(4*rnd())),bottom=75-Math.floor(3*rnd());
   rect(x-3,top-5,width+6,bottom-top+8,'#0b1223');
   rect(x-5,top-7,width+10,3,'#67758f');rect(x-5,top-4,width+10,2,'#273044');
   rect(x-3,top,width+6,bottom-top,'#202e48');
   rect(x-3,top,2,bottom-top,'#485372');
   rect(x+width,top,3,bottom-top,'#0e182a');
   c.clearRect(x,top,width,bottom-top);
   // Exposed rebar and broken corners stop short of the pilot's eye line.
   rect(x,top,width,4,'#070f20bd');
   rect(x,top,4,8,'#11192a');rect(x+width-8,top,8,5,'#11192a');
   if(i!==1){
    rect(x+width-9,top,2,13,'#171f34');rect(x+width-6,top,1,17,'#192135');
    rect(x,bottom-9,4,9,'#31384f');rect(x+4,bottom-5,6,5,'#404660');
   }
   rect(x-5,bottom,width+10,2,'#69738e');
   rect(x-5,bottom+2,width+10,3,'#2f3a52');rect(x-4,bottom+5,width+8,2,'#0a1326');
  }
  for(const x of [1,w-5])rect(x,6,4,90,'#131e34');
  // Keep chips and fissures fixed to the masonry as the street scrolls.
  for(let i=0;i<4;i++){
   let x=Math.round(4+i*pitch),y=Math.floor(43*rnd());
   for(let j=0;j<13;j++){
    x=Math.max(1,Math.min(w-3,x+Math.floor(rnd()*7)-3));
    rect(x,y,3,5,'#101426b0');rect(x+3,y,1,4,'#a0a9bf88');
    y+=4;
   }
  }
  for(let i=0;i<96;i++){
   const x=Math.floor(rnd()*w),y=rnd()>.4?Math.floor(rnd()*13):83+Math.floor(rnd()*15);
   rect(x,y,2+Math.floor(5*rnd()),2+Math.floor(4*rnd()),rnd()<.5?'#0c1128a0':'#878ba981');
  }
  facades.set(b,tile);return tile;
 }
 function drawWall(b,x){
  if(!b.passage||!b.hp)return;
  ctx.save();ctx.translate(Math.round(x),b.base);
  if(b.flip)ctx.scale(-1,1);
  const left=-Math.round(b.w/2);
  ctx.drawImage(facade(b),left,-100);
  for(const [at,dir] of [[left,1],[left+b.w,-1]]){
   ctx.save();ctx.translate(at,-46);ctx.scale(dir,1);
   for(const j of [-22,-12]){
    ctx.beginPath();ctx.moveTo(j,-8);ctx.lineTo(j+8,0);ctx.lineTo(j,8);
    ctx.lineWidth=7;ctx.strokeStyle='#10182a';ctx.stroke();
    ctx.lineWidth=4;ctx.strokeStyle='#f6c462';ctx.stroke();
   }
   ctx.restore();
  }
  ctx.restore();
 }
 // Debris is a single decorative sprite. Its silhouette, material and chips
 // depend only on the original lot, never on the moving screen coordinates.
 const rubbleCache=new WeakMap();
 function rubble(b,im){
  let tile=rubbleCache.get(b);
  if(tile)return tile;
  const id=b.id??(b.art*13+b.w+b.h),kind=id%12;
  let v=(Math.imul(id+1,0x9e3779b1)^b.w<<16^b.h<<8^b.art)>>>0;
  const rand=()=>((v=Math.imul(v,1664525)+1013904223)>>>0)/4294967296;
  tile=document.createElement('canvas');
  tile.width=Math.round(b.w*1.16);
  const sx=tile.width/156,sy=Math.min(sx,b.h/105);
  tile.height=Math.ceil(80*sy);
  const g=tile.getContext('2d');
  g.scale(sx,sy);g.imageSmoothingEnabled=false;
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h);}
  function shape(color,...pts){
   g.fillStyle=color;g.beginPath();
   for(let i=0;i<pts.length;i+=2)g.lineTo(Math.round(pts[i]),Math.round(pts[i+1]));
   g.closePath();g.fill();
  }
  function local(x,y,a,paint){g.save();g.translate(x,y);g.rotate(a);paint();g.restore();}
  function rods(x,y,a){
   local(x,y,a,()=>{
    for(let i=0;i<3;i++){
     const h=8+Math.floor(rand()*13),u=i*5;
     rect(u,-h,2,h+4,'#0b1021');rect(u,-h,1,h,'#9f7065');
     rect(u,-h,i===1?6:3,1,'#9592a0');
    }
    rect(0,-5,11,1,'#533b41');
   });
  }
  function slab(x,y,a,w,steel=false){
   local(x,y,a,()=>{
    const h=steel?6:10,p=w/2;
    shape('#090f20',-p-1,0,-p+5,-5,p,-5,p+1,h-2,p-7,h+3,-p-1,h+3);
    shape(steel?'#724b4b':'#394261',-p,0,p-6,0,p-9,h,-p,h);
    shape(steel?'#b5785d':'#838aa0',-p,0,-p+6,-4,p-1,-4,p-6,0);
    if(steel){
     rect(-p,1,w-6,3,'#352539');rect(-p,h-1,w-6,1,'#c58663');
     for(let i=5;i<w-8;i+=11)rect(i-p,2,2,2,'#a67e73');
    }else{
     for(let i=0;i<16;i++)rect(rand()*(w-10)-p,rand()*8,2,1,'#121b338c');
     shape('#111932',-5,-1,0,4,-2,h+1,3,4);
    }
   });
  }
  function wall(x,y,a,w,h,brick=false){
   local(x,y,a,()=>{
    shape('#11172c',0,0,0,-h,10,-h,10,6-h,19,6-h,19,13-h,w-6,13-h,w-6,21-h,w,21-h,w,0);
    g.clip();
    g.drawImage(im,im.width*.19,im.height*.28,im.width*.45,im.height*.63,0,-h,w,h);
    if(brick){
     for(let j=0;j<h/6;j++)for(let i=-1;i<w/12;i++){
      const u=12*i+6*(j%2),v=6*j-h;
      rect(u,v,11,5,rand()<.5?'#754846':'#654046');rect(u,v,11,1,'#a87265');
     }
    }
    rect(0,-h,3,h,'#788097');rect(3,-h,2,h,'#11192d');
    shape('#0e142b',6,-h,10,20-h,8,22-h,18,32-h,11,23-h,13,19-h);
   });
  }
  // Dark foundation and the original building's broken stonework.
  shape('#080e20',3,71,27,56,73,49,124,54,153,71,103,77,36,76);
  g.drawImage(im,0,im.height*.74,im.width,im.height*.26,3,47,150,27);
  // Rear fragments give each type a distinct skyline even at phone scale.
  switch(kind){
   case 0: rods(45,24,-.25);wall(42,62,.08,48,40);slab(93,49,.35,62);break;
   case 1: slab(73,42,-.26,95);slab(71,30,-.26,81);rods(94,22,.42);break;
   case 2: wall(87,65,.22,43,55,true);slab(49,49,-.45,64,true);break;
   case 3: rods(65,32,-.48);slab(76,36,.7,67);slab(48,47,-.7,46);break;
   case 4: rods(33,24,-.07);wall(35,67,-.12,20,43);wall(104,70,.19,22,52);slab(68,40,.28,65,true);break;
   case 5: slab(66,53,-.1,94);slab(114,53,.41,36);break;
   case 6: slab(80,41,-.51,103,true);slab(73,44,.53,89,true);break;
   case 7: wall(34,63,.32,61,52);slab(74,26,.35,72);break;
   case 8: wall(33,69,-.18,36,39,true);wall(89,69,.08,41,34,true);rods(90,39,.46);break;
   case 9: slab(86,40,-.81,79,true);rods(47,46,-.54);break;
   case 10: wall(75,63,-.38,52,41);slab(90,33,-.38,72);break;
   case 11: rods(68,22,.05);wall(63,68,.04,34,49,true);slab(106,40,.37,66);break;
  }
  // Faceted, chipped blocks laid from the crest toward the street.
  const peak=[70,91,52,72,58,63,83,54,100,76,93,79][kind];
  const height=[24,13,25,36,19,12,18,23,22,28,15,18][kind];
  function rock(x,y,w){
   const h=w*(.38+.44*rand()),l=x-w*.54,r=x+w*.53,t=y-h,k=x+w*(rand()*.4-.28);
   const warm=(kind===2||kind===8||kind===11)&&rand()<.61;
   shape('#0b1022',l-1,y,l+1,t+h*.41,k,t-1,r,t+h*.3,r+2,y,x,y+3);
   shape(warm?'#674549':'#39435e',l,y-1,l+2,t+h*.45,k,t,x+2,t+h*.37,x,y+1);
   shape(warm?'#442e3b':'#202a44',x+2,t+h*.37,r-1,t+h*.3,r,y-2,x,y+1);
   shape(warm?'#9f7063':rand()<.5?'#69758f':'#495975',l+2,t+h*.44,k,t,r-1,t+h*.28,x+1,t+h*.48);
   if(w>10)for(let i=0;i<5;i++)rect(k+(rand()-.4)*w*.56,t+h*rand(),1+Math.floor(rand()*2),1,i%2?'#a4acc46b':'#0714269c');
  }
  for(let row=0;row<3;row++){
   for(let x=17;x<140;x+=8+rand()*8){
    const y=63+row*4-height*Math.max(0,1-Math.abs(x-peak)/68)*(1-row*.38);
    rock(x,y+rand()*5,11+rand()*13-row*3);
   }
   if(row===1)slab(peak+4,55,(rand()-.5)*.7,37+rand()*32,kind%3===0);
  }
  if(kind===5||kind===9){
   // A pair of snapped culvert pipes with dark openings in the near bank.
   for(const [x,r] of [[47,12],[70,9]]){
    local(x,60,-.36,()=>{
     rect(0,-r,31,2*r,'#212d4a');rect(0,-r,31,4,'#707e93');rect(0,r-5,30,4,'#0a1427');
     for(const [n,c] of [[r+1,'#0b1024'],[r,'#687691'],[r-3,'#0a1021']]){
      g.beginPath();g.ellipse(0,0,n*.78,n,0,0,Math.PI*2);g.fillStyle=c;g.fill();
     }
    });
   }
  }
  for(let i=0;i<48;i++)rock(5+rand()*146,67+rand()*10,2+rand()*6);
  rubbleCache.set(b,tile);return tile;
 }
 function drawBlock(b,x,t){
  ctx.save();ctx.translate(Math.round(x),b.base??base);
  if(b.flip)ctx.scale(-1,1);
  const im=ruin(b.art),w=b.w,h=b.h;
  ctx.fillStyle='#000418b5';ctx.beginPath();ctx.ellipse(0,-6,w*.56,11,0,0,2*Math.PI);ctx.fill();
  if(b.hp===0){
   const pile=rubble(b,im);
   ctx.drawImage(pile,-Math.round(pile.width/2),5-pile.height);
  }else if(b.passage){
   underpass(im,w,h,b.flash);
  }else{
   ctx.drawImage(im,-w/2,-h,w,h);
   if(b.flash>0){ctx.globalAlpha=b.flash*5;ctx.globalCompositeOperation='lighter';ctx.drawImage(im,-w/2,-h,w,h);}
   if(b.hp<=(b.maxHp||8)*.5){
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    ctx.fillStyle='#ff9955';ctx.fillRect(-w*.16,-.4*h,5,4+Math.cos(23*t)*2);
    ctx.fillStyle='#ffdc85';ctx.fillRect(-w*.16,-.4*h+4,5,2);
   }
  }
  ctx.restore();
  if(b.passage)drawWall(b,x);
 }
 function draw(s){
  ctx.save();
  if(s.scroll===0)ctx.drawImage(plate('city'),0,0,W,H);
  else panorama(s.scroll/travel);
  ctx.imageSmoothingEnabled=false;
  // Low retaining wall in front of the distant skyline, behind the cover.
  if(s.scroll>0){
   ctx.save();ctx.globalAlpha=clamp(s.scroll/450);
   ctx.fillStyle='#071025';ctx.fillRect(0,638,W,37);
   for(let x=-s.scroll%128;x<W;x+=128){
    ctx.fillStyle='#263760';ctx.fillRect(x,638,126,5);
    ctx.fillStyle='#131f3d';ctx.fillRect(x,644,124,12);
    ctx.fillStyle=api.blackout?'#20304d':'#c38c50';ctx.fillRect(x+48,640,11,2);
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
  ctx.drawImage(plate('city'),0,0,W,H);
  ctx.save();ctx.translate(285,0);drawDome(8+t,Math.max(0,t-.6));ctx.restore();
 }
 // One continuous, moonlit street surface across both views. It follows
 // exactly the same world translation as the foundations, including zoom.
 function pavement(pan,y,z){
  const span=2064;
  if(!pavement.tile){
   const tile=document.createElement('canvas');tile.width=span;tile.height=1210;
   const g=tile.getContext('2d');
   let v=71433;
   const rand=()=>((v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296);
   function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
   function line(x,y,u,v,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();}
   function stone(x,y,w){
    const h=w*(.28+.46*rand());
    g.fillStyle='#0c1421';g.beginPath();g.moveTo(x-w*.3,y+2);g.lineTo(x+w*.24,y-h);
    g.lineTo(x+w*.8,y-h*.71);g.lineTo(x+w*1.36,y+2);g.fill();
    g.fillStyle=rand()<.5?'#313d52':'#243249';g.beginPath();g.moveTo(x,y);
    g.lineTo(x+w*.24,y-h);g.lineTo(x+w*.8,y-h*.71);g.lineTo(x+w,y-h*.24);g.fill();
    line(x+w*.2,y-h,x+w*.76,y-h*.73,'#49576d',1.3);
   }
   box(0,0,span,1210,'#172133');
   for(let row=0;row<4;row++){
    const t=row*295,b=t+94;
    const fade=g.createLinearGradient(0,t,0,t+295);
    fade.addColorStop(0,'#222e41');fade.addColorStop(.35,'#1e2a40');fade.addColorStop(1,'#151f31');
    box(0,t,span,295,fade);
    for(let x=0;x<span;x+=516){
     const wide=310+rand()*87;
     box(x,b,wide,162,'#202b3b');
     for(const a of [0,154]){
      box(x,b+a,wide,6,'#0f1a2b');box(x,b+a,wide,2,'#354156');
      for(let i=0;i<wide-16;i+=24)box(x+i,b+a+2,22,2,'#233046');
     }
     for(let i=0;i<wide;i+=64){
      box(x+i,t+42,27,3,'#63708060');
      box(x+i,b+176,23,2,'#50586a80');
     }
     if((row+x/516)%3===1)for(let i=0;i<7;i++)box(x+wide+21,t+12+10*i,37-rand()*7,5,'#80859041');
     if((row+x/516)%3===0)for(let i=0;i<8;i++)box(x+wide+32+i*4,b+27,2,15,'#090f20');
     for(let i=0;i<5;i++){
      const p=x+rand()*wide,q=b+rand()*151;
      for(let j=0;j<11;j++)stone(p+rand()*86-43,q+rand()*35,3+rand()*19);
     }
    }
   }
   for(let i=0;i<21500;i++){
    box(rand()*span,rand()*1200,rand()*6+1,rand()+1,rand()<.5?'#080f2185':'#8993a321');
   }
   for(let i=0;i<122;i++){
    let x=rand()*span,y=rand()*1180;
    for(let j=0;j<6;j++){
     const a=x+rand()*65-24,b=y+rand()*32-5;
     line(x,y+2,a,b+2,'#324056',2);line(x,y,a,b,'#0d1627',2.8-j*.29);
     if(j===3)line(a,b,a-23,b+23,'#0b1424',1.5);
     x=a;y=b;
    }
   }
   for(const edge of [5,1164]){
    box(0,edge-7,span,12,'#0b1220');
    for(let x=0;x<span;x+=43)box(x,edge-6,40,3,'#344157');
    for(let x=0;x<span;x+=rand()*25+7)stone(x,edge+rand()*8,rand()*30+4);
   }
   box(0,1172,span,38,'#091222');
   pavement.tile=tile;
  }
  const view=api.firstPanelWidth||W;
  const end=Math.floor(y+pavement.tile.height*z)-1;
  if(end<H){ctx.fillStyle='#091222';ctx.fillRect(0,end,view,H-end);}
  const width=Math.round(span*z),offset=Math.round(pan*z-view*(1-z));
  for(let x=-((offset%width+width)%width);x<view;x+=width)
   ctx.drawImage(pavement.tile,x,Math.round(y),width,Math.round(pavement.tile.height*z));
 }
 return {initial,update,draw,drawBlock,drawWall,ambush,roofY,constrain,block,obstructed,plate,pavement};
};
})(window);

