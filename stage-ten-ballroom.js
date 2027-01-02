(function(root){
'use strict';
// The same SD artwork as the episode 10 trailer. Use the original transparent
// sheets so that the gestures, lighting and camera can follow the game clock.
Object.assign(root.StageTenArt,{
 hallActors:'assets/stage10-ballroom/actors.png',
 hallWar:'assets/stage10-ballroom/war.png',
 report:'assets/stage10-ballroom/radio-v480.webp'
});
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>sat(x)**2*(3-2*sat(x));
const cue=(t,a,b)=>ease((t-a)/(b-a));
const {sin,PI}=Math;
root.createTenBallroom=function({W,H,ctx:g,images}){
 const w=1200,h=675;
 function begin(){
  g.save();g.scale(W/w,H/h);
  g.imageSmoothingEnabled=true;
 }
 function box(color,x=0,y=0,b=w,d=h){g.fillStyle=color;g.fillRect(x,y,b,d);}
 function light(x,y,r,a=1,col='255,184,90'){
  if(a<=0)return;
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,'rgba('+col+','+sat(a)+')');
  grad.addColorStop(.38,'rgba('+col+','+sat(a*.39)+')');
  grad.addColorStop(1,'rgba('+col+',0)');
  g.save();g.globalCompositeOperation='lighter';box(grad,x-r,y-r,2*r,2*r);g.restore();
 }
 function glint(x,y,p){
  if(p<=0)return;
  light(x,y,30*p,.52*p,'246,220,170');
  box('#fffbe7',x-2,y-p*14,4,p*28);
  box('#fffbe7',x-p*11,y-1,22*p,3);
 }
 function person(sheet,cut,x,y,k){
  g.drawImage(images['stage10_hall'+sheet].im,...cut,x,y,cut[2]*k,cut[3]*k);
 }
 function memory(alpha){
  if(alpha<=0)return;
  begin();
  g.globalAlpha*=sat(alpha)*.54;
  person('Actors',[108,14,280,485],59,-504,4.77);
  g.restore();
 }
 function char(t){
  if(t<0)return;
  begin();
  const slide=1-cue(t,0,.2);
  g.translate(900+310*slide,78);
  const rim=new Path2D('M2 183L57 2H288V183Z');
  g.save();g.clip(rim);
  box('#260f25',0,0,290,185);
  for(let i=-9;i<18;i++)box('#721633',0,(i*19+t*26)%190,291,8);
  g.save();g.translate(301,0);g.scale(-1,1);
  person('War',[522,12,486,486],-6,-51,.61);g.restore();
  const v=cue(t,.51,.98);
  glint(166-60*v,65+17*v,sin(v*PI)*1.15);
  box('#effaff1c',0,(t*146)%185,292,9);
  g.restore();
  g.lineJoin='round';g.lineWidth=6;g.strokeStyle='#160e27';g.stroke(rim);
  g.lineWidth=2;g.strokeStyle='#ffb492';g.stroke(rim);
  g.restore();
 }
 // Source 16:52–17:16, 24 fps. Key changes measured from the source
 // animation. A negative cell leaves the street visible during the pan.
 const cells=[[0,-1],[17,0],[20,1],[23,2],[26,0],[29,2],[38,0],[41,2],[44,1],[47,2],[50,1],[56,0],[59,2],[65,1],[68,2],[71,0],[74,2],[77,0],[80,1],[83,2],[86,0],[89,1],[92,2],[95,0],[98,1],[101,2],[104,0],[107,2],[110,1],[113,3],[116,4],[119,5],[122,6],[125,7],[133,6],[136,7],[149,6],[151,7],[160,6],[163,7],[184,6],[187,7],[200,-1],[274,8],[324,9],[327,10],[330,11],[333,12],[373,13],[393,14],[395,15],[401,16],[404,17],[406,15],[408,17],[410,16],[421,17],[426,15],[429,16],[442,18],[443,19],[446,20],[449,18],[452,19],[455,20],[458,19],[461,18],[464,20],[467,18],[470,20],[473,19],[480,20],[483,18],[486,19],[489,20],[492,18],[495,19],[498,18],[501,20],[504,19],[507,20],[510,18],[515,20],[518,19],[524,20],[527,18],[530,19],[533,20],[542,21],[546,22],[549,23],[560,22],[564,23]];
 function report(t){
  const f=Math.floor(t*24);
  if(f<17||f>=576)return;
  let i=cells.length-1;
  while(i>0&&cells[i][0]>f)i--;
  const n=cells[i][1];
  if(n<0)return;
  const monitor=f>=373&&f<442||f>=542;
  const inAt=f<200?17:f<373?274:f<442?373:f<542?442:542;
  const outAt=f<200?200:f<373?373:f<442?442:f<542?542:576;
  const u=cue(f,inAt-1,inAt+3)*(1-cue(f,outAt-3,outAt));
  begin();
  g.globalAlpha=u;
  if(monitor){g.translate(.88*w,0);g.scale(-.88,.88);}
  g.translate(105*(1-u),0);
  const frame=new Path2D('M647 -2H1202V328Z');
  const sheet=images.stage10_report.im,x=n%5*512,y=Math.floor(n/5)*304;
  g.save();g.clip(frame);
  g.drawImage(sheet,x,y,512,304,648,0,552,328);
  // The original receiver flickers briefly when the connection opens.
  if(monitor){
   if(f>=410&&f<421||f>=436&&f<442||f>=551&&f<557||f>=564&&f<567||f>=573){
    for(let r=0;r<245;r+=4){
     const streak=Math.sin(r*.955+f*6.7)*Math.cos(r*.15-f*3);
     if(Math.abs(streak)<.32)continue;
     g.drawImage(sheet,x,y+r,512,4,648+streak*17,r*328/304,552,4.4);
     box('#d4f8ff32',698,r*328/304,530,1.7);
    }
   }
   for(let r=0;r<328;r+=4)box('#0009281a',648,r,560,1);
   box('#effaff1f',648,(t*175)%326,560,6);
  }
  g.restore();
  g.beginPath();g.moveTo(647,-2);g.lineTo(1202,328);
  g.lineWidth=7;g.strokeStyle='#040d20';g.stroke();
  g.lineWidth=2.5;g.strokeStyle=monitor?'#8bdaff':'#ffb265';g.stroke();
  g.restore();
 }
 return {memory,char,report};
};
})(window);
