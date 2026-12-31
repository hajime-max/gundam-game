(function(root){
'use strict';
// Stage 9 has one continuous battlefield and two different player machines.
// All clocks, positions and pending shells live in the run-store snapshot.
root.createStageNine=function(api){
 const farewell=root.createStageNineFarewell(api);
 const art=root.createNineArt(api),combat=root.createNineCombat(api,art.muzzleOffsets,art.carrierPose);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
 const blend=(a,b,t)=>a+(b-a)*t;
 const gear=['laser','missile','double','spread','hammer','javelin','javelinVertical','options','evolved','shield','rapid','equipmentHistory'];
 const DEFENSE=root.StageNineDialogue?.duration||198.625, DECK_WAIT=2.75, FUEL=12, SKY=1000;
 // Let the player reach full scroll without disappearing under the mobile HUD.
 const CEILING=170-SKY;
 const JUMP_DELAY=2.5,JUMP_PULSE=6;
 function jumpReady(){return s.phase==='counter'&&(!s.jumpDialogue||s.jumpDialogue.done);}
 function jumpPlaying(){return s.phase==='counter'&&s.jumpDialogue&&!s.jumpDialogue.done&&s.t>=JUMP_DELAY;}
 let s;
 function reset(){
  farewell.close();
  api.radio?.close();api.comms?.close();
  s={phase:'defense',t:0,age:0,top:396,bottom:635,camera:0,scroll:0,walk:0,moving:false,
   tank:{x:92,y:514},cannon:{x:168,y:430},shells:[],cooldown:0,retreat:null,garmaGone:false,
   fuel:FUEL,flying:false,falling:false,dropSpeed:0,grounded:0,lowFuel:false,
   defenseLosses:0,stowed:null,raidWave:0,dialogue:{position:0,duration:DEFENSE,started:false,done:false}};

 }
 function floor(){
  s.bottom=Math.min(635,api.floor()-30);
  s.top=Math.min(396,s.bottom-110);
 }
 // Bodies and target positions stay in world space. Ease into and out of
 // the tracking range, keeping the combat area centred while climbing.
 function track(){
  const ramp=x=>x<=-90?0:x>=90?x:(x+90)**2/360;
  const rise=ramp(s.top-90-api.player().y);
  s.camera=SKY-ramp(SKY-rise);
 }
 function place(p,x,y){p.x=x;p.y=clamp(y,s.top,s.bottom);}
 function begin(part='defense'){
  if(part==='gaw'){
   // Developer preview includes the last three seconds before the cut.
   part='defense';
   s.t=s.age=s.dialogue.position=root.StageNineDialogue.gawStart-3;
  }
  floor();
  const p=api.player();
  s.tank.y=s.bottom-22;
  s.cannon.y=s.top+32;
  p.hp=100;p.inv=part==='defense'?0:2;p.melee=null;p.backBoost=0;
  place(p,240,s.top+(s.bottom-s.top)*.54);
  if(part==='ending'){
   beginFarewell();return;
  }
  if(part==='defense'||part==='catapult'){
   if(part==='defense'){api.radio?.bind(s.dialogue);api.prepareDeckVoice();}
   s.stowed=Object.fromEntries(gear.map(k=>[k,p[k]]));
   for(const k of gear)p[k]=k==='equipmentHistory'?[]:k==='options'||k==='shield'?0:false;
   p.maxHp=100;
   if(part==='catapult'){s.age=DEFENSE;exchange();}
  }else{
   startIntercept(part==='garma');
   s.age=DEFENSE+s.t;
  }
  api.resetTrail();
 }
 function clearActions(){
  const p=api.player();
  p.melee=null;p.meleeCooldown=0;p.backBoost=0;p.inv=0;
  api.clearInput();api.resetTrail();
 }
 function startIntercept(leader=false){
  // bind() carries the prepared cut-in across the launch animation.
  if(leader)api.radio?.close();
  s.phase='counter';s.t=0;
  // Actual media completion, not elapsed game time, unlocks B.
  s.jumpDialogue=null;s.jumpPulse=0;
  if(!leader&&api.radio){
   s.jumpDialogue={position:0,duration:root.StageNineDialogue.jumpDuration,started:false,done:false};
   s.jumpPulse=JUMP_PULSE;
   api.radio.bind(s.jumpDialogue,'jump');
  }
  s.countCue=null;
  s.comms=newComms();s.supportIntense=leader;
  s.jumpCallPlayed=leader;
  s.sent=s.kills=leader?7:0;
  s.commandAt=leader?.5:null;
  s.formationKills={};
  prepareRadio();
 }
 // The newly edited pursuit recording mentions the transport at 19.80 s.
 // Start its entrance slightly earlier so it is visible on the spoken cue.
 const TRANSPORT_ENTRY=19.80-.35,ENTRY_ANIMATION=5.72;
 function newComms(){return {cue:null,queue:[],half:false,quiet:3,last:null};}
 function prepareRadio(){
  const a=s.comms;
  if(!a)return;
  if(a.cue)api.prepareComms?.(a.cue.id,...a.queue);
  if(s.phase!=='counter')return;
  // Fit the first reactions in the mobile voice cache before warming later kills.
  if(!s.jumpCallPlayed)api.prepareComms?.('001');
  if(!s.kills)api.prepareCountVoices?.(0,2);
  if(s.kills<1||s.countCue?.name==='stage9Count1')api.prepareComms?.('004');
  if(s.kills>0&&s.kills<7)api.prepareCountVoices?.(s.kills<3?1:2);
  if(s.kills>=5&&s.commandStart==null)api.prepareComms?.('018','022');
  if(s.commandStart!=null)api.prepareComms?.('033','036','030','031');
 }
 function queueLine(id){
  const a=s.comms;
  if(!a||!api.comms)return;
  if(a.cue){a.queue.push(id);return;}
  a.cue={id,position:0};
  api.comms.tick(a.cue,0,!!s.countCue);
 }
 function airTalk(dt){
  const a=s.comms;
  if(!a||!api.comms)return;
  if(a.cue){
   if(!api.comms.tick(a.cue,dt,!!s.countCue))return;
   const id=a.cue.id;
   a.cue=null;
   if(id==='004')s.supportIntense=true;
   if(id==='036'&&s.phase==='ending')s.fadeAt=Math.max(6,s.t);
   if(a.queue.length)queueLine(a.queue.shift());
   else a.quiet=2.5+Math.random()*3;
  }else if(s.phase==='counter'&&s.commandStart!=null&&!s.retreat&&!api.player().dying){
   a.quiet-=dt;
   if(a.quiet<=0){
    const id=a.last?(a.last==='030'?'031':'030'):(Math.random()<.5?'030':'031');
    a.last=id;queueLine(id);
   }
  }
 }
 function filterDamage(e,damage){
  const a=s.comms;
  if(a&&s.phase==='counter'){
   // Protect the next kill, whichever escort the player targets. A pause or
   // save holds the same radio cue, so neither can shorten this protection.
   if(e.escort&&s.kills===0&&a.cue?.id==='001')return 0;
   if(e.escort&&s.kills===5&&a.cue?.id==='004')return 0;
   if(e.stage9Kind==='garma'&&!a.half&&damage>0&&e.hp>0&&e.hp-damage<=e.max/2){
    a.half=true;queueLine('033');
   }
  }
  return combat.filterDamage(e,s,damage);
 }
 function fadeAt(){return s.fadeAt??(s.comms?.cue?Infinity:6);}
 function exchange(){
  api.radio?.close();
  const p=api.player();
  s.phase='swap';s.t=0;
  // Peel away from the front as Amuro launches. These are not the seven targets.
  s.outgoing=[];
  for(const e of api.enemies())if(e.hp>0&&!e.retreated&&e.raid&&e.y> -50){
   s.outgoing.push({...e,originX:e.x,originY:e.y,initialBank:e.bank,initialDepth:e.depth});
  }
  api.clearFront();s.shells=[];s.carrierShots=[];s.rings=[];s.tankSpark=0;
  s.cannon={x:p.x,y:p.y};
  s.departure={x:p.x,y:p.y};
  Object.assign(p,s.stowed);s.stowed=null;
  api.restoreStats();p.hp=100;
  s.fuel=FUEL;prepareDeck();
  clearActions();
 }
 function prepareDeck(){
  const p=api.player();
  s.deck={lip:-50,y:278,release:null};
  p.x=s.deck.lip-35;p.y=s.deck.y-art.suitHeight/2;
  api.prepareDeckVoice();
  api.radio?.prepareJump?.();
 }
 function launch(dt){
  const p=api.player(),deck=s.deck;
  // The entry animation and fall use game time. The hold ends on voice
  // completion, so pausing or slow audio decoding cannot trigger a jump.
  if(s.t>=DECK_WAIT&&deck.release===null&&api.deckVoiceFinished(deck,dt))deck.release=0;
  else if(deck.release!==null)deck.release+=dt;
  const release=deck.release||0,step=clamp(release/.45,0,1),fall=clamp((release-.45)/1.25,0,1);
  const lip=blend(-50,332,ease((s.t-1.06)/1.42));
  deck.lip=lip-394*ease((release-.45)/1.53);
  deck.falling=fall>0&&fall<1;
  deck.landed=fall>=1;
  // Keep the feet anchored to the rail until the suit clears the edge.
  p.x=blend(lip-35+45*step*step,408,1-(1-fall)**2);
  p.y=blend(deck.y-art.suitHeight/2,s.top+55,fall*fall);
  for(const e of s.outgoing||[]){
   e.x=e.originX+e.facing*s.t*176;e.y=e.originY-77*s.t-83*s.t*s.t;
   e.bank=blend(e.initialBank,-e.facing*.88,ease(s.t/.65));e.depth=e.initialDepth*(1-.75*ease(s.t/2.9));
  }
  s.cannon.x=blend(s.departure.x,168,ease(s.t/3.4));
  s.cannon.y=blend(s.departure.y,s.top+32,ease(s.t/3.4));
  if(s.t>3.4&&s.outgoing?.length)s.outgoing=[];
  if(deck.landed&&!deck.touched){deck.touched=true;api.land();}
  if(release<2.1)return;
  s.deck=null;startIntercept();s.cooldown=0;s.grounded=0;s.walk=0;s.moving=false;
  clearActions();p.inv=2;
 }
 // Keep the suit at its original screen position as the camera turns, then
 // let the normal input, collision and respawn paths run during the pursuit.
 function chase(dt){
  const r=s.retreat,p=api.player(),{W,H}=api;
  if(r.chasing&&p.dying>0)return;
  const start=r.entry??={x:p.x,y:p.y+s.camera,lift:s.camera};
  // Hold the turn while queued dialogue finishes, then track actual playback.
  const cue=s.comms?.cue;
  if(cue){
   const elapsed=cue.id==='036'?cue.position:0;
   s.chaseExtra=r.age+dt+TRANSPORT_ENTRY-ENTRY_ANIMATION-elapsed;
  }
  combat.escape(s,dt);
  if(s.garmaGone){beginLanding();return;}
  const t=r.age,finish=(s.chaseExtra??root.StageNineDopp.extra)+5.2;
  if(t<1.8){
   const u=ease((t-.34)/1.46);
   s.camera=t<1.21?start.lift:0;
   p.x=blend(start.x,W*.222,u);p.y=blend(start.y,H*.48,u)-s.camera;
  }else if(t<finish){
   if(!r.chasing){
    r.chasing=true;s.camera=0;p.x=W*.222;p.y=H*.48;
    api.clearDrops();api.clearInput();api.resetTrail();
   }
  }else{
   if(!r.exit){
    r.exit={x:p.x,y:p.y};r.chasing=false;
    api.clearInput();api.ceaseFire();
   }
   const u=ease((t-finish)/1.25);
   p.x=blend(r.exit.x,W*.27,u);p.y=blend(r.exit.y,H*.282,u);
  }
 }
 function beginLanding(){
  farewell.prepare();
  s.phase='ending';s.t=0;s.camera=0;
  s.flying=false;s.falling=false;s.moving=false;
  clearActions();api.ceaseFire();api.clearDrops();
  s.shells=[];s.rings=[];
  land();
 }
 function land(){
  // Pick up the chase camera without cutting back to the original battlefield.
  const p=api.player(),u=clamp(s.t/4.6,0,1);
  p.x=api.W*blend(.27,.42,1-(1-u)**2);
  p.y=blend(api.H*.282,Math.min(api.H*.743,s.bottom-14),ease((s.t-.72)/3.88));
  if(s.t>=fadeAt()+2&&!s.done)beginFarewell();
 }
 function beginFarewell(){
  api.radio?.close();api.comms?.close();
  api.clearFront();api.clearDrops();clearActions();
  s.phase='farewell';s.t=0;s.camera=0;
  s.farewell={position:0,pressedAt:null,done:false};
  farewell.prepare();
 }
 function update(dt){
  floor();
  s.t+=dt;
  if(s.phase==='farewell'){
   if(!s.done&&farewell.tick(s.farewell,dt)){
    s.done=true;
    farewell.close();
    api.complete();
   }
   return;
  }
  if(s.phase==='escape'&&s.retreat?.chasing&&api.player().dying>0){api.comms?.pause();return;}
  airTalk(dt);
  if(s.phase==='ending'){land();return;}
  if(s.phase==='escape'){chase(dt);return;}
  if(s.retreat&&!api.player().dying){
   farewell.prepare();
   s.phase='escape';s.t=0;s.flying=s.falling=false;
   s.shells=[];s.rings=[];queueLine('036');
   clearActions();api.ceaseFire();return;
  }
  // Match the 70 px/s ground pickups. Keep the camera moving through the
  // handoff without advancing the combat clock or changing input coordinates.
  s.scroll+=70*dt;
  if(s.phase==='swap'){launch(dt);return;}
  s.age+=dt;
  const p=api.player(),defense=s.phase==='defense';
  s.tank.y=s.bottom-22;s.cannon.y=s.top+32;
  if(!defense){
   if(s.jumpDialogue?.done&&s.jumpPulse>0)s.jumpPulse=Math.max(0,s.jumpPulse-dt);
   if(s.flying){
    s.fuel=Math.max(0,s.fuel-dt);
    if(s.fuel<=3&&!s.lowFuel){s.lowFuel=true;api.warning();}
    if(s.fuel===0)descend();
   }else if(!s.falling){
    const prior=s.grounded;
    s.grounded+=dt;
    const charge=Math.max(0,s.grounded-Math.max(prior,.5));
    s.fuel=Math.min(FUEL,s.fuel+charge*4);
    if(s.fuel>3)s.lowFuel=false;
   }
  }
  const first=s.countCue?.name==='stage9Count1',leader=s.commandStart;
  combat.update(s,dt);
  if(!defense&&s.comms){
   if(first&&!s.countCue){
    if(api.comms)queueLine('004');else s.supportIntense=true;
    api.prepareCountVoices?.(2);
   }
   if(s.kills>=5&&!s.comms.prepared){s.comms.prepared=true;prepareRadio();}
   if(leader==null&&s.commandStart!=null){
    queueLine('018');queueLine('022');prepareRadio();
   }
  }
  if(p.dying>0)return;
  if(defense&&(api.radio?s.dialogue.done:s.t>=DEFENSE-1e-7)){exchange();return;}
 }
 function descend(){
  s.flying=false;s.falling=api.player().y<s.top;
  s.dropSpeed=0;s.grounded=0;s.lift=false;
 }
 function flight(){
  if(!jumpReady()||api.player().dying>0||!api.gundamFlightUnlocked())return false;
  if(s.flying){descend();return true;}
  if(s.fuel<=0)return false;
  s.jumpPulse=0;
  s.lift=!s.falling;
  s.flying=true;s.falling=false;s.grounded=0;
  if(s.fuel<=3&&!s.lowFuel){s.lowFuel=true;api.warning();}
  return true;
 }
 function afterMove(dt,oldX,oldY){
  const p=api.player();
  if(s.phase==='escape'){
   const right=api.W*.45,low=95,high=Math.min(s.bottom,api.H-65);
   p.x=clamp(p.x,40,right);p.y=clamp(p.y,low,high);
   api.clampTarget(low,high,right);
   return;
  }
  if(s.falling){
   s.dropSpeed=Math.min(390,s.dropSpeed+680*dt);
   p.y=Math.min(s.top,oldY+s.dropSpeed*dt);
   if(p.y>=s.top){s.falling=false;s.grounded=0;api.land();}
   api.clampTarget(p.y,p.y);
  }else if(s.flying){
   // A tap lifts off smoothly. Any vertical input takes control immediately.
   if(Math.abs(p.y-oldY)>.001)s.lift=false;
   if(s.lift){
    p.y=Math.max(s.top-290,p.y-245*dt);
    api.clampTarget(p.y,p.y);
    if(p.y<=s.top-290)s.lift=false;
   }
  }
  const minY=s.flying||s.falling?CEILING:s.top;
  p.y=clamp(p.y,minY,s.bottom);
  // Trigger on actual ascent, never on a blocked B press or the launch movie.
  if(s.phase==='counter'&&s.flying&&!s.jumpCallPlayed&&p.y<oldY){
   s.jumpCallPlayed=true;
   queueLine('001');
  }
  track();
  api.clampTarget(minY,s.bottom);
  s.moving=Math.hypot(p.x-oldX,p.y-oldY)>.01;
  if(s.phase==='defense')s.reverse=p.x<oldX-.01;
  if(s.moving&&!s.flying&&!s.falling)s.walk+=dt;
 }
 function respawn(){
  const p=api.player();
  if(s.phase==='defense')p.hp=p.maxHp=100;
  if(s.phase==='escape'){p.x=api.W*.17;p.y=api.H*.48;return;}
  place(p,195,s.top+68);
  s.camera=0;s.lift=false;
  s.flying=s.falling=false;s.dropSpeed=0;s.grounded=0;
  s.cooldown=0;p.melee=null;
 }
 function shoot(){
  if(s.phase!=='defense'||api.player().dying>0||s.cooldown>0)return false;
  return combat.fire(s);
 }
 reset();
 return {
  reset,begin,update,afterMove,respawn,shoot,flight,
  filterDamage,
  onKilled:e=>combat.onKilled(e,s),
  hitTank(b){
   if(Math.hypot(b.x-s.tank.x,b.y-s.tank.y)>25)return false;
   s.tankSpark=.2;
   return true;
  },
  lost(){if(s.phase==='defense')s.defenseLosses++;},
  get defense(){return s.phase==='defense';},
  get counter(){return s.phase==='counter';},
  get jumpReady(){return jumpReady();},
  get jumpHighlight(){return jumpReady()&&s.jumpPulse>0;},
  get chasing(){return s.phase==='escape'&&!!s.retreat?.chasing;},
  get locked(){return s.phase==='swap'||s.phase==='escape'&&!s.retreat?.chasing||s.phase==='ending'||s.phase==='farewell';},
  get farewellActive(){return s.phase==='farewell';},
  drawFarewell:()=>farewell.draw(s.farewell),
  salute:event=>farewell.input(s.farewell,event),
  pauseFarewell:()=>farewell.pause(),
  get airborne(){return s.phase==='counter'&&!s.retreat&&(s.flying||s.falling)&&api.player().y<s.top;},
  get camera(){return s.camera;},
  get supplyY(){return s.top+(s.bottom-s.top)*.45;},
  get skyTop(){return -SKY;},
  get ceiling(){return CEILING;},
  get flying(){return s.flying;},
  get itemAlpha(){
   // Park uncollected drops while control is locked. They remain available
   // after landing without hanging motionless in front of the moving terrain.
   if(s.phase==='swap')return 1-ease(s.t/.7);
   if(s.phase==='counter'&&s.departure)return ease(s.t/.5);
   return s.phase==='escape'?1-ease(s.t/1.15):s.phase==='ending'?1-ease(s.t/1.4):1;},
  get sortie(){return s.phase!=='defense';},
  get musicGain(){
   if(s.phase==='farewell')return 0;
   if(s.phase==='defense')return api.radio?.audible?.18:1;
   return s.phase==='ending'?1-ease((s.t-fadeAt())/2):1;
  },
  get falling(){return s.falling;},
  get cooldown(){return s.cooldown;},
  get bonus(){return 3000+(s.defenseLosses===0?1000:0);},
  get zone(){if(s.phase==='farewell')return 'ミデア補給隊';return s.phase==='defense'?'ガンキャノン / 防衛 '+Math.max(0,Math.ceil((s.dialogue?.duration||DEFENSE)-(api.radio?s.dialogue?.position||0:s.t)))+'秒':s.phase==='swap'?'ガンダム出撃':s.phase==='ending'?'ミデアと合流':s.phase==='escape'?(s.retreat?.chasing?'ガルマ機 追撃':'ガルマ機 離脱'):s.commandStart!=null?'ガルマ専用ドップ':'ドップ撃墜 '+s.kills+' / 7';},
  get progress(){return s.phase==='ending'||s.phase==='farewell'?1:s.phase==='escape'?.99:s.phase==='counter' ? .54+.055*s.kills+(s.commandStart!=null?.05:0):s.phase==='swap' ? .54:Math.min(.54,.54*(api.radio?s.dialogue?.position||0:s.t)/(s.dialogue?.duration||DEFENSE));},
  drawBackdrop:()=>art.drawBackdrop(s),
  drawDialogue:()=>{
   if(s.phase==='defense')api.radio?.draw(art.carrierPose(s));
   else if(jumpPlaying())api.radio?.draw();
  },
  syncMedia(running,muted){
   if(s.phase==='farewell')farewell.sync(running,muted);
   api.radio?.sync(!!(running&&(s.phase==='defense'||jumpPlaying())),muted);
   if(!running||muted)api.comms?.pause();
  },
  dialogueStatus:()=>api.radio?.snapshot(),
  drawEnemy:e=>art.drawEnemy(e,s),
  drawPlayer:alpha=>art.drawPlayer(s,alpha),
  drawArtillery:()=>art.drawArtillery(s),
  drawOverlay:()=>art.drawOverlay(s),
  saveState:()=>s,
  loadState(saved){
   farewell.close();
   api.comms?.close();
   s=saved;floor();s.camera=0;
   if(s.phase==='farewell'||s.phase==='ending'||s.phase==='escape')farewell.prepare();
   if(s.phase==='defense'){s.dialogue??={position:Math.min(s.t,169.605),duration:169.625,started:s.t>0,done:false};api.radio?.bind(s.dialogue);}
   else if(s.phase==='counter'&&s.jumpDialogue&&!s.jumpDialogue.done)api.radio?.bind(s.jumpDialogue,'jump');
   else api.radio?.close(); // Earlier saves in flight must never be grounded or replay the order.
   if(s.phase==='defense'&&s.raidWave==null){
    // Replace the legacy ground waves only on an old first-half save.
    for(const e of api.enemies())if(e.stage9Kind&&e.stage9Kind!=='dopp')e.retreated=true;
    s.raidWave=0;
   }
   if(s.phase==='counter'&&s.sent==null){
    // v455 used time-based reinforcements. Keep an active leader and saved HP.
    const boss=s.deepGarma||api.enemies().find(e=>e.stage9Kind==='garma'&&e.hp>0);
    for(const e of api.enemies())if(e!==boss)e.retreated=true;
    s.shells=[];s.formationKills={};s.sent=s.kills=boss||s.retreat||s.garmaGone?7:0;
    if(s.garmaGone){beginLanding();return;}
    if(s.retreat){
     const r=s.retreat;
     Object.assign(r,{startX:r.x,startY:r.y+s.camera,startBank:r.bank||0,
      startFacing:r.facing,startDepth:r.depth||1,age:0,smoke:[],smokeClock:0});
    }
    if(boss)s.commandStart=s.t-4;
    else s.t=0;
   }
   if(s.phase==='counter'||s.phase==='escape')combat.restoreAircraft(s);
   if(s.phase==='counter'&&!s.comms){
    // Older saves have no radio playhead. Do not replay prior exchanges.
    s.comms=newComms();
    const boss=s.deepGarma||api.enemies().find(e=>e.stage9Kind==='garma');
    s.comms.half=!!boss&&boss.hp<=boss.max/2;
    s.supportIntense=s.kills>0&&s.countCue?.name!=='stage9Count1';
   }
   // Older saves do not record the jump. Skip it if flight is already under way.
   if(s.phase==='counter')s.jumpCallPlayed??=!!(s.kills||s.flying||s.falling||s.fuel<FUEL||s.commandStart!=null);
   prepareRadio();
   if(s.phase==='swap'){
    api.clearFront();
    if(!s.deck){s.t=0;s.outgoing=[];s.departure={x:s.cannon.x,y:s.cannon.y};prepareDeck();}
    else api.radio?.prepareJump?.();
   }
   if(s.phase==='escape'){
    s.flying=s.falling=false;
    if(s.retreat.age<1.21)s.camera=s.retreat.entry?.lift||0;
   }else if(s.phase==='ending')land();
   else if(s.flying||s.falling)track();
  },
  snapshot:()=>({...s,stowed:s.stowed?{...s.stowed}:null})
 };
};
})(window);
