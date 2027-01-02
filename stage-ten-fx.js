(function(root){
'use strict';
// All particle positions come from the scene clock. Replaying a save, pausing
// and running at different frame rates produce the same frame at time t.
root.createTenFX=function({ctx:g,W=1200,H=675}){
 const tau=Math.PI*2, {sin,cos}=Math;
 const sat=v=>Math.max(0,Math.min(1,v));
 const smooth=v=>{v=sat(v);return v*v*(3-2*v);};
 const frac=x=>x-Math.floor(x);
 const sprites={};
 function oval(c,x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill();
 }
 function tile(key,paint,size=96){
  if(!sprites[key]){
   const a=document.createElement('canvas');
   a.width=a.height=size;
   const c=a.getContext('2d');
   c.scale(size/96,size/96);
   paint(c);
   sprites[key]=a;
  }
  return sprites[key];
 }
 function halo(key,colors){
  return tile(key,c=>{
   const f=c.createRadialGradient(48,48,0,48,48,48);
   colors.forEach((color,i)=>f.addColorStop(i/(colors.length-1),color));
   c.fillStyle=f;c.fillRect(0,0,96,96);
  });
 }
 function light(x,y,w,h,sheet){g.drawImage(sheet,x-w,y-h,w*2,h*2);}
 // Scalloped clouds have a shaded crown and an illuminated underside.
 function cloud(i){
  return tile('cloud'+i,c=>{
   const [rim,body,cap,lit]=[
    ['#171221','#282332','#3e3949','#7f4741'],
    ['#661f2a','#c63816','#fb7e22','#ffea75'],
    ['#331927','#562633','#79403e','#ef662a']
   ][i];
   oval(c,48,50,38,32,rim);
   for(let j=0;j<8;j++){
    const a=j*tau/8,x=48+cos(a)*25,y=49+sin(a)*22,r=16+sin(7*j+1)*4;
    oval(c,x,y,r+2,r+2,rim);
    oval(c,x,y+1,r,r,body);
    oval(c,x-2,y-r*.15,r*.85,r*.76,cap);
    if(y>42)oval(c,x,y+r*.72,r*.69,r*.27,lit);
   }
   oval(c,47,48,28,23,body);
   oval(c,41,39,20,16,cap);
   oval(c,59,51,14,13,cap);
   oval(c,54,59,17,13,body);
   oval(c,39,58,15,10,body);
  });
 }
 function line(x,y,u,v,width,color){
  g.strokeStyle=color;g.lineWidth=width;
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 function curl(x,y,w,h,angle,heat){
  g.save();g.translate(x,y);g.rotate(angle);
  light(0,0,w,h,cloud(heat));
  g.restore();
 }
 function emberGlow(){
  return halo('ember',['#fff6a9','#ffad36df','#ff5a0a7e','#ff34082c','#ff210000']);
 }
 function flame(t,x,y,w,phase){
  const power=.93+.09*sin(t*28+phase)+.04*cos(t*44-phase);
  light(x,y-w*.28,w*1.65,w*1.4,emberGlow());
  // Flames stream past the wing towards the hot end of the smoke trail.
  for(let i=0;i<5;i++){
   const u=i-2,dx=x+u*w*.24,dy=y+sin(i*4+phase)*w*.1;
   const k=power*w*(1.18-.14*Math.abs(u))*(1+.28*sin(21*t+3*i+phase));
   const wiggle=w*sin(16*t+phase+2*i)*.24;
   for(let j=0;j<3;j++){
    const len=k*(1-j*.25),rad=w*(.29-j*.073);
    g.fillStyle=['#ed3717','#ff9717','#fff391'][j];
    g.beginPath();g.moveTo(dx-rad,dy);
    g.quadraticCurveTo(dx-rad+wiggle,dy-len*.5,dx+len*.66+wiggle,dy-len);
    g.quadraticCurveTo(dx+len*.4,dy-len*.27,dx+rad,dy);
    g.quadraticCurveTo(dx,dy+rad*1.4,dx-rad,dy);g.fill();
   }
  }
  oval(g,x,y,w*.33,w*.13,'#ffffdb');
 }
 function burn(t,x,y,w,angle){
  if(t<0||w<=0)return;
  g.save();
  const a=g.globalAlpha,k=w/300,heat=smooth(t/4.2);
  const ca=cos(angle),sa=sin(angle);
  const origins=[[-.348,-.003,0,.76],[.198,.013,.12,1],[.33,.035,2.1,.67]];
  for(const [u,v,start,weight] of origins){
   const age=t-start;
   if(age<0)continue;
   const px=x+w*(u*ca-v*sa),py=y+w*(u*sa+v*ca);
   for(let i=11;i>=0;i--){
    const life=frac(age*.58+i/12);
    if(life>age*.58)continue;
    const r=k*(13+34*life+12*heat)*weight;
    const dx=px+k*(143*life+life*life*86+sin(life*14+age*5+u)*life*22);
    const dy=py-k*((136+70*heat)*life+sin(life*12+age*6)*life*16);
    g.globalAlpha=a*.76*smooth(life*8)*smooth((1-life)*2.5);
    light(dx,dy,r*1.13,r,cloud(life<.18?2:0));
   }
  }
  for(const [u,v,start,weight] of origins){
   const age=t-start;
   if(age<0)continue;
   const px=x+w*(u*ca-v*sa),py=y+w*(u*sa+v*ca);
   const r=k*(23+18*heat)*weight*(.6+.4*smooth(age*5));
   g.globalAlpha=a;
   flame(age,px,py,r,u*31);
   for(let i=0;i<12;i++){
    const f=frac(age*(1.18+.28*sin(i*3))+i*.618);
    if(f>age*1.5)continue;
    const dx=px+k*f*(68+58*cos(i*1.7)),dy=py-k*f*(62+47*sin(i*2.3)+60*f);
    g.globalAlpha=a*(1-f*f);
    line(dx,dy,dx+3*k,dy-6*k,2*k,i%3?'#ff9934':'#fff7b4');
   }
  }
  g.restore();
 }
 function blast(t,x,y,r){
  if(t<0||t>=2.25)return;
  g.save();g.translate(x,y);
  const a=g.globalAlpha,fade=smooth((2.25-t)/.75);
  const bright=smooth((1.66-t)/.81),R=Math.max(0,r);
  const flash=smooth(1-t/.205);
  g.globalAlpha=a*fade;
  if(R>0){
   const arc=halo('fireball',['#fffefa','#fffcbe','#ffd660','#fd751c','#bc2320df','#ff651700']);
   g.globalAlpha=a*fade*(.28+.72*bright);
   light(0,0,R,R,arc);
   // The inner edge of the pressure wave follows the same radius as the hit test.
   g.globalAlpha=a*smooth((1.76-t)/.44);
   for(const [width,color] of [[19,'#ff541d4c'],[8,'#ffab4fbd'],[3,'#fffdd2']]){
    g.strokeStyle=color;g.lineWidth=width;
    g.beginPath();g.arc(0,0,R,0,tau);g.stroke();
   }
   for(let i=0;i<34;i++){
    const a0=i*2.4,sa=sin(a0),ca=cos(a0);
    const reach=R*(.73+.22*sin(3.1+i*17));
    const d=reach*(.68+.32*smooth(t*1.7));
    const len=R*(.07+.15*frac(i*.408));
    g.globalAlpha=a*bright*(.57+.4*cos(i*5));
    line(ca*(d-len),sa*(d-len),ca*d,sa*d,i%3?3:6,i%2?'#ffdf6b':'#fffad3');
   }
   // One rising column and two curling flanks, progressively cooling to ash.
   const lift=smooth((t-.4)/1.72),top=-R*(.38+.33*lift);
   for(let i=0;i<6;i++){
    const u=i/5,rad=R*(.27-.08*u+.028*cos(t*7+i));
    g.globalAlpha=a*fade*(.8+.2*u);
    curl(sin(i*2+t)*rad*.27,top*u,rad,rad,cos(i*3-t)*.84,t>1.55+i*.075?0:2);
   }
   for(let i=0;i<19;i++){
    const u=frac(i*.618+.03)*2-1,side=Math.abs(u);
    const rad=R*(.236+.034*cos(i*7.1+t*3)+.06*sin(i*2.4))*(1-.2*lift);
    const cx=u*R*(.53+.13*lift);
    const cy=top+R*(.17*side*side+.062*sin(i*21+t*3)+.08*(i%2));
    const angle=.56*sin(i*6.8-t)-u*.46;
    const cool=smooth((t-.62-.48*frac(i*.56))/.73);
    g.globalAlpha=a*fade;
    curl(cx,cy,rad*1.22,rad,angle,t>1.45+.42*frac(i*.68)?0:2);
    g.globalAlpha=a*fade*(1-cool);
    if(cool<1)curl(cx,cy,rad*1.22,rad,angle,1);
   }
   g.globalAlpha=a*fade*bright;
   light(0,top*.54,R*(.62-.27*lift),R*.54,emberGlow());
   light(0,0,R*.68,R*.43,emberGlow());
   // Ground-level curling debris.
   for(let i=0;i<12;i++){
    const u=(i-5.5)/5.5,d=R*u*.74,rad=R*(.16+.035*cos(t*5+i*12.1));
    g.globalAlpha=a*fade*(.55+.43*smooth(t*2));
    curl(d,R*.13+rad*sin(i*17+t)*.3,rad*1.3,rad,sin(i*2+t)*.58,t>1.4+u*.31?0:2);
   }
   for(let i=0;i<31;i++){
    const k=frac(i*.677),u=frac(i*.573)*2-1;
    const dx=R*u*(.68+.26*k);
    const dy=R*(-(.32+.57*k)*(1-u*u)+.45*(t-.5)*(t-.5));
    g.globalAlpha=a*fade*(.52+.42*k);
    line(dx,dy,dx+u*8,dy+(t-1)*11,1.6+k*2,i%4?'#ffb640':'#fff6ab');
   }
  }
  if(t<.48){
   g.globalAlpha=a*smooth(1-t/.48);
   light(0,0,Math.max(160,R*1.8),Math.max(125,R*1.8),emberGlow());
   light(0,0,W*.84,16+42*flash,halo('shock',['#ffffff','#fff8d8ab','#ffdb8300']));
  }
  if(flash>0){g.globalAlpha=a*flash;g.fillStyle='#fffde9';g.fillRect(-x,-y,W,H);}
  g.restore();
 }
 function jet(t,x,y,w,power){
  if(power<=0||w<=0)return;
  g.save();
  const p=sat(power),a=g.globalAlpha;
  const blue=halo('blue',['#fcffff','#b4fcffdf','#60c2ff88','#4190ff00']);
  for(const [u,v,scale] of [[-.32,.225,1],[-.14,.22,.78],[.255,.19,.9]]){
   const px=x+w*u,py=y+w*v;
   const len=w*scale*(.08+.31*p)*(.93+.08*sin(t*41+u*57));
   const rad=w*.062*scale;
   g.globalAlpha=a*p*.82;
   light(px,py+len*.33,rad*2.35,len*.86,blue);
   g.globalAlpha=a*p;
   for(const [m,color] of [[1,'#459fffad'],[.72,'#80ecffdb'],[.44,'#f9ffff']]){
    g.fillStyle=color;g.beginPath();g.moveTo(px-rad*m,py);
    g.quadraticCurveTo(px-rad*m*.9,py+len*.32,px,py+len*(.41+.59*m));
    g.quadraticCurveTo(px+rad*m*.9,py+len*.32,px+rad*m,py);g.fill();
   }
   for(let i=0;i<4;i++){
    const f=frac(t*3.4+i*.27),dx=px+cos(i*7+u*35)*rad;
    g.globalAlpha=a*p*(1-f);
    line(dx,py+len*f,dx,py+len*f+len*.23,2,'#a5efff');
   }
  }
  g.restore();
 }
 return {burn,blast,jet};
};
})(window);
