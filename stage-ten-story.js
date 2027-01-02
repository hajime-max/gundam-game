(function(root){
'use strict';
const DISCOVERY=24,DOME=8.4,COMM=6.4,ENDING=1.6,COLLISION=8,SHOT=.7,FLIGHT=.32;
// The approved 24 fps sequence starts 72 frames before the 17:35 shot list.
// Allow .72 s for the batteries to move out before the first muzzle flash.
const CUE={salvo:(1114+72)/24-.72,radio:(2533+72)/24,rush:(3452+72)/24,
 memory:(4298+72)/24,pass:(4432+72)/24,blast:203.5,end:5232/24};
// The two jumps belong to the discovery cut only. Drive motion and
// impact from the same voice clock, even across a pause, save or slow frame.
const hops=[{launch:46/24,land:72/24,height:122},{launch:170/24,land:198/24,height:144}];
const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>{x=sat(x);return x*x*(3-2*x);};
const prepared=t=>Math.min(10,1+Math.floor((t+1e-6)/5));
const labels={dome:'ニューヤーク / 雨天野球場',zaku:'市街地 / ザク隊',discovery:'ドーム発見 / ガルマへの通信',turn:'背後からの追撃',raid:'市街地 / 囮作戦',
 orders:'攻撃準備',salvo:'背後からの一斉射撃',betrayal:'炎上するガウ / シャアの通信',rush:'ガウ特攻',fall:'ホワイトベース急上昇',blast:'爆風回避',aftermath:'ガウ墜落',ending:'ニューヤーク / 作戦完了'};
const WB={x:164,y:366,w:261};
root.createStageTen=function(api){
 const {W,H,ctx}=api;
 const city=root.createTenCity({...api,W:1550,firstPanelWidth:W,raidTime:60,blackout:true});
 const decoy=root.createTenDecoy({...api,drawBlock:city.drawBlock}),dome=root.createTenDome({...api,blackout:true}),hall=root.createTenBallroom(api);
 // Keep the full two-street map reachable when the common phone HUD overlays it.
 const flight=root.createTenFlight({...api,floor:()=>H,hudFloor:api.floor}),squad=root.createTenSquad({...api,drawBlock:city.drawBlock,drawWall:city.drawWall});
 const fx=root.createTenFX(api);
 const params=new URLSearchParams(location.search),route=params.get('stage10-test')==='1'?params.get('route'):null;
 let s,radio,waiting=0,retry=0;
 const movie=root.createStageNineDialogue?.(api,{id:'stage10',duration:CUE.end,source:'game-assets/video/stage10-garma-v488.mp4?v=488'});
 function syncMedia(){
  if(radio&&(s.phase!=='discovery'||!api.active()||api.muted()))pauseRadio();
  if(s.film)movie.sync(!s.done&&api.active(),api.muted());
 }
 function pauseMedia(){pauseRadio();movie?.pause();}
 function stopFilm(){
  if(s?.film){movie.close();s.film=null;}
 }
 function startFilm(position){
  if(!movie)return;
  s.screenTime=position;
  s.film={position};
  movie.bind(s.film);
  // Start synchronously on the signal or test button on mobile.
  syncMedia();
 }
 function resumeWithoutFilm(){
  // Only after repeated failed reloads. Never advance on a mere pause,
  // buffering delay, or a device asking for its first playback gesture.
  const origin=s.phase==='fall'?gaw():null;
  stopFilm();delete s.screenTime;
  if(s.phase==='orders')go('salvo');
  else if(s.phase==='betrayal')charge();
  else if(s.phase==='fall'){
   s.origin=origin;s.fallSpan=COMM;s.t=0;
  }else if(s.phase==='aftermath')finishFilm();
 }
 function prepareRadio(){
  if(!root.GameSound)return;
  radio??=root.GameSound.createVoice('game-assets/audio/stage10-discovery.wav?v=488',{clean:true,end:DISCOVERY});
  root.GameSound.preload(radio)?.catch?.(()=>{});
  api.prepareLand?.();
 }
 function pauseRadio(){
  if(radio&&(!radio.paused||radio.pending))radio.pause();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseMedia();});
 function beginDiscovery(){
  api.clearFront();api.clearFlightEffects();api.resetTrail();api.clearInput();controls.release();
  s.q.warning=false;s.q.barrage=null;s.q.shots=[];s.q.blasts=[];
  s.q.depart??={x:675,y:404};
  // Cut to a side view of the street where the commander broke off combat.
  // Frame only the foreground foundations at the new camera angle.
  const offset=Math.max(0,396-s.q.depart.y);
  s.q.buildings=s.q.buildings.filter(b=>b.base+offset>503&&b.base+offset<684&&b.x<W+135);
  for(const b of s.q.buildings)b.base+=offset;
  s.q.depart.y+=offset;
  // Extend the existing city to the left. Save the coordinates once so that
  // scrolling, a skip, or a resumed radio scene never repositions the ruins.
  if(!s.q.buildings.length){
   for(const [x,art,base,h] of [[96,9,629,178],[384,5,644,166],[842,6,622,194],[1127,3,637,181]])
    s.q.buildings.push({x,art,base,h,w:167,hp:8});
  }
  const first=Math.min(...s.q.buildings.map(b=>b.x));
  for(let x=first-282;x>-670;x-=282){
   s.q.buildings.push({x,art:x< -300?6:9,base:652,h:x< -300?154:170,w:153,hp:8});
  }
  go('discovery');waiting=retry=0;
  prepareRadio();
  if(radio)radio.currentTime=0;
 }
 function turn(){
  pauseRadio();s.turnShift=840-api.player().x;
  api.resetTrail();go('turn');
 }
 // Use decoded audio time so a slow frame or a resumed save cannot move the
 // speaker's portrait ahead of the voice. A missing track can't stall play.
 function discovery(before,dt){
  if(radio&&!api.muted()&&waiting<2){
   if(radio.ended&&radio.currentTime>=DISCOVERY-.02)s.t=DISCOVERY;
   else{
    retry-=dt;
    if(radio.paused&&!radio.pending&&retry<=0&&before<DISCOVERY-.01){
     retry=.32;
     try{radio.currentTime=before;radio.play().catch(()=>{});}catch{}
    }
    const at=radio.currentTime;
    s.t=!radio.paused&&at>before?at:before;
    waiting=s.t>before?0:waiting+dt;
   }
  }else pauseRadio();
  for(const hop of hops)if(before<hop.land&&s.t>=hop.land)api.land();
  if(s.t>=DISCOVERY)turn();
 }
 const controls=root.createTenControls(api,{jump,signal,skip,shoot,equip:()=>{if(s.phase==='zaku')api.equip();}});
 function reset(){
  pauseRadio();stopFilm();radio=null;controls.release();
  s={revision:5,phase:'dome',t:0,age:0,d:decoy.initial(),f:flight.initial(),q:squad.initial(),volley:0,
   scroll:0,turnShift:0,gawHP:100,ammo:1,stock:0,
   shots:[],launched:0,misses:0,nextShot:0,combat:0,flash:0,alt:0,jet:0,done:false};
 }
 function go(phase){
  s.phase=phase;s.t=0;
 }
 function begin(part){
  const p=api.player();p.melee=null;p.backBoost=0;
  api.clearFront();api.clearInput();api.resetTrail();
  if(['raid','orders','salvo','radio','gaw','fall'].includes(part)){
   p.x=840;p.y=s.f.top;api.resetTrail();beginDecoy();
   if(part==='orders'||part==='salvo'){s.d.t=25;signal(part==='salvo');}
   if(['radio','gaw','fall'].includes(part)){
    // Mid-battle test entry. Normal play always starts with one salvo.
    s.d.t=25;s.d.age=DOME+25;s.d.scroll=4290;s.stock=6;s.ammo=1;s.gawHP=50;
    s.d.zoom=.69;s.d.exit=1;go('rush');s.nextShot=SHOT-FLIGHT;
    if(part==='radio'&&movie){go('betrayal');startFilm(CUE.radio);}
    else{
     startFilm(CUE.rush+(part==='fall'?COLLISION:0));
     if(part==='fall'){s.t=6.3;s.gawHP=0;drop();}
    }
   }
  }else if(part==='discovery'){s.scroll=1100;p.x=195;p.y=s.f.top;beginDiscovery();}
  else if(['zaku','char','upper','passage'].includes(part))beginZaku(part==='char',part);
  else go('dome');
 }
 function beginZaku(red=false,entry='zaku'){
  const p=api.player();p.x=195;p.y=s.f.top;p.inv=0;
  if(entry==='upper')p.y=s.f.top=s.f.street;
  go('zaku');squad.begin(s.q,red);
  if(entry==='passage')p.y=s.q.buildings.find(b=>b.passage).base-46;
  flight.camera(s.f);api.resetTrail();
  if(red){s.scroll=860;prepareRadio();}
 }
 function beginDecoy(retry=false){
  // Start the preparation clock only once the camera has turned around.
  stopFilm();
  s.d=decoy.initial();s.ammo=1;s.stock=0;s.launched=0;s.misses=0;
  s.gawHP=100;s.combat=0;s.nextShot=0;s.shots=[];s.flash=0;
  api.player().inv=retry?1:0;
  go('raid');
 }
 function inCover(){return s.phase==='zaku'&&squad.sheltered(s.q,api.player(),s.f);}
 // Only a fresh A / Z / Space / mouse press fires a volley in this episode.
 function shoot(){
  if(s.phase!=='zaku'||!api.active()||api.player().dying||s.q.depart||inCover())return;
  const delay=api.volleyDelay();
  if(delay>.14&&s.reload>0)return;
  s.reload=delay;
  const first=api.shots().length;
  api.manualVolley(++s.volley);
  squad.reportShot(s.q,api.player());
  // Pick a firing angle once on the trigger, including the far and near
  // sides of the road. Never steer Vulcan rounds or rifle beams in flight.
  const facing=s.f.facing||1;
  const shots=api.shots(),targets=api.enemies().filter(e=>e.stage10Kind&&e.hp>0&&!e.retreated&&!(e.reveal>.29)&&!squad.sheltered(s.q,e));
  for(let i=first;i<shots.length;i++){
   const b=shots[i];
   if(b.kind!=='vulcan'&&b.kind!=='laser')continue;
   const target=targets.filter(e=>(e.x-b.x)*facing>5&&Math.abs(e.y-b.y)<(e.x-b.x)*facing*.73+e.size*.36&&Math.hypot(e.x-b.x,e.y-b.y)<=b.range+e.size*.36)
    .sort((a,c)=>(a.x-c.x)*facing)[0];
   if(!target)continue;
   const a=facing*Math.max(-Math.PI/5,Math.min(Math.PI/5,Math.atan2(target.y-b.y,(target.x-b.x)*facing)));
   const x=b.vx,y=b.vy;
   b.vx=x*Math.cos(a)-y*Math.sin(a);b.vy=x*Math.sin(a)+y*Math.cos(a);b.aimedBeam=true;
  }
 }
 function skip(){
  if(s.phase==='dome')beginZaku();
  else if(s.phase==='discovery')turn();
  else if(s.phase==='orders'){go('salvo');startFilm(CUE.salvo);}
  else if(s.phase==='betrayal'){startFilm(CUE.rush);charge();}
  else if(escaped()){startFilm(CUE.blast);go('blast');}
  else if(s.phase==='aftermath')finishFilm();
 }
 function escaped(){return s.phase==='fall'&&s.film&&s.alt>=s.safe&&s.screenTime>163;}
 function jump(){
  if(['zaku','turn','raid','salvo'].includes(s.phase))flight.toggle(s.f);
 }
 function signal(direct=false){
  if(s.phase!=='raid'||api.player().dying)return;
  s.ammo=s.stock=prepared(s.d.t);api.signal();
  s.nextShot=.72;
  go(movie&&!direct?'orders':'salvo');
  startFilm(direct?CUE.salvo:0);
 }
 function charge(){
  go('rush');api.warning();
 }
 function finishFilm(){
  stopFilm();api.score(3000);go('ending');
 }
 function respawn(){
  const left=s.phase==='raid'||s.phase==='salvo';
  flight.respawn(s.f,left);
  if(left){
   // A destroyed decoy cannot wait out the rest of the salvo while invincible.
   api.player().y=s.f.top;beginDecoy(true);s.reentry=true;
  }
  api.resetTrail();
 }
 function ship(){
  const u=s.phase==='salvo'?ease(s.t/.72):1;
  return {x:mix(-160,WB.x,u),y:WB.y-s.alt+Math.sin(s.age*2)*3,w:WB.w};
 }
 function gaw(ahead=0){
  if(s.phase==='raid'||s.phase==='salvo'){
   const z=s.phase==='salvo'?1-.31*ease((s.t+ahead)/.72):1;
   const y=s.d.gawY+s.f.camera;
   return {x:W-(W-s.d.gawX)*z,y:650-(650-y)*z,w:300*z,a:0,face:-1};
  }
  if(s.phase==='rush'){
   const turn=ease((s.t+ahead)/1.36),v=sat((s.t+ahead-1.36)/(COLLISION-1.36));
   if(s.film)return {x:935-597*Math.pow(v,1.5),y:350-34*Math.sin(Math.PI*v)-s.alt*ease((v-.6)/.4),
    w:315,a:-v*.08,face:1};
   return {x:mix(479,935,turn)-597*Math.pow(v,1.5),y:mix(314,350,turn)-78*Math.sin(Math.PI*turn)-34*Math.sin(Math.PI*v)-s.alt*ease((v-.6)/.4),
    w:mix(207,315,turn),a:Math.sin(turn*Math.PI)*.15-v*.08,face:-Math.cos(turn*Math.PI)};
  }
  if(s.film){
   const t=s.screenTime,close=ease(s.t/(s.fallSpan+CUE.pass-CUE.blast)),fall=sat((t-CUE.pass)/(CUE.blast-CUE.pass));
   const near=Math.min(s.origin.x,s.impact.x)-114;
   return {x:mix(s.origin.x,near,close)+(s.impact.x-near)*fall,
    y:mix(s.origin.y,337,close)+211*fall*fall+Math.sin(1.6*t)*4*(1-fall),
    w:315+32*close-75*fall,a:-.06-.08*close-.46*fall,face:1};
  }
  const u=sat(s.t/(s.fallSpan||COMM));
  return {x:mix(s.origin.x,s.impact.x,u*(2-u)),y:mix(s.origin.y,s.impact.y,u*(.21+.79*u)),
   w:315-43*u,a:-.06-.54*u,face:1};
 }
 function fire(){
  const combined=s.ammo>0;
  if(combined)s.ammo--;
  const from=ship(),q=gaw(FLIGHT);
  // Lock the trajectory on release, even if lift starts before impact.
  const offset=s.alt*1.25;
  s.shots.push({x:from.x+86,y:from.y+26,tx:q.x,ty:Math.max(37,q.y-offset),offset,
   age:0,combined,damage:combined?10:5});
  s.nextShot+=SHOT;s.launched++;
  api.tone(combined?148:105,.105,'sawtooth',.027);
 }
 function drop(){
  s.origin=gaw();s.killTime=s.t;
  const spare=sat((COLLISION-s.killTime)/4.5);
  s.impact={x:Math.min(s.origin.x-15,mix(438,606,spare)),y:548};
  s.safe=Math.round(mix(238,157,spare));
  // The shockwave reaches the ship's lower hull if the height is insufficient.
  s.radius=Math.hypot(s.impact.x-WB.x-72,s.impact.y-WB.y+s.safe-35);
  s.fallSpan=s.film?Math.max(COMM,CUE.blast-s.screenTime):COMM;
  s.shots=[];go('fall');if(!s.film)api.explosionSound(false);
 }
 function guns(dt){
  s.combat+=dt;
  if(s.combat+1e-6>=s.nextShot)fire();
  for(const b of s.shots){
   b.age+=dt;
   if(b.age<FLIGHT||b.resolved)continue;
   b.resolved=true;
   if(b.offset>46){s.misses++;s.missFlash=.6;continue;}
   s.flash=.17;s.gawHP=Math.max(0,s.gawHP-b.damage);
   if(s.phase==='salvo'&&s.gawHP<=50){
    s.d.warning=false;s.d.bursts=[];s.d.shots=[];s.d.warm=null;
    if(s.film){
     // Pull the decoy and the escorts out of danger during the transmission.
     // Leave the ammunition, shot cadence and HP at the actual combat values.
     s.d.exit=1;s.shots=[];go('betrayal');api.clearInput();
    }else charge();
   }else if(!s.gawHP){drop();return;}
  }
  s.shots=s.shots.filter(b=>b.age<FLIGHT+.16);
 }
 function lift(dt){
  const up=controls.lifting;
  s.jet+=((up?1:0)-s.jet)*Math.min(1,dt*11);
  s.alt=Math.max(0,Math.min(263,s.alt+(up?52:s.phase==='rush'?-92:0)*dt));
 }
 function fail(reason){
  if(s.done)return;
  s.done=true;pauseMedia();controls.release();api.fail(reason);
 }
 function update(dt){
  if(s.done)return;
  // A decoder stall, background tab or saved seek must never consume the
  // player's eight seconds. Substep impacts even on a slow phone.
  if(s.film){
   if(movie.unavailable){resumeWithoutFilm();return;}
   const now=s.film.done?CUE.end:s.film.position;
   let remaining=Math.min(.16,now-s.screenTime);
   while(remaining>1e-7&&s.film&&!s.done){
    const step=remaining>=.04-1e-7 ? .04 : remaining;
    s.screenTime+=step;advance(step);remaining-=step;
   }
   if(s.phase==='aftermath'&&s.film?.done&&s.screenTime>=CUE.end-.01)finishFilm();
   return;
  }
  advance(dt);
 }
 function advance(dt){
  const before=s.t,p=api.player();
  if(s.phase==='zaku'&&!p.dying){
   squad.checkRetreat(s.q);
   if(s.q.depart){beginDiscovery();return;}
  }
  s.t+=dt;s.age+=dt;
  s.flash=Math.max(0,s.flash-dt);s.missFlash=Math.max(0,(s.missFlash||0)-dt);
  if(s.reentry){s.reentry=false;p.inv=1;}
  if(s.phase!=='zaku')p.inv=Math.max(0,p.inv-dt);
  if(['zaku','turn','raid','salvo'].includes(s.phase)){
   if(p.dying>0){s.t=before;return;}
   flight.update(s.f,dt);
   s.scroll+=dt*(s.phase==='zaku'?77:136);
  }
  switch(s.phase){
   case 'dome':
    if(s.t>=DOME)beginZaku();break;
   case 'zaku':
    if(!s.q.charIn&&s.q.t<squad.join-4&&s.q.t+dt>=squad.join-4)prepareRadio();
    squad.update(s.q,dt,s.f);
    flight.camera(s.f);
    s.reload=Math.max(0,(s.reload||0)-dt);
    break;
   case 'discovery':discovery(before,dt);break;
   case 'turn':
    // Carry the movement target with the camera, keeping live direction and drag input.
    api.pan(s.turnShift*(ease(s.t/1.2)-ease(before/1.2)));
    if(s.t>=1.2)beginDecoy();
    break;
   case 'orders':
    if(s.screenTime>=CUE.salvo)go('salvo');
    break;
   case 'betrayal':
    if(s.screenTime>=CUE.rush)charge();
    break;
   case 'raid':case 'salvo':{
    const d=s.d;
    decoy.update(d,dt,s.f);
    flight.camera(s.f);
    if(p.dying>0)return;
    if(s.phase==='raid'){
     const count=prepared(d.t);
     if(count!==s.ammo)api.signal();
     s.ammo=count;
    }else{
     d.zoom=1-.31*ease(s.t/.72);
     guns(dt);
    }
    break;
   }
   case 'rush':
    s.d.exit=s.film?1:sat(s.t/1.25);lift(dt);
    if(s.t>=COLLISION){
     api.explosionSound(true);fail('ガウがホワイトベースに激突。上昇を少し待ち、砲撃を命中させよう。');
    }else guns(dt);
    break;
   case 'fall':
    lift(dt);
    if(s.t>=(s.fallSpan||COMM)){go('blast');if(!s.film)api.explosionSound(true);}
    break;
   case 'blast':
    lift(dt);
    if(s.t>=1.35&&s.alt<s.safe){fail('爆風がホワイトベースに直撃。ガウ撃破後、上昇を長押しして退避しよう。');break;}
    if(s.t>=2.35){if(s.film)go('aftermath');else finishFilm();}
    break;
   case 'ending':
    if(s.t>=ENDING){s.done=true;api.complete();}
    break;
  }
 }
 function message(){
  const target=s.phase==='zaku'?s.q:['raid','salvo'].includes(s.phase)?s.d:null;
  if(target?.highTime>1&&(target.warning||target.shots.some(b=>b.kind==='cross'||b.kind==='high')))return '対空集中砲火！ Bで降下';
  switch(s.phase){
   case 'zaku':return s.q.warning?'対空射撃！ Bで降下':s.q.charIn?'バズーカの爆風に注意':s.q.buildings.some(b=>b.alert&&b.ambush)?'廃墟から伏兵！':
    s.f.flying?'Bで降下':api.player().y<=s.f.street+10?'市街地の上端　Bで上空へ':s.t<6?'地上は上下2画面　↑で移動':'黄色い矢印の下を通過可能';
   case 'turn':return '後方からドップ接近！';
   case 'raid':return s.d.warning?'対空射撃！ Bで降下':s.d.wall?'ビルを上へ抜けろ':s.ammo===10?'全砲門、準備完了！':'一斉射撃は5秒ごとに1回増加';
   case 'salvo':return s.d.warning?'対空射撃！ Bで降下':'味方が砲撃中　引き続き回避！';
   case 'rush':return s.alt>37||s.missFlash?'射線が高い！ 上昇を離せ':'ガウが特攻！ 撃破まで低空を維持';
   case 'fall':case 'blast':return s.alt>=s.safe?'安全高度に到達':'上昇を長押しして爆風をかわせ！';
   default:return '';
  }
 }
 function progress(){
  if(s.phase==='dome')return .10*sat(s.t/DOME);
  if(s.phase==='zaku')return .1+.12*sat(s.q.t/squad.join);
  if(s.phase==='discovery')return .22+.03*sat(s.t/DISCOVERY);
  if(s.phase==='turn')return .25;
  if(s.phase==='raid')return .26+.16*sat(s.d.t/45);
  if(s.phase==='orders')return .42;
  if(s.phase==='betrayal')return .60;
  if(s.phase==='salvo'||s.phase==='rush')return .42+.36*(1-s.gawHP/100);
  if(s.phase==='fall')return .78+.1*sat(s.t/(s.fallSpan||COMM));
  if(s.phase==='blast')return .88+.04*sat(s.t/2.35);
  if(s.phase==='aftermath')return .92;
  return .92+.08*sat(s.t/ENDING);
 }
 const art=root.createTenBattleArt({...api,city,flight,squad,decoy,dome,hall,fx,ship,gaw,WB,COMM,COLLISION,DOME,ENDING,message,hops,CUE});
 reset();
 return {
  reset,begin,update,respawn,shoot,jump,manual:true,nextPreview:true,afterMove(){},
  testPreview:route==='preview10'?10:route==='preview11'?11:0,
  drawPlayer(){
   flight.draw(s.f,s.f.facing===-1);
   if(!s.f.flying&&!s.f.falling){
    for(const b of s.q.buildings)if(root.TenStreets.inside(b,b.x,api.player()))city.drawWall(b,b.x);
   }
   return true;
  },drawEnemy:()=>true,
  drawBackdrop(){
   art.draw(s);
   // Keep the engine's weapon effects, options, capsules and player in world space.
   if(s.phase==='zaku'){ctx.save();ctx.translate(0,s.f.camera);}
  },
  drawOverlay(){if(s.phase==='zaku')ctx.restore();art.overlay(s);if(s.film)movie.draw();},
  filterDamage:(e,d)=>s.phase==='zaku'&&!squad.sheltered(s.q,e)?squad.filterDamage(s.q,e,d):0,
  get inCover(){return inCover();},
  get facing(){return s.f.facing||1;},
  onKilled(e){squad.killed(s.q,e);return true;},
  blocks:(b,friendly)=>s.phase==='zaku'&&squad.blocks(s.q,b,friendly),meleeLineClear:()=>false,
  get reporting(){return s.phase==='discovery';},
  get filmActive(){return !!s.film||s.phase==='ending'&&!!s.screenTime;},
  syncMedia,pauseMedia,gesture(){if(s.film)movie.gesture();},
  get locked(){return s.phase!=='zaku';},get hidden(){return s.phase!=='zaku';},
  syncControls(){
   const safeBlast=s.film&&s.phase==='blast'&&s.alt>=s.safe;
   controls.sync(escaped()?'aftermath':safeBlast?'ending':s.phase,!!s.film);
  },
  get piloting(){return ['zaku','turn','raid','salvo'].includes(s.phase);},
  get jumpCaption(){return s.f.flying?'降下':s.f.falling?'再噴射':'ジャンプ';},
  testKit:()=>({weapon:params.get('weapon')||'vulcan',options:Number(params.get('options'))||0}),
  get briefing(){
   if(route==='preview10')return '第9話の最後に流れるSD予告を再生してから、第10話のドーム潜伏へ進みます。';
   if(route==='preview11')return '第10話クリア後のSD予告「イセリナ、恋のあと」を再生します。';
   if(route==='orders')return '「ビーム砲開け」から通しで再生。一斉射撃中は回避、ガウ撃破後は上昇を長押し。';
   if(route==='radio')return 'シャアの通信から再生。ガウの特攻を迎え撃ち、撃破後に上昇。';
   if(route==='gaw'||route==='fall')return 'ガウ撃破後、上昇を長押し。早く上がると砲撃が外れる。';
   if(route==='raid'||route==='salvo')return '弾幕をかわし、攻撃合図で味方が一斉射撃。撃破後は上昇して爆風から逃げろ。';
   if(route==='discovery')return 'シャア専用ザクがドーム内のホワイトベースを発見し、ガルマと通信します。';
   if(route==='upper')return '市街地の2画面目の上端。下に歩くと下側の街区へ。Bで上空に出られます。';
   if(route==='passage')return '右に歩くと黄色い矢印の廃墟をくぐれます。窓越しに機体が見えます。';
   return '地上は縦2画面。A・Z・Space・左クリックで1回ずつ射撃。Bでジャンプします。';
  },
  get failureHint(){return s.phase==='zaku'?'短く飛んで機銃をかわし、敵の再装填を狙って撃とう。':'ドップの弾を引きつけて移動し、対空射撃の予告で降下しよう。';},
  get progress(){return progress();},get zone(){return labels[s.phase];},
  saveState:()=>s,loadState:data=>{
   controls.release();stopFilm();
   if(data?.phase==='opening'){reset();return;}
   if([3,4,5].includes(data?.revision)){
    if(data.revision===3){
     // Preserve damage already earned in v479 and retire only in-flight
     // shots using the obsolete fixed-time trajectories.
     if(data.phase==='zaku'){
      for(const e of api.enemies()){
       if(e.stage10Kind==='char'&&e.max===12){e.hp*=5;e.max=60;}
       if(e.stage10Kind)e.burst=null;
      }
      Object.assign(data.q,{shots:[],barrage:null,warning:false,crossReady:data.q.t+.6});
     }else if(data.phase==='raid'||data.phase==='salvo'){
      Object.assign(data.d,{shots:[],bursts:[],warm:null,warning:false,nextHigh:data.d.t+.6});
     }
     data.revision=4;
    }
    if(data.revision===4){
     // Keep old combat rows, including partially destroyed ruins. Fill in
     // the unseen blocks above them once, not on every load.
     data.revision=5;
     const q=data.q,d=data.d;
     q.seed??=root.TenStreets.seed();d.seed??=root.TenStreets.seed();
     const front=data.phase==='zaku',chase=['raid','salvo'].includes(data.phase);
     if(front||chase){
      const streets=root.TenStreets,field=front?q:d;
      for(const b of field.buildings)b.base??=650;
      const left=front?0:d.scroll;
      for(let i=0;i<2;i++){
       const n=(front?q.plot:d.index)+20+i;
       const fill=streets.district(field,n,left+i*streets.length,chase);
       field.buildings.push(...fill.filter(b=>b.base<335));
      }
     }
     data.f.street=root.TenStreets.top;
    }
    s=data;waiting=retry=0;
    if(s.film)movie.bind(s.film);
    s.f.facing??=1;
    s.q.hidden=inCover();
    if(s.phase==='discovery'||s.phase==='zaku'&&s.q.t>=squad.join-4)prepareRadio();
    return;
   }
   if(data?.revision===2){
    s=data;s.revision=5;
    if(s.phase==='zaku'){
     const red=s.q.charIn,depart=s.q.depart;
     s.q=squad.initial();
     if(depart)beginDiscovery();
     else{api.clearFront();squad.begin(s.q,red);if(red)prepareRadio();}
    }
    return;
   }
   reset();
   if(Array.isArray(data?.buildings)){
    // v477 used a different city, enemies and Gaw fight. Rebuild the
    // corresponding checkpoint, keeping the player's equipment and run stats.
    api.clearFlightEffects();
    const part=data.phase==='raid'?(data.t>=31?'char':'zaku'):
     ['climb','gaw'].includes(data.phase)?'raid':'dome';
    begin(part);
    if(data.phase==='dome')s.age=s.t=Math.min(DOME,Math.max(0,data.t||0));
    if(data.phase==='ending')go('ending');
    return;
   }
   // Only legacy trial saves have a fixed-arc runner. Keep the old ending if reached.
   if(['raid','salvo'].includes(data?.phase)){api.player().x=840;api.player().y=s.f.top;beginDecoy();}
   else if(data?.phase==='zaku')begin('zaku');
   else if(data){const d=s.d;Object.assign(s,data,{revision:5,d});}
  },
  snapshot:()=>({...s,filmStatus:s.film?movie.snapshot():null,radioAt:radio?.currentTime||0,radioPlaying:!!radio&&!radio.paused,targets:api.enemies().map(e=>({...e})),lifting:controls.lifting})
 };
};
})(window);
