(function(root){
'use strict';
// The same SD artwork as the episode 10 trailer. Use the original transparent
// sheets so that the gestures, lighting and camera can follow the game clock.
Object.assign(root.StageTenArt,{
 hallActors:'assets/stage10-ballroom/actors.png',
 hallWar:'assets/stage10-ballroom/war.png',
 report:'assets/stage10-ballroom/radio-v485.webp'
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
 // Episode 10, 16:52–17:16. Sample both tracks from the same audio clock,
 // including after a seek. Frame zero starts at 16:52.
 // 0 closed, 1 narrow, 2 open, 3 rounded. Timed to syllables on the
 // 24 kHz dialogue track (1,000 samples/frame). Radio noise is not speech.
 const speech=[
  [29,2],[32,3],[35,1],[37,2],[40,0],
  [47,3],[49,0],[50,1],[52,3],[54,1],[56,3],[58,1],[60,3],[62,0],[63,1],[66,0],
  [81,2],[84,1],[86,2],[88,1],[90,3],[93,0],[95,1],[97,2],[99,1],[101,2],
  [103,1],[106,3],[108,1],[110,2],[113,0],
  [133,1],[135,3],[137,1],[139,3],[141,1],[143,3],[145,2],[148,1],[149,0],
  [165,3],[168,0],[170,2],[174,1],[175,2],[177,3],[179,1],[181,3],[183,1],[184,2],[186,1],[187,2],[190,1],[192,0],
  // The two spoken lines after the camera comes to rest.
  [283,2],[286,3],[288,1],[290,3],[293,1],[296,2],[298,1],[300,3],
  [302,0],[303,1],[306,0],[307,1],[309,2],[311,1],[312,0],
  [341,2],[344,1],[345,2],[347,3],[349,1],[351,3],[353,2],[355,1],
  [357,2],[359,1],[361,0],[362,3],[364,2],[366,3],[368,1],[369,0],
  // First monitor reply, the commander's report and the last reply.
  [407,2],[410,0],[411,1],[414,2],[417,1],[418,0],[420,1],[422,2],[425,1],[426,0],
  [449,3],[451,0],[452,1],[454,3],[456,1],[458,3],[460,1],[462,2],[464,1],
  [467,2],[469,1],[471,3],[474,1],[475,0],
  [488,1],[490,3],[493,1],[494,2],[496,1],[499,0],[500,3],[503,0],[504,2],
  [507,1],[509,3],[511,2],[514,1],[516,3],[518,2],[520,1],[521,0],
  [529,3],[531,1],[533,2],[536,1],[537,0],
  [551,3],[555,1],[558,2],[561,1],[562,0]
 ];
 const lips=new Uint8Array(576);
 for(let i=0;i<speech.length;i++){
  const [from,shape]=speech[i];
  lips.fill(shape,from,speech[i+1]?.[0]??576);
 }
 // Two distinct bursts of interference alternate on the original receiver.
 // The second reply has a closer camera and three shorter dropouts.
 const noise=new Uint8Array(576);
 for(const [start,pattern] of [[410,'11221212211'],[436,'112211'],[551,'121221'],[564,'12112'],[573,'121']]){
  for(let j=0;j<pattern.length;j++)noise[start+j]=Number(pattern[j]);
 }
 const frame=new Path2D('M0 0H552V345Z');
 const sill=new Path2D('M397 316L476 278L572 248V350H400Z');
 const display=new Path2D('M8 0H319Q327 0 327 9V213Q327 222 319 222H9Q0 222 0 213V9Q0 0 8 0Z');
 // The same portrait and cockpit artwork as preview-10. Anchor the camera
 // on the speaker's mouth, so changing a lip cell never shifts the face.
 function portrait(sheet,f,garma,x,y,k,angle){
  const blink=garma&&f>=429&&f<434;
  const col=blink?Number(f>=430&&f<433):lips[f],row=blink?2:noise[f]?3:Number(garma);
  g.save();
  g.translate(x,y);g.rotate(angle);g.scale(-k,k);
  g.drawImage(sheet,486*col,486*row,486,486,garma?-202:-277,garma?-274:-277,486,486);
  g.restore();
 }
 function cockpit(sheet,f){
  const approach=f<200,close=f<442&&!approach;
  const turn=approach?cue(f,110,124):cue(f,322,336);
  const push=approach?cue(f,19,195):close?cue(f,275,367):cue(f,443,540);
  const nod=sin((approach||close?turn:cue(f,515,541))*PI);
  const x=(approach?386-23*turn:close?382+11*turn:374)+6*push;
  const y=(approach?161:close?151:151)+nod*5+1.6*sin(f*.087);
  const k=(approach?.64+.045*turn:close?.79:.66)+push*.037;
  const tilt=approach?.015-.066*turn:close?-.08+.115*turn:-.035-.034*nod;
  g.drawImage(sheet,972,972,972,486,-52+turn*12,-21,688,362);
  box(approach?'#071a2d38':'#0a122873',0,0,554,330);
  if(!approach){
   g.save();g.translate(154,0);g.transform(1,0,-.4,1,0,0);
   box('#0e1829',0,-4,130,326);
   for(let i=0;i<3;i++){
    const top=i*93-15;
    box('#405267',5,top,119,86);box('#191924',9,top+4,111,78);
    box('#d99447',14,top+9,101,68);box('#f9c678',18,top+13,93,60);
    box('#724339',61,top+8,3,71);box('#724339',12,top+42,106,3);
   }
   g.restore();
   light(185,65,152,.22);
   box('#320e22',474,0,80,328);
   for(let r=0;r<6;r++)box('#69343c',475,3+r*57,80,53);
  }
  portrait(sheet,f,false,x,y,k,tilt);
  // The foreground edge of the cockpit overlaps the shoulder.
  g.fillStyle='#0e1729';g.fill(sill);
  g.lineWidth=7;g.strokeStyle='#10101b';g.stroke(sill);
  g.lineWidth=2.5;g.strokeStyle='#55647a';g.stroke(sill);
  // Brief reflection as the commander looks back towards the dome.
  const shine=cue(f,321,343);
  glint(x+54-76*shine,y-60+9*shine,.69*sin(PI*shine));
 }
 function receiver(sheet,f){
  const close=f>=542,elapsed=f-(close?542:373);
  box('#1e3440',0,0,554,346);
  g.save();g.translate(162,13);g.transform(1,-.075,.14,1,0,0);
  box('#415969',-15,-15,357,255);
  box('#101c2c',-10,-10,347,242);
  g.save();g.clip(display);
  if(f<395){
   // Power on at the radio cue, half a second before the first syllable.
   box(f<393?'#050d14':'#c7daca',0,0,327,222);
  }else{
   g.drawImage(sheet,972,972,972,486,-24,-6,488,265);
   box('#193d61b5',0,0,330,224);
   const nod=sin(PI*(close?cue(f,549,565):cue(f,405,418)));
   portrait(sheet,f,true,173+nod*2,(close?145:143)+nod*4,(close?.78:.62)+.018*cue(elapsed,0,48),.025+.032*nod);
   box('#75beec1b',0,0,327,222);
   if(noise[f]){
    const x=327*(noise[f]-1);
    if(close)g.drawImage(sheet,x,1944,327,222,-38,-25,403,274);
    else g.drawImage(sheet,x,1944,327,222,0,0,327,222);
   }
   for(let r=0;r<222;r+=4)box('#07143a1b',0,r,328,1);
  }
  g.restore();
  g.strokeStyle='#81aebc';g.lineWidth=2.6;g.stroke(display);
  for(let j=0;j<4;j++){
   box('#101e2b',210+j*32,246,27,13);
   box(j===0?'#61fbda':'#d5994a',213+j*32,248,21,7);
  }
  box('#091823',349,22,48,184);
  for(const r of [52,108,164]){
   g.fillStyle='#387779';g.beginPath();g.arc(371,r,15,0,2*PI);g.fill();
   const pressed=r===164&&f>=384&&f<395;
   g.fillStyle=pressed?'#bcffab':'#76d1a7';g.beginPath();g.arc(371,r-(pressed?1:5),12,0,2*PI);g.fill();
  }
  g.restore();
 }
 function report(t){
  const f=Math.floor(t*24);
  if(f<17||f>=200&&f<274||f>=576)return;
  const monitor=f>=373&&f<442||f>=542;
  // Leave the dome unobstructed during the pan. The second window stays
  // pinned at the top right through all three switches.
  const u=f<200?cue(f,16,20)*(1-cue(f,197,200)):cue(f,273,277);
  const corner=root.StageNineDialogue.cornerBounds(g,W,H);
  g.save();g.imageSmoothingEnabled=true;
  g.translate(corner.x,corner.y);
  g.scale(corner.w/552,corner.h/345);
  g.globalAlpha*=u;
  g.clip(frame);
  const sheet=images.stage10_report.im;
  if(monitor)receiver(sheet,f);else cockpit(sheet,f);
  g.beginPath();g.moveTo(0,0);g.lineTo(552,345);
  g.lineWidth=10;g.strokeStyle='#040d20';g.stroke();
  g.lineWidth=5;g.strokeStyle=monitor?'#8bdaff':'#ffb265';g.stroke();
  g.restore();
 }
 return {memory,char,report};
};
})(window);
