(function(root){
'use strict';
root.StageTenArt.charCover='assets/stage10-char-cover-v487.webp';
root.StageTenArt.gawSmoke='assets/wreck-effects/smoke-black-12frames.png';
const sat=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,t)=>a+(b-a)*t;
function ease(v){v=sat(v);return v*v*(3-2*v);}
root.createTenBattleArt=function(api){
 const {W,H,ctx:g,images,sprite,decoy,dome,hall,fx,ship,gaw,WB,COMM,COLLISION,DOME,flight,squad,CUE}=api;
 const gold='#ffd474',blue='#76e9ff',red='#ff7c6d',white='#f1faff';
 function box(x,y,w,h,color){
  g.fillStyle=color;g.fillRect(x,y,w,h);
 }
 function fade(a){if(a>0)box(0,0,W,H,'rgba(2,5,17,'+sat(a)+')');}
 function text(t,x,y,sz,color=white,align='left'){
  g.font='bold '+sz+'px "Yu Gothic UI","Meiryo",sans-serif';g.textAlign=align;
  g.fillStyle=color;g.fillText(t,x,y);
 }
 function line(x,y,X,Y,color,w){
  g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
 }
 function glow(x,y,r,c){
  if(r<=0)return;
  const grd=g.createRadialGradient(x,y,0,x,y,r);
  grd.addColorStop(0,'#fff');grd.addColorStop(.2,c);grd.addColorStop(1,'#ff791200');
  box(x-r,y-r,2*r,2*r,grd);
 }
 function stadium(t){
  g.drawImage(api.city.plate('city'),0,0,W,H);
  dome(t);
  if(t<4){
   g.save();g.globalAlpha=ease(t/.55)*ease((4-t)/.78);
   g.shadowColor='#010616';g.shadowBlur=8;
   text('第 10 話',925,205,24,gold,'center');
   box(787,195,68,2,gold);box(995,195,68,2,gold);
   g.textAlign='center';g.font='900 54px "Yu Mincho",serif';g.fillStyle='#fff';
   g.fillText('ガルマ散る',925,278);g.restore();
  }
  fade(Math.max(1-t/.45,1-(DOME-t)/.35));
 }
 function allies(s){
  const q=ship(),offset=q.x-WB.x;
  g.save();
  // The gun team emerges together from the stadium's service platform.
  if(['salvo','rush'].includes(s.phase)){
   const leave=s.phase==='rush'&&!s.ammo&&!s.shots.some(b=>b.combined)?ease((s.t-.3)/1.12):0;
   g.save();g.translate(offset-leave*360,0);
   box(-2,592,294,69,'#091224');box(-2,590,294,5,'#536984');
   for(let i=0;i<5;i++){
    const x=i*58;
    box(x,596,56,8,'#26364b');box(x+1,607,55,3,'#19263b');
    line(x,611,x+35,647,'#1d2a40',5);line(x+56,610,x+34,647,'#21334b',4);
   }
   line(152,589,140,603,'#071224',4);line(140,603,147,608,'#071224',3);
   sprite('guncannon',82,544,78);sprite('guntank',209,549,96);
   g.restore();
  }
  fx.jet(s.age,q.x,q.y,q.w,s.jet);
  sprite('whiteBase',q.x,q.y,q.w);
  g.restore();
 }
 function carrier(s,q){
  g.save();g.translate(q.x,q.y);g.rotate(q.a);
  g.scale(Math.sign(q.face||1)*Math.max(.09,Math.abs(q.face)),1);
  sprite('stage6_gaw',0,0,q.w);g.restore();
  if(s.phase==='fall'||s.film&&s.phase==='rush')fx.burn(s.film?s.screenTime-99:s.t,q.x,q.y,q.w,q.a);
  if(s.flash>0)glow(q.x-42,q.y-8,100*s.flash/.17,'#ffc93d');
  if(s.d.gawCharge>0&&['raid','salvo'].includes(s.phase))glow(q.x+q.w*.29,q.y+16,32*s.d.gawCharge,'#ff8134');
 }
 function fire(s){
  for(const b of s.shots){
   const t=b.age/.32,k=sat(t),flash=ease((.12-b.age)/.12);
   const from=b.combined?[[b.x,b.y-5],[b.x,b.y+5],[b.x-168,508],[b.x-40,516]]:[[b.x,b.y]];
   for(let i=0;i<from.length;i++){
    const [x,y]=from[i],c=i<2?'#ff4c90':'#ffb047';
    if(t>1&&b.offset<=46)continue;
    const destX=b.tx+i*8,destY=b.ty+i*6;
    const X=mix(x,destX,t),Y=mix(y,destY,t);
    const u=Math.max(0,t-(i<2?.42:.15)),x0=mix(x,destX,u),y0=mix(y,destY,u);
    line(x0,y0,X,Y,c,i<2?9:6);line(x0,y0,X,Y,'#ffffdf',3);
    glow(X,Y,14,c);glow(x,y,25*flash,c);
   }
  }
 }
 // Cache both strips of the ruined road. The nearer shoulder scrolls faster.
 function road(s){
  const z=s.d.zoom,top=650+((s.phase==='discovery'?396:apiStreet)+20+s.f.camera-650)*z;
  if(top>H+42)return;
  if(s.phase!=='discovery'){
   api.city.pavement(s.scroll,top,z);
   return;
  }
  const span=1536;
  if(!road.layers){
   let seed=9477;
   const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   road.layers=[false,true].map(near=>{
    const tile=document.createElement('canvas');tile.width=span;tile.height=near?160:366;
    const c=tile.getContext('2d');
    c.translate(0,near?-168:42);
    function poly(color,...v){
     c.fillStyle=color;c.beginPath();c.moveTo(v[0],v[1]);
     for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
     c.closePath();c.fill();
    }
    function bar(color,w,...v){
     c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(v[0],v[1]);
     for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
     c.stroke();
    }
    function shard(x,y,w,h){
     const a=w*(.12+.23*rnd()),b=w*(.6+.3*rnd());
     poly('#0b101b',x-3,y,x+w*.6,y-h,x+w+5,y+2,x+w*.4,y+h*.16);
     poly(near?'#1b2231':'#252e40',x,y,x+a,y-h,x+b,y-h*.84,x+w,y-h*.4,x+w*.9,y);
     poly(near?'#384153':'#475268',x,y-h*.46,x+a,y-h,x+b,y-h*.84,x+w*.42,y-h*.55);
     poly('#121a2b',x+w*.42,y-h*.55,x+b,y-h*.84,x+w,y-h*.4,x+w*.9,y);
    }
    if(!near){
     const asphalt=c.createLinearGradient(0,0,0,260);
     asphalt.addColorStop(0,'#293447');asphalt.addColorStop(.38,'#1d2637');asphalt.addColorStop(1,'#101725');
     c.fillStyle=asphalt;c.fillRect(0,0,span,324);
     for(let i=0;i<1700;i++){
      c.fillStyle=rnd()<.6?'#070e1c45':'#77829723';
      c.fillRect(rnd()*span,rnd()*230,1+rnd()*6,1+rnd()*1.8);
     }
     for(let i=0;i<10;i++){
      let x=70+150*i,y=16+62*rnd();
      for(let j=0;j<9;j++){
       const u=x+Math.round(rnd()*96-46),v=y+5+rnd()*15;
       bar('#424c5b88',3,x,y+1,u,v+1);bar('#080f1e',3.4-.23*j,x,y,u,v);
       if(j===3||j===6)bar('#0c1320',1.7,u,v,u-27,v+10,u-19,v+15,u-51,v+21);
       x=u;y=v;
      }
     }
     for(const [x,dy,tilt] of [[42,9,7],[406,18,-14],[718,-5,8],[1216,13,-9]]){
      for(let i=0;i<3;i++){
       const a=x+i*85,b=i===1?dy:0;
       bar('#101522',6,a,2,a+tilt,-29+b);
      }
      for(const y of [-27,-16]){
       bar('#111826',5,x-12+tilt,y,x+85+tilt,y+dy,x+170+tilt,y,x+222,y+14);
       bar('#414b60',1.6,x-12+tilt,y-2,x+85+tilt,y-2+dy,x+170+tilt,y-2,x+222,y+12);
      }
     }
     c.fillStyle='#111827';c.fillRect(0,-9,span,11);
    }else{
     c.fillStyle='#090e19';c.fillRect(0,252,span,76);
    }
    for(let x=0;x<span;){
     const w=22+rnd()*105,h=near?10+rnd()*19:5+rnd()*9,y=near?255:2;
     poly(near?'#171f2c':'#202a3a',x,y,x+2,y-h,x+w-8,y-h+3,x+w,y-2);
     poly(near?'#303949':'#3c485c',x,y-h,x+w-9,y-h+2,x+w-6,y-h+5,x+4,y-h+3);
     x+=w+2;
    }
    for(let i=0;i<7;i++){
     const base=i*218+62+rnd()*58;
     for(let j=0;j<13;j++){
      const w=5+rnd()*(near?45:26);
      shard(base+rnd()*116-55,(near?217:2)+rnd()*(near?42:14),w,w*(.26+rnd()*.57));
     }
    }
    for(let i=0;i<96;i++)shard(7+rnd()*(span-29),(near?188:6)+rnd()*53,2+rnd()*10,1+rnd()*5);
    return tile;
   });
  }
  g.save();g.translate(0,Math.round(top));g.scale(1,z);
  for(let i=0;i<2;i++){
   const dx=Math.round(s.scroll*(i?1.31:.85))%span;
   for(let x=-dx;x<W;x+=span)g.drawImage(road.layers[i],x,i?168:-42);
  }
  g.restore();
 }
 const apiStreet=root.TenStreets.top;
 // The animation kit uses the same 276-unit standing pose as the battle.
 // Keep the foot pin and the window in that space. Only the camera scrolls.
 const coverScale=61/276;
 let approach;
 function planApproach({depart:start,buildings}){
  const [a,b]=api.hops;
  // Establish the foreground street at the cut, even if combat finished
  // at the far left edge. Keep the dome and both facades fixed in the city.
  const shift=Math.max(0,520-start.x),entry=start.x+shift;
  const stop=418-540,last=stop+64,first=mix(entry,last,.46);
  const cover=[
   {x:first,foot:622,in:a.land+.25,out:5.50},
   {x:last,foot:609,in:b.land+.25,out:12.08}
  ];
  // X is world distance; the third component is the ground under the feet.
  // The run crosses in front of the side streets, then turns into each ruin.
  const pin=6*coverScale,brake=376*coverScale;
  const path=[
   [0,entry,601],[a.launch,first+Math.min(270,(entry-first)*.63),642],
   [a.land,first+94,627],[cover[0].in,first+brake,622],
   [cover[0].out,first+pin,622],[6.05,first-79,635],
   [b.launch,last+Math.min(269,(first-last)*.61),642],
   [b.land,last+94,614],[cover[1].in,last+brake,609],
   [cover[1].out,last+pin,609],[12.73,stop,609]
  ];
  const near=buildings.map(b=>({...b,x:b.x+shift,base:Math.min(590,b.base-46)}))
   .filter(b=>cover.every(w=>Math.abs(b.x-w.x)>b.w*.39+48));
  return {start,stop,cover,path,near};
 }
 // Retain the animator's braking curve and all intermediate joint poses.
 // The first glance is brief; the second is held for the dome reveal.
 function watch(w,t){
  const elapsed=96*sat((t-w.in)/(w.out-w.in));
  const f=32+Math.min(95,Math.floor(elapsed));
  const p=sat(elapsed/20);
  const dx=376-480*p-150*p*p+260*p*p*p;
  return {x:w.x+dx*coverScale,y:w.foot-30,frame:f,wall:w};
 }
 function approachPose(route,t){
  for(const w of route.cover)if(t>=w.in&&t<w.out)return watch(w,t);
  const path=route.path;
  let i=1;
  while(i<path.length&&t>=path[i][0])i++;
  const [from,left,foot]=path[i-1],[to,right,end]=path[i]||[from+1,left,foot];
  const u=sat((t-from)/(to-from));
  const running=right<left-1;
  const y=mix(foot,end,ease(u))-30;
  let pose=-1,lift=0;
  for(const {launch,land,height} of api.hops){
   if(t<launch-.10||t>=land+.31)continue;
   if(t<launch)pose=6;
   else if(t<land){
    const p=(t-launch)/(land-launch);
    lift=height*4*p*(1-p);
    pose=p<.27?1:p<.68?0:2;
   }else{
    const after=t-land;
    pose=after<.07?3:after<.15?4:after<.23?5:6;
   }
  }
  return {x:mix(left,right,u),y,running,pose,lift};
 }
 function drawApproach(route,t,travel){
  const body=approachPose(route,t),x=body.x+travel;
  const sheet=images.stage10_charCover.im,k=coverScale;
  for(const b of route.near){
   const u=b.x+travel;
   if(u> -b.w/2&&u<W+b.w/2)api.city.drawBlock(b,u,t);
  }
  for(const w of route.cover){
   const center=w.x+travel;
   if(center< -65||center>W+65)continue;
   g.save();g.translate(center,w.foot);g.scale(k,k);g.translate(-266,-567);
   g.fillStyle='#030718a8';g.beginPath();g.ellipse(260,615,275,38,0,0,2*Math.PI);g.fill();
   box(97,340,285,87,'#030917');
   g.restore();
  }
  if(body.wall){
   const i=body.frame-32;
   g.fillStyle='#010615b0';g.beginPath();g.ellipse(x,body.y+30,27,4,0,0,Math.PI*2);g.fill();
   // Original 448 x 384 cell cropped at (42,28). Foot pin (253,348).
   g.drawImage(sheet,i%12*166,Math.floor(i/12)*164,166,164,
     x-211*k,body.y+30-320*k,332*k,328*k);
  }else squad.runner(x,body.y,t,body.running,body.pose,body.lift);
  for(const w of route.cover){
   const center=w.x+travel;
   if(center< -65||center>W+65)continue;
   g.save();g.translate(center,w.foot);g.scale(k,k);g.translate(-266,-567);
   const f=body.wall===w?body.frame:0;
   const shine=ease((f-72)/10)*(1-ease((f-105)/5));
   if(f)box(100,345,260,74,'rgba(4,12,33,'+(.88-.68*shine)+')');
   g.drawImage(sheet,0,1312,266,333,0,0,532,665);
   if(shine>0){
    const eye=196-7*ease((f-72)/15)+14*ease((f-91)/7)-10*ease((f-99)/7);
    g.globalCompositeOperation='lighter';g.globalAlpha=shine*.7;
    glow(eye,381,35,'#ff277c');
   }
   g.restore();
  }
 }
 function scrollCity(s){
  const pan=s.scroll,cam=s.f.camera;
  const z=s.d.zoom,report=s.phase==='discovery';
  const shoulder=Math.round(650+((report?396:apiStreet)+20+cam-650)*z);
  const air=report?cam:Math.max(0,cam-H);
  // Slowly reveal the higher cloud layer as the camera follows the pilot.
  const shift=Math.round(air*.6),u=ease((air-185)/280);
  if(shoulder>-4){
  g.save();
  if(u<1){
   if(shift>0)box(0,0,W,shift,'#040f35');
   g.translate(0,shift);
   const scale=W/1550;
   g.save();g.scale(scale,scale);
   api.city.draw({age:8.4+s.age,scroll:Math.max(1,pan),buildings:[]});
   g.restore();
   // Continue the dark road under the skyline while the camera pulls back.
   box(0,Math.floor(H*scale)-1,W,H,'#071532');
   if(shift>0){
    const fog=g.createLinearGradient(0,0,0,80);
    fog.addColorStop(0,'#040f35');fog.addColorStop(1,'#040f3500');box(0,0,W,80,fog);
   }
   g.translate(0,-shift);
  }
  if(u>0){
   // Both plates have a moon. Keep only the one over the city during the climb.
   const sky=images.stage10_sky.im,x=sky.width*.235;
   g.globalAlpha=u;g.drawImage(sky,x,0,sky.width-x,sky.height*.618,0,0,W,H);
  }
  g.restore();
  // The far shoulder is scenery. Keep it behind the stadium, guardrail,
  // pilot and the closer, destructible buildings. Match road()'s anchor.
  if(shoulder-146*z<H){
   if(!scrollCity.ruins){
    const strip=document.createElement('canvas');
    strip.width=2820;strip.height=146;
    const c=strip.getContext('2d');
    // Uneven blocks with gaps between streets. Reuse all ten episode 1 ruins.
    const plots=[
     [24,5,127],[142,3,154],[332,9,126],[452,0,159,1],[598,2,122],
     [790,6,145],[919,1,147,1],[1058,8,150],[1239,4,115],[1346,7,171],
     [1544,0,141],[1679,6,122,1],[1792,3,150,1],[1938,5,122,1],
     [2130,7,146,1],[2268,9,171,1],[2429,1,138],[2600,8,142,1],[2727,4,90,1]
    ];
    for(const [x,index,w,flip] of plots){
     const a=images['ruinedCover'+index],h=Math.round(w*a.sh/a.sw);
     c.save();c.translate(x+(flip?w:0),strip.height);
     if(flip)c.scale(-1,1);
     c.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,0,-h,w,h);c.restore();
    }
    // Convert daylight masonry to unlit blue stone once, preserving holes
    // in the facades. Keep the deepest shadows along the ruined pavement.
    const pixels=c.getImageData(0,0,strip.width,strip.height),p=pixels.data;
    for(let y=0;y<strip.height;y++){
     const shade=1-.35*(y/strip.height)**2;
     for(let i=y*strip.width*4,end=i+strip.width*4;i<end;i+=4){
      if(!p[i+3])continue;
      const v=Math.min(188,p[i]*.3+p[i+1]*.6+p[i+2]*.1)*shade;
      p[i]=7+.23*v;p[i+1]=14+.315*v;p[i+2]=30+.44*v;
     }
    }
    c.putImageData(pixels,0,0);scrollCity.ruins=strip;
   }
   const strip=scrollCity.ruins,span=Math.round(strip.width*z),h=Math.round(strip.height*z*(report?1:.53));
   const offset=Math.round(pan*.68*z-W*(1-z));
   for(let x=-((offset%span+span)%span);x<W;x+=span){
    g.drawImage(strip,x,shoulder+3-h,span,h);
   }
  }
  if(s.phase==='zaku'&&pan<635){
   g.save();g.translate(-134-pan,shoulder-209);g.scale(.33,.33);dome(8.4);g.restore();
  }
  }
  road(s);
  g.save();g.translate(W*(1-z),650*(1-z)+cam*z);g.scale(z,z);
  if(s.phase==='discovery'){
   const {t,q,travel}=s,focus=ease((t-10.45)/.95);
   if(approach?.start!==q.depart)approach=planApproach(q);
   const stopX=approach.stop+540;
   const scale=.64,center=Math.max(156,Math.min(178,stopX-216))+travel-540;
   g.save();g.translate(center-600*scale,424-636*scale);
   g.scale(scale,scale);dome(8.4,null,focus);g.restore();
   if(focus>0){
    const cx=center-107*scale,cy=424-178*scale;
    const w=79+22*(1-focus),h=35+15*(1-focus);
    g.save();g.globalAlpha=focus*(.82+.12*Math.sin(5*t));
    for(const a of [-1,1])for(const b of [-1,1]){
     const u=cx+a*w,v=cy+b*h;
     line(u,v,u-14*a,v,'#ffd677',2);line(u,v,u,v-10*b,'#ffd677',2);
    }
    g.restore();
   }
   drawApproach(approach,t,travel);
  }else if(s.phase==='zaku'){
   squad.draw(s.q);
  }else if(s.phase==='turn'){
   const t=ease(s.t/1.2);
   g.save();g.translate(-360*(1-t),0);
   decoy.draw(s.d,s.f);g.restore();
   flight.draw(s.f,t>.44);
  }else{
   decoy.draw(s.d,s.f);
   flight.draw(s.f,true,s.d.exit);
   if(!s.d.exit&&!s.f.flying&&!s.f.falling){
    for(const b of s.d.buildings){
     const x=b.worldX-s.d.scroll;
     if(root.TenStreets.inside(b,x,api.player()))api.city.drawWall(b,x);
    }
   }
  }
  g.restore();
 }
 function discovery(s){
  // 50 world units/s, easing to rest over the last 0.8 s.
  const t=s.t,brake=sat((t-10.4)/.8);
  const travel=50*(Math.min(t,10.4)+.8*brake*(1-brake/2));
  scrollCity({...s,scroll:Math.max(565,s.scroll)-travel,travel,f:{...s.f,camera:0}});
  hall.report(t);
  fade(ease((t-23.84)/.16));
 }
 function city(s){
  const field=s.phase==='raid'||s.phase==='salvo'||s.phase==='rush'&&!s.film&&s.t<1.65;
  if(field)scrollCity(s);
  if(!field||s.phase==='rush'){
   g.save();g.globalAlpha=field?ease((s.t-1)/.65):1;
   g.drawImage(api.city.plate('city'),0,0,W,H);
   g.translate(-268,150);g.scale(.78,.78);dome(8.4,false);g.restore();
  }
 }
 // The city preview uses the 17:35 frame origin. Keep the same escort
 // passes, bank and impacts, with the game rendering every ship separately.
 function cell(sheet,i,rows,x,y,w){
  const im=sheet.im,sw=im.width/4,sh=im.height/rows,h=w*sh/sw;
  g.drawImage(im,i%4*sw,Math.floor(i/4)*sh,sw,sh,x-w/2,y-h/2,w,h);
 }
 function hit(x,y,size,t){
  if(t<0||t>=.9)return;
  cell(images.stage5_lingeringBlast,Math.floor(t*13),3,x,y,size);
 }
 function smoke(t,x,y,w){
  for(let i=0;i<5;i++){
   const u=(t*.24+i/5)%1;
   g.save();g.globalAlpha*=.7*Math.sin(u*Math.PI);
   cell(images.stage10_gawSmoke,Math.floor(12*u),3,x+w*(.44*u+.13*Math.sin(i*9+t)),y-w*u,w*(.6+u));
   g.restore();
  }
 }
 function pursuit(s){
  const t=s.screenTime-3,orders=s.phase==='orders',cue=(a,b)=>ease((t-a)/(b-a));
  const track=98*cue(-3,32)+98*cue(49,112),approach=cue(0,41),bank=cue(93,95.75),aim=cue(118,144);
  const x=287+309*approach+257*cue(91,106)+82*aim;
  const y=148+109*approach+59*cue(91,106)+34*aim+(6*Math.sin(t*.91)+3*Math.sin(t*1.69))*(1-aim);
  const w=137+81*approach+41*cue(91,106)+56*aim;
  g.save();g.lineCap='round';
  g.drawImage(api.city.plate('city'),-track*.43,-12,W+100,H+20);
  g.save();g.translate(-235-track*.17,150);g.scale(.78,.78);dome(8.4,false);g.restore();
  for(let i=0;i<5;i++){
   const age=t-3.4*i-7,crash=t-57-2*i;
   if(age<0||crash>1)continue;
   const u=sat(age/41),dx=1180-548*u+111*Math.cos(t*.24+i)+i*61,dy=367+35*Math.sin(i*33+t*.73)+16*i;
   if(crash>=0){hit(dx,dy,90,crash);continue;}
   g.save();g.translate(dx,dy);g.rotate(-.19*Math.sin(t+i));g.globalAlpha=ease(age/3);
   sprite('stage6_dopp',0,0,34+22*u);g.restore();
  }
  const a=.03*Math.sin(t*.84)*(1-aim);
  if(bank>0&&bank<1)cell(images.stage6_gawRetreat,Math.min(7,Math.floor((t-93)*8/2.75)),2,x,y,w*1.12);
  else carrier(s,{x,y,w,a,face:bank?1:-1});
  if(t>96)fx.burn(t-96,x,y,w,a);
  if(t>47&&t<70)smoke(t,x-44,y-10,71);
  if(t>91){
   // A surviving concrete slab below the boots pins the lookout to the
   // near facade, rather than to the distant silhouette in the sky plate.
   g.save();g.globalAlpha=cue(91,96)*(1-cue(132,141));
   const roof=1018+45*(1-cue(93,105));
   api.city.drawBlock({art:3,base:725,w:172,h:175,hp:1},roof,t);
   box(roof-73,547,144,13,'#0a1227');box(roof-73,547,144,3,'#46516f');
   for(let i=0;i<6;i++)box(roof-72+23*i,552,17,3,'#1d2743');
   g.globalAlpha*=cue(93,99)*(1-cue(123,133));squad.runner(roof,517,t,false,6);g.restore();
  }
  // Deploy the support team. These flashes are scenery during the
  // transmission only. The real salvo and collision use live projectiles.
  const deploy=cue(8,28);
  g.save();g.translate(-310*(1-deploy),0);
  allies({...s,phase:'salvo',t:1});g.restore();
  if(!orders&&(t<70||t>91.9&&t<102.15||t>133.6&&t<137.2||t>143)){
   for(let i=0;i<3;i++){
    const u=((t-i*.11)/.685)%1;
    const X=[250,82,209][i],Y=[392,508,516][i],tx=x+43*Math.sin(t*5+i),ty=y+19*Math.cos(i+t*2.1);
    const b=sat(u/.57),e=sat((u-.25)/.57);
    if(u<.82)for(const width of [i?6:10,2])line(mix(X,tx,e),mix(Y,ty,e),mix(X,tx,b),mix(Y,ty,b),width===2?'#fffde7':i?'#ffba4baa':'#ff3374c0',width);
    if(u<.2)glow(X,Y,33*(1-u*5),'#ffe59e');
    if(u>.57&&!i)hit(tx,ty,83,(u-.57)*1.7);
   }
  }
  g.restore();
  if(orders){
   const cut=Math.max(1-ease(s.t/.6),ease((s.screenTime-CUE.salvo+1.1)/1.1));
   if(cut>0){g.save();g.globalAlpha=cut;scrollCity(s);carrier(s,{x:s.d.gawX,y:s.d.gawY+s.f.camera,w:300,face:-1,a:0});g.restore();}
  }
 }
 function wreckage(s){
  const t=s.screenTime-CUE.blast,{x,y}=s.impact;
  smoke(t,x,y,254);smoke(t+.9,x+48,y,183);
  glow(x,y-12,91+13*Math.sin(t*23),'#fc5821');
  const u=ease(t/13);
  g.save();g.translate(190*u,-25*u);allies(s);g.restore();
 }
 function draw(s){
  g.save();g.imageSmoothingEnabled=true;
  switch(s.phase){
   case 'ending':city(s);if(s.screenTime&&s.impact)wreckage(s);else allies(s);fade(ease(s.t/api.ENDING));break;
   case 'orders':case 'betrayal':pursuit(s);break;
   case 'aftermath':city(s);wreckage(s);break;
   case 'dome':stadium(s.t===0&&!api.active()?5:s.t);break;
   case 'zaku':case 'turn':scrollCity(s);if(s.phase==='turn')fade(1-ease(s.t/.25));break;
   case 'discovery':discovery(s);break;
   default:{
    city(s);
    if(s.phase==='fall'){
     const memory=s.film ? .38*ease((s.screenTime-CUE.memory)/.6)*(1-ease((s.screenTime-CUE.pass+.7)/.7)) : ease((s.t-COMM+2.4)/1.15);
     hall.memory(memory);
    }
    if(s.phase==='blast'){
     if(!s.film)hall.memory(1-ease(s.t/.12));
     fx.blast(s.t,s.impact.x,s.impact.y,s.radius*(1-Math.pow(1-sat(s.t/1.35),2)));
    }else carrier(s,gaw());
    if(s.phase!=='raid')allies(s);
    if(s.phase==='salvo'||s.phase==='rush')fire(s);
    if(s.phase==='fall'){
     if(!s.film)hall.char(s.t);
     else{
      const q=gaw(),t=s.screenTime-CUE.pass;
      for(let i=0;i<7;i++)hit(q.x+56*Math.sin(i*27),q.y+34*Math.cos(i*13),92,t-i*.31);
      if(t>3.3){const b=ship();hit(b.x+65,b.y+25,77,t-3.3);smoke(t,b.x+66,b.y+20,74);}
     }
    }
   }
  }
  g.restore();
 }
 // Use the same combat panels, fuel indicator and temporary instructions
 // as Episode 9. HP, materials, equipment, score and lives live in the DOM.
 function status(name,value,fraction,color=blue,w=270,x=(W-w)/2){
  const {panel,label,progress}=flight.art;
  panel(x,34,w,46,color);
  label(name,x+14,54,'#e6f5ff',17);
  label(value,x+w-14,54,'#fff4cf',18,'right');
  progress(x+14,69,w-28,fraction,color);
 }
 function overlay(s){
  if(s.phase==='orders'||s.phase==='betrayal'){
   const orders=s.phase==='orders',until=(orders?CUE.salvo:CUE.rush)-s.screenTime;
   if(until<4)status(orders?'一斉射撃　回避準備':'ガウ特攻　低空を維持',Math.max(1,Math.ceil(until))+' 秒',1-until/4,gold,319);
   return;
  }
  if(s.film&&['fall','blast'].includes(s.phase)&&s.alt>=s.safe&&s.screenTime>163)return;
  if(!['zaku','turn','raid','salvo','rush','fall','blast'].includes(s.phase))return;
  g.save();
  const {communication}=flight.art;
  const notice=(title,duration)=>communication(s.t,0,duration,title,api.message());
  if(s.phase==='zaku'||s.phase==='turn'){
   const q=s.q;
   flight.drawHud(s.f,q.warning,q.barrage?.at-q.t);
   if(s.phase==='turn')notice('反転',1.2);
   else{
    squad.drawHud(q,s.f,status);
    if(!q.charIn)status('ザク撃墜',q.kills+' 機',q.t/squad.join,blue,224);
    if(!q.warning&&!s.f.flying){
     if(q.hidden)communication(s.t,0,Infinity,'潜伏中','外壁が敵弾を防ぎます　射撃不可');
     else if(q.buildings.some(b=>b.alert&&b.ambush))notice('警戒',Infinity);
     else if(q.charIn)communication(q.t-squad.join,0,3.2,'シャア',api.message());
     else if(s.t<4)communication(s.t,0,4,'市街戦','A・Zで1回ずつ射撃　Bでジャンプ');
     else if(s.t<8)communication(s.t,4,8,'市街戦','発砲すると敵が集まります　矢印の廃墟に隠れよう');
    }
   }
  }else if(s.phase==='raid'||s.phase==='salvo'){
   flight.drawHud(s.f,s.d.warning,s.d.warm?.fire-s.d.t);
   decoy.drawHud(s.d,s.f);
   if(s.phase==='raid'){
    const max=s.ammo===10;
    status('一斉射撃  × '+s.ammo,max?'MAX':'次 '+Math.ceil(5-s.d.t%5)+'秒',max?1:(s.d.t%5)/5,gold);
    if(!s.d.warning)notice('囮作戦',5);
   }else{
    status('一斉射撃','× '+s.ammo,s.ammo/s.stock,gold,192,395);
    status('ガウ HP',s.gawHP+'%',s.gawHP/100,red,192,597);
   }
  }else if(s.phase==='rush'){
   status('ガウ HP',s.gawHP+'%',s.gawHP/100,red,165,194);
   status('衝突まで',Math.max(0,COLLISION-s.t).toFixed(1)+' 秒',(COLLISION-s.t)/COLLISION,gold,205,369);
   status('一斉射撃','× '+s.ammo,s.ammo/10,blue,163,584);
   if(s.missFlash>0)text('射線逸脱',gaw().x,205,25,red,'center');
   notice('特攻',3.3);
  }else{
   const safe=s.alt>=s.safe,c=safe?blue:gold;
   status(safe?'爆風圏外':'退避高度まで',safe?'安全':Math.ceil(100*(1-s.alt/s.safe))+'%',s.alt/s.safe,c,285);
   const y=WB.y-s.safe;
   g.setLineDash([10,9]);line(18,y,319,y,c,2);g.setLineDash([]);
   if(!safe){box(20,y-30,110,27,'#03142bdd');text('安全高度',30,y-9,19,c);}
   if(s.phase==='fall')notice('退避',s.fallSpan||COMM);
  }
  g.restore();
 }
 return {draw,overlay};
};
})(window);
