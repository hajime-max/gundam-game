(function(root){
'use strict';
// The back of the bowl, the sliding roof and the near stands are separate
// depth planes. The carrier passes between them, below the front parapet.
root.createTenDome=function({ctx,images,sprite,blackout=false}){
 const pi=Math.PI, X=600, Y=485, radius=301, depth=53;
 const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};
 const left=228,top=blackout?222:316,width=744,height=671-top;
 let g=ctx,back,roof,front;
 function plate(paint){
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  g=c.getContext('2d');
  g.translate(-left,-top);paint();
  g=ctx;
  return c;
 }
 function rect(x,y,w,h,color){
  g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 }
 function oval(x,y,rx,ry,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*pi);g.fill();
 }
 function trace(points){
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
 }
 function poly(points,fill){
  trace(points);g.closePath();g.fillStyle=fill;g.fill();
 }
 function edge(points,stroke,w=1){
  trace(points);g.strokeStyle=stroke;g.lineWidth=w;g.stroke();
 }
 function gradient(y1,y2,colors){
  const f=g.createLinearGradient(0,y1,0,y2);
  colors.forEach((color,i)=>f.addColorStop(i/(colors.length-1),color));
  return f;
 }
 function glow(x,y,r,tint){
  const f=g.createRadialGradient(x,y,0,x,y,r);
  f.addColorStop(0,tint);f.addColorStop(1,tint.slice(0,7)+'00');
  oval(x,y,r,r,f);
 }
 function arc(y,r=radius,d=depth,start=0,end=pi){
  return Array.from({length:49},(_,i)=>{
   const a=start+(end-start)*i/48;
   return [X+r*Math.cos(a),y+d*Math.sin(a)];
  });
 }
 function tier(y,r,h,fill,d=depth){
  poly([...arc(y,r,d),...arc(y+h,r,d,pi,0)],fill);
 }
 function mast(x,y,side,near){
  // Paired triangular steelwork and a bank of stadium floodlights.
  const h=near?63:90, w=near?16:13;
  const foot=y+h;
  poly([[x-4,y],[x+4,y],[x+w,foot],[x-w,foot]],'#070f29');
  for(let j=1;j<6;j++){
   const a=4+(w-4)*j/6,b=4+(w-4)*(j+1)/6;
   edge([[x-a,y+h*j/6],[x+b,y+h*(j+1)/6],[x-b,y+h*(j+1)/6],[x+a,y+h*j/6]],'#365083',1.4);
  }
  for(const k of [-1,1]){
   edge([[x+3*k,y],[x+w*k,foot]],'#08132a',4);
   edge([[x+3*k+1,y],[x+w*k+1,foot]],'#7c9cce',1.8);
  }
  rect(x-1,y-24,2,13,'#112348');
  g.save();g.translate(x,y);g.rotate(side*.115);
  rect(-21,-14,42,18,'#0b1530');rect(-21,-15,42,2,'#8da8da');
  for(let row=0;row<2;row++)for(let i=0;i<6;i++){
   rect(i*6-17,row*7-11,4,4,'#5375a9');
   rect(i*6-17,row*7-11,4,2,'#a8c6e9');
  }
  rect(-22,3,44,2,'#34537d');g.restore();
 }
 function rear(){
  oval(X,632,358,20,'#02061550');
  oval(X,625,331,20,'#0206179c');
  // Service levels extend below the two end stands to street level.
  rect(290,577,620,56,gradient(580,634,['#050919','#142441','#090e21']));
  for(const k of [-1,1]){
   for(let i=0;i<8;i++){
    const x=X+k*(302-i*18);
    rect(x-7,594,12,37,'#080f22');
    rect(x-7,611,12,3,i%2?'#65523e':'#2c4268');
    rect(x-7,617,12,1,'#203760');
    if(i===2||i===6){
     rect(x-2,619,4,2,'#ffa763');
     glow(x,620,8,'#ff8b4c66');
    }
   }
  }
  rect(281,630,638,4,'#151e36');rect(278,633,644,3,'#04091c');
  if(!blackout)for(const side of [-1,1])mast(X+side*242,372,side,false);
  oval(X,Y,317,62,'#060c21');
  edge(arc(Y,315,61,pi,2*pi),'#608acd',4);
  edge(arc(Y+3,313,61,pi,2*pi),'#25365d',3);
  for(let i=0;i<6;i++)edge(arc(Y+9+i*4,307-i*8,59,pi,2*pi),i%3?'#253961':'#52688b',2);
  for(let j=0;j<=42;j++){
   const a=j*pi/42,d=Math.cos(a),y=Y-58*Math.sin(a);
   edge([[X+d*310,y+5],[X+d*250,y+35]],'#070d21',3);
   if(j%3!==0)rect(X+d*310-3,y+6,6,2,'#efa764');
  }
  oval(X,Y+33,254,44,'#101d38');
  oval(X,Y+37,242,38,'#071226');
  edge(arc(Y+38,190,28,0,2*pi),'#594c43',2);
 }
 // Project a shallow vault onto curved crossbeams. A small shear reveals
 // the split between the retractable leaves even in the closed position.
 const rake=.16;
 function skin(x,v){
  const dy=v*Math.sqrt(Math.max(0,1-(x/radius)**2));
  return [X+x+dy*rake,Y+dy];
 }
 function span(a,b,v){
  return Array.from({length:17},(_,i)=>skin(a+(b-a)*i/16,v));
 }
 function shell(){
  const columns=[-301,-292,-270,-236,-195,-146,-95,-44,0,44,95,146,195,236,270,292,301];
  const rows=[-108,-99,-81,-53,-19,21,53];
  const tones=['#7d9cd5','#577bb9','#476bad','#3a5992','#30497a','#253965'];
  poly([...span(-301,301,-108),...span(301,-301,53)],'#1d345f');
  for(let i=0;i<columns.length-1;i++){
   const a=columns[i],b=columns[i+1];
   for(let j=0;j<rows.length-1;j++){
    const v=rows[j],z=rows[j+1];
    const face=[...span(a,b,v),...span(b,a,z)];
    poly(face,tones[j]);
    // Moonlit facets on the right, shadow on the left.
    const l=Math.max(0,1-Math.abs(i-11.6)/5.5);
    poly(face,l?'rgba(161,204,255,'+(l*(.52-j*.067))+')':'rgba(6,18,53,'+(.08+.034*Math.abs(7-i))+')');
    edge(span(a,b,v),'#0c1c46',1.6);
    edge(span(a,b,v+1.6),j<3?'#b2d9ff9c':'#8ea9d268',1.3);
    if(i%2===1&&j===3){
     edge(span(a+3,b-3,z-9),'#23395e',2);
     edge(span(a+3,b-3,z-7),'#6984b5',1);
    }
    if(j===4||j===5){
     for(let n=0;n<3;n++)edge([skin(a+6+n*3,v+5),skin(a+6+n*3,v+11)],'#13264a',1.3);
    }
   }
   if(!i)continue;
   edge([skin(a,-108),skin(a,53)],'#101c38',i%2?2.2:5);
   edge([skin(a+1,-108),skin(a+1,53)],i%2?'#7e9cca':'#a0bbe3',i%2?1:1.7);
   if(i%2===0){
    for(let n=-95;n<48;n+=16){
     edge([skin(a-2,n),skin(a+2,n)],'#647dad',3);
    }
   }
  }
  for(let i=0;i<2;i++){
   edge(span(-301,0,-108+i*2),'#87a6d8',2);
   edge(span(0,301,-108+i*2),'#bcdeff',2);
  }
  for(let i=0;i<3;i++)edge(span(-38+i*8,32,-103+i*2),'#c4e1fc88',1);
 }
 function facade(){
  // Continuous front provides real occlusion as the ship descends.
  poly([...arc(Y-3,309,53),[X-315,Y+98],...arc(Y+98,315,51,pi,0)],'#08112b');
  tier(Y+72,314,20,'#152649',51);
  tier(Y+86,319,10,'#101931',52);
  tier(Y+94,326,5,'#050a1c',52);
  for(let i=0;i<34;i++){
   const a=(i+.5)*pi/34,k=Math.sin(a),x=X+Math.cos(a)*306,y=Y+53*k;
   const w=24*k;
   rect(x-w/2,y+27,w,52,'#24375a');
   rect(x-w/2,y+31,w,4,'#090f29');
   rect(x-w*.38,y+46,w*.76,32,'#050b20');
   rect(x-w*.33,y+55,w*.66,22,'#102146');
   for(let m=0;m<4;m++){
    const bx=x+(m-1.5)*w*.235;
    rect(bx-2*k,y+36,4*k,4,(i*5+m*3)%9<4?'#92b2d8':'#101935');
    rect(bx-2*k,y+57,3*k,7,(i*7+m*3)%13<6?'#b3815c':'#1b3158');
   }
   if(i%3===0){
    rect(x-w*.3,y+47,w*.6,2,'#ffd590');
    glow(x,y+49,12,'#ff9e4938');
   }
  }
  tier(Y+41,319,4,'#0a1329',55);
  edge(arc(Y+41,318,55),'#496594',1.7);
  for(let j=0;j<=17;j++){
   const a=j*pi/17,c=Math.cos(a),s=Math.sin(a);
   const x=X+c*308,y=Y+54*s,w=5+s*3,q=x+c*14;
   poly([[x-w,y+25],[x+w,y+25],[q+w+2,y+93],[q-w-2,y+93]],'#081329');
   poly([[x-w+2,y+26],[x+w-2,y+26],[q+w,y+88],[q-w,y+88]],'#2b4069');
   edge([[x+w-2,y+30],[q+w,y+87]],'#526e9c',2);
   edge([[x-w+3,y+35],[q-w+3,y+85]],'#112344',3);
   rect(q-w-2,y+88,2*w+4,4,'#1d2b4b');
   rect(x-w-1,y+28,2*w+2,7,'#0b1936');
  }
  tier(Y+18,316,11,'#142447',55);
  edge(arc(Y+28,316,55),'#516990',2);
  for(let i=0;i<96;i++){
   const a=(i+.5)*pi/96,k=Math.sin(a),x=X+Math.cos(a)*316,y=Y+55*k;
   const c=i%13<3?'#425981':i%7<3?'#b79571':'#5179aa';
   rect(x-4*k,y+20,7*k,5,c);
   if(i%13>=3)rect(x-4*k,y+20,7*k,1,i%7<3?'#f7dda7':'#b1d9fb');
  }
  tier(Y-3,322,20,'#111d39',56);
  for(let i=0;i<50;i++){
   const a=i*pi/50,b=(i+1)*pi/50;
   const x0=X+320*Math.cos(a),y0=Y+55*Math.sin(a);
   const x1=X+320*Math.cos(b),y1=Y+55*Math.sin(b);
   edge([[x0,y0],[x1,y1+13],[x1,y1],[x0,y0+13]],'#3f5683',2);
   edge([[x0,y0],[x0,y0+13]],'#6983ab',1.5);
  }
  edge(arc(Y+14,322,56),'#677faa',2);
  edge(arc(Y+17,322,56),'#050f25',4);
  edge(arc(Y,324,55),'#263c63',6);
  edge(arc(Y-3,323,55),'#96b7df',2);
  if(!blackout)for(const side of [-1,1])mast(X+side*307,446,side,true);
  // Main entrance and broad steps at street level.
  poly([[533,626],[667,626],[692,644],[508,644]],'#0b1429');
  for(let i=0;i<6;i++)rect(531-i*3,627+i*3,138+i*6,1,'#394b6f');
  rect(525,584,150,44,'#081329');
  for(let i=0;i<8;i++){
   const x=535+17*i;
   rect(x,606,12,19,'#506083');rect(x+1,607,9,18,'#162849');
   rect(x+1,607,9,5,'#c18c53');rect(x+5,607,1,18,'#081530');
  }
  for(const side of [-1,1]){
   const x=600+side*70;
   rect(x-6,586,12,42,'#203154');rect(x+3,586,2,42,'#617ca6');
  }
  poly([[526,579],[674,579],[692,597],[508,597]],'#364d78');
  rect(508,597,184,7,'#0a172f');rect(508,596,184,2,'#7086a8');
  for(let i=0;i<9;i++)rect(522+i*18,601,13,2,'#ffd593');
  rect(577,579,46,15,'#132646');rect(577,579,46,2,'#6784b1');
  for(let i=0;i<3;i++)rect(584+i*12,585,8,3,'#d58a58');
 }
 function closeRoof(u){
  if(u>=1){ctx.drawImage(roof,left,top);return;}
  const gap=216*(1-u);
  ctx.save();
  ctx.beginPath();
  for(const k of [-1,1]){
   const x=X+k*gap;
   ctx.moveTo(x-118*rake,Y-118);ctx.lineTo(x+66*rake,Y+66);
   ctx.lineTo(X+340*k,Y+66);ctx.lineTo(X+340*k,Y-118);ctx.closePath();
  }
  ctx.clip();ctx.drawImage(roof,left,top);ctx.restore();
  for(const k of [-1,1]){
   const a=skin(k*gap,-108),b=skin(k*gap,53);
   edge([a,b],'#06112a',7);edge([a,b],'#5976a5',4);
   edge([[a[0]+k*2,a[1]],[b[0]+k*2,b[1]]],'#b8d5ff',1.4);
   for(let i=0;i<7;i++){
    const [x,y]=skin(k*gap,-98+i*21);
    rect(x-2,y,4,5,'#152847');rect(x-1,y,2,2,'#ffbd69');
   }
  }
 }
 function liftJets(x,y,w,t,thrust){
  if(thrust<=0)return;
  for(const offset of [-.29,.24]){
   const px=x+w*offset,py=y+w*.205,r=thrust*(1+Math.sin(38*t+offset*11)*.1);
   glow(px,py+24,44*r,'#449ffc99');
   poly([[px-13*r,py],[px+13*r,py],[px,py+78*r]],gradient(py,py+80,['#cefcff','#3fbcffad','#4686ff00']));
   poly([[px-6*r,py],[px+6*r,py],[px,py+49*r]],'#d5fbff');
  }
 }
 function carrier(t){
  const arrive=1-(1-Math.min(1,t/3.2))**2;
  const drop=ease((t-2.65)/3.4);
  const w=430-106*arrive-26*drop,x=310+290*arrive,y=202+96*arrive+338*drop;
  const a=images.whiteBase?'whiteBase':'stage7_ship';
  const throttle=(1-ease((t-1)/2.1))*(.92+Math.sin(t*23)*.08);
  if(throttle>0){
   const px=x-w*.49,py=y+w*.114;
   glow(px,py,51*throttle,'#499fffac');
   oval(px,py,55*throttle,10*throttle,'#44aaff94');
   oval(px,py,33*throttle,5*throttle,'#c1f5ff');
  }
  liftJets(x,y,w,t,ease((t-1.75)/.85)*(1-ease((t-3.9)/1.2)));
  ctx.save();
  // The descent continues behind the wall, never below the foundation.
  ctx.beginPath();ctx.rect(0,0,1200,Y+depth+4);ctx.clip();
  sprite(a,x,y,w,ctx.globalAlpha);
  ctx.restore();
 }
 function launch(t){
  if(t<=.9)return;
  const y=626-311*ease((t-.9)/1.7);
  const thrust=ease((t-1)/.45)*(1-ease((t-2.06)/.54));
  // Keep the aperture and ship in dome-local space as the camera pans.
  // At full lift the upper forward gun port is at (470,355).
  ctx.save();
  ctx.beginPath();ctx.rect(left,0,width,Y+depth+4);ctx.clip();
  ctx.translate(2*X,0);ctx.scale(-1,1);
  liftJets(X,y,320,t,thrust);
  sprite(images.whiteBase?'whiteBase':'stage7_ship',X,y,320,ctx.globalAlpha);
  ctx.restore();
 }
 function lights(t){
  const power=1-ease((t-6.88)/.55);
  for(const side of [-1,1]){
   for(const near of [true,false]){
    const x=X+side*(near?307:242),y=near?446:372;
    if(power>0){
     ctx.save();ctx.globalAlpha*=power;
     glow(x,y-6,45,'#93dfff76');
     ctx.translate(x,y);ctx.rotate(side*.115);
     for(let row=0;row<2;row++)for(let i=0;i<6;i++)rect(i*6-17,row*7-11,4,4,'#ecfdff');
     ctx.restore();
    }
    const blink=Math.sin(t*4.3+(near?1:0))>.48;
    if(blink)glow(x,y-24,10,'#ff384cce');
    rect(x-1.5,y-26,3,3,blink?'#ffd8a7':'#9b303f');
   }
  }
  for(let j=1;j<24;j++){
   const a=j*pi/24,x=X+321*Math.cos(a),y=Y+55*Math.sin(a)-3;
   const active=power>0&&Math.cos(t*7+Math.abs(12-j)*1.37)>.2;
   if(active)glow(x,y,10,'#ff993f84');
   rect(x-2,y-1,4,2,active?'#ffe795':'#7193c1');
  }
 }
 // The roof of the abandoned stadium is continuous over the ship. The breach
 // is in the near face, through the shell and down to the stands.
 const breach=[[359,511],[377,468],[375,455],[394,439],[399,416],[418,410],
  [425,393],[452,382],[457,367],[476,364],[490,353],[522,348],[549,326],
  [564,329],[584,319],[613,321],[627,314],[654,318],[669,328],[682,329],
  [699,345],[695,357],[719,362],[727,374],[742,377],[755,399],[764,399],
  [763,418],[782,430],[790,451],[799,457],[794,465],[809,479],[822,508],
  [761,518],[729,511],[705,522],[664,519],[626,533],[559,528],[522,521],
  [500,525],[463,513],[437,519],[412,510]];
 function wreck(){
  const outline=[...arc(Y,318,215,pi,2*pi),...arc(Y,318,56,0,pi)];
  poly(outline,gradient(266,542,['#647fa0','#38587b','#234565','#192e4d','#0c192e']));
  g.save();trace(outline);g.closePath();g.clip();
  // Concentric bands and radial seams wrap all the way around the crown.
  for(let i=-10;i<=10;i++){
   const p=[],q=[];
   for(let k=0;k<=24;k++){
    const f=k/24,a=i*.143,u=Math.sin(a),r=Math.sin(f*pi*.5);
    p.push([600+319*r*u,486-216*Math.cos(f*pi*.5)+56*r*Math.cos(a)]);
    q.push([600+319*r*Math.sin(a+.143),486-216*Math.cos(f*pi*.5)+56*r*Math.cos(a+.143)]);
   }
   poly([...p,...q.reverse()],i<0?'rgba(2,11,32,'+(-i*.047)+')':'rgba(148,198,240,'+(.09+.09*Math.sin(i*.55))+')');
   edge(p,'#0d2341',2.3);edge(p.map(([x,y])=>[x+1.6,y]),'#a3cce645',1);
  }
  for(let n=1;n<=9;n++){
   const a=n*pi/18,curve=arc(486-216*Math.cos(a),319*Math.sin(a),56*Math.sin(a));
   edge(curve,'#101f36',2);edge(curve.map(([x,y])=>[x,y+2]),'#8ab2d359',1);
  }
  for(const [x,y] of [[358,410],[397,371],[719,323],[768,358],[815,408],[832,439],[500,313]]){
   for(let j=0;j<6;j++)edge([[x+j*4,y+j*.66],[x+4+j*4,y+10+j*.66]],'#112844',2);
  }
  edge(arc(Y,318,215,pi,2*pi),'#98c8df',5);
  edge(arc(Y,315,211,pi,2*pi),'#4d7794',2);
  g.restore();
  poly([[571,273],[580,266],[595,265],[601,252],[605,265],[621,266],[628,273]],'#19334b');
  edge([[598,265],[601,252],[603,265],[621,266]],'#a1c5d7',1.6);
  // Broken concrete and bent metal ribs. No powered fixtures remain.
  g.lineJoin='bevel';
  edge(breach,'#132638',13);edge(breach,'#7898a7',6);
  poly(breach,gradient(313,533,['#020714','#040a18','#091629','#162a43','#071326']));
  g.save();trace(breach);g.closePath();g.clip();
  for(let i=0;i<14;i++){
   const part=arc(485+i*6,262,53,pi,2*pi);
   edge(part,i%4?'#152941':'#213650',i%4?2:3);
  }
  for(let i=0;i<12;i++){
   const x=380+39*i,y=453-25*Math.sin(pi*i/11);
   edge([[x,y],[x+(x-X)*.09,y+85]],'#040c19',4);
  }
  for(const [x,y] of [[458,404],[697,393],[750,417]]){
   edge([[x,y],[x-4,y+41]],'#040c16',3);
   for(let i=0;i<12;i++)rect(x-11+i%6*4,y+Math.floor(i/6)*4,3,3,'#1e3046');
  }
  g.restore();
  for(const [i,[x,y]] of breach.entries()){
   const [xx,yy]=breach[(i+1)%breach.length],s=i%4;
   const dx=x<X?6:-7,dy=y>490?-10:8;
   poly([[x,y],[xx,yy],[xx+dx,yy+dy+s],[x+dx,y+dy]],s===1?'#192331':'#0e1c2e');
   if(s>0)edge([[x,y],[xx,yy]],x>600?'#9dbbcb':'#55728c',1+s*.45);
   if(i%5===2)edge([[x,y],[x+dx*1.8,y+dy],[x+dx*2.2,y+dy*2.7]],'#455d72',2);
  }
  for(const points of [
   [[489,353],[481,341],[467,343],[460,334],[451,334]],
   [[699,345],[713,336],[719,339],[741,328]],
   [[755,399],[787,380],[792,386],[799,370],[827,371]],
   [[375,455],[349,441],[346,450],[327,450]],
   [[613,321],[611,308],[624,296],[620,287]]
  ])edge(points,'#0b192c',2.7);
 }
 function darken(canvas){
  const c=canvas.getContext('2d'),pic=c.getImageData(0,0,width,height),p=pic.data;
  for(let i=0;i<p.length;i+=4){
   if(!p[i+3])continue;
   const l=Math.min(p[i+2]*.85,p[i+1]*1.29,115);
   p[i]=l*.32;p[i+1]=l*.58;p[i+2]=l;
  }
  c.putImageData(pic,0,0);return canvas;
 }
 function conceal(t,occupied,focus){
  if(!front){back=darken(plate(rear));roof=plate(wreck);front=darken(plate(facade));}
  ctx.save();
  ctx.drawImage(back,left,top);ctx.drawImage(roof,left,top);
  if(occupied){
   // Approach in front of the roof and recede through the hole. The forward
   // end of the hull is occluded by the left edge once the ship is inside.
   const arrive=ease(t/4.3),inside=ease((t-4.3)/2.5);
   const x=231+354*arrive-120*inside,y=169+257*arrive+31*inside,w=432-159*arrive-39*inside;
   ctx.save();
   if(t>=4.3){trace(breach);ctx.closePath();ctx.clip();}
   liftJets(x,y,w,t,.56*ease(t/1.9)*(1-ease((t-3.2)/1.6)));
   sprite(images.whiteBase?'whiteBase':'stage7_ship',x,y,w,ctx.globalAlpha);
   if(inside>0){
    ctx.globalAlpha*=inside*(.69-.56*focus);
    rect(335,305,505,247,'#020c1c');
   }
   ctx.restore();
  }
  ctx.drawImage(front,left,top);ctx.restore();
 }
 return function draw(t,launchSeconds=null,focus=0){
  if(blackout){conceal(t,launchSeconds!==false,focus);return;}
  if(!front){back=plate(rear);roof=plate(shell);front=plate(facade);}
  const sortie=Number.isFinite(launchSeconds);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(back,left,top);
  if(sortie)launch(launchSeconds);
  else if(t<5.7)carrier(t);
  closeRoof(sortie?1-ease(launchSeconds/1.3):ease((t-5.1)/2.3));
  ctx.drawImage(front,left,top);
  lights(sortie?8+launchSeconds:t);
  ctx.restore();
 };
};
})(window);
