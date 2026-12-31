(function(root){
'use strict';
const DOME=8.4, RAID=50, CLIMB=4.2;
const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
const mix=(a,b,t)=>a+(b-a)*t;
root.createStageTen=function(api){
 const {W,H,ctx,images,sprite}=api;
 const city=root.createTenCity({...api,raidTime:RAID});
 const combat=root.createTenCombat({...api,finish,roofY:(x,ahead)=>city.roofY(s,x,ahead)});
 let s;
 function reset(){
  s={phase:'dome',age:0,t:0,scroll:0,kills:0,buildings:city.initial()};
 }
 function start(phase){
  s.phase=phase;s.t=0;
  const p=api.player();
  p.melee=null;p.backBoost=0;
  api.clearFront();api.clearInput();api.resetTrail();
 }
 function begin(part){
  const p=api.player();
  p.x=176;p.y=305;
  start(part==='raid'||part==='gaw'?part:'dome');
  if(s.phase!=='dome')s.age=DOME+(s.phase==='gaw'?RAID+CLIMB:0);
 }
 function respawn(){
  const p=api.player();p.x=160;p.y=245;p.melee=null;
  api.resetTrail();
 }
 function afterMove(){
  const p=api.player(),bottom=Math.min(626,api.floor()-30);
  p.y=Math.max(48,Math.min(bottom,p.y));
  api.clampTarget(48,bottom);
  if(s.phase==='raid')city.constrain(s,p,22,28);
 }
 function finish(e){
  if(s.phase!=='gaw')return;
  s.gaw={x:e.x+e.width*.195,y:e.y+e.width*.008,w:e.width};
  start('ending');api.signal();
 }
 // The decoy has led the Gaw past the stadium. The carrier's guns now
 // have a firing solution from the stern. All positions use the save clock.
 function target(t){
  const u=smooth((t-1.15)/2.85),rush=smooth((t-4.3)/1.75);
  return {x:mix(1030,322,u)+230*rush,y:132+54*u+132*rush,w:340-25*u};
 }
 const impacts=[3.48,3.83,4.18,4.64,4.96,5.22,5.55,5.72];
 function aftermath(prev){
  const t=s.t;
  for(let i=0;i<impacts.length;i++){
   const at=impacts[i];if(prev>=at||t<at)continue;
   const q=target(at);
   api.explode(q.x+[113,46,-30,82,-69,40,11,0][i],q.y+12*Math.sin(i*3.6),'#ffcb70',i===7?80:34,i===7?'ship':i%3?'silent':'explosion');
  }
  if(t>=8.3&&!s.done){s.done=true;api.complete();}
 }
 function update(dt){
  const prev=s.t,p=api.player();
  s.t+=dt;s.age+=dt;
  if(s.phase==='dome'){
   if(prev<7.4&&s.t>=7.4)api.closeDoor();
   if(s.t>=DOME){start('raid');p.inv=2;}
  }else if(s.phase==='raid'){
   city.update(s,dt);combat.update(s,dt);
   for(const e of api.enemies())if(!e.retreated)city.constrain(s,e,e.size*.3,e.size*.38);
   if(s.t>=RAID&&!p.dying){
    s.takeoff={x:p.x,y:p.y};start('climb');api.signal();
   }
  }else if(s.phase==='climb'){
   const u=smooth(s.t/CLIMB);
   p.x=mix(s.takeoff.x,214,u);p.y=mix(s.takeoff.y,285,u)-106*Math.sin(u*Math.PI);
   if(s.t>=CLIMB){start('gaw');p.inv=2;}
  }else if(s.phase==='gaw')combat.update(s,dt);
  else aftermath(prev);
 }
 function progress(){
  if(s.phase==='dome')return .08*s.t/DOME;
  if(s.phase==='raid')return .08+.55*clamp(s.t/RAID);
  if(s.phase==='climb')return .63+.05*s.t/CLIMB;
  if(s.phase==='gaw')return .68+.24*(s.gawMax?1-s.gawHP/s.gawMax:0);
  return .92+.08*clamp(s.t/8.3);
 }
 function zone(){
  if(s.phase==='dome')return 'ニューヤーク / 雨天野球場';
  if(s.phase==='raid')return s.t<21?'市街地 / 絨毯爆撃':s.t<31?'市街地 / ザク隊':s.t<46?'市街地 / シャア専用ザク':'市街地 / 誘導開始';
  return s.phase==='climb'?'上昇中':s.phase==='gaw'?'上空 / ガウ誘導':'ホワイトベース / 反撃';
 }
 function sky(t){
  ctx.drawImage(images.stage10_sky.im,0,0,W,H);
  // Thin low cloud, moving independently of the lights far below.
  const a=images.stage6_clouds;
  for(let i=0;i<3;i++){
   const x=1510-(t*(26+i*8)+565*i)%1980;
   ctx.save();ctx.globalAlpha=.095+i*.032;
   ctx.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,x-280,512+i*55,554,148);ctx.restore();
  }
 }
 function climb(){
  const u=smooth(s.t/CLIMB),a=images.stage6_clouds;
  ctx.save();
  if(u<.62){
   ctx.translate(0,u*510);city.draw(s);ctx.translate(0,-u*510);
   const g=ctx.createLinearGradient(0,u*510-2,0,u*510+88);
   g.addColorStop(0,'#091a49');g.addColorStop(1,'#091a4900');
   ctx.fillStyle=g;ctx.fillRect(0,0,W,u*510+88);
  }
  if(u>.26){ctx.globalAlpha=smooth((u-.26)/.35);sky(0);ctx.globalAlpha=1;}
  for(let i=0;i<6;i++){
   const f=u*2-.3-i*.116,y=f*1000-350;
   if(y>H||y< -410)continue;
   ctx.globalAlpha=.54;ctx.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,(i%2?355:-130)-f*150,y,1110,400);
  }
  ctx.restore();
 }
 function salvo(t,q){
  for(const at of impacts.slice(0,3)){
   const age=t-at;
   if(age<-.23||age>.17)continue;
   for(const dy of [-7,7]){
    ctx.save();ctx.globalAlpha=clamp((.17-age)*8);
    ctx.shadowColor='#ff398c';ctx.shadowBlur=20;
    ctx.beginPath();ctx.moveTo(755,355+dy);
    const u=clamp((age+.23)/.22);
    ctx.lineTo(mix(755,q.x+50,u),mix(355,q.y,u)+dy);
    ctx.lineWidth=11;ctx.strokeStyle='#ff398c';ctx.stroke();
    ctx.lineWidth=4;ctx.strokeStyle='#fffbff';ctx.stroke();ctx.restore();
   }
  }
 }
 function ending(){
  const t=s.t,q=target(t);
  if(t<1.18){
   sky(s.age-DOME-RAID-CLIMB);
   sprite('stage6_gaw',s.gaw.x-140*t,s.gaw.y+30*t,s.gaw.w);
  }else{
   city.ambush(t);
   if(t<5.8){
    ctx.save();ctx.translate(q.x,q.y);
    if(t>4.12){ctx.rotate(.53*smooth((t-4.12)/1.3));ctx.scale(-1,1);}
    sprite('stage6_gaw',0,0,q.w,1-smooth((t-5.52)/.28));ctx.restore();
    salvo(t,q);
   }
  }
  const fade=1-clamp(Math.abs(t-1.18)/.45);
  if(fade){ctx.fillStyle='rgba(2,8,26,'+fade+')';ctx.fillRect(0,0,W,H);}
 }
 function drawBackdrop(){
  ctx.save();
  if(s.phase==='climb')climb();
  else if(s.phase==='gaw')sky(s.t);
  else if(s.phase==='ending')ending();
  else city.draw(s);
  combat.drawBackdrop(s);ctx.restore();
 }
 function drawPlayer(alpha){
  const p=api.player();
  if(p.melee||p.missile||p.laser&&!p.shield)return false;
  const key=p.laser?'armedFlight':'flight';
  const f=root.StageSixSuitFrames[key][p.backBoost>0?4+Math.floor(s.age*10)%2:3];
  const k=57/f.bodyHeight;
  ctx.save();ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(images['stage6_'+key].im,f.sx,f.sy,f.sw,f.sh,p.x+(f.sx-f.bodyX)*k,p.y+28.5+(f.sy-f.bodyBottom)*k,f.sw*k,f.sh*k);
  ctx.restore();return true;
 }
 function caption(text,opacity,y=112){
  if(opacity<=0)return;
  ctx.save();ctx.textAlign='center';ctx.globalAlpha=opacity;
  ctx.font='bold 26px "Yu Gothic",sans-serif';
  const w=ctx.measureText(text).width+50;
  ctx.fillStyle='#040c22ce';ctx.fillRect((W-w)/2,y-32,w,46);
  ctx.fillStyle='#83eaff';ctx.fillRect((W-w)/2,y-32,4,46);
  ctx.fillStyle='#f3faff';ctx.fillText(text,W/2,y);ctx.restore();
 }
 function drawOverlay(){
  const t=s.t;
  ctx.save();
  if(s.phase==='dome'){
   if(t<3.15){
    ctx.globalAlpha=smooth(t/.38)*(1-smooth((t-2.5)/.65));
    ctx.textAlign='center';ctx.shadowColor='#010616';ctx.shadowBlur=8;
    ctx.font='bold 22px "Yu Gothic",sans-serif';ctx.fillStyle='#f6c46b';ctx.fillText('第 10 話',925,220);
    ctx.fillRect(796,211,67,2);ctx.fillRect(987,211,67,2);
    ctx.font='900 50px "Yu Mincho",serif';ctx.fillStyle='white';ctx.fillText('ガルマ散る',925,282);
   }else caption(t<5.93?'ニューヤーク市街地　雨天野球場':'ホワイトベース潜伏　ガンダム出撃',smooth((t-3.15)/.45)*smooth((DOME-t)/.4));
  }else if(s.phase==='raid'){
   for(const [at,text] of [[0,'絨毯爆撃　落下地点を避けろ'],[20.5,'ザク隊接近　廃墟を遮蔽に使え'],[30.8,'シャア専用ザクを引きつけろ'],[46,'シャア機、離脱　ガウ接近']]){
    const u=t-at;
    if(u>=0&&u<3)caption(text,smooth(u/.2)*smooth((3-u)/.4),79);
   }
  }else if(s.phase==='climb'){
   caption('ガウ接近　球場上空へ誘導せよ',smooth(t/.5)*smooth((CLIMB-t)/.5));
  }else if(s.phase==='gaw'&&t<4.4){
   caption('黄色い枠を狙い、ガウを引きつけろ',smooth(t/.25)*smooth((4.4-t)/.4),155);
  }else if(s.phase==='ending'){
   if(t<1)caption('誘導完了',smooth((1-t)/.25));
   if(t>2&&t<4.4)caption('ホワイトベース　後方より一斉射撃',smooth((t-2)/.2)*smooth((4.4-t)/.3),80);
   if(t>5.95)caption('ガウ撃墜　作戦完了',smooth((t-5.95)/.35));
  }
  ctx.restore();combat.drawOverlay(s);
 }
 reset();
 return {
  reset,begin,respawn,update,afterMove,drawPlayer,drawBackdrop,drawOverlay,
  filterDamage:(e,d)=>combat.filterDamage(e,s,d),onKilled:e=>combat.onKilled(e,s),
  blocks:(shot,friendly)=>city.block(s,shot,friendly),
  meleeLineClear:target=>!city.obstructed(s,api.player(),target),
  drawEnemy:e=>combat.drawEnemy(e,s),
  get progress(){return progress();},get zone(){return zone();},
  get locked(){return s.phase!=='raid'&&s.phase!=='gaw';},
  get hidden(){return s.phase==='dome'||s.phase==='ending';},
  saveState:()=>s,loadState:saved=>{s=saved;},
  snapshot:()=>({...s,targets:api.enemies().map(e=>({kind:e.stage10Kind,x:e.x,y:e.y,hp:e.hp}))})
 };
};
})(window);

