(function(root){
'use strict';
root.StageSixArt={
 gawRetreat:'assets/sd-gaw-retreat-8frames-v2.png',
 wreckZaku:'assets/sd-zaku-ground-wreck.png',
 wreckBase:'assets/sd-magella-base-wreck.png',
 wreckTop:'assets/sd-magella-top-wreck.png',
 wreckDopp:'assets/sd-dopp-green-wreck.png',
 crashDopp:'assets/wreck-effects/dopp-crash-8frames.png',
 crashTop:'assets/wreck-effects/magella-top-crash-8frames.png',
 rageShoot:'assets/sd-gundam-stage6-frenzy-red-shooting-8frames-v2.png',
 rageMelee:'assets/sd-gundam-stage6-frenzy-red-melee-12frames-v2.png',
 rageJavelin:'assets/sd-gundam-stage6-frenzy-red-javelin-12frames-v2.png',
 tankDescent:'assets/sd-guntank-descent-vernier-8frames.png',
 clouds:'game-assets/backgrounds/stage6/cloud-bank-foreground.png',
 gaw:'assets/sd-gaw-assault-carrier.png',
 gawCannon:'assets/sd-gaw-distant-mega-particle-cannon-4frames.png',
 walk:'assets/sd-gundam-stage6-walk-8frames.png',
 flight:'assets/sd-gundam-stage6-vernier-8frames.png',
 armedWalk:'assets/sd-gundam-stage6-rifle-shield-walk-8frames.png',
 armedFlight:'assets/sd-gundam-stage6-rifle-shield-vernier-8frames.png',
 sky:'game-assets/backgrounds/stage6/wilderness-wide-sky.png',
 wilderness:'game-assets/backgrounds/stage6/wilderness-connected-ground-v4.png',
 rocks:'game-assets/backgrounds/stage6/trapezoid-rocks-atlas.png',
 magella:'assets/sd-magella-attack-side.png',
 magellaTop:'assets/sd-magella-top-flight-side.png',
 dopp:'assets/sd-dopp-green-anime-v4.png'
};
root.StageSixGawRetreatFrames=[{"sx":8,"sy":121,"sw":430,"sh":221},{"sx":468,"sy":122,"sw":408,"sh":200},{"sx":899,"sy":119,"sw":419,"sh":202},{"sx":1343,"sy":124,"sw":425,"sh":181},{"sx":8,"sy":553,"sw":430,"sh":193},{"sx":485,"sy":568,"sw":363,"sh":162},{"sx":975,"sy":590,"sw":278,"sh":122},{"sx":1462,"sy":613,"sw":185,"sh":86}];
root.createStageSix=function(api){
 const {W,H,ctx,images,sprite}=api,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const DOPP_SORTIE_LIMIT=8,DURATION=120,FLOOR=H-8,GROUND_TOP=Math.round(H*.48);
 const SUIT_FRAMES=root.StageSixSuitFrames={"walk":[{"sx":144,"sy":109,"sw":212,"sh":295,"bodyX":249.5,"bodyBottom":396,"bodyHeight":287},{"sx":580,"sy":120,"sw":193,"sh":287,"bodyX":648,"bodyBottom":400,"bodyHeight":281},{"sx":994,"sy":113,"sw":186,"sh":293,"bodyX":1071,"bodyBottom":399,"bodyHeight":287},{"sx":1399,"sy":112,"sw":203,"sh":294,"bodyX":1500,"bodyBottom":399,"bodyHeight":288},{"sx":160,"sy":500,"sw":199,"sh":292,"bodyX":247.5,"bodyBottom":785,"bodyHeight":285},{"sx":579,"sy":501,"sw":187,"sh":289,"bodyX":647,"bodyBottom":782,"bodyHeight":281},{"sx":972,"sy":496,"sw":215,"sh":294,"bodyX":1069,"bodyBottom":783,"bodyHeight":287},{"sx":1392,"sy":500,"sw":207,"sh":291,"bodyX":1494.5,"bodyBottom":784,"bodyHeight":285}],"flight":[{"sx":154,"sy":116,"sw":213,"sh":284,"bodyX":260.5,"bodyBottom":391,"bodyHeight":275},{"sx":544,"sy":105,"sw":228,"sh":312,"bodyX":669,"bodyBottom":380,"bodyHeight":276},{"sx":946,"sy":90,"sw":245,"sh":311,"bodyX":1081,"bodyBottom":365,"bodyHeight":275},{"sx":1384,"sy":90,"sw":220,"sh":311,"bodyX":1495.5,"bodyBottom":364,"bodyHeight":274},{"sx":106,"sy":515,"sw":289,"sh":263,"bodyX":205,"bodyBottom":771,"bodyHeight":256},{"sx":506,"sy":516,"sw":306,"sh":263,"bodyX":620,"bodyBottom":771,"bodyHeight":256},{"sx":960,"sy":499,"sw":238,"sh":315,"bodyX":1089,"bodyBottom":777,"bodyHeight":279},{"sx":1396,"sy":516,"sw":213,"sh":285,"bodyX":1499.5,"bodyBottom":792,"bodyHeight":277}],"armedWalk":[{"sx":145,"sy":108,"sw":272,"sh":297,"bodyX":250,"bodyBottom":397,"bodyHeight":290},{"sx":581,"sy":118,"sw":244,"sh":290,"bodyX":653,"bodyBottom":400,"bodyHeight":282},{"sx":995,"sy":113,"sw":241,"sh":295,"bodyX":1075,"bodyBottom":400,"bodyHeight":287},{"sx":1398,"sy":111,"sw":255,"sh":297,"bodyX":1500,"bodyBottom":400,"bodyHeight":289},{"sx":163,"sy":499,"sw":256,"sh":294,"bodyX":251,"bodyBottom":785,"bodyHeight":286},{"sx":579,"sy":501,"sw":248,"sh":292,"bodyX":653,"bodyBottom":785,"bodyHeight":285},{"sx":971,"sy":497,"sw":270,"sh":296,"bodyX":1068,"bodyBottom":785,"bodyHeight":289},{"sx":1390,"sy":500,"sw":269,"sh":293,"bodyX":1495,"bodyBottom":785,"bodyHeight":285}],"armedFlight":[{"sx":155,"sy":113,"sw":263,"sh":288,"bodyX":262,"bodyBottom":392,"bodyHeight":279},{"sx":542,"sy":104,"sw":276,"sh":315,"bodyX":670,"bodyBottom":380,"bodyHeight":276},{"sx":942,"sy":91,"sw":293,"sh":312,"bodyX":1081,"bodyBottom":364,"bodyHeight":273},{"sx":1383,"sy":90,"sw":265,"sh":313,"bodyX":1496.5,"bodyBottom":363,"bodyHeight":273},{"sx":106,"sy":514,"sw":322,"sh":265,"bodyX":232.5,"bodyBottom":772,"bodyHeight":258},{"sx":505,"sy":515,"sw":346,"sh":267,"bodyX":648,"bodyBottom":774,"bodyHeight":259},{"sx":961,"sy":499,"sw":286,"sh":318,"bodyX":1088,"bodyBottom":776,"bodyHeight":277},{"sx":1397,"sy":515,"sw":268,"sh":287,"bodyX":1500.5,"bodyBottom":793,"bodyHeight":278}]};
 const BURN_SECONDS=22,RECOVERY_SECONDS=1,MAX_CAMERA_LIFT=H*3;
 let randomVoiceSlots=0,once158Slot=1,played158=false;
 let rageMode=false,currentBattleVoice=null,randomVoiceClock=0,lastRandomVoice=null;
 const RAGE_FRAMES={"rageShoot":[{"sx":0,"sy":0,"sw":443,"sh":443,"bodyX":251,"bodyBottom":394.505,"bodyHeight":228.505},{"sx":443,"sy":0,"sw":443,"sh":443,"bodyX":670,"bodyBottom":394.505,"bodyHeight":241.505},{"sx":887,"sy":0,"sw":443,"sh":443,"bodyX":1116,"bodyBottom":400.505,"bodyHeight":258.505},{"sx":1330,"sy":0,"sw":443,"sh":443,"bodyX":1540,"bodyBottom":393.505,"bodyHeight":262.505},{"sx":0,"sy":443,"sw":443,"sh":443,"bodyX":280.5,"bodyBottom":783.505,"bodyHeight":234.505},{"sx":443,"sy":443,"sw":443,"sh":443,"bodyX":683.5,"bodyBottom":775.505,"bodyHeight":205.505},{"sx":887,"sy":443,"sw":443,"sh":443,"bodyX":1123,"bodyBottom":803.505,"bodyHeight":264.505},{"sx":1330,"sy":443,"sw":443,"sh":443,"bodyX":1532,"bodyBottom":818.505,"bodyHeight":250.505}],"rageMelee":[{"sx":0,"sy":0,"sw":362,"sh":362,"bodyX":169.5,"bodyBottom":307.67,"bodyHeight":199.67000000000002},{"sx":362,"sy":0,"sw":362,"sh":362,"bodyX":545.5,"bodyBottom":315.67,"bodyHeight":153.67000000000002},{"sx":724,"sy":0,"sw":362,"sh":362,"bodyX":903.5,"bodyBottom":329.67,"bodyHeight":161.67000000000002},{"sx":0,"sy":362,"sw":362,"sh":362,"bodyX":143.5,"bodyBottom":669.67,"bodyHeight":250.67000000000002},{"sx":362,"sy":362,"sw":362,"sh":362,"bodyX":524,"bodyBottom":645.67,"bodyHeight":254.67000000000002},{"sx":724,"sy":362,"sw":362,"sh":362,"bodyX":900.5,"bodyBottom":692.67,"bodyHeight":188.67000000000002},{"sx":0,"sy":724,"sw":362,"sh":362,"bodyX":147.5,"bodyBottom":1003.67,"bodyHeight":177.67000000000002},{"sx":362,"sy":724,"sw":362,"sh":362,"bodyX":537,"bodyBottom":1002.67,"bodyHeight":203.67000000000002},{"sx":724,"sy":724,"sw":362,"sh":362,"bodyX":913,"bodyBottom":988.67,"bodyHeight":166.67000000000002},{"sx":0,"sy":1086,"sw":362,"sh":362,"bodyX":168,"bodyBottom":1365.67,"bodyHeight":169.67000000000002},{"sx":362,"sy":1086,"sw":362,"sh":362,"bodyX":531,"bodyBottom":1364.67,"bodyHeight":166.67000000000002},{"sx":724,"sy":1086,"sw":362,"sh":362,"bodyX":899.5,"bodyBottom":1364.67,"bodyHeight":222.67000000000002}],"rageJavelin":[{"sx":0,"sy":0,"sw":362,"sh":362,"bodyX":172,"bodyBottom":320.67,"bodyHeight":179.67000000000002},{"sx":362,"sy":0,"sw":362,"sh":362,"bodyX":541.5,"bodyBottom":319.67,"bodyHeight":176.67000000000002},{"sx":724,"sy":0,"sw":362,"sh":362,"bodyX":912.5,"bodyBottom":321.67,"bodyHeight":242.67000000000002},{"sx":0,"sy":362,"sw":362,"sh":362,"bodyX":206.5,"bodyBottom":660.67,"bodyHeight":242.67000000000002},{"sx":362,"sy":362,"sw":362,"sh":362,"bodyX":502,"bodyBottom":660.67,"bodyHeight":203.67000000000002},{"sx":724,"sy":362,"sw":362,"sh":362,"bodyX":876,"bodyBottom":683.67,"bodyHeight":220.67000000000002},{"sx":0,"sy":724,"sw":362,"sh":362,"bodyX":125.5,"bodyBottom":1097.67,"bodyHeight":357.67},{"sx":362,"sy":724,"sw":362,"sh":362,"bodyX":553.5,"bodyBottom":1097.67,"bodyHeight":355.67},{"sx":724,"sy":724,"sw":362,"sh":362,"bodyX":894.5,"bodyBottom":1009.67,"bodyHeight":207.67000000000002},{"sx":0,"sy":1086,"sw":362,"sh":362,"bodyX":139.5,"bodyBottom":1350.67,"bodyHeight":264.67},{"sx":362,"sy":1086,"sw":362,"sh":362,"bodyX":490,"bodyBottom":1373.67,"bodyHeight":287.67},{"sx":724,"sy":1086,"sw":362,"sh":362,"bodyX":878,"bodyBottom":1402.67,"bodyHeight":250.67000000000002}]};
 const RANDOM_BATTLE_VOICES=[175,177,178,183,184,186].map(n=>'stage6Battle'+n).concat('stage6Battle152_1');
 let remains=[],finale=null,finaleWarmed=false;
 const GAW_RETREAT_FRAMES=root.StageSixGawRetreatFrames;
 const CRASH_FRAMES={"crashDopp":[{"sx":0,"sy":0,"sw":543,"sh":362,"bodyX":270.5,"bodyY":186,"bodyBottom":310,"bodyWidth":368},{"sx":543,"sy":0,"sw":543,"sh":362,"bodyX":791,"bodyY":198.5,"bodyBottom":316,"bodyWidth":339},{"sx":0,"sy":362,"sw":543,"sh":362,"bodyX":230.5,"bodyY":549.5,"bodyBottom":665,"bodyWidth":326},{"sx":543,"sy":362,"sw":543,"sh":362,"bodyX":757,"bodyY":576,"bodyBottom":699,"bodyWidth":303},{"sx":0,"sy":724,"sw":543,"sh":362,"bodyX":201,"bodyY":945.5,"bodyBottom":1068,"bodyWidth":283},{"sx":543,"sy":724,"sw":543,"sh":362,"bodyX":721,"bodyY":958.5,"bodyBottom":1063,"bodyWidth":269},{"sx":0,"sy":1086,"sw":543,"sh":362,"bodyX":259.5,"bodyY":1338,"bodyBottom":1438,"bodyWidth":370},{"sx":543,"sy":1086,"sw":543,"sh":362,"bodyX":794.5,"bodyY":1340,"bodyBottom":1437,"bodyWidth":392}],"crashTop":[{"sx":0,"sy":0,"sw":543,"sh":362,"bodyX":248,"bodyY":174.5,"bodyBottom":237,"bodyWidth":429},{"sx":543,"sy":0,"sw":543,"sh":362,"bodyX":762,"bodyY":189.5,"bodyBottom":265,"bodyWidth":397},{"sx":0,"sy":362,"sw":543,"sh":362,"bodyX":218,"bodyY":563.5,"bodyBottom":658,"bodyWidth":367},{"sx":543,"sy":362,"sw":543,"sh":362,"bodyX":726,"bodyY":593,"bodyBottom":710,"bodyWidth":299},{"sx":0,"sy":724,"sw":543,"sh":362,"bodyX":187.5,"bodyY":959.5,"bodyBottom":1073,"bodyWidth":264},{"sx":543,"sy":724,"sw":543,"sh":362,"bodyX":718,"bodyY":975.5,"bodyBottom":1066,"bodyWidth":303},{"sx":0,"sy":1086,"sw":543,"sh":362,"bodyX":222,"bodyY":1352,"bodyBottom":1414,"bodyWidth":379},{"sx":543,"sy":1086,"sw":543,"sh":362,"bodyX":755,"bodyY":1352.5,"bodyBottom":1413,"bodyWidth":385}]};
 let normalAirborne=false,battleVoiceFirst=false,battleVoiceMid=false,battleVoiceQueue=[];
 let cameraLift=0,coastAge=-1,groundBlasts=[],escort=null,formationIndex=0,gaw=null,gawVisits=0;
 let burnerPhase='ready',burnerTime=BURN_SECONDS,burnAge=0,fallVelocity=0,grounded=true,flightMix=0,liftRemaining=0,lastDt=0;
 const ROCK_FRAMES=[[151,267,235,89],[616,222,304,135],[1088,241,385,114],[52,756,409,71],[539,714,458,114],[1047,716,470,111]];
 let age=0,phase='battle',tankClock=3,doppClock=8,zakuClock=12,rockClock=5,completed=false;
 let rocks=[],tankCount=0,stats;
 const rank=()=>clamp((api.level?.()||1)-1,0,4);
 const height=()=>images.zaku?65*images.zaku.sh/images.zaku.sw*1.28:62;
 function reset(){finaleWarmed=false;finale=null;remains=[];randomVoiceSlots=0;once158Slot=1+Math.floor(Math.random()*2);played158=false;rageMode=false;currentBattleVoice=null;randomVoiceClock=0;lastRandomVoice=null;battleVoiceFirst=battleVoiceMid=false;battleVoiceQueue=[];escort=null;gaw=null;gawVisits=0;formationIndex=0;groundBlasts=[];coastAge=-1;cameraLift=0;resetBurner();age=0;phase='battle';tankClock=.7;doppClock=1.1;zakuClock=2.8;rockClock=5;completed=false;rocks=[];tankCount=0;stats={tanks:0,tops:0,dopps:0,zaku:0,missiles:0,dives:0};}
 function resetBurner(){normalAirborne=false;burnerPhase='ready';burnerTime=BURN_SECONDS;burnAge=fallVelocity=flightMix=liftRemaining=0;grounded=true;}
 function burnerStatus(){return {phase:burnerPhase,remaining:burnerTime,total:burnerPhase==='recharge'?RECOVERY_SECONDS:BURN_SECONDS,grounded};}
 function flightUnlocked(){return api.gundamFlightUnlocked?.()===true;}
 function activateBurner(){if(!flightUnlocked()||finale||burnerPhase!=='ready'||completed||api.player().dying>0||api.launching?.())return false;burnerPhase='active';burnerTime=BURN_SECONDS;burnAge=0;liftRemaining=grounded?.35:0;grounded=false;fallVelocity=0;api.clearVerticalTarget?.();return true;}
 function setCameraLift(next){next=clamp(next,0,MAX_CAMERA_LIFT);const delta=next-cameraLift;if(!delta)return;cameraLift=next;if(api.shiftView)api.shiftView(delta);else for(const list of [api.enemies(),api.bullets()])for(const e of list){e.y+=delta;for(const point of e.trail||[])point.y+=delta;}api.player().y+=delta;}
 function groundLane(index,pad=30){return clamp(GROUND_TOP+pad+25+(index%3)*(FLOOR-GROUND_TOP-pad*2-50)/2,GROUND_TOP+pad,FLOOR-pad);}
 function finishStoryLanding(){escort={phase:'waiting',x:-80,worldY:FLOOR-38,shot:1,move:0};coastAge=-1;grounded=true;fallVelocity=0;flightMix=0;}
 function beginCoast(){escort={phase:'waiting',x:-80,worldY:FLOOR-38,shot:1,move:0};coastAge=0;grounded=false;fallVelocity=0;flightMix=1;}
 function applyGravity(dt){const p=api.player();if(coastAge>=0){coastAge+=dt;p.x+=150*Math.exp(-coastAge/1.1)*dt;if(burnerPhase==='active'){coastAge=-1;}else{fallVelocity=Math.min(220,fallVelocity+75*dt);p.y+=fallVelocity*dt;if(p.y>=GROUND_TOP+cameraLift+height()/2){p.y=GROUND_TOP+cameraLift+height()/2;grounded=true;coastAge=-1;fallVelocity=0;}return;}}if(burnerPhase==='active'){fallVelocity=0;if(liftRemaining>0){const advance=Math.min(dt,liftRemaining);p.y-=38*advance;liftRemaining-=advance;}return;}if(grounded){fallVelocity=0;return;}fallVelocity=Math.min(400,fallVelocity+520*dt);p.y=Math.min(GROUND_TOP+cameraLift+height()/2,p.y+fallVelocity*dt);}
 function add(kind,x,y,hp,extra={}){const e={type:'zaku',stage6Kind:kind,x,y,hp,max:hp,size:kind==='magella'?60:kind==='top'?40:kind==='dopp'?42:65,age:0,shot:1.2,phase:Math.random()*6,paid:false,...extra};api.add(e);return e;}
 function markFirstAttack(){if(!battleVoiceFirst){battleVoiceFirst=true;battleVoiceQueue.push('stage6Battle069');}}
 function advanceBattleVoice(dt){
  if(currentBattleVoice){const c=currentBattleVoice;if(api.battleVoiceFinished?api.battleVoiceFinished(c,c.name,dt):!api.voiceBusy?.()){currentBattleVoice=null;if(c.name==='stage6Battle107')battleVoiceQueue.unshift('stage6Battle169','stage6Battle170');if(c.name==='stage6Battle170'){rageMode=true;randomVoiceClock=2+Math.random();}else if(RANDOM_BATTLE_VOICES.includes(c.name)||c.name==='stage6Battle158')randomVoiceClock=2+Math.random();}else return;}
  if(age>=DURATION||phase!=='battle')return;
  if(rageMode&&battleVoiceQueue.length===0&&api.player().dying<=0){randomVoiceClock-=dt;if(randomVoiceClock<=0){const choices=RANDOM_BATTLE_VOICES.filter(n=>n!==lastRandomVoice);randomVoiceSlots++;if(!played158&&randomVoiceSlots>=once158Slot){lastRandomVoice='stage6Battle158';played158=true;}else lastRandomVoice=choices[Math.floor(Math.random()*choices.length)];battleVoiceQueue.push(lastRandomVoice);}}
  if(battleVoiceQueue.length&&!api.voiceBusy?.()){const name=battleVoiceQueue.shift();currentBattleVoice={name};api.battleVoice?.(name);}
 }
 function fire(x,y,speed,count){if(api.bullets().filter(b=>b.stage6Bullet).length<48){markFirstAttack();api.fire(x,y,speed,count);}}
 function missile(x,y,turn,speed){
  if(api.bullets().filter(b=>b.stage6Missile).length>=16)return;
  const p=api.player(),angle=Math.atan2(p.y-y,p.x-x);stats.missiles++;markFirstAttack();
  api.addBullet({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,angle,r:5,type:'missile',stage6Missile:true,age:0,trail:[],turn,speed,damage:23});
 }
 function shell(e){
  if(api.bullets().filter(b=>b.stage6Shell).length>=8)return;
  markFirstAttack();const p=api.player(),x=e.x+e.face*31,y=e.y-14,flight=1.25+Math.min(.55,Math.abs(p.x-x)/1000),targetX=clamp(p.x,36,W-36),targetWorldY=clamp(p.y-cameraLift,GROUND_TOP+24,FLOOR-18),gravity=480;
  api.addBullet({x,y,vx:(targetX-x)/flight,vy:(targetWorldY+cameraLift-y)/flight-gravity*flight/2,r:6,type:'shell',stage6Shell:true,age:0,flight,gravity,impactX:targetX,impactWorldY:targetWorldY,damage:23});
 }
 function updateShell(b,dt){b.age+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt+b.gravity*dt*dt/2;b.vy+=b.gravity*dt;if(b.age<b.flight)return false;
  const x=b.impactX,y=b.impactWorldY+cameraLift;groundBlasts.push({x,worldY:b.impactWorldY,life:.24});if(Math.hypot(api.player().x-x,api.player().y-y)<60+(api.hitRadius?.()||13))api.hit(25,1,b);b.x=-200;return true;
 }
 function updateMissile(b,dt){
  b.age+=dt;b.trail.push({x:b.x,y:b.y});if(b.trail.length>12)b.trail.shift();
  if(b.age<1.05){const p=api.player(),target=Math.atan2(p.y-b.y,p.x-b.x),delta=Math.atan2(Math.sin(target-b.angle),Math.cos(target-b.angle));b.angle+=clamp(delta,-b.turn*dt,b.turn*dt);}
  b.vx=Math.cos(b.angle)*b.speed;b.vy=Math.sin(b.angle)*b.speed;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.age>5)b.x=-200;
 }
 function updateGaw(dt){
  if(!gaw&&gawVisits<3&&age>=26+gawVisits*36){gawVisits++;gaw={age:0,cloudX:W*.82,x:W*.82,worldY:Math.min(100,api.player().y-cameraLift-210),scale:.12,phase:'approach',clock:6,shots:0};}
  if(!gaw)return;const g=gaw;g.age+=dt;g.clock-=dt;
  if(g.phase==='approach'){const u=clamp(g.age/6,0,1);g.scale=.12+.88*u;g.x=g.cloudX-u*350;if(g.clock<=0){g.phase='rest';g.clock=.5;}}
  else if(g.phase==='rest'&&g.clock<=0){g.phase='charge';g.clock=1.4;const p=api.player();g.target={x:p.x,worldY:p.y-cameraLift};}
  else if(g.phase==='charge'&&g.clock<=0){g.phase='beam';g.clock=.85;g.shots++;}
  else if(g.phase==='beam'){const p=api.player(),ax=g.x-28,ay=g.worldY+12,dx=g.target.x-ax,dy=g.target.worldY-ay,len=Math.hypot(dx,dy)||1,travel=clamp((.85-g.clock)/.3,0,1),end=len*travel,t=clamp(((p.x-ax)*dx+(p.y-cameraLift-ay)*dy)/(len*len),0,1);if(t*len<=end&&Math.hypot(p.x-ax-t*dx,p.y-cameraLift-ay-t*dy)<16+(api.hitRadius?.()||13))api.hit(30,2,g);if(g.clock<=0){g.phase=g.shots<2?'hide':'depart';g.clock=g.shots<2?2.5:5;g.hideStartX=g.x;}}
  else if(g.phase==='hide'){const u=clamp(1-g.clock/2.5,0,1);g.x=g.hideStartX+(g.cloudX-g.hideStartX)*u;if(g.clock<=0){g.phase='hidden';g.clock=2;}}
  else if(g.phase==='hidden'&&g.clock<=0){g.phase='reveal';g.clock=2.5;}
  else if(g.phase==='reveal'){g.x=g.cloudX-350*clamp(1-g.clock/2.5,0,1);if(g.clock<=0){g.phase='rest';g.clock=.5;}}
  else if(g.phase==='depart'){g.x+=70*dt;g.scale=Math.max(.1,g.scale-dt*.16);if(g.clock<=0)gaw=null;}
 }
 function drawCloud(x,worldY,width,alpha=1){const a=images.stage6_clouds;if(!a)return;const y=worldY+cameraLift,h=width*a.sh/a.sw;if(y+h/2<0||y-h/2>H)return;ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,x-width/2,y-h/2,width,h);ctx.restore();}
 function drawSkyClouds(){for(let row=0;row<4;row++){const worldY=90-row*650;for(let i=0;i<2;i++){const x=((i*760+row*170-age*10)%(W+500)+W+500)%(W+500)-200;drawCloud(x,worldY,420+row*30,.65);}}}
 function drawGawCloud(){if(gaw&&!finale)drawCloud(gaw.cloudX,gaw.worldY,470);}
 function drawGaw(){if(!gaw)return;const g=gaw,a=images.stage6_gaw,c=images.stage6_gawCannon,w=190*g.scale,h=w*.4,y=g.worldY+cameraLift;if(!a)return;if(g.retreatFrame!==undefined){const sheet=images.stage6_gawRetreat,frame=GAW_RETREAT_FRAMES[g.retreatFrame];if(sheet&&frame){const scale=190*g.scale/GAW_RETREAT_FRAMES[0].sw;ctx.save();ctx.globalAlpha=g.retreatAlpha??1;ctx.imageSmoothingEnabled=false;ctx.drawImage(sheet.im,frame.sx,frame.sy,frame.sw,frame.sh,g.x-frame.sw*scale/2,y-frame.sh*scale/2,frame.sw*scale,frame.sh*scale);ctx.restore();return;}}ctx.save();ctx.globalAlpha=.65+.35*g.scale;ctx.imageSmoothingEnabled=false;
  if(c&&(g.phase==='charge'||g.phase==='beam')){const index=g.phase==='charge'?0:g.clock>.65?1:g.clock>.35?2:3,cw=c.im.width/2,ch=c.im.height/2;ctx.drawImage(c.im,(index%2)*cw+405,Math.floor(index/2)*ch+50,345,160,g.x-w/2,y-h/2,w,h);}
  else ctx.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,g.x-w/2,y-h/2,w,h);ctx.restore();}
 function drawGawAttack(){if(!gaw?.target||!['charge','beam'].includes(gaw.phase))return;const g=gaw,x=g.x-28,y=g.worldY+12+cameraLift,dx=g.target.x-x,dy=g.target.worldY+cameraLift-y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;ctx.save();
  if(g.phase==='charge'){ctx.strokeStyle='#fff29c88';ctx.lineWidth=2;ctx.setLineDash([8,12]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(g.target.x,g.target.worldY+cameraLift);ctx.stroke();}
  else{const u=clamp((.85-g.clock)/.3,0,1),ex=x+dx*u,ey=y+dy*u;ctx.shadowColor='#ffe45e';ctx.shadowBlur=18;ctx.fillStyle='#ffe86499';ctx.beginPath();ctx.moveTo(x+nx*3,y+ny*3);ctx.lineTo(ex+nx*25*u,ey+ny*25*u);ctx.lineTo(ex-nx*25*u,ey-ny*25*u);ctx.lineTo(x-nx*3,y-ny*3);ctx.closePath();ctx.fill();ctx.strokeStyle='#fffef0';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();}ctx.restore();
 }
 function beginFinale(){
  if(!finaleWarmed){finaleWarmed=true;api.preloadFinale?.();}phase='finale';rageMode=true;currentBattleVoice=null;battleVoiceQueue=[];gaw=gaw||{age:0,x:W*.55,worldY:100,scale:1,cloudX:W*.82};gaw.phase='finaleHold';gaw.target=null;gaw.x=clamp(gaw.x,400,W*.55);gaw.worldY=100;gaw.scale=Math.max(.8,gaw.scale||1);groundBlasts=[];setCameraLift(0);
  let target=remains.filter(r=>r.phase==='wreck'&&r.x>180&&r.x<W-140).sort((a,b)=>Math.abs(a.x-W*.58)-Math.abs(b.x-W*.58))[0];
  if(!target){target=remains.find(r=>r.phase==='wreck');if(target){const shift=W*.58-target.x;for(const r of remains)r.x+=shift;for(const r of rocks)r.x+=shift;}else{target={kind:'zaku',x:W*.58,worldY:FLOOR-75,phase:'wreck',age:0};remains.push(target);}}
  const p=api.player();p.y=clamp(p.y,GROUND_TOP+40,FLOOR-30);p.melee=null;p.inv=0;normalAirborne=false;grounded=true;burnerPhase='ready';flightMix=0;
  finale={phase:'approach',age:0,phaseAge:0,attackAge:0,lastStrikeIndex:-1,spark:0,target,startX:p.x,startY:p.y,voiceScene:{}};api.beginFinale?.();
 }
 function finaleVoiceDone(name,duration,dt){if(api.battleVoiceFinished)return api.battleVoiceFinished(finale.voiceScene,name,dt);return finale.phaseAge>=duration;}
 function updateFinale(dt){if(!finale||completed)return;const f=finale,p=api.player();f.age+=dt;f.phaseAge+=dt;
  if(f.phase==='approach'){const u=clamp(f.phaseAge/1.2,0,1),v=u*u*(3-2*u);p.x=f.startX+(f.target.x-55-f.startX)*v;p.y=f.startY+(f.target.worldY-height()/2-f.startY)*v;if(u>=1){f.phase='amuro';f.phaseAge=0;f.voiceScene={};api.battleVoice?.('stage6FinaleAmuro');}return;}
  f.attackAge+=dt;const strikeIndex=Math.floor((f.attackAge-.1)/.3);if(strikeIndex>=0&&strikeIndex!==f.lastStrikeIndex){f.lastStrikeIndex=strikeIndex;api.finaleStrike?.();}const cycle=Math.floor(f.attackAge/.1)%24;p.x=f.target.x+(cycle>=15&&cycle<18?50:-50);p.y=f.target.worldY-height()/2;f.spark-=dt;if(f.spark<=0){api.finaleSpark?.(f.target.x,f.target.worldY);f.spark=.22;}
  if(f.phase==='amuro'&&finaleVoiceDone('stage6FinaleAmuro',2.8,dt)){f.phase='wait';f.phaseAge=0;}
  else if(f.phase==='wait'&&f.phaseAge>=2){f.phase='hayato';f.phaseAge=0;f.voiceScene={};api.battleVoice?.('stage6FinaleHayato');}
  else if(f.phase==='hayato'&&finaleVoiceDone('stage6FinaleHayato',.71,dt)){f.phase='garma';f.phaseAge=0;f.voiceScene={};f.gawStartX=gaw.x;f.gawStartScale=gaw.scale;gaw.phase='finaleHold';api.battleVoice?.('stage6FinaleGarma');}
  else if(f.phase==='garma'){if(finaleVoiceDone('stage6FinaleGarma',22,dt)){f.phase='gawTurn';f.phaseAge=0;gaw.phase='finaleTurn';gaw.retreatFrame=0;f.gawStartX=gaw.x;f.gawStartY=gaw.worldY;f.gawStartScale=gaw.scale;}}
  else if(f.phase==='gawTurn'){const u=clamp(f.phaseAge/4,0,1);gaw.retreatFrame=Math.min(4,Math.floor(u*5));gaw.x=f.gawStartX-20*Math.sin(u*Math.PI);gaw.worldY=f.gawStartY-12*u;if(u>=1){f.phase='gawRecede';f.phaseAge=0;gaw.phase='finaleRecede';}}
  else if(f.phase==='gawRecede'){const u=clamp(f.phaseAge/6,0,1);gaw.retreatFrame=4+Math.min(3,Math.floor(u*4));gaw.x=f.gawStartX+45*u;gaw.worldY=f.gawStartY-12-45*u;gaw.scale=f.gawStartScale*(1-.85*u);gaw.retreatAlpha=1-clamp((u-.7)/.3,0,1);if(u>=1){gaw=null;f.phase='fade';f.phaseAge=0;}}
  else if(f.phase==='fade'&&f.phaseAge>=5.5){completed=true;api.score(3000);api.complete();}
 }
 function drawFinalePlayer(alpha){if(finale.phase==='approach')return drawRagePlayer(alpha);const cycle=Math.floor(finale.attackAge/.1)%24,key=cycle<12?'rageMelee':'rageJavelin',frames=RAGE_FRAMES[key],frame=frames[cycle%12],a=images['stage6_'+key],p=api.player();if(!a)return false;const scale=height()/frame.bodyHeight;ctx.save();ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(a.im,frame.sx,frame.sy,frame.sw,frame.sh,p.x+(frame.sx-frame.bodyX)*scale,p.y+height()/2+(frame.sy-frame.bodyBottom)*scale,frame.sw*scale,frame.sh*scale);ctx.restore();return true;}
 function update(t,dt){
  if(completed)return;if(finale){updateFinale(dt);return;}if(age+dt>=DURATION){if(api.player().dying>0)return;age=DURATION;beginFinale();return;}age+=dt;if(age>=105&&!finaleWarmed){finaleWarmed=true;api.preloadFinale?.();}lastDt=dt;updateRemains(dt);advanceBattleVoice(dt);updateEscort(dt);updateGaw(dt);groundBlasts=groundBlasts.filter(b=>(b.life-=dt)>0);
  if(burnerPhase==='active'){burnAge+=dt;const previous=burnerTime;burnerTime=Math.max(0,burnerTime-dt);if(burnerTime<=0){burnerPhase='waiting';liftRemaining=0;}else if(burnerTime<=3&&Math.ceil(previous/.6)>Math.ceil(burnerTime/.6))api.burnerWarning?.();}
  else if(burnerPhase==='recharge'){burnerTime=Math.max(0,burnerTime-dt);if(burnerTime<=0){burnerPhase='ready';burnerTime=BURN_SECONDS;}}
  flightMix+=( (burnerPhase==='active'||coastAge>=0?1:0)-flightMix)*Math.min(1,dt/.16);

  for(const rock of rocks)rock.x-=105*dt;rocks=rocks.filter(r=>r.x+r.w/2>-80);
  
  const pressure=1+rank()*.07+Math.min(.4,age/240);
  tankClock-=dt;doppClock-=dt;zakuClock-=dt;rockClock-=dt;
  if(rockClock<=0){const variant=Math.floor(Math.random()*6),w=145+Math.random()*90,frame=ROCK_FRAMES[variant];rocks.push({x:W+180,w,h:Math.max(30,w*frame[3]/frame[2]),variant});rockClock=11+Math.random()*5;}
  if(tankClock<=0&&age<111&&api.enemies().filter(e=>e.stage6Kind==='magella'&&e.hp>0).length<5){tankCount++;add('magella',W+95,groundLane(tankCount,20)+cameraLift,6,{shot:1.4,worldY:groundLane(tankCount,20)});stats.tanks++;if(age>55&&tankCount%3===0){add('magella',W+260,groundLane(tankCount+1,20)+cameraLift,6,{shot:2.5,worldY:groundLane(tankCount+1,20)});stats.tanks++;}tankClock=4.5/pressure;}
  if(doppClock<=0&&age<108&&stats.dopps<DOPP_SORTIE_LIMIT){if(api.enemies().filter(e=>e.stage6Kind==='dopp'&&e.hp>0).length<DOPP_SORTIE_LIMIT){const skyY=cameraLift>200?clamp(api.player().y-cameraLift-140-Math.random()*120,-MAX_CAMERA_LIFT+100,-200):-420-(stats.dopps%3)*520;add('dopp',W*.7,skyY+cameraLift,1,{skyY,mode:'sky',shot:.9,volley:0,diveAt:5.5+Math.random()*2.5});stats.dopps++;}doppClock=(cameraLift>200?4.8:6)/pressure;}
  if(zakuClock<=0&&age<110&&api.enemies().filter(e=>e.stage6Kind==='zaku'&&e.hp>0).length<6){if(age>45&&!battleVoiceMid){battleVoiceMid=true;battleVoiceQueue.push('stage6Battle107');}const pattern=formationIndex++%3,count=Math.min(age>45?3:2,6-api.enemies().filter(e=>e.stage6Kind==='zaku'&&e.hp>0).length);for(let i=0;i<count;i++){add('zaku',W+60+i*95,groundLane((stats.zaku+i)%3,height()/2)+cameraLift,4,{formation:pattern,formationSlot:i,entryWorldY:groundLane((stats.zaku+i)%3,height()/2),shot:1.7+i*.6,nextMove:.6,mode:'move',hawk:age>35&&i===count-1});stats.zaku++;}zakuClock=7.5/pressure;}
 }
 function updateEnemy(e,dt){
  if(!e.stage6Kind)return false;if(finale)return true;e.age+=dt;e.shot-=dt;e.missilePose=Math.max(0,(e.missilePose||0)-dt);
  if(phase==='exit'){e.x-=250*dt;if(e.x<-100)e.retreated=true;return true;}
  if(e.stage6Kind==='magella'){
   e.worldY??=e.y-cameraLift;e.homeY??=e.worldY;e.y=e.worldY+cameraLift;e.face=api.player().x>e.x?1:-1;e.driveClock=(e.driveClock||0)-dt;
   if(e.x>W-65){e.x-=120*dt;}
   else{
    if(e.driveClock<=0){const gap=e.x-api.player().x;e.driveClock=.8+Math.random()*1.2;e.driveSpeed=75+Math.random()*70;e.driveGoal=clamp(Math.abs(gap)<185?e.x+Math.sign(gap||1)*220:Math.abs(gap)>500?api.player().x+Math.sign(gap)*300:e.x+(Math.random()-.5)*360,60,W-60);e.holding=Math.random()<.25;e.driveGoalY=clamp(e.homeY*.55+clamp(api.player().y-cameraLift,GROUND_TOP+22,FLOOR-18)*.45+(Math.random()-.5)*100,GROUND_TOP+22,FLOOR-18);}
    const dx=e.holding?0:clamp(e.driveGoal-e.x,-e.driveSpeed*dt,e.driveSpeed*dt);if(!e.holding)e.worldY+=clamp(e.driveGoalY-e.worldY,-e.driveSpeed*.65*dt,e.driveSpeed*.65*dt);let nx=e.x+dx;
    for(const r of rocks){const left=r.x-r.w/2,right=r.x+r.w/2;if(e.worldY+18>FLOOR-r.h&&nx+32>left&&nx-32<right)nx=dx<0?right+32:dx>0?left-32:e.x;}
    e.x=clamp(nx,36,W-36);e.worldY=clamp(e.worldY,GROUND_TOP+22,FLOOR-18);e.y=e.worldY+cameraLift;
   }
   if(e.x<W-30&&e.shot<=0&&Math.hypot(api.player().x-e.x,api.player().y-e.y)>180&&Math.abs(api.player().y-e.y)<850){shell(e);e.shot=3.8/(1+rank()*.07);}
  }else if(e.stage6Kind==='top'){
   const lift=clamp(e.age/1.6,0,1);if(e.age<2)e.x-=65*dt;else if(e.age<12)e.x=clamp(e.x+Math.sin(e.age*1.3+e.phase)*28*dt,180,W-90);else e.x-=180*dt;e.y=e.startWorldY+(GROUND_TOP-180-e.startWorldY)*lift+Math.sin(e.age*2.3+e.phase)*38*lift+cameraLift;
   if(e.age>1.2&&e.shot<=0&&e.x>40&&e.x<W-15&&e.y>30&&e.y<H-30){fire(e.x-22,e.y,210,2);e.shot=(e.age>6?1.35:1.9)/(1+rank()*.06);}
  }else if(e.stage6Kind==='dopp'){
   if(e.mode==='sky'){
    e.skyY??=-420;e.y=e.skyY+cameraLift;e.x=clamp(api.player().x+270+Math.sin(e.age*.7+e.phase)*140,180,W-60);
    if(e.shot<=0){missile(e.x,clamp(e.y,-22,H+22),.55,245);e.volley++;e.shot=e.volley%2?.5:3.8;}
    if(e.age>=e.diveAt){e.mode='dive';e.diveAge=0;e.diveX=W+70;e.diveShots=0;e.diveMissile=false;e.diveWorldTarget=Math.min(api.player().y-cameraLift-150,GROUND_TOP-90);stats.dives++;}
   }else{
    e.diveAge+=dt;const u=clamp(e.diveAge/4.2,0,1);e.x=e.diveX-(W+230)*u;e.y=e.skyY+Math.sin(Math.PI*u)*((e.diveWorldTarget??GROUND_TOP-90)-e.skyY)+cameraLift;
    if(u>.17&&u<.78&&e.y>-30&&e.y<H+30&&e.shot<=0&&e.diveShots<4){fire(e.x-22,e.y,235,1);e.diveShots++;e.shot=.3;}
    if(u>.43&&!e.diveMissile&&e.y>0&&e.y<H){missile(e.x,e.y,.55,245);e.diveMissile=true;}
    if(u>=1){e.mode='sky';e.age=0;e.diveAt=5.5+Math.random()*3;e.volley=0;e.shot=1.2;}
   }
  }else{
   e.homeY??=e.y-cameraLift;e.nextMove-=dt;if(e.target&&e.targetWorldY!==undefined)e.target.y=e.targetWorldY+cameraLift;
   if(e.mode==='legReady'){e.missilePose=.7;if(e.nextMove<=0){const p=api.player(),y=e.y+height()*.3,angle=Math.atan2(p.y-y,p.x-e.x);if(api.bullets().filter(b=>b.stage6Straight).length<8)for(const offset of [-5,5])api.addBullet({x:e.x,y:y+offset,vx:Math.cos(angle)*360,vy:Math.sin(angle)*360,angle,r:4,type:'missile',stage6Straight:true,damage:23});e.mode='move';e.nextMove=.7;e.shot=3.8/(1+rank()*.06);}}else if(e.mode==='windup'){
    if(e.nextMove<=0){const dx=e.target.x-e.x,dy=e.target.y-e.y,d=Math.hypot(dx,dy)||1;e.vx=dx/d*550;e.vy=dy/d*550;e.mode='rush';e.nextMove=.55;}
   }else if(e.mode==='rush'){
    e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.nextMove<=0){e.mode='move';e.nextMove=.9;}
   }else{
    if(e.nextMove<=0){const p=api.player();e.targetWorldY=clamp(e.homeY*.45+clamp(p.y-cameraLift,GROUND_TOP+height()/2,FLOOR-height()/2)*.55+(Math.random()-.5)*140,GROUND_TOP+height()/2,FLOOR-height()/2);e.target={x:clamp(p.x+170+Math.random()*260,90,W-70),y:e.targetWorldY+cameraLift};e.nextMove=1.2+Math.random()*.9;if(e.hawk&&e.x<W-60&&Math.hypot(e.x-p.x,e.y-p.y)<420){e.mode='windup';e.targetWorldY=clamp(p.y-cameraLift,GROUND_TOP+height()/2,FLOOR-height()/2);e.target={x:p.x,y:e.targetWorldY+cameraLift};e.nextMove=.65;}}
    if(e.mode==='move'){if(e.x>W-70)e.x-=170*dt;else if(e.target){const dx=e.target.x-e.x,dy=e.target.y-e.y,d=Math.hypot(dx,dy)||1,k=Math.min(1,150*dt/d);e.x+=dx*k;e.y+=dy*k;}}
   }
   if(e.mode==='move'&&e.shot<=0&&e.x>70&&e.x<W-20&&Math.hypot(e.x-api.player().x,e.y-api.player().y)>180){e.attackRound=(e.attackRound||0)+1;if(e.attackRound%2){e.mode='legReady';e.nextMove=.55;e.missilePose=.7;}else{fire(e.x-24,e.y,210,3);e.shot=3.1/(1+rank()*.06);}}
   if(e.formation!==undefined){const a=e.age,slot=e.formationSlot||0,entry=e.entryWorldY,center=(GROUND_TOP+FLOOR)/2,offset=(slot-.8)*55;
    if(a<2.4){e.x=W+60+slot*95-a*205;e.y=entry+cameraLift;}
    else if(a<5.3){const u=(a-2.4)/2.9;e.x=W-432-u*(e.formation===1?110:230);const destination=e.formation===0?center+offset:e.formation===1?GROUND_TOP+65+slot*65:FLOOR-55-slot*65;e.y=entry+(destination-entry)*u+cameraLift;}
    else {const u=a-5.3;e.x=(e.formation===1?658:538)+u*220;e.y=clamp((e.formation===0?center+offset:e.formation===1?GROUND_TOP+65+slot*65:FLOOR-55-slot*65)+(e.formation===2?-1:1)*u*28,GROUND_TOP+32,FLOOR-32)+cameraLift;if(e.x>W+110)e.retreated=true;}
   }
   constrain(e,29);
  }
  if(e.stage6Kind!=='dopp'||e.mode==='dive'){if(Math.hypot(e.x-api.player().x,e.y-api.player().y)<(e.stage6Kind==='magella'?30:e.stage6Kind==='dopp'?18:e.stage6Kind==='top'?20:28)+(api.hitRadius?.()||13)&&!api.meleeSafe?.(e))api.hit(22,1,e);}
  if(e.x<-130)e.retreated=true;return true;
 }
 function wreckReward(x,y){if(Math.random()<.25)api.capsule(x,y);else api.material(x,y,1,1);}
 function onKilled(e){
  if(!e.stage6Kind)return false;if(e.paid)return true;e.paid=true;const kind=e.stage6Kind;
  api.score(kind==='magella'?180:kind==='dopp'?160:120);
  if(kind==='dopp'||kind==='top'){const worldY=e.y-cameraLift,landY=Math.max(groundLane(remains.length,35),Math.min(FLOOR-5,worldY+20)),drop=Math.max(20,landY-worldY),seconds=Math.sqrt(2*drop/220);remains.push({kind,x:e.x,worldY,startY:worldY,landY,vy:35,vx:(clamp(e.x-150,35,W-35)-e.x)/seconds,phase:'fall',age:0});}
  else {api.explode(e.x,e.y,'#ffc78b',kind==='magella'?26:20,'zaku');remains.push({kind,x:e.x,worldY:e.y-cameraLift+(kind==='zaku'?height()/2:16),phase:'wreck',age:0});if(kind==='magella'){add('top',e.x,e.y-20,3,{startWorldY:e.y-20-cameraLift,shot:1.4});stats.tops++;api.material(e.x,e.y,1,1);}else wreckReward(e.x,e.y);}
  if(remains.length>60)remains.shift();return true;
 }
 function updateRemains(dt){for(const r of remains){r.age+=dt;if(r.phase==='fall'){r.vy=Math.min(500,r.vy+220*dt);r.x+=r.vx*dt;r.worldY+=r.vy*dt;if(r.worldY>=r.landY){r.worldY=r.landY;r.phase='impact';r.age=0;api.explode(r.x,r.worldY+cameraLift,'#ffd09a',26,'zaku');wreckReward(r.x,r.worldY+cameraLift);}}
  else {r.x-=32*dt;if(r.phase==='impact'&&r.age>=.5){r.phase='wreck';r.age=0;}}}remains=remains.filter(r=>r.x>-120);}
 function drawRemains(){for(const r of remains){const y=r.worldY+cameraLift;if(y<-120||y>H+120)continue;const width=r.kind==='dopp'?48:r.kind==='top'?58:r.kind==='magella'?78:68;
  if(r.phase!=='wreck'){const key=r.kind==='dopp'?'crashDopp':'crashTop',a=images['stage6_'+key],frames=CRASH_FRAMES[key];if(!a)continue;const progress=clamp((r.worldY-r.startY)/Math.max(1,r.landY-r.startY),0,1),index=r.phase==='fall'?Math.min(4,Math.floor(progress*5)):Math.min(7,5+Math.floor(r.age/.17)),frame=frames[index],scale=width/frames[0].bodyWidth;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(a.im,frame.sx,frame.sy,frame.sw,frame.sh,r.x+(frame.sx-frame.bodyX)*scale,y+(frame.sy-(r.phase==='fall'?frame.bodyY:frame.bodyBottom))*scale,frame.sw*scale,frame.sh*scale);ctx.restore();}
  else {const key=r.kind==='dopp'?'wreckDopp':r.kind==='top'?'wreckTop':r.kind==='magella'?'wreckBase':'wreckZaku',a=images['stage6_'+key];if(!a)continue;ctx.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,r.x-width/2,y-width*a.sh/a.sw,width,width*a.sh/a.sw);}}
 }
 function constrain(body,pad=height()/2){
  const before={x:body.x,y:body.y},groundTop=GROUND_TOP+cameraLift,groundBottom=Math.min(FLOOR,(api.floor?.()||H)-8)+cameraLift;
  const minY=body===api.player()?burnerPhase!=='active'&&grounded?groundTop+pad:75:body.stage6Kind==='zaku'?groundTop+pad:75;
  body.y=clamp(body.y,minY,groundBottom-pad);
  for(const r of rocks){const left=r.x-r.w/2,right=r.x+r.w/2,top=groundBottom-r.h;if(body.x+pad<=left||body.x-pad>=right||body.y+pad<=top||body.y-pad>=groundBottom)continue;const choices=[{d:body.x+pad-left,x:left-pad,y:body.y},{d:right+pad-body.x,x:right+pad,y:body.y},{d:body.y+pad-top,x:body.x,y:top-pad}].sort((a,b)=>a.d-b.d);body.x=choices[0].x;body.y=choices[0].y;}
  if(body===api.player()){
   body.x=clamp(body.x,32,W-32);grounded=body.y-cameraLift>=GROUND_TOP+pad-.1;
   if(!grounded&&burnerPhase==='active'&&body.y-cameraLift<GROUND_TOP+pad-8)normalAirborne=true;
   if(grounded&&burnerPhase!=='active'){if(normalAirborne){normalAirborne=false;api.landingSound?.();}fallVelocity=0;if(burnerPhase==='waiting'){burnerPhase='recharge';burnerTime=RECOVERY_SECONDS;}}
   if(body.x!==before.x)api.stopTarget(body,'x');if(body.y!==before.y)api.stopTarget(body,'y');
   let next=cameraLift;if(burnerPhase==='active'&&body.y<H*.35)next+=H*.35-body.y;else if(body.y>H*.62&&cameraLift>0)next-=body.y-H*.62;
   if(grounded&&burnerPhase!=='active')next=Math.max(0,next-220*lastDt);setCameraLift(next);
  }
 }

 function drawSuit(key,x,y,bodyHeight){const a=images[key];if(!a)return;const h=a.bodyHeight||a.sh,scale=bodyHeight/h;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(a.im,a.sx,a.sy,a.sw,a.sh,x-a.sw*scale/2,y-a.sh*scale/2,a.sw*scale,a.sh*scale);ctx.restore();}
 function drawBackdrop(){
  const a=images.stage6_wilderness,sky=images.stage6_sky;const skyGradient=ctx.createLinearGradient(0,0,0,H);skyGradient.addColorStop(0,'#247cda');skyGradient.addColorStop(1,'#62b9ef');ctx.fillStyle=skyGradient;ctx.fillRect(0,0,W,H);
  if(sky&&cameraLift>0){ctx.save();ctx.globalAlpha=clamp(cameraLift/120,0,1);const travel=age*17+(api.launchTravel?.()||0)*.12,drift=travel%W,index=Math.floor(travel/W);for(let i=-1;i<2;i++){ctx.save();ctx.translate(i*W-drift+((i+index)%2?W:0),0);if((i+index)%2)ctx.scale(-1,1);ctx.drawImage(sky.im,0,0,sky.im.width,sky.im.height*.7,0,0,W,H);ctx.restore();}ctx.restore();}

  if(a){const width=W*2.2,travel=age*32+(api.launchTravel?.()||0),offset=travel%width,index=Math.floor(travel/width);for(let i=-1;i<2;i++){ctx.save();ctx.translate(i*width-offset+((i+index)%2?width:0),cameraLift);if((i+index)%2)ctx.scale(-1,1);ctx.drawImage(a.im,0,0,a.im.width,a.im.height,0,0,width,H);ctx.restore();}}
  drawSkyClouds();drawGaw();drawGawCloud();
  const g=ctx.createLinearGradient(0,FLOOR+cameraLift,0,H+cameraLift);g.addColorStop(0,'#a08345');g.addColorStop(1,'#6b552d');ctx.fillStyle=g;ctx.fillRect(0,FLOOR+cameraLift,W,H-FLOOR);
  for(let i=0;i<28;i++){ctx.fillStyle=i%2?'#b69a5d':'#8a703d';ctx.fillRect((i*83-age*110-(api.launchTravel?.()||0)+W*100)%W,FLOOR+cameraLift+10+(i*17)%45,24,2);}
  const sheet=images.stage6_rocks;if(sheet)for(const r of rocks){const [sx,sy,sw,sh]=ROCK_FRAMES[r.variant];ctx.drawImage(sheet.im,sx,sy,sw,sh,r.x-r.w/2,FLOOR+cameraLift-r.h,r.w,r.h);}
  drawRemains();
 }
 function drawEnemy(e){
  if(!e.stage6Kind)return false;
  if(e.stage6Kind==='dopp'&&e.mode==='sky'&&(e.y<-40||e.y>H+40)){
   if(e.shot<.8){const y=e.y<0?63:H-85,tip=e.y<0?13:-13;ctx.fillStyle='#ffdc88';ctx.beginPath();ctx.moveTo(e.x-8,y);ctx.lineTo(e.x+8,y);ctx.lineTo(e.x,y+tip);ctx.fill();}return true;
  }
  if(e.stage6Kind==='magella'){ctx.save();ctx.translate(e.x,e.y);if(e.face>0)ctx.scale(-1,1);sprite('stage6_magella',0,0,78);ctx.restore();}
  else if(e.stage6Kind==='top')sprite('stage6_magellaTop',e.x,e.y,58);
  else if(e.stage6Kind==='dopp'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.mode==='dive'?Math.cos(Math.PI*e.diveAge/2.8)*-.32:0);sprite('stage6_dopp',0,0,48);ctx.restore();}
  else{drawSuit(e.missilePose>0?'groundZakuAction8':e.mode==='windup'?'groundZakuAction4':e.mode==='rush'?'groundZakuAction5':'groundZakuRun'+(Math.floor(e.age*10)%8),e.x,e.y,height());if(e.mode==='windup'){ctx.save();ctx.strokeStyle='#ffce7c';ctx.setLineDash([7,8]);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.target.x,e.target.y);ctx.stroke();ctx.restore();}}
  return true;
 }
 function updateEscort(dt){if(!escort)return;const e=escort;if(e.phase==='waiting'){if(grounded&&coastAge<0)e.phase='entry';return;}e.shot-=dt;e.move-=dt;if(e.phase==='entry'){e.x+=70*dt;if(e.x>=85){e.phase='support';e.move=0;}}else{if(e.move<=0){e.goalX=55+Math.random()*120;e.goalY=GROUND_TOP+90+Math.random()*(FLOOR-GROUND_TOP-130);e.move=1.5+Math.random()*2;}e.x+=clamp(e.goalX-e.x,-45*dt,45*dt);e.worldY+=clamp(e.goalY-e.worldY,-35*dt,35*dt);}
 const body={x:e.x,y:e.worldY+cameraLift};constrain(body,25);e.x=clamp(body.x,-80,190);e.worldY=clamp(body.y-cameraLift,GROUND_TOP+30,FLOOR-30);
 const targets=api.enemies().filter(t=>t.hp>0&&t.x>e.x+60&&t.x<W&&t.y>0&&t.y<H);targets.sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.worldY-cameraLift)-Math.hypot(b.x-e.x,b.y-e.worldY-cameraLift));if(e.shot<=0&&targets.length){api.supportShot?.(e.x,e.worldY+cameraLift-15,targets[0]);e.shot=1.25;}}
 function drawTankFrame(x,y,index){const a=images.stage6_tankDescent;if(!a)return;const cw=a.im.width/4,ch=a.im.height/2,scale=height()/(ch*.75);ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(a.im,(index%4)*cw,Math.floor(index/4)*ch,cw,ch,x-cw*.5*scale,y-height()/2-ch*.045*scale,cw*scale,ch*scale);ctx.restore();}
 function launchTankPose(l){const phase=l?.stage6Phase||'hold',t=phase==='hold'?0:phase==='tank'?clamp(l.phaseAge/6,0,1):1;const scale=height()/((images.stage6_tankDescent?.im.height||888)/2*.75),ch=(images.stage6_tankDescent?.im.height||888)/2;const footOffset=-height()/2-ch*.045*scale+ch*.8*scale;const landingY=FLOOR-footOffset;return {x:150+40*t-(api.launchTravel?.()||0),y:H*.32+(landingY-H*.32)*t,footY:H*.32+(landingY-H*.32)*t+footOffset,landed:t>=1,index:t>0&&t<1?1+Math.floor(l.phaseAge*8)%7:0};}
 function drawLaunchTank(l){if(!l)return;const p=launchTankPose(l);if(p.x>-80)drawTankFrame(p.x,p.y,p.index);}
 function drawSupport(){if(!escort||escort.phase==='waiting')return;drawTankFrame(escort.x,escort.worldY+cameraLift,0);}
 function drawMotion(kind,index,p,alpha){const a=images['stage6_'+kind],f=SUIT_FRAMES[kind][index];if(!a)return;const h=height(),scale=h/285;ctx.save();ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(a.im,f.sx,f.sy,f.sw,f.sh,p.x+(f.sx-f.bodyX)*scale,p.y+h/2+(f.sy-f.bodyBottom)*scale,f.sw*scale,f.sh*scale);ctx.restore();}
 function drawRagePlayer(alpha){const p=api.player(),m=p.melee;let key='rageShoot',index=grounded?(Math.floor(age/2)%2?0:3):fallVelocity>20?7:burnerPhase==='active'?5:4;
  if(m){key=m.javelin?'rageJavelin':'rageMelee';const group=m.javelin?(m.axis==='y'?9:m.direction<0?3:0):(Math.floor(age)%3)*3;index=group+Math.min(2,Math.floor(m.age/(m.javelin?.9:.42)*3));}
  const a=images['stage6_'+key],frames=RAGE_FRAMES[key],frame=frames[index],scale=height()/frame.bodyHeight;if(!a||!frame)return false;ctx.save();ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(a.im,frame.sx,frame.sy,frame.sw,frame.sh,p.x+(frame.sx-frame.bodyX)*scale,p.y+height()/2+(frame.sy-frame.bodyBottom)*scale,frame.sw*scale,frame.sh*scale);ctx.restore();return true;
 }
 function drawPlayer(alpha=1){if(finale)return drawFinalePlayer(alpha);if(rageMode&&!api.launching?.())return drawRagePlayer(alpha);
  const p=api.player();if(api.launching?.()){drawMotion(p.laser&&p.shield>0?'armedFlight':'flight',api.launchPhase?.()==='fall'?6:3,p,alpha);return true;}if(p.melee?.javelin)return false;
  if(p.melee){ctx.save();ctx.globalAlpha=alpha;drawSuit(p.melee.age<.12?'groundGundamAction4':'groundGundamAction5',p.x,p.y,height());ctx.restore();return true;}
  const armed=p.laser&&p.shield>0,walk=armed?'armedWalk':'walk',flight=armed?'armedFlight':'flight';
  const walkIndex=api.launching?.()?Math.floor((api.launchAge?.()||0)*8)%8:grounded?Math.floor(age*8)%8:0;
  let frame=burnAge<.22?0:burnAge<.44?1:burnAge<.7?2:fallVelocity>20?6:p.backBoost>0?4+(Math.floor(age*10)%2):3;
  if(flightMix<.999)drawMotion(walk,walkIndex,p,alpha*(1-flightMix));if(flightMix>.001)drawMotion(flight,frame,p,alpha*flightMix);return true;
 }

 function drawOverlay(){drawGawAttack();ctx.save();for(const b of groundBlasts){const u=1-b.life/.24;ctx.globalAlpha=b.life/.24;ctx.fillStyle='#ffae49';ctx.beginPath();ctx.ellipse(b.x,b.worldY+cameraLift,20+40*u,12+24*u,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff3be';ctx.lineWidth=3;ctx.stroke();}ctx.globalAlpha=1;
 if(flightUnlocked()){const status=burnerStatus(),recover=status.phase==='recharge',waiting=status.phase==='waiting',warning=status.phase==='active'&&status.remaining<=3;
 const ratio=recover?1-status.remaining/status.total:waiting?0:status.remaining/status.total,color=recover?'#fff544':warning?'#ff51b9':'#9dff39';
 ctx.fillStyle='#031321ed';ctx.fillRect(18,57,252,47);ctx.fillStyle=color;ctx.font='bold 13px monospace';ctx.textAlign='left';ctx.fillText(waiting?'VERNIER / 地上に戻って回復':recover?'VERNIER / 回復中':status.phase==='active'?'VERNIER / 噴射中':'VERNIER / Bで噴射',28,74);ctx.fillText(status.remaining.toFixed(1)+'s',207,74);ctx.fillStyle='#263d4c';ctx.fillRect(28,83,230,9);ctx.fillStyle=color;ctx.fillRect(28,83,230*clamp(ratio,0,1),9);
}ctx.font='bold 16px sans-serif';ctx.textAlign='right';ctx.fillStyle='#082236d9';ctx.fillRect(W-250,20,225,35);ctx.fillStyle='#fff4c9';ctx.fillText('荒野突破まで '+Math.ceil(Math.max(0,DURATION-age))+'秒',W-38,44);if(finale?.phase==='fade'){ctx.fillStyle='rgba(0,0,0,'+clamp(finale.phaseAge/5.5,0,1)+')';ctx.fillRect(0,0,W,H);}ctx.restore();}
 // finale.target と remains 内の機体は同じオブジェクトのまま保存する。
 function saveState(){
  return {
   age,phase,completed,lastDt,stats,
   tankClock,doppClock,zakuClock,rockClock,tankCount,rocks,formationIndex,
   cameraLift,coastAge,groundBlasts,escort,gaw,gawVisits,
   burnerPhase,burnerTime,burnAge,fallVelocity,grounded,flightMix,liftRemaining,normalAirborne,
   rageMode,currentBattleVoice,randomVoiceClock,lastRandomVoice,randomVoiceSlots,once158Slot,played158,
   battleVoiceFirst,battleVoiceMid,battleVoiceQueue,remains,finale,finaleWarmed
  };
 }
 function loadState(s){
  ({
   age,phase,completed,lastDt,stats,
   tankClock,doppClock,zakuClock,rockClock,tankCount,rocks,formationIndex,
   cameraLift,coastAge,groundBlasts,escort,gaw,gawVisits,
   burnerPhase,burnerTime,burnAge,fallVelocity,grounded,flightMix,liftRemaining,normalAirborne,
   rageMode,currentBattleVoice,randomVoiceClock,lastRandomVoice,randomVoiceSlots,once158Slot,played158,
   battleVoiceFirst,battleVoiceMid,battleVoiceQueue,remains,finale,finaleWarmed
  }=s);
  if(!flightUnlocked()){const airborne=burnerPhase==='active'||!grounded;resetBurner();grounded=!airborne;coastAge=-1;}
 }
 reset();
 return {saveState,loadState,get inFinale(){return !!finale;},updateFinale,reset,beginCoast,finishStoryLanding,drawLaunchTank,launchTankPose,drawSupport,update,updateEnemy,onKilled,updateMissile,updateShell,constrain,drawBackdrop,drawEnemy,drawPlayer,drawOverlay,activateBurner,burnerStatus,applyGravity,get groundY(){return FLOOR+cameraLift-height()/2;},get walkingMode(){return burnerPhase!=='active'&&grounded;},get fallingMode(){return burnerPhase!=='active'&&!grounded;},get groundTop(){return GROUND_TOP+cameraLift+height()/2;},restorePlayer(){setCameraLift(0);resetBurner();api.player().y=FLOOR-height()/2;},snapshot:()=>({age,phase,finale:finale?{phase:finale.phase,age:finale.age,phaseAge:finale.phaseAge,attackAge:finale.attackAge,target:{...finale.target}}:null,remains:remains.map(r=>({...r})),rageMode,battleVoice:currentBattleVoice?.name||null,randomVoiceClock,escort:escort?{...escort}:null,gaw:gaw?{...gaw}:null,gawVisits,seconds:DURATION,remaining:Math.max(0,DURATION-age),completed,camera:{lift:cameraLift,worldTop:-cameraLift,maxLift:MAX_CAMERA_LIFT},playerWorldY:api.player().y-cameraLift,groundArea:{top:GROUND_TOP+cameraLift+height()/2,bottom:FLOOR+cameraLift-height()/2},burner:burnerStatus(),flightMix,grounded,rocks:rocks.map(r=>({...r})),stats:{...stats}}),get zone(){return phase==='exit'?'荒野突破':'荒野 / 地上・上空からの銃撃';}};
};
})(window);
