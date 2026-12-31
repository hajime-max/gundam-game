// Episode 9 sunset and interactive ending. Artwork uses a 960 x 540 canvas.
(()=>{
const scene={};
// 第9話・補給地点。夕焼けの差分を含め、背景は全て実行時に一度だけ描画。
(function(root){
'use strict';
const W=480,H=270,TAU=Math.PI*2,{min,max,sin,cos,floor,round,abs,exp,sqrt}=Math;
const sat=v=>v<0?0:v>1?1:v, lerp=(a,b,t)=>a+(b-a)*t;
function rng(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
const field=Float32Array.from({length:16384},rng(785601));
function noise(x,y){
 const ix=floor(x),iy=floor(y),x0=ix&127,x1=(ix+1)&127,y0=(iy&127)<<7,y1=((iy+1)&127)<<7;
 let u=x-ix,v=y-iy;u*=u*(3-2*u);v*=v*(3-2*v);
 return lerp(lerp(field[x0+y0],field[x1+y0],u),lerp(field[x0+y1],field[x1+y1],u),v);
}
function paint(w,h,fn){
 const a=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
 a.width=w;a.height=h;
 fn(a.getContext('2d'),w,h);
 return a;
}
function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h));}
function path(c,col,ps){
 c.fillStyle=col;c.beginPath();
 for(let i=0;i<ps.length;i+=2)c.lineTo(round(ps[i]),round(ps[i+1]));
 c.closePath();c.fill();
}
function stroke(c,x,y,u,v,color){
 const n=max(1,abs(round(x-u)),abs(round(y-v)));
 for(let j=0;j<=n;j++)box(c,lerp(x,u,j/n),lerp(y,v,j/n),1,1,color);
}
function glow(c,x,y,r,colors,ratio=1){
 c.save();c.translate(x,y);c.scale(1,ratio);
 const g=c.createRadialGradient(0,0,0,0,0,r);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
 box(c,-r,-r,r*2,r*2,g);c.restore();
}
function gradient(c,w,start,end,steps){
 const g=c.createLinearGradient(0,start,0,end);
 for(let i=0;i<steps.length;i+=2)g.addColorStop(steps[i],steps[i+1]);
 box(c,0,start,w,end-start,g);
}
function sky(c,w,h,eve){
 gradient(c,w,0,h,eve?
  [0,'#241d4b',.2,'#533261',.42,'#bc4b61',.59,'#f56a45',.75,'#ffae54',.94,'#ffe198',1,'#ffac75']:
  [0,'#144da8',.18,'#1668cc',.55,'#3d96f2',.8,'#7dc8f9',1,'#f7ffff']);
 if(!eve){glow(c,150,132,200,['#cfffff4d','#a7f3ff00'],1);return;}
 glow(c,219,144,159,['#fff68b','#ffd654ce','#ff924781','#e86c562f','#ff8a0700'],.78);
 // Narrow, translucent sunbeams radiate from behind the mesas.
 for(const [x,y,a,b] of [[12,0,39,0],[100,0,113,0],[273,0,315,0],[428,0,436,0],[480,56,480,82],[0,92,0,99]]){
  path(c,'#ffc2650e',[219,145,x,y,a,b]);
 }
 glow(c,219,145,57,['#fffdea','#fff58c','#ffdf695d','#fff46400']);
 for(let j=-18;j<=18;j++){
  const dx=round(sqrt(18.6*18.6-j*j));
  box(c,219-dx,145+j,2*dx+1,1,j<6?'#fffde2':j<12?'#fff9c2':'#fff49f');
 }
 glow(c,219,145,87,['#ffffb9ca','#fff59942','#fff1aa00'],.075);
}
// Shape broad cloud banks in a warped perspective grid, then illuminate their lower edges.
// Both palettes share contours so the transition never doubles the outlines.
function clouds(w,h,near){
 const d=new Float32Array(w*(h+6));
 for(let y=0;y<h+6;y++)for(let x=0;x<w;x++){
  const u=x-219-20,skew=abs(u),alt=y+skew*(154-y)*.00118;
  const X=(x+20*noise(x*.021,alt*.035))*(near?.0104:.015)+2;
  const Y=(alt+5*noise(x*.009,y*.076))*(near?.051:.093)+(near?54:31);
  const n0=noise(X,Y),n1=noise(X*1.99,Y*2.13),n2=noise(X*4.22,Y*4.81);
  const n3=noise(X*9.21,Y*10.34);
  const shape=.55*n0+.265*n1+.13*n2+.055*n3;
  const low=sat((y-108)/54),clearing=sat(1-abs(u)/76)*sat((y-77)/55);
  const threshold=near?.55+.12*low+.09*clearing-.14*sat(1-y/51):.49+.085*low+.04*clearing;
  d[y*w+x]=shape-threshold;
 }
 function layer(c,w,h,evening){
  const pic=c.createImageData(w,h),p=pic.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,f=d[i];
   if(f<-.024)continue;
   const col=4*i,dx=x-241,dy=145-y,v=sat(y/156),rim=sat((f-d[i+2*w+(dx<-55?1:dx>55?-1:0)])*11);
   const bottom=sat(.5-d[i+w]*18),flare=exp(-(dx*dx+dy*dy*2)/6300);
   const light=round(sat((.61*bottom+.31*rim+.27*sat(1-f*6)))*4)*.25;
   const lit=light*(near?1:.83);
   if(evening){
    const z=near?0:27;
    p[col]=44+185*v+119*lit+z+flare*145;
    p[col+1]=27+31*v+66*lit+z*.6+flare*140+v*lit*37;
    p[col+2]=65-20*v+14*lit+z*.67+flare*34;
    p[col+3]=sat((f+.024)*30)*(near?240:155)*(1-.4*v*v)*(1-flare*.37)*sat((170-y)*.11);
   }else{
    p[col]=167+86*lit+v*24;p[col+1]=213+45*lit;p[col+2]=255;
    p[col+3]=sat((f+.024)*21)*(near?97:58)*(1-v*.43);
   }
  }
  c.putImageData(pic,0,0);
 }
 return [paint(w,h,layer),paint(w,h,(c,w,h)=>layer(c,w,h,true))];
}
function far(c,w,h,eve){
 const rand=rng(7650);
 for(let x=0;x<w;x++){
  const level=round(167+8*noise(x/64,1)+6*noise(x/17,28)+3*noise(x*.24,2)-9*sat(1-abs(x-417)/108));
  box(c,x,level,1,189-level,eve?'#c7645b':'#7aafcd');
  box(c,x,level+1,1,189-level,eve?'#ac565a':'#719ebb');
 }
 // Broken skyline, antennas, and a handful of lit windows.
 for(let x=0;x<w;x+=3+floor(rand()*8)){
  const cluster=max(0,1-abs(x-76)/58,1-abs(x-315)/66,1-abs(x-487)/84);
  const bh=round(3+rand()*8+cluster*(5+rand()*19)),bw=round(4+rand()*8),top=179-bh;
  const col=eve?'#71374b':'#506789',side=eve?'#974755':'#6884a2',rim=eve?'#ff9f54':'#bfb5a9';
  box(c,x,top,bw,bh,side);box(c,x+(x<239?0:2),top+1,bw-2,bh,col);
  if(rand()<.66)box(c,x+1,top-2,2+floor(rand()*(bw-3)),2,side);
  if(rand()<.37)box(c,x+round(bw*.72),top,1,-round(rand()*9),col);
  if(bh>16){
   box(c,x+(x<239?bw-1:0),top+1,1,round(rand()*9),rim);
   for(let y=top+3;y<179;y+=3)for(let n=2;n<bw-1;n+=3){
    if(rand()<.61)box(c,x+n,y,1,1,eve&&rand()<.12?'#ffc477':'#24244587');
   }
  }
 }
 glow(c,159,175,110,eve?['#ffcf7b99','#ff804900']:['#caecff77','#caecff00'],.26);
 gradient(c,w,158,182,eve?[0,'#ff9d5900',1,'#f38b5a9a']:[0,'#c0ddf800',1,'#cae2fe79']);
}
function terrain(c,w,h,eve){
 const rand=rng(73),p=eve?['#522a3d','#673040','#8c4143','#bd5b48','#de7851','#ffa44a']:['#3a5069','#625e6a','#957c64','#ba945e','#d7b06d','#ebd295'];
 const cliffs=[[0,29,45],[39,17,24],[89,4,18],[272,10,36],[321,13,26],[368,22,53],[433,32,44],[476,27,36],[544,42,47]];
 for(const [x,height,radius] of cliffs){
  for(let xx=-radius;xx<=radius;xx++){
   const X=x+xx,u=abs(xx)/radius,v=sat((1-u)*1.55);
   const elevation=(height*(.57+.43*noise(.041*X,113)+.11*noise(.15*X,11)));
   const top=182-round(elevation*v/2)*2;
   for(let y=top;y<=185;y++){
    const facet=noise((X+(y-top)*(xx<0?.34:-.34))*.19,y*.076);
    const z=sat(1-(y-top)/max(1,(183-top)));
    const level=floor(sat(facet*.7+z*.28+.14*(X<171?xx>0:xx<0)-.14)*5);
    box(c,X,y,1,1,p[y===top?min(5,level+2):level]);
   }
  }
 }
 for(let x=0;x<w;x++){
  const y=round(175+3*noise(x/8,51)+5*noise(x/29,4));
  box(c,x,y,1,186-y,p[1]);box(c,x,y+2,1,186-y,p[0]);
  if(rand()<.23)box(c,x,y,rand()*3,1,p[3]);
 }
 // A shattered elevated rail link and a derelict tower on the outskirts.
 const dark=eve?'#412438':'#424b5a',shade=eve?'#703944':'#646476',edge=eve?'#cb6642':'#ba9769';
 for(const [x,y,b,dh] of [[25,159,14,4],[47,146,15,9],[70,161,11,-3],[322,160,18,3],[489,148,13,-5]]){
  const k=dh>0?-1:1;
  path(c,dark,[x,y,x+4,y+3,x+5,y+1,x+b,y+dh,x+b-1,183,x,183]);
  path(c,shade,[x,y,x+4,y+3,x+3,183,x,183]);
  stroke(c,x+5,y+1,x+b,y+dh,edge);
  for(let i=0;i<4;i++){
   const X=x+floor(rand()*(b-4))+1;
   stroke(c,X,y+(X-x)*dh/b+3,X+k*rand()*2,y+(X-x)*dh/b-rand()*6,dark);
  }
  for(let j=0;j<4;j++)for(let a=y+max(5,dh+3);a<179;a+=4){
   if(rand()<.76)box(c,x+2+j*3,a,2,2,rand()<.25?edge:'#281e35');
  }
  for(let a=y+max(4,dh+2);a<178;a+=6)box(c,x+1,a,b-2,1,shade);
 }
 for(let i=0;i<3;i++){
  const x=88+i*17;
  box(c,x,174,3,9,dark);box(c,x-4,173,i===2?7:18,2,dark);box(c,x-4,173,16,1,shade);
 }
 stroke(c,125,173,137,179,dark);stroke(c,125,174,133,181,dark);
 glow(c,176,180,141,eve?['#ff985785','#ff724100']:['#ffeeb355','#ffdf8b00'],.18);
}
function runway(c,w,h,eve){
 const rand=rng(721034);
 gradient(c,w,182,270,eve?
 [0,'#f69d55',.036,'#ac5944',.13,'#d38754',.31,'#a95d45',.44,'#82443c',.6,'#64343a',.83,'#572c36',1,'#2b2035']:
 [0,'#e5bd68',.036,'#ad8440',.13,'#e3ae5b',.31,'#d29950',.44,'#a07748',.6,'#896149',.83,'#815d49',1,'#604749']);
 // A strip of compacted earth with rough asphalt panels in the foreground.
 for(let i=0;i<970;i++){
  const x=rand()*w,y=183+rand()*88,g=(y-182)/88;
  box(c,x,y,4+(2+5*rand())*g*7+rand()*17,1+floor(g*rand()*3),rand()<.5?'#ffce790f':'#2f163619');
 }
 for(let i=-2;i<5;i++){
  const x=175+i*111;
  stroke(c,x,206,x+i*89,269,'#38213077');
  stroke(c,x+2,206,x+i*89+3,269,'#ffbe643c');
 }
 for(const y of [198,209,218,243]){
  box(c,0,y,w,1,'#311f326b');box(c,0,y+1,w,1,'#ffe09e36');
 }
 for(let i=0;i<15;i++){
  const x=i*46;
  box(c,x,189,27,1,'#ffe39695');box(c,x,213,30,2,'#ffda858c');box(c,x,213,31,1,'#ffdf8a64');
 }
 for(let i=0;i<7;i++){
  const x=11+i*97;
  const tip=(x-175)*.06;
  path(c,'#fad0725a',[x,232,x+65,232,x+66+tip,237,x-1+tip,237]);
  path(c,'#ffe39e4d',[x+tip-1,236,x+66+tip,236,x+66+tip,237,x+tip-1,237]);
 }
 for(let i=0;i<1450;i++){
  const x=rand()*w,y=183+rand()*87,g=(y-182)/88;
  box(c,x,y,1+rand()*(2+g*9),1,rand()<.35?'#ffe39532':'#2c162d35');
  if(rand()<.063){
   const r=1+rand()*g*5;
   box(c,x-r,y+1,3*r,1,'#24132461');box(c,x,y,r,1,'#ffce795e');
  }
 }
 if(eve){
  glow(c,178,196,105,['#ffd3837e','#ffa25744','#ff864100'],.53);
  for(let i=0;i<83;i++){
   const x=rand()*115+118,y=183+rand()*38;
   box(c,x,y,1+rand()*16,1,'#ffda702e');
  }
 }
 // Edge markers and their small base shadows.
 for(let x=8;x<w;x+=43){
  box(c,x-1,187,7,1,'#51263597');box(c,x,184,3,3,'#32243d');box(c,x,184,3,1,'#ffc982');
  box(c,x+1,183,1,1,'#fff5d4');
 }
}
let stacks;
function prepare(){
 if(stacks)return;
 const pair=(w,h,fn)=>[paint(w,h,fn),paint(w,h,(g,w,h)=>fn(g,w,h,true))];
 stacks=[pair(W,186,sky),clouds(542,168,false),clouds(592,168,true),pair(530,186,far),pair(550,186,terrain),pair(573,H,runway)];
}
function draw(ctx,t,sunset=1,approach=1){
 prepare();
 const s=sat(sunset),p=sat(approach),b=1-p;
 ctx.save();ctx.imageSmoothingEnabled=false;
 function layer(i,x,y=0){
  const [a,z]=stacks[i],L=round(x*2),T=round(y*2),w=a.width*2,h=a.height*2;
  if(s<1){ctx.globalAlpha=1;ctx.drawImage(a,L,T,w,h);}
  if(s>0){ctx.globalAlpha=s;ctx.drawImage(z,L,T,w,h);}
 }
 layer(0,0);
 layer(1,-14-.5*min(75,t)+b*7);
 layer(2,-16-1.16*min(75,t)+b*14);
 if(s>0&&s<1){
  ctx.globalAlpha=4*s*(1-s);
  glow(ctx,280,285,410,['#ffe5ab88','#ffad5132','#ff899500'],.72);
 }
 layer(3,-20+16*b);
 layer(4,-32+30*b);
 layer(5,-38+37*b);
 ctx.globalAlpha=1;
 ctx.scale(2,2);
 if(s>0){
  ctx.globalAlpha=s;
  glow(ctx,219,145,68+2*sin(.67*t),['#fffed661','#ffc72b20','#ffa23000'],.95);
  for(let i=0;i<13;i++){
   const x=9+43*i-38+37*b;
   const on=.5+.5*cos(t*3.2+i*.21);
   glow(ctx,x,183,5+4*on,['#fffbbd','#ff8d394a','#ef782600'],.69);
  }
 }
 // Windblown dust motes crossing the last rays of sunlight.
 for(let i=0;i<95;i++){
  const n=field[i+300],v=field[i+480],x=(i*173+512-t*(1.7+3*n)+42*b)%512-12;
  const y=121+v*95+3*sin(i*3.6+t*.71);
  ctx.globalAlpha=(.16+.3*s)*(.5+.5*sin(i+1.36*t));
  box(ctx,x,y,n<.8?1:2,1,'#fff7aa');
 }
 ctx.restore();
}
root.EveningScene={init:async()=>prepare(),draw};
})(scene);

(function(root){
'use strict';
const {min,max,sin,cos,PI,round,pow}=Math, clamp=x=>max(0,min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
const between=(t,a,b)=>smooth((t-a)/(b-a)), mix=(a,b,k)=>a+(b-a)*k;
const seed=n=>{const y=sin(n*584.301+92.4)*13621.6;return y-Math.floor(y)};
const W=960,H=540,open=16.56,close=21.06,duration=44.188;
const hold=(t,a,b,fade=.24)=>between(t,a,a+fade)*(1-between(t,b-fade,b));
const tray={x:743,y:381,w:174,h:111};
const family='"Meiryo","Yu Gothic","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif';
function draw(g,art,t,pressedAt=Infinity){
 const clock=t;
 const prep=between(t,0,1.75);
 const light=1;
 const pressed=pressedAt>=open&&pressedAt<=close&&t>=pressedAt;
 const age=pressed?t-pressedAt:-20;
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))};
 const line=(a,b,x,y,w,c)=>{g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.strokeStyle=c;g.lineWidth=w;g.stroke()};
 const ellipse=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fill()};
 const path=(p,col,stroke=null,w=1)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();if(col){g.fillStyle=col;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}};
 function grad(x,y,x1,y1,cols){const b=g.createLinearGradient(x,y,x1,y1);cols.forEach((c,i)=>b.addColorStop(i/(cols.length-1),c));return b}
 const vertical=(y,y1,...c)=>grad(0,y,0,y1,c);
 function glow(x,y,r,c){const k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,c);k.addColorStop(1,'rgba(255,155,25,0)');box(x-r,y-r,2*r,2*r,k)}
 function text(str,x,y,s,color='#fff',align='center',border=0,maxw=940){
   g.save();g.font='bold '+s+'px '+family;g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';
   if(border){g.strokeStyle='#0c1023';g.lineWidth=border;g.strokeText(str,x,y,maxw)}
   g.fillStyle=color;g.fillText(str,x,y,maxw);g.restore()
 }
 function stamp(pic,cx,cy,w,h,flip=false,angle=0){
  g.save();g.translate(round(cx),round(cy));if(angle)g.rotate(angle);if(flip)g.scale(-1,1);
  g.drawImage(pic,-round(w/2),-round(h/2),round(w),round(h));g.restore();
 }
 function dust(x,y,a,scale,wind){
  if(a<0||a>2.7)return;
  g.save();g.globalAlpha*=hold(a,0,2.7,.45)*.68;
  for(let i=0;i<51;i++){
    let z=(i%2?-1:1)*scale, b=(a*.72+seed(7+i))%1;
    let xx=x+wind*a+z*(12+98*b)*(seed(i+22)*.72+.35), yy=y+5-scale*(b*27+seed(4+i)*9);
    g.globalAlpha*=1-b;const r=(6+.64*scale+b*11)*(seed(i+23)+.52);
    ellipse(round(xx),round(yy),r,r*.51,i%3===0?'#d88856a6':'#ffd0828f');g.globalAlpha/=1-b;
  }g.restore();
 }
 function runner(x,y,a,right,carry){
  const stride=round(3*sin(a*10)), c='#342333',light='#d6ebf6';
  g.save();g.translate(round(x),round(y));if(!right)g.scale(-1,1);
  for(let s of [-1,1]){line(0,-8,stride*s,-2,4,c);box(stride*s-1,-3,5,3,c)}
  g.translate(0,-round(Math.abs(stride)*.35));box(-4,-15,8,9,c);box(-3,-14,6,6,'#557494');box(-3,-14,5,2,light);
  box(-4,-20,8,6,c);box(0,-19,4,4,'#f8bf80');box(-5,-21,9,4,'#ece9c3');box(-3,-22,5,2,'#fff9e5');box(3,-19,3,2,'#f8efce');
  if(carry){box(4,-14,9,9,c);box(5,-13,7,7,'#af6b39');box(5,-13,7,2,'#efb86e');box(1,-10,7,3,light)}
  else{line(-1,-13,-stride*1.3,-9,3,light)}g.restore()
 }
 function transfer(t){
   const k=between(t,3.05,4.85)*(1-between(t,29.5,31.21));
   if(k<=0)return;
   const ax=196,bx=529,xend=mix(ax,bx,k);
   const y=()=>360;
   // Loading doors slide up into the fuselage on the apron side.
   g.save();g.translate(181,342);g.scale(1,between(t,1.7,2.74)*(1-between(t,32,32.68)));
   path([-18,-17,19,-7,19,20,-18,9],'#1c1b29','#403039',3);
   path([-15,-13,15,-5,15,14,-15,5],'#242532');
   path([-12,-9,12,-3,12,12,-12,4],'#121523');
   line(-16,-16,21,-6,3,'#ffc949');box(-14,-8,3,7,'#ffa41d');glow(-12,-7,11,'#ff9f3473');g.restore();
   g.save();
   g.beginPath();g.rect(172,313,xend-171,139);g.clip();
   const p=[[193,360],[251,360],[412,360]];
   const metal='#202031';
   for(let i=0;i<4;i++){
    const x=233+i*57,Y=y(x);
    
    for(const s of [-1,1]){
     line(x-s*8,Y+8,x+s*12,390,5,metal);line(x-s*8,Y+8,x+s*12,390,2,'#948c85');
     box(x+s*12-5,389,10,3,metal);
    }
    line(x-13,387,x+13,387,4,metal);
   }
   for(let i=0;i<2;i++){
    const [a,b]=p[i],[c,d]=p[i+1];
    path([a,b-2,c,d-2,c,d+13,a,b+13],metal);
    line(a,b+3,c,d+3,3,'#595467');line(a,b+11,c,d+11,2,'#c58750');
    line(a,b,c,d,2,'#f4ce8f');
   }
   const tick=clamp((t-4.8)/24.48)*24.48;
   for(let x=200;x<414;x+=13){
    const cy=y(x)+6;ellipse(x,cy,4.3,4.3,'#958891');ellipse(x,cy,2.7,2.7,'#332f43');
    const r=tick*9.4;box(x+1.8*cos(r),cy+1.8*sin(r),1.5,1.5,'#ffe6b7')
   }
   for(let i=0;i<12;i++){
    const x=197+(i*18+tick*42)%215;
    box(x,y(x)-2,7,3,'#5b5864');
   }
   function crate(x,kind,n){
    const cy=y(x)-1;
    g.save();g.translate(round(x),cy);
    const w=[29,36,25,33][kind],h=[23,21,25,22][kind],a=-round(w/2);
    let face=['#bb7543','#667868','#b8533c','#816245'][kind],top=['#f7bf73','#afc2a3','#ffcca0','#dfa160'][kind];
    g.rotate((Math.atan2(y(x+13)-y(x-13),26))*.75);
    box(a-2,-h-2,w+4,h+4,metal);box(a,-h,w,h,face);
    box(a,-h,w,4,top);box(a,-4,w,4,'#45233186');
    if(kind%2===0){
     line(a+4,-h+5,a+w-5,-4,3,top);line(a+w-5,-h+5,a+4,-4,3,top);
    }else{box(-6,-h+7,12,6,'#f9ead1');box(-4,-h+9,6,1,'#414149');box(-4,-h+11,8,1,'#414149')}
    for(let j of [a+2,a+w-6]){box(j,-h,4,h,'#402135ad');box(j+1,-h,1,h,'#ffeeae8a')}
    g.restore()
   }
   // Each load enters its own hatch at 42 px/s. Stop feeding first, then clear the belt.
   if(t>=4.8&&t<29.45){
    for(let n=0;n<10;n++){
     const x=ax-19+tick*42-n*73;
     if(x<ax-12||x>bx+19)continue;
     g.save();g.beginPath();g.rect(ax-8,312,bx+1-ax,95);g.clip();
     crate(x,(n+1)%4,n);g.restore()
    }
   }
   for(let i=0;i<3;i++){
    const x=274+i*48;
    box(x-12,362,33,9,metal);
    for(let j=0;j<3;j++){const xx=x-9+j*9,col=(Math.floor(tick*6)+3-j)%3?'#c98541':'#fff7a4';
     path([xx,363,xx+4,363,xx+8,366,xx+4,370,xx,370,xx+4,366],col)}
   }
   g.restore();
 }
 function catapult(){
   // Preserve the two red side fairings. The forward rail passes through the blue bow.
   const k=between(t,1.35,2.55)*(1-between(t,32.17,33.14));
   if(k<=0)return;
   const rail=between(t,1.85,3.5)*(1-between(t,31.1,32.61));
   g.save();g.translate(535,377);g.scale(.14+.33*k,.271);g.translate(-191,-274);
   g.globalAlpha=k;
   path([138,252,145,128,220,31,255,30,190,270],'#16192b');
   g.save();
   path([130,220,143,132,199,33,238,22,286,22,218,139,194,279,177,279,174,259,130,253],null);g.clip();
   g.drawImage(art.bow,0,0);
   g.restore();
   g.restore();
   // The rail emerges horizontally to match the top of the conveyor.
   if(rail>.001){
    g.save();g.translate(530,360);
    
    const width=120*rail;
    g.scale(width/123,1);
    path([0,0,0,14,-117,14,-123,10,-123,0],'#222738','#111729',2);
    g.drawImage(art.bow,43,218,139,38,-123,0,123,14);
    box(-122,0,122,2,'#e0eaed');box(-117,3,117,2,'#727d8c');box(-116,7,110,5,'#414457');
    for(let i=0;i<9;i++){
     let x=-114+i*13;box(x,7,2,4,'#88919c');
     if(i%2===0)path([x,8,x+7,8,x+4,11,x-3,11],'#ffc46b')
    }
    box(-122,3,5,9,'#f5ac36');
    for(let i=0;i<11;i++)box(-121+((t*42+11*i)%121),0,4,2,'#7d8fa1');
    g.restore();
    const x=530-width,y=360;
    if(rail>.96){box(x-4,y+9,12,19,'#343345');box(x-7,y+28,18,4,'#1b1731')}
   }
   if(k>.85){
    box(518,341,8,3,'#f2843c');box(518,341,6,2,'#fff8ac');
    if(sin(6*t)>.03)glow(521,343,11,'#ffad40da')
   }
 }
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const u=prep;
 scene.EveningScene.draw(g,clock,light,u);
 // Both ships share a single fixed runway baseline.
 g.save();g.translate(0,34);
 const baseX=747,baseW=447,baseH=baseW*210/405;
 g.save();g.beginPath();g.rect(0,0,960,403);g.clip();stamp(art.wb,baseX,411-baseH/2,baseW,baseH);g.restore();g.save();g.translate(0,15);catapult();g.restore();
 glow(baseX-38,216,14+3*sin(clock*7),'#fff09bd6');
 // The transport rises clear of the runway before it banks. Coordinates include the runway offset.
 function departure(){

   const lift=between(t,33.02,36.18);
   const turnAt=35.52,straight=38.12;
   {
    dust(215+132*(1-u),393,t-.82,1.1,5);
    dust(215,395,t-33.03,1.35,11);dust(215,391,t-33.62,1.14,-14);
   }
   const a=t>=turnAt?1:0;
   if(a<1){
    const px=215+132*(1-u)-10*lift,cy=339-151*(1-u)-220*lift-1.4*sin(clock*4)*(1-u+lift);
    g.save();g.globalAlpha=1-a;
    g.beginPath();g.rect(0,0,960,403);g.clip();
    stamp(art.medea,px,cy,338,169,false,.071*(1-u)-.057*u+.089*lift);
    if(lift>0||u<.9)glow(px+67,cy+5,18+sin(t*16)*5,'#ffe68bbb');
    g.restore()
   }
   if(a<=0||t>=42.2)return;
   const yaw=clamp((t-turnAt)/(straight-turnAt)),rear=clamp((t-straight)/1.83);
   const frame=round(yaw*60+rear*11);
   // Position, projected size and depth are keyed independently of the engine sound.
   // Projected centre of the sun in runway coordinates is (438,256).
   const keys=[
    [35.40,180,141,450],[35.75,170,116,441],[36.35,166,102,424],
    [36.91,189,107,387],[37.46,215,125,341],[38.12,258,149,276],
    [38.9,323,187,186],[39.8,386,224,99],[40.69,422,247,43],
    [41.38,435,254,18],[42.10,438,256,2],[42.4,438,256,1]
   ];
   let j=0;while(j<keys.length-2&&keys[j+1][0]<t)j++;
   const P=keys[max(0,j-1)],A=keys[j],B=keys[j+1],Q=keys[min(keys.length-1,j+2)];
   const dt=B[0]-A[0],v=clamp((t-A[0])/dt);
   const curve=i=>mix(A[i],B[i],smooth(v))+v*(1-v)*dt*((1-v)*(B[i]-P[i])/(B[0]-P[0])-v*(Q[i]-A[i])/(Q[0]-A[0]));
   let cx=curve(1),cy=curve(2),w=curve(3),h=w*190/304;
   const gone=between(t,40.88,41.91);
   const fire=between(t,36.8,37.69)*(1-between(t,39.51,41.1));
   g.save();g.globalAlpha=a*(1-gone);
   g.drawImage(art.turn,frame%8*368,Math.floor(frame/8)*230,368,230,cx-w/2,cy-h/2,w,h);
   if(fire>.02){
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=fire*(.45+.1*sin(32*t));
    const dx=-w*.065*sin(rear*PI+.52);
    glow(cx+dx,cy-w*.055,w*.129,'#ff671d80');g.restore()
   }
   g.restore();
   const flare=between(t,40.45,41.59)*(1-between(t,41.64,42.17));
   if(flare>0){
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.48*flare;
    glow(438,256,43,'#ffe899');
    g.translate(438,256);g.scale(1,.043);glow(0,0,97,'#fff8bb');g.restore()
   }
 }
 departure();
 if(t>=35.24&&t<=35.84){
   const pulse=hold(t,35.24,35.84,.3);
   g.save();g.globalCompositeOperation='lighter';g.globalAlpha=pulse*.68;
   g.translate(161+75*(t-35.52),148-74*(t-35.52));
   glow(0,0,72,'#ffbf4cbf');g.rotate(.08);g.scale(1,.058);glow(0,0,101,'#fffcbe');g.restore();
 }
 {
  g.save();g.translate(0,15);transfer(t);g.restore();
  g.save();g.globalAlpha=hold(t,1.9,32.4,1.1);
  runner(251+10*sin(t*.88),419,clock*.5,true,false);
  runner(558-39*between(t,5,15)+24*between(t,16,24),418,clock*.6,false,false);
  runner(349+9*(t-4),419,clock+.7,true,true);
  g.restore()
 }
 g.restore();
 // Sunset light and drifting embers.
 g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=light*.105;
 box(0,230,960,215,vertical(230,445,'#ffae5500','#ff8049','#ffc89400'));g.restore();
 box(0,389,960,151,vertical(389,540,'#0e113000','#14102755','#080a1bce'));
 for(let i=0;i<24;i++){
  const x=(1250+seed(i+3)*1030-t*(3+seed(i+72)*8))%1010-25,y=385+seed(i+15)*57+5*sin(t*.63+i);
  if(sin(t*2+i)>.12)box(x,y,3,1,'#ffcf8a9b')
 }
 function medallion(){
  // Haro peeks over the edge of Fraw's communication panel.
  const x=212,y=191-14*Math.abs(sin((t-24.9)*5.6));
  g.save();g.translate(x,round(y));g.rotate(.17*sin(t*5));
  ellipse(0,0,24,23,'#222132');ellipse(0,0,21,20,'#81ab4c');ellipse(-2,-4,18,14,'#bde66a');
  ellipse(-6,-14,7,3,'#e4f6a3');line(-19,0,-12,8,2,'#46633c');line(-12,8,15,8,2,'#46633c');line(15,8,20,1,2,'#46633c');
  for(let s of [-1,1]){
    ellipse(6+s*7,-4,2.6,4,'#332133');ellipse(6+s*7,-4,1.4,2.9,'#f34847');
    if(pressed&&t>26.33){line(18*s,-10,28*s,-23+9*sin(24*t),5,'#273033');line(18*s,-10,28*s,-23+9*sin(24*t),3,'#bfe06d')}
  }g.restore()
 }
 function portrait(side,idx,show,active=true){
  if(show<=0)return;
  const left=side<0,isF=idx>=6,isA=idx>=3&&!isF,name=isF?'フラウ・ボゥ':isA?'アムロ':'マチルダ';
  let color=isF?'#ffa59d':isA?'#76ecff':'#ffcf7b',shade=isF?'#aa4562':isA?'#246592':'#9a4432';
  const tease=idx===7||idx===8;
  g.save();g.translate(left?-366*(1-show):W+366*(1-show),0);
  if(!left)g.scale(-1,1);
  const shape=[-2,-3,385,-3,201,247,-2,247];
  path(shape,vertical(0,243,'#241839',shade,'#292549'),'#14192e',9);
  path(shape,null,'#fff2ce',3);
  g.save();g.clip();
  for(let j=0;j<23;j++){
    const x=round(500-((j*35+t*15)%520));
    path([x,0,x+10,0,x-175,245,x-190,245],'#ffffff0d')
  }
  glow(168,119,168,isA?'#57baff80':'#ffde7780');
  // Keep character right- and left-handedness independent of the panel direction.
  const jump=tease?6*Math.abs(sin((t-26.3)*7)):0;
  const dy=idx===4?6*(1-between(age,0,.17)):idx===2?6*(1-between(age,.51,.64)):0;
  const w=247+4*(active?1:0),x=idx===4?134:isF?120:139;
  g.save();g.translate(x,round(136+1.5*sin(t*3.5)+dy-jump));
  if(!left)g.scale(-1,1);if(idx===5)g.scale(-1,1);
  if(tease)g.rotate(-.025*sin(t*8));
  const row=Math.floor(idx/3),col=idx%3;
  g.drawImage(art.faces,col*418+1,row*418+4,416,406,-w*.5,-w*.49,w,w*.98);
  if(idx===3&&!(cue?.[2]===1&&t>=cue[0]+.08&&t<cue[1]-.18&&Math.floor((t-cue[0])*8)%3!==0)){
    g.save();g.translate(w*((186-1)/416-.5),w*.98*((668-422)/406-.5));
    ellipse(0,0,7.8,5.4,'#fdbb90');line(-5.5,.6,-1,-.45,1.4,'#532329');line(-1,-.45,5.5,.85,1.4,'#532329');g.restore()
  }
  g.restore();
  if(!active)box(0,0,390,245,'#1c153639');
  if(isF)medallion();
  g.restore();
  line(383,0,199,246,3,color);
  line(387,3,329,80,3,color);
  path([0,212,224,212,199,247,0,247],active?'#101a32':'#151832');
  line(0,246,199,246,2,'#fff2ce');
  box(0,212,221,2,color);
  for(let i=0;i<3;i++)path([11+i*9,220,17+i*9,220,11+i*9,236,5+i*9,236],color);
  g.save();g.translate(114,229);if(!left)g.scale(-1,1);
  text(name,0,0,20,active?'#fff6df':color,'center',0,157);g.restore();
  if(active&&show>.97){
   const x=257-8*sin(5*t),y=166+9*sin(5*t);
   if(tease){
    for(let j=0;j<3;j++)line(210+15*sin(.5*j),70-j*9,220+27*sin(.5*j),75-20*j,4,'#ffe4a1')
   }else if((idx===2&&Math.abs(age-.67)<.18)||(idx===4&&age<.35)){
    glow(x,y,24,'#fffdcc');line(x-11,y,x+11,y,2,'#fffedc');line(x,y-14,x,y+14,2,'#fffedc')
   }
  }
  g.restore()
 }
 const cues=[
  [.93,2.84,1],
  [3.94,7.84,0],
  [7.94,9.28,0],
  [9.48,12.3,0],
  [12.6,14.51,1],
  [14.66,15.81,0],
  [15.92,16.76,1]
 ];
 const cue=cues.find(c=>c[0]<=t&&t<c[1]);
 function salute(){
  if(t<open||t>close+.12||age>1.05)return;
  const p=1-clamp((t-open)/(close-open)),k=pressed?1-between(age,.39,.84):1-between(t,close,close+.12);
  if(!k)return;
  const x=830,y=433;g.save();g.globalAlpha=k;
  const pulse=sin(9*t);
  glow(x,y,106,'#ffa82881');
  ellipse(x,y,60,60,'#171326');ellipse(x,y,56,56,'#64444a');ellipse(x,y,52,52,pressed?'#ffad35':'#131426');
  ellipse(x,y,47,47,pressed?'#ffe887':vertical(387,482,'#1f596a','#0b273f'));
  g.beginPath();g.arc(x,y,56,-PI*.5,-PI*.5+2*PI*(pressed?1:p));g.lineWidth=6;g.strokeStyle=pressed?'#fffce3':'#fff9bb';g.stroke();
  if(!pressed){ellipse(x+56*sin(2*PI*p),y-56*cos(2*PI*p),5,5,'#fff');}
  text('敬礼',x,y+1,32,pressed?'#40221b':'#fff9c5');
  g.beginPath();g.arc(x,y,64+(pressed?age*54:2*pulse),0,2*PI);g.strokeStyle=pressed?'#fffceb':'#ffea9bcc';g.lineWidth=2;g.stroke();
  g.restore()
 }
 {
   const almost=t<3.2||cue?.[2]===1||t>=16.4;
   const lip=cue?.[2]===0&&Math.floor((t-cue[0])*8)%3!==2&&t<cue[1]-.16;
   const talk=hold(t,2.58,24.17,.34);
   portrait(-1,pressed&&age>.47?2:lip?1:0,talk,!almost||age>.4);
   const blink=pressed&&t>26.42;
   portrait(1,blink?5:pressed?4:3,hold(t,.52,30.27,.31),almost||pressed);
   const tongue=pressed&&t>=26.3;
   portrait(-1,tongue?(t>27.68?8:7):6,hold(t,24.84,29.78,.24));
   salute();
   const fade=between(t,42.28,43.99);
   if(fade){g.globalAlpha=fade;box(0,0,W,H,'#000000')}
 }
 g.restore()
}
root.StageNineFarewellArt={draw,duration,open,close,tray,prepare:scene.EveningScene.init};
})(typeof window==='undefined'?globalThis:window);

})();
