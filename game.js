'use strict';
'use strict';
// Shared by the two ground bosses; no player input or movement settings live here.
window.createGroundBossBehavior=function({W,H,random,player,fire,missile}) {
  function protectedDenim(e,units){return !!e.chief&&units.some(u=>!u.chief&&(u.hp>0||u.geneRecovering||u.geneDisabled&&!u.retreated));}
  function aim(e){const p=player();return {x:p.x,y:p.y};}
  function windup(e){e.bossMode='windup';e.bossClock=.6;e.slashTarget=aim(e);e.shielding=false;}
  function slash(e,dt){e.bossClock-=dt;if(e.bossMode==='windup'&&e.bossClock<=0){const p=e.slashTarget,a=Math.atan2(p.y-e.y,p.x-e.x);e.slashVx=Math.cos(a)*600;e.slashVy=Math.sin(a)*600;e.bossMode='slash';e.bossClock=.42;}else if(e.bossMode==='slash'){e.x=Math.max(65,Math.min(W-65,e.x+e.slashVx*dt));e.y=Math.max(80,Math.min(H-80,e.y+e.slashVy*dt));if(e.bossClock<=0){e.bossMode='recover';e.bossClock=e.furyMode?1.1:.8;}}else if(e.bossMode==='recover'&&e.bossClock<=0){e.bossMode=null;e.moveClock=0;if(e.chief){if(e.furyMode)windup(e);else{e.bossMode='shield';e.bossClock=e.enraged?1.4:2.1;e.shielding=true;}}}}
  function roam(e,dt,speed){e.moveClock=(e.moveClock||0)-dt;if(e.goalX===undefined||e.moveClock<=0||Math.hypot(e.goalX-e.x,e.goalY-e.y)<20){e.goalX=random(160,W-95);e.goalY=random(100,H-100);e.moveClock=random(.45,1.25);e.roamSpeed=random(speed*.8,speed*1.2);}const dx=e.goalX-e.x,dy=e.goalY-e.y,d=Math.hypot(dx,dy),step=Math.min(d,e.roamSpeed*dt);if(d){e.x+=dx/d*step;e.y+=dy/d*step;}}
  function update(e,dt,units){if(e.conversationHold){e.burstLeft=0;return;}if(e.conversationGoal){e.burstLeft=0;const p=e.conversationGoal,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy),step=Math.min(Math.max(0,d-85),340*dt);if(d>0){e.x+=dx/d*step;e.y+=dy/d*step;}e.conversationArrived=d<=90;return;}if(e.chief&&e.furyMode){slash(e,dt);return;}const oldX=e.x;if(!e.chief&&!e.bossMode){e.singleShotClock=(e.singleShotClock??.7)-dt;if(e.singleShotClock<=0&&e.x<W-30&&e.x>20){fire(e.x-22,e.y,220);e.singleShotClock=random(e.enraged?.25:.4,e.enraged?.4:.6);}}
    if(e.chief){if(protectedDenim(e,units)){e.shielding=false;e.bossMode=null;roam(e,dt,280);}else{if(!e.denimUnlocked){e.denimUnlocked=true;e.burstLeft=0;e.bossMode='shield';e.bossClock=e.enraged?1.4:2.1;}if(e.bossMode==='shield'){e.shielding=true;roam(e,dt,175);e.bossClock-=dt;if(e.bossClock<=0)windup(e);}else slash(e,dt);}}
    else {e.shielding=false;if(e.bossMode)slash(e,dt);else roam(e,dt,360);}
    if(e.x>oldX+.01&&!e.bossMode)e.retreat=.08;
  }
  function attack(e,units){if(e.bossMode)return;if(e.chief){if(!protectedDenim(e,units))return;e.shot=e.enraged?.4:.65;fire(e.x-22,e.y,220);return;}e.shot=random(e.enraged?1.1:1.8,e.enraged?1.8:2.6);const choices=['missile','slash'].filter(a=>a!==e.lastBossAttack),kind=choices[Math.floor(random(0,choices.length))];e.lastBossAttack=kind;if(kind==='missile'){missile(e);}else windup(e);}
  return {protectedDenim,update,attack};
};

(() => {
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),W=1200,H=675;
const invite=window.InvitePlay;
if(!invite&&document.head?.querySelector?.('meta[name="invite-guest"]'))throw Error('招待情報を読み込めません。ページを更新してください。');
const gameStorage=invite?.storage||localStorage;
const groundDefinition=window.groundStage||null;let groundStage=groundDefinition,stageNumber=groundStage?1:2;if(!invite&&typeof location!=='undefined'&&['3','4','5','6','7','8'].includes(new URLSearchParams(location.search).get('stage'))){stageNumber=Number(new URLSearchParams(location.search).get('stage'));groundStage=null;}
function terrainActive(){if(stageNumber===4)return stageFour.harborActive;if(stageNumber>=3)return false;return groundStage?time<90:time>15&&time<90;}
let terrainFloorY=H;
function syncViewport(){terrainFloorY=measureTerrainFloor();const height=window.visualViewport?.height||window.innerHeight;if(height)document.documentElement?.style.setProperty('--game-height',Math.floor(height)+'px');}
syncViewport();window.addEventListener('resize',syncViewport);window.addEventListener('orientationchange',syncViewport);window.visualViewport?.addEventListener('resize',syncViewport);document.addEventListener('fullscreenchange',syncViewport);
const keys=new Set(),touchKeys=new Map(),images={},names=['SPEED','拡散バルカン','バズーカ','ビームライフル','ハンマー','ジャベリン','上下ジャベリン','OPTION','バリア','進化'];
// v140 customization hooks: no flight input or viewport changes.
const weaponArt=window.createWeaponArt({images,ctx});
let developerConfig=null;
const stageTenTest=!invite&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('stage10-test')==='1';
const stageNineTest=!invite&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('stage9-test')==='1';
const stageEightTest=!invite&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('stage8-test')==='1';
const stageSevenTest=!invite&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('stage7-test')==='1';
const stageSixTest=!invite&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('stage6-test')==='1';
const stageFiveTest=!invite&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('stage5-test')==='1';
const earthTest=stageFiveTest&&new URLSearchParams(location.search).get('route')==='earth';
const customizationTest=!invite&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('customTest')==='1';
const luna2Test=!invite&&!!window.Luna2Maze&&new URLSearchParams(window.location?.search||'').get('luna2-test')==='1';
const testMaterialStorage={getItem(){return null;},setItem(){}};
let custom=window.createCustomization(luna2Test||customizationTest||stageFiveTest||stageSixTest||stageEightTest||stageNineTest||stageTenTest?testMaterialStorage:gameStorage);
let materials=[],materialLabels=[],materialSoundAt=-10,materialCombo=0,hammerAngle=0,gmSlashClocks=[0,0,0,0],gmSlashes=[],customMode='run',customConfirm='',customNotice='',orderDraft=null;
let workshopUI=window.createWorkshopUI({custom});
const resultUI=window.createResultCustomizationUI({panel:$('custom-panel'),counterSound:active=>window.resultCounterSound?.(active)});
let clearMaterialReward=0,customSection='weapons',customCategory='shooting',customWeapon='vulcan',customUpgrade='vulcanMix',resultRecord=false;
const lv=k=>custom.level(k);
let combatStrength={points:0,level:1};
function updateCombatStrength(){if(!player)return combatStrength;const p=player;let points=(p.speed||0)*.5+(p.laser?3:p.missile||p.double?2:0)+(p.spread?1:0)+(p.options||0)*2+(p.evolved?(p.options||0):0)+(p.hammer?2:0)+(p.javelin?2:0)+Math.min(3,p.shield||0)*.35+lv('hp')*.5;
 const active=[];if(p.laser)active.push('riflePower','rifleWidth');if(p.missile||p.double)active.push('bazookaRapid');if(p.laser||p.missile||p.double)active.push('vulcanMix');if(p.spread)active.push('spread');if(p.hammer){points+=custom.selected('hammerLength')+custom.selected('hammerSpeed')+custom.selected('hammerPower')+custom.selected('hammerErase');}if(p.javelin)active.push('javelinLength','javelinPower','javelinRate');if(p.options>0)active.push('gmPower',...(!p.evolved?['gmMelee']:[]));if(p.options>1)active.push('ballPower','ballBlast');points+=active.reduce((sum,k)=>sum+lv(k),0);combatStrength={points,level:Math.min(5,1+Math.floor(points/4))};return combatStrength;}
function enemyAttackLevel(cap=5){return Math.max(1,Math.min(cap,updateCombatStrength().level)-1);}
let enemyFanSequence=0;
function enemyBulletFan(x,y,speed,angle,extra={},cap=5){const count=enemyAttackLevel(cap),side=enemyFanSequence++%2?1:-1;for(let i=0;i<count;i++){const offset=i===0?0:Math.ceil(i/2)*.22*(i%2?side:-side),a=angle+offset;bullets.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:6,type:'bullet',...extra});}}
function applyCustomStats(fill=false){if(!player)return;const old=player.maxHp||100;player.maxHp=100+10*lv('hp');player.hp=fill?player.maxHp:Math.min(player.maxHp,(player.hp??old)+Math.max(0,player.maxHp-old));}
function materialDrop(x,y,value=1,count=1){for(let i=0;i<count;i++)materials.push({x:x+(i-(count-1)/2)*24,y:y-20-i*8,value,age:0});}
function enemyReward(e){if(e.rewarded)return;e.rewarded=true;if(e.musaiReinforcement)return;if(enemyDropsItem(e)){capsules.push({x:e.x,y:e.y,age:0});return;}if(e.red||e.type==='turret')return;materialDrop(e.x,e.y,e.bossUnit?3:e.hawk||e.missileTrooper?2:1,e.bossUnit?3:1);}
function updateMaterials(dt){for(const m of materials){m.age+=dt;m.x-=70*dt;if(m.landY>m.y)m.y=Math.min(m.landY,m.y+dt*Math.min(250,330*m.age));if(player&&player.dying===0){const dx=player.x-m.x,dy=player.y-m.y,d=Math.hypot(dx,dy);if(d<110||state==='victory'){const step=Math.min(d,420*dt);m.x+=dx/(d||1)*step;m.y+=dy/(d||1)*step;}if(d<30){custom.collect(m.value);m.age=99;materialLabels.push({x:m.x,y:m.y,value:m.value,life:.65});if(time-materialSoundAt>.06){materialCombo=time-materialSoundAt<.35?Math.min(5,materialCombo+1):0;materialSoundAt=time;if(!muted)playSfx('materialPickup');}}}}materials=materials.filter(m=>m.age<18&&m.x>-30);materialLabels=materialLabels.filter(m=>(m.life-=dt)>0);}
function drawMaterials(mirror){for(const m of materials){ctx.save();ctx.translate(m.x,m.y);if(mirror)ctx.scale(-1,1);ctx.fillStyle=['','#f7cf57','#7af0a0','#cf91ff'][m.value];ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(10,0);ctx.lineTo(0,10);ctx.lineTo(-10,0);ctx.closePath();ctx.fill();ctx.fillStyle='#0b1726';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText(['','I','II','III'][m.value],0,4);ctx.restore();}for(const m of materialLabels){ctx.fillStyle='#e1ffdf';ctx.font='bold 16px monospace';ctx.save();ctx.translate(m.x,m.y-(.65-m.life)*35);if(mirror)ctx.scale(-1,1);ctx.fillText('+'+m.value,0,0);ctx.restore();}}
function hammerPoint(){const r=60+25*custom.selected('hammerLength');return {x:player.x+Math.cos(hammerAngle)*r,y:player.y+Math.sin(hammerAngle)*r};}
function updateCustomWeapons(dt){if(stageNumber===10&&stageTen.inCover){gmSlashes=[];return;}if(stageNumber===9&&!stageNine.counter||stageNumber===8&&stageEight.weaponBlocked)return;if(stageNumber===7&&(stageSeven.coreActive||stageSeven.locked))return;if(stageNumber===5&&stageFive.weaponBlocked)return;if(player.dying>0)return;gmSlashes=gmSlashes.filter(s=>(s.life-=dt)>0);if(player.hammer){const p=hammerPoint();const damage=1+.5*custom.selected('hammerPower');for(const e of enemies)if(e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<35&&(e.hammerAt??-10)<time-.35){e.hammerAt=time;damageEnemy(e,damage,{x:p.x,y:p.y,r:35});}if(charZaku&&Math.hypot(charZaku.x-p.x,charZaku.y-p.y)<40&&(charZaku.hammerAt??-10)<time-.35){charZaku.hammerAt=time;hitChar({x:p.x,y:p.y,w:30,h:30,damage,life:1});}if(boss&&!groundStage&&stageNumber===2&&!boss.dying)hitMusai({x:p.x,y:p.y,w:22,h:22,damage:damage*dt*2,life:1});const erase=custom.selected('hammerErase');if(erase)bullets=bullets.filter(b=>{const needed=b.type==='laser'?3:['grenade','guardGrenade','legMissile','missile'].includes(b.type)?2:b.type==='rock'?99:1;return erase<needed||!(b.type==='laser'?Math.abs(b.x-p.x)<(b.w||48)/2+12&&Math.abs(b.y-p.y)<(b.h||20)/2+12:Math.hypot(b.x-p.x,b.y-p.y)<(b.r||6)+14);});}
 if(lv('gmMelee')&&!player.evolved&&!(stageNumber===7&&stageSeven.coreActive))for(let i=0;i<player.options;i+=2){gmSlashClocks[i]=Math.max(0,gmSlashClocks[i]-dt);if(gmSlashClocks[i]>0)continue;const p=optionPosition(i),target=enemies.find(e=>e.hp>0&&e.x-p.x>=-10&&e.x-p.x<85&&Math.abs(e.y-p.y)<42);const guard=boss&&!groundStage&&stageNumber===2&&(boss.guards||[]).find(g=>g.hp>0&&Math.abs(boss.x+g.x-p.x)<85&&Math.abs(boss.y+g.y-p.y)<42);if(target||guard){gmSlashClocks[i]=.7;optionClocks[i]=Math.max(optionClocks[i],.42);gmSlashes.push({...p,index:i,life:.3});if(target){if(!target.geneRetreat&&!denimProtected(target)&&!target.recoveryShield&&!hawkDashProtected(target)&&!target.cover?.hp&&!target.ambushCover?.hp){const shield=target.shielding;target.shielding=false;damageEnemy(target,3);target.shielding=shield;}}else{guard.hp=Math.max(0,guard.hp-3);if(!guard.hp){score+=300;destroySuit('zakuShield',boss.x+guard.x,boss.y+guard.y);materialDrop(boss.x+guard.x,boss.y+guard.y,2);}}}}
}
function drawCustomWeapons(){if(stageNumber===10&&(stageTen.locked||stageTen.inCover))return;if(stageNumber===9&&!stageNine.counter||stageNumber===8&&stageEight.weaponBlocked)return;if(stageNumber===7&&(stageSeven.coreActive||stageSeven.locked)||stageNumber===5&&stageFive.weaponBlocked||stageNumber===6&&stageSix.inFinale)return;if(!player||player.dying>0||(stageNumber===3&&stageThree.playerEvacuating())||(stageNumber===4&&stageFour.inBoarding)||(stageNumber===5&&stageFive.playerHidden))return;if(player.hammer&&!(stageNumber===4&&stageFour.drawHumanHammer?.(hammerPoint())))weaponArt.drawHammer(player.x,player.y,hammerPoint(),custom.selected('hammerLength'));for(const s of gmSlashes){ctx.strokeStyle='#ffafe2';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(s.x+15,s.y+28);ctx.lineTo(s.x+70,s.y-35);ctx.stroke();}}
function customStatsHud(){if(!player)return;const ratio=Math.max(0,player.hp/player.maxHp);$('hp-fill').style.width=ratio*100+'%';$('hp-fill').style.background=ratio>.5?'#71e9ae':ratio>.25?'#f5cd61':'#ff7787';$('hp-text').textContent=Math.ceil(player.hp)+' / '+player.maxHp;$('material-count').textContent='素材 '+custom.pending+'（倉庫 '+custom.bank+'）';}
function settleCustomClear(){if(custom.settled)return;clearMaterialReward=custom.clear();player.hp=Math.min(player.maxHp,player.hp+Math.ceil(player.maxHp*.3));}
function openCustomMenu(newRecord=false){if(!['clear','paused'].includes(state))return;settleCustomClear();window.resultCounterSound(false);$('arcade-results').style.display='none';$('arcade-results').src='about:blank';$('overlay').style.display='none';state='customizing';keys.clear();releaseTouch();customMode='run';customSection='weapons';customCategory='shooting';customWeapon='vulcan';customUpgrade='vulcanMix';customConfirm='';resultRecord=newRecord;customNotice=luna2Test?'回収した素材で次面向けの改造を試せます。':'最大HPの30％を無料回復。素材を使って次の戦闘に備えよう。';orderDraft=custom.order;resultUI.start({score,bank:custom.bank,earned:clearMaterialReward});$('custom-panel').style.display='flex';renderCustomMenu();ensureResultMusic();}
function repairPlayer(amount=1){if(state!=='customizing'||!Number.isFinite(amount)||amount<=0)return false;const recovery=Math.min(amount,Math.max(0,player.maxHp-player.hp)),cost=Math.ceil(recovery);if(cost<=0||!custom.repair(cost))return false;player.hp=Math.min(player.maxHp,player.hp+recovery);customNotice='HPを'+recovery+'回復しました（'+cost+'pt）。';return true;}
function buyExtraLife(){if(state!=='customizing'||player.hp<=0)return false;const cost=Math.ceil(player.maxHp);if(!custom.spend(cost))return false;lives++;customNotice=cost+'ptで残機＋1。残機は'+lives+'です。';return true;}
function renderCustomMenu(){const selection=workshopUI.select(customCategory,customWeapon,customUpgrade);customWeapon=selection.weapon;customUpgrade=selection.key;const seconds=Math.floor(time),elapsed=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');const status={hp:player.hp,maxHp:player.maxHp,lives,bank:custom.bank};$('custom-panel').innerHTML='<div class="custom-shell result-shell workshop-shell">'+resultUI.summary({stage:stageNumber,title:stageNumber===10?'ガルマ散る':stageNumber===9?'翔べ！ガンダム':stageNumber===8?'民間人搬送・敵陣突破':stageNumber===7?'コア・ファイター脱出せよ':stageNumber===6?'ガルマ出撃す':stageNumber===5?'大気圏突入':stageNumber===4?'ルナツー脱出作戦':stageNumber===3?'敵の補給艦を叩け！':groundStage?'ガンダム大地に立つ!!':'ガンダム破壊命令',score,bonus:Math.min(score,stageNumber===9?stageNine.bonus:groundStage?2000:5000),elapsed,record:resultRecord,...status,earned:clearMaterialReward,actions:workshopUI.repairs(status)})+workshopUI.render({section:customSection,category:customCategory,weapon:customWeapon,key:customUpgrade,mode:customMode,confirm:customConfirm,notice:custom.saveError||customNotice,order:orderDraft,stage:stageNumber,testMode:!!developerConfig,...status})+'</div>';
 if(stageNumber===10&&stageTen.nextPreview){const next=$('custom-panel').querySelector('[data-custom="continue"]');if(next)next.textContent='第11話の予告へ →';}
}
(window.bindMenuTap||((el,fn)=>el.addEventListener('click',fn)))($('custom-panel'),e=>{const b=e.target.closest?.('button');if(!b||b.disabled||state!=='customizing')return;if(b.dataset.section){customSection=b.dataset.section;customConfirm='';}else if(b.dataset.weapon){customWeapon=b.dataset.weapon;customUpgrade=workshopUI.weapons[customWeapon].keys[0];customConfirm='';}else if(b.dataset.upgrade){customUpgrade=b.dataset.upgrade;customConfirm='';}else if(b.dataset.category){customCategory=b.dataset.category;customConfirm='';}else if(b.dataset.mode){customMode=b.dataset.mode;customConfirm='';customNotice=customMode==='permanent'?'恒久改造を選択中。各項目を2回押して確定します。':'今回用の強化。再出撃時に失われます。';}else if(b.dataset.customBuy){const k=b.dataset.customBuy,mode=custom.defs[k].runOnly?'run':customMode;if(mode==='permanent'&&customConfirm!==k){customConfirm=k;customNotice='再出撃後も残る改造です。同じボタンをもう一度押して確定。';renderCustomMenu();return;}if(custom.buy(k,mode,customConfirm===k)){applyCustomStats();customNotice=custom.defs[k].name+'を強化しました。';}else customNotice='素材不足、MAX、または保存エラーです。';customConfirm='';}else if(b.dataset.move!==undefined){const i=+b.dataset.move,j=i+(+b.dataset.dir);[orderDraft[i],orderDraft[j]]=[orderDraft[j],orderDraft[i]];customConfirm='';}else if(b.dataset.custom==='repair'){repairPlayer(1);}else if(b.dataset.custom==='oneup'){buyExtraLife();}else if(b.dataset.custom==='repair10'){repairPlayer(10);}else if(b.dataset.custom==='repairAll'){repairPlayer(player.maxHp-player.hp);}else if(b.dataset.custom==='order'){if(customMode==='permanent'&&customConfirm!=='order'){customConfirm='order';customNotice='もう一度押すと恒久の並びを保存します。';renderCustomMenu();return;}customNotice=custom.reorder(orderDraft,customMode,customConfirm==='order')?'並びを設定しました。':'素材不足、または保存エラーです。';customConfirm='';}else if(b.dataset.custom==='retry'&&developerConfig){startDeveloperTest(developerConfig);return;}else if(b.dataset.custom==='continue'){if(luna2Test){reset();return;}$('custom-panel').style.display='none';state='clear';beginIntermission();return;}hud();renderCustomMenu();});
$('custom-panel').addEventListener('change',e=>{const k=e.target.dataset.setting;if(state==='customizing'&&k)custom.select(k,+e.target.value);});
function drawVerticalMelee(name,x,y,height,alpha=1,face=1){const f=images[name];if(!f)return false;const scale=height/f.bodyHeight,dx=(f.sx-f.bodyX)*scale,dy=(f.sy-f.bodyBottom)*scale+height/2,reach=150+35*lv('javelinLength'),up=f.verticalDirection<0,cut=clamp(up?f.bodyTop-20:f.bodyBottom+18,f.sy+1,f.sy+f.sh-1),split=(cut-f.bodyBottom)*scale+height/2;ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;if(up){ctx.drawImage(f.im,f.sx,cut,f.sw,f.sy+f.sh-cut,dx,split,f.sw*scale,(f.sy+f.sh-cut)*scale);ctx.drawImage(f.im,f.sx,f.sy,f.sw,cut-f.sy,dx,-reach,f.sw*scale,split+reach);}else{ctx.drawImage(f.im,f.sx,f.sy,f.sw,cut-f.sy,dx,dy,f.sw*scale,(cut-f.sy)*scale);ctx.drawImage(f.im,f.sx,cut,f.sw,f.sy+f.sh-cut,dx,split,f.sw*scale,Math.max(1,reach-split));}ctx.restore();return true;}
function meleeLineClear(target){if(stageNumber===10)return stageTen.meleeLineClear(target);if(stageNumber===4&&stageFour.humanActive)return stageFour.meleeLineClear(player,target);if(!terrainActive())return true;const n=Math.max(1,Math.ceil(Math.hypot(target.x-player.x,target.y-player.y)/8));for(let i=1;i<n;i++){const x=player.x+(target.x-player.x)*i/n,y=player.y+(target.y-player.y)*i/n;if(y<terrain(scroll+x,true)||y>terrain(scroll+x))return false;}return true;}
function javelinVector(target){const dx=target.x-player.x,dy=target.y-player.y,axis=Math.abs(dy)>Math.abs(dx)?'y':'x',along=axis==='y'?dy:dx,cross=axis==='y'?dx:dy;return {axis,direction:along<0?-1:1,along:Math.abs(along),cross:Math.abs(cross)};}
function canTargetWithMelee(enemy){return enemy.hp>0&&enemy.stage4Kind!=='soldier';}
function startJavelin(){if(stageNumber===9&&!stageNine.counter||stageNumber===8&&stageEight.weaponBlocked)return false;if(stageNumber===7&&(stageSeven.coreActive||stageSeven.locked))return false;if(launch||player.dying>0||player.melee||player.meleeCooldown>0)return false;const reach=150+35*lv('javelinLength'),candidates=enemies.filter(canTargetWithMelee).map(target=>({kind:'enemy',target}));if(charZaku?.hp>0&&!['retreat','retreatSpeech'].includes(charZaku.mode))candidates.push({kind:'char',target:charZaku});if(boss&&!groundStage&&stageNumber===2&&!boss.dying&&boss.x<=900)for(const g of boss.guards||[])if(g.hp>0)candidates.push({kind:'guard',target:g});const close=candidates.filter(m=>{const p=meleePosition(m);const v=javelinVector(p);return !m.target.hidden&&(v.axis!=='y'||player.javelinVertical)&&v.along<=reach&&v.cross<=28&&meleeLineClear(p);}).sort((a,b)=>Math.hypot(meleePosition(a).x-player.x,meleePosition(a).y-player.y)-Math.hypot(meleePosition(b).x-player.x,meleePosition(b).y-player.y));if(!close.length)return false;player.melee={...close[0],javelin:true,axis:javelinVector(meleePosition(close[0])).axis,direction:javelinVector(meleePosition(close[0])).direction,age:0,hit:false};player.meleeCooldown=.9-.12*lv('javelinRate');return true;}
function strikeJavelin(m){const reach=150+35*lv('javelinLength'),damage=3+lv('javelinPower'),inside=p=>{const dx=p.x-player.x,dy=p.y-player.y,along=(m.axis==='y'?dy:dx)*m.direction,cross=Math.abs(m.axis==='y'?dx:dy);return along>=-10&&along<=reach&&cross<=28&&meleeLineClear(p)};if(!muted)playSfx('saberSwing');for(const e of enemies){if(e.hp<=0||!inside(e)||e.recoveryShield||denimProtected(e))continue;if(e.geneRetreat){killRetreatingGene(e);continue;}if(e.cover?.hp>0||e.ambushCover?.hp>0){damageCover(e.cover||e.ambushCover,damage);continue;}const shielding=e.shielding,mode=e.hawkMode;e.shielding=false;if(e.hawk&&mode==='dash')e.hawkMode='javelin-hit';damageEnemy(e,damage);e.shielding=shielding;e.hawkMode=mode;}if(charZaku&&inside(charZaku))hitChar({x:charZaku.x,y:charZaku.y,w:1,h:1,damage,life:1});if(boss&&!groundStage&&stageNumber===2&&!boss.dying)for(const g of boss.guards||[])if(g.hp>0&&inside(guardPosition(g))){g.hp=Math.max(0,g.hp-damage);if(!g.hp){score+=300;const p=guardPosition(g);destroySuit('zakuShield',p.x,p.y);materialDrop(p.x,p.y,2);}}}

let optionClocks=[0,0,0,0];
function optionName(i){return player?.evolved?(i%2?'guntank':'guncannon'):(i%2?'ball':'gm');}
const OPTION_SPACING=65, OPTION_TRAIL_LENGTH=OPTION_SPACING*4+40;
function recordOptionTrail(){const head=history[0];if(!head){history.push({x:player.x,y:player.y});return}if(Math.hypot(player.x-head.x,player.y-head.y)<.01)return;history.unshift({x:player.x,y:player.y});let distance=0;for(let i=1;i<history.length;i++){distance+=Math.hypot(history[i].x-history[i-1].x,history[i].y-history[i-1].y);if(distance>OPTION_TRAIL_LENGTH){history.length=i+1;break;}}}
function optionTrailPosition(i){let remaining=OPTION_SPACING*(i+1);for(let j=1;j<history.length;j++){const a=history[j-1],b=history[j],length=Math.hypot(b.x-a.x,b.y-a.y);if(length>=remaining&&length>0){const ratio=remaining/length;return {x:a.x+(b.x-a.x)*ratio,y:a.y+(b.y-a.y)*ratio}}remaining-=length;}const p=history[history.length-1]||player;return {x:p.x,y:p.y};}
function optionHeight(i){if(stageNumber===4&&stageFour.humanActive)return 56;return player?.evolved?42:(i%2?30:42);}
function optionPosition(i){const p={...optionTrailPosition(i)},height=optionHeight(i),im=images[optionName(i)];stopAtTerrain(p,im?height*im.sw/im.sh/2:24,height/2);if(stageNumber===3)stageThree.constrain(p,height/2);if(stageNumber===4)stageFour.constrain(p,height/2);return p;}
function drawOptions(){if(stageNumber===10&&stageTen.locked)return;if(stageNumber===9&&!stageNine.counter||stageNumber===8&&stageEight.weaponBlocked)return;for(let i=0;i<player.options;i++){const name=optionName(i),im=images[name],p=optionPosition(i),height=optionHeight(i);if(stageNumber===7&&stageSeven.drawOption(p.x,p.y))continue;if(stageNumber===4&&stageFour.drawHumanOption?.(i,p.x,p.y))continue;if(im){const left=stageNumber===10&&stageTen.facing<0;if(left){ctx.save();ctx.translate(2*p.x,0);ctx.scale(-1,1);}sprite(name,p.x,p.y,height*im.sw/im.sh);if(left)ctx.restore();}}}
function fireOptions(dt,trigger=false){if(stageNumber===9&&!stageNine.counter||stageNumber===8&&stageEight.weaponBlocked)return;if(stageNumber===7&&stageSeven.locked)return;if(stageNumber===5&&stageFive.weaponBlocked)return;
 if(player.dying>0||stageNumber===3&&stageThree.playerEvacuating()||
  stageNumber===4&&(stageFour.playerHidden||stageFour.inBoarding||stageFour.inBlockadeIntro))return;
 for(let i=0;i<player.options;i++){
  optionClocks[i]-=dt;
  if(optionClocks[i]>0||!trigger&&(stageNumber===9||stageNumber===10&&stageTen.manual))continue;
  const {x,y}=optionPosition(i),heavy=i%2;
  const interval=player.evolved?(heavy?.45:.22):(heavy?.7:.55);
  optionClocks[i]=Math.max(interval,player.missile?bazookaInterval():0);
  fireEquippedWeapon(x,y,true,optionName(i),1+.2*lv(heavy?'ballPower':'gmPower'),65+(heavy?15*lv('ballBlast'):0));
 }
}

let explosionSprites=[],blastRings=[];
let drag=null,wrecks=[],mouseHeld=false,mouseAnchor=null,moveTarget=null,afterimages=[],trailClock=0;
let victoryAge=0,victoryBlast=0;
let pausedFrom='playing';
let launch=null,launchBackdropOffset=0,launchBackdropSpeed=0;
function visualScroll(){return scroll+launchBackdropOffset;}
function updateStageSixLaunch(dt){
 const l=launch;l.stage6Phase??='hold';l.phaseAge=(l.phaseAge||0)+dt;player.x=80;player.y=H*.32;
 if(l.stage6Phase==='hold'||l.stage6Phase==='voice'){const name=l.stage6Phase==='hold'?'stage6AmuroHold':'stage6AmuroLaunch';if(!l.started){l.started=true;if(!muted)requestCharVoice(name);}if(dialogueCueFinished(l,name,scriptedVoiceDurations[name],dt)){l.stage6Phase=l.stage6Phase==='hold'?'tank':'shoot';l.phaseAge=0;l.started=false;}}
 else if(l.stage6Phase==='tank'){if(l.phaseAge>=6){l.stage6Phase='voice';l.phaseAge=0;l.started=false;}}
 else {
  if(!l.fallStarted){l.fallStarted=true;l.fallAudioAge=0;l.fallScene={};if(!muted)requestCharVoice('stage6AmuroFall');}
  l.fallAudioAge+=dt;const media=sfxPool.stage6AmuroFall?.[0],done=dialogueCueFinished(l.fallScene,'stage6AmuroFall',15.7,dt);const position=muted||voiceUnavailable(media)||done?l.fallAudioAge:Number.isFinite(media.currentTime)?media.currentTime:0;l.fallAudioPosition=Math.max(l.fallAudioPosition||0,position);
  const u=clamp(l.fallAudioPosition/14.1,0,1),previous=l.trajectoryPosition||0,advance=Math.max(0,l.fallAudioPosition-previous);l.trajectoryPosition=l.fallAudioPosition;
  const speed=1400*clamp(l.fallAudioPosition/.3,0,1)*(1-u);launchBackdropSpeed=speed;launchBackdropOffset+=speed*advance;
  player.x=80+480*(2*u-u*u);player.y=H*.32+(stageSix.groundY-H*.32)*u*u;l.age=2.2+l.fallAudioPosition;
  if(l.fallAudioPosition>=5.8)l.stage6Phase='fall';
  if(l.fallAudioPosition>=14.1){launchBackdropSpeed=0;stageSix.finishStoryLanding();launch=null;player.inv=3;shake=7;keys.clear();releaseTouch();}

 }
 history=[{x:player.x,y:player.y}];
}
function updateLaunch(dt){if(stageNumber===6){updateStageSixLaunch(dt);return;}if(stageNumber===5){stageFive.advanceArrival(dt);launch.arrivalAge=(launch.arrivalAge||0)+dt;if(launch.arrivalAge<6){const t=clamp(launch.arrivalAge/6,0,1);player.x=80-W*(1-t*t*(3-2*t));player.y=H/2;return;}if(!launch.voiceStarted){launch.voiceStarted=true;if(!muted)playSfx('amuroVoice');}}if(launch.kind==='truck'){const media=sfxPool.amuroGroundVoice?.[0];if(muted||voiceUnavailable(media)){launch.voiceDone=true;launch.age+=dt;}else if(!launch.voiceDone){launch.voiceDone=dialogueCueFinished(launch,'amuroGroundVoice',3.7,dt);const position=Number.isFinite(media.currentTime)?media.currentTime:0;launch.age=Math.max(launch.age,Math.min(3.7,position));if(launch.voiceDone&&(media.ended||position>=3.685))launch.age=Math.max(launch.age,3.7);}else launch.age+=dt;const t=clamp((launch.age-9)/2,0,1);player.x=160;player.y=H/2;history=[{x:player.x,y:player.y}];if(launch.age>=11&&!voicePending&&voiceRemaining<=0){launch=null;player.x=160;player.inv=3;keys.clear();releaseTouch();}return;}const previousAge=launch.age,media=sfxPool.amuroVoice?.[0];if(!launch.voiceDone){if(muted||voiceUnavailable(media)){launch.voiceDone=true;launch.age+=dt;}else{const complete=dialogueCueFinished(launch,'amuroVoice',5.442653061224489,dt),position=Number.isFinite(media.currentTime)?media.currentTime:0;launch.age=Math.max(launch.age,position);if(complete){launch.voiceDone=true;if(position<.015)launch.age=Math.max(launch.age,2.2);}}}else launch.age+=dt;const advance=Math.max(0,launch.age-previousAge),acceleration=clamp((launch.age-2.2)/.3,0,1),settle=clamp((launch.age-7.5)/.5,0,1);launchBackdropSpeed=advance>0?1400*acceleration*(1-settle):0;launchBackdropOffset+=launchBackdropSpeed*advance;const t=clamp((launch.age-2.2)/5.3,0,1);player.x=80+340*t*t;player.y=stageNumber===6?H*.32:H/2;history=[{x:player.x,y:player.y}];if(launch.age>=8){if(stageNumber===5)stageFive.finishLaunch();if(stageNumber===6)stageSix.beginCoast();launch=null;launchBackdropSpeed=0;player.x=420;player.inv=3;keys.clear();releaseTouch();}}
function drawLaunch(){if(launch.kind==='truck'){const age=launch.age,index=Math.min(19,Math.floor(Math.max(0,age-2.5)/6.5*20)),frame=images['truckRise'+index],standing=images.truckRise19;if(!frame||!standing)return;const bodyHeight=65*images.zaku.sh/images.zaku.sw*1.28,scale=bodyHeight/Math.max(1,standing.sh-80),cellWidth=frame.im.width/5,cellX=Math.floor(index%5*cellWidth),left=160-standing.sw*scale*.62,bottom=H/2+bodyHeight/2+80*scale;ctx.save();ctx.imageSmoothingEnabled=false;if(age<9){ctx.drawImage(frame.im,frame.sx,frame.sy,frame.sw,frame.sh,left+(frame.sx-cellX-16)*scale,bottom-frame.sh*scale,frame.sw*scale,frame.sh*scale);}else{const exit=(age-9)*65;const truck=images.transportTruck,truckWidth=standing.sw*scale,truckHeight=truckWidth*truck.sh/truck.sw;ctx.save();ctx.translate(left-exit+truckWidth,bottom-truckHeight);ctx.scale(-1,1);ctx.drawImage(truck.im,truck.sx,truck.sy,truck.sw,truck.sh,0,0,truckWidth,truckHeight);ctx.restore();sprite('gundamUnarmed',player.x,player.y,bodyHeight*images.gundamUnarmed.sw/images.gundamUnarmed.sh);}ctx.restore();return;}const ship=images.whiteBaseCatapult;if(!ship)return;const retreat=launch.age>2.2?(launch.age-2.2)*320:0,w=1100,h=w*ship.sh/ship.sw;const entry=stageNumber===5?W*(1-(()=>{const t=clamp((launch.arrivalAge||0)/6,0,1);return t*t*(3-2*t);})()):0;const x=115-w-retreat-entry,y=(stageNumber===6?H*.32:player.y)-h*.84;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(ship.im,ship.sx,ship.sy,ship.sw,ship.sh,x,y,w,h);ctx.restore();if(stageNumber===6){stageSix.drawLaunchTank(launch);stageSix.drawPlayer(1);}else sprite('gundamUnarmed',player.x,player.y,65*images.zaku.sh/images.zaku.sw*images.gundamUnarmed.sw/images.gundamUnarmed.sh);}
function drawLaunchTitle(){if(stageNumber===6){ctx.save();ctx.textAlign='center';ctx.fillStyle='#fff4c7';ctx.shadowColor='#2d1e0f';ctx.shadowBlur=8;ctx.font='bold 26px sans-serif';ctx.fillText('第6話',W/2,145);ctx.font='bold 42px sans-serif';ctx.fillText('ガルマ出撃す',W/2,200);ctx.restore();return;}const age=launch.kind==='truck'?launch.age*8/11:launch.age,alpha=Math.min(clamp((age-2.5)/.6,0,1),clamp((7.5-age)/.7,0,1));if(alpha<=0)return;ctx.save();ctx.globalAlpha=alpha;ctx.textAlign='center';ctx.shadowColor='#000';ctx.shadowBlur=10;ctx.fillStyle='#fff';ctx.font='bold 25px sans-serif';ctx.fillText(launch.kind==='truck'?'第1話':stageNumber===5?'第5話':stageNumber===4?'第4話':stageNumber===3?'第3話':'第2話',W/2,150);ctx.font='bold 46px sans-serif';ctx.fillText(launch.kind==='truck'?'ガンダム大地に立つ!!':stageNumber===5?'大気圏突入':stageNumber===4?'ルナツー脱出作戦':stageNumber===3?'敵の補給艦を叩け！':'ガンダム破壊命令',W/2,213);ctx.restore();}
function stopAllAudio(suspendContext=true){stageNine?.pauseFarewell();stageTen.pauseMedia?.();battleDialogue?.pause();airComms?.pause();requestedVoiceMedia=null;groundBossIntro?.pause();voiceEpoch++;voicePending=null;voiceRemaining=0;stopBgm();for(const pool of Object.values(sfxPool))for(const media of pool)media.pause();if(suspendContext)try{audio?.suspend?.()?.catch(()=>{})}catch{}}
function backgroundPause(){if(intermissionActive){if(document.hidden)intermissionActive.pause();return;}if(savePause)return;if(episodePreview){if(document.hidden)episodePreview.pause();return;}if(!document.hidden&&(developerMenu?.visible||Date.now()<developerFocusUntil))return;if(state==='customizing'){if(document.hidden){stopAllAudio();resultUI.update(0,false);}return;}if(!document.hidden&&(state==='clear'||state==='paused'&&pausedFrom==='clear')&&$('arcade-results').style.display==='block')return;keys.clear();releaseTouch();if(['playing','victory','clear'].includes(state))pause();stopAllAudio();}
let charZaku=null,charAppeared=false,charTrail=[];
function recordCharTrail(x,y,c){if(Math.hypot(c.x-x,c.y-y)>.01)charTrail.push({x,y,endX:c.x,endY:c.y,life:.65});}
function drawCharTrail(){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';for(const p of charTrail){ctx.globalAlpha=p.life/.65;ctx.shadowColor='#ff334f';ctx.shadowBlur=12;ctx.strokeStyle='#ff395a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.endX,p.endY);ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#ffc0c8';ctx.lineWidth=.7;ctx.stroke();}ctx.restore();}
async function loadChar(){const im=new Image();im.src='assets/sd-char-zaku-actions.png';await decodeImage(im);images.charZaku={im,sx:40,sy:85,sw:350,sh:305};images.charFire={im,sx:405,sy:85,sw:395,sh:305};}
function spawnChar(){charAppeared=true;charZaku={x:W+55,y:H/2,hp:8,max:8,mode:'move',clock:1.3,shot:0,dodge:0,goalX:870,goalY:210,age:0,remaining:35,duration:35};if(stageNumber===3){stageThree.beginChar(charZaku);if(!muted){beginStage3CharMusic();requestCharVoice('charStage3Voice');updateBgm(0);}return;}tone(220,.3,'sawtooth');if(!muted){playSfx('charVoice');duckBgm(5);}}
function beginCharRetreat(c){
 if(stageNumber!==3){c.mode='retreat';return;}
 c.mode='retreatSpeech';
 if(!muted)requestCharVoice('charStage3Retreat');
}
function updateStageThreeRetreatSpeech(c,dt){
 setCharMoveSound(false);
 if(dialogueCueFinished(c,'charStage3Retreat',scriptedVoiceDurations.charStage3Retreat,dt)){
  c.mode='retreat';
  c.facing=1;
 }
}
function fireCharMachinegun(x,y,cap=3){aimed(x,y,310,cap);tone(450,.025,'square',.025);}
function updateChar(dt){charTrail=charTrail.filter(p=>(p.life-=dt)>0);const c=charZaku;if(!c){setCharMoveSound(false);return}const oldX=c.x,oldY=c.y;c.age+=dt;if(stageNumber===3&&c.mode==='retreatSpeech'){updateStageThreeRetreatSpeech(c,dt);return;}if(c.mode!=='retreat'&&!(stageNumber===3&&c.counterActive)){c.remaining=Math.max(0,(c.remaining??35)-dt);if(c.remaining===0){
 c.timedOut=true;
 beginCharRetreat(c);
 if(c.mode==='retreatSpeech')return;
}}if(c.mode==='retreat'){c.x+=540*dt;c.y=clamp(c.y-100*dt,70,H-70);recordCharTrail(oldX,oldY,c);if(c.x>W+120){charZaku=null;if(stageNumber===3){endStage3CharMusic();updateBgm(0);}}setCharMoveSound(!!charZaku);return}if(stageNumber===3){stageThree.updateChar(c,dt);recordCharTrail(oldX,oldY,c);setCharMoveSound(Math.hypot(c.x-oldX,c.y-oldY)>.01);return;}c.dodge=Math.max(0,c.dodge-dt);c.clock-=dt;
 const threat=shots.find(s=>s.life>0&&s.vx>0&&s.x<c.x&&c.x-s.x<280&&Math.abs(s.y+s.vy*(c.x-s.x)/s.vx-c.y)<36+s.h/2);
 if(threat&&c.dodge<=0&&c.x<W-60){c.mode='dodge';c.clock=.32;c.dodge=.95;c.goalX=clamp(c.x+(Math.random()<.5?-120:120),90,1080);c.goalY=clamp(c.y+(c.y<H/2?160:-160),95,H-95);}
 if(c.mode==='attack'){c.shot-=dt;if(c.shot<=0){c.shot=.12;fireCharMachinegun(c.x-32,c.y)}if(c.clock<=0){c.mode='move';c.clock=1.1;c.goalX=rand(90,1080);c.goalY=rand(85,H-85)}}
 else{const dx=c.goalX-c.x,dy=c.goalY-c.y,length=Math.hypot(dx,dy),step=Math.min(length,540*dt);if(length>0){c.x+=dx/length*step;c.y+=dy/length*step}if(c.clock<=0||length<5){c.mode='attack';c.clock=1.15;c.shot=0}}
 stopAtTerrain(c,36,36);recordCharTrail(oldX,oldY,c);setCharMoveSound(c.mode!=='attack'&&Math.hypot(c.x-oldX,c.y-oldY)>.01);if(Math.hypot(c.x-player.x,c.y-player.y)<45&&!meleeContactSafe(c))hit();}
function hitChar(s){const c=charZaku;if(!c||c.hp<=0||['retreat','retreatSpeech'].includes(c.mode)||s.life<=0)return;if(stageNumber===3&&!stageThree.charVulnerable(c)){if(Math.abs(s.x-c.x)<s.w/2+27&&Math.abs(s.y-c.y)<s.h/2+29)s.life=0;return;}if(Math.abs(s.x-c.x)<s.w/2+27&&Math.abs(s.y-c.y)<s.h/2+29){s.life=0;let damage=s.damage;
 if(stageNumber===3)damage=stageThree.charDamage(c,damage);
 if(damage<=0)return;
 c.hp=Math.max(0,c.hp-damage);particles.push({x:c.x-25,y:c.y,vx:-80,vy:rand(-60,60),life:.2,color:'#ffd4bb',r:4});if(c.hp===0){beginCharRetreat(c);materialDrop(c.x,c.y,3,3);score+=1800;for(let i=0;i<3;i++)capsules.push({x:c.x-60-i*45,y:c.y+(i-1)*25,age:0});tone(700,.18,'triangle');}}}
function drawChar(){drawCharTrail();const c=charZaku;if(!c)return;const name=stageNumber===3&&c.mode!=='retreat'?stageThree.charArt(c):c.mode==='attack'?'charFire':'charZaku',im=images[name];if(stageNumber===3)stageThree.drawCharCue(c);if(!im)return;if(stageNumber===3&&(c.mode==='retreat'||c.facing>0)){ctx.save();ctx.translate(c.x,c.y);ctx.scale(-1,1);sprite(name,0,0,72*im.sw/im.sh);ctx.restore();}else sprite(name,c.x,c.y,72*im.sw/im.sh);ctx.fillStyle='#39552b';ctx.fillRect(360,55,480,7);ctx.fillStyle='#ff777b';ctx.fillRect(360,55,480*c.hp/c.max,7);ctx.fillStyle='#193746';ctx.fillRect(360,66,480,7);ctx.fillStyle=(c.remaining??35)<8?'#ffbc64':'#76dfff';ctx.fillRect(360,66,480*(c.remaining??35)/(c.duration||35),7);ctx.fillStyle='#ffc1bc';ctx.font='12px monospace';ctx.textAlign='center';ctx.fillText(c.mode==='retreatSpeech'?'CHAR ZAKU  /  撤退通信':c.mode==='retreat'?'CHAR ZAKU  /  撤退':'CHAR ZAKU  /  '+(stageNumber===3?(c.counterActive?'反撃中':c.tauntsDone<3?'防御 '+c.tauntsDone+'/3':'防御解除'):'SPEED ×3')+'  /  HP '+c.hp,W/2,42);ctx.textAlign='left';}
function beginVictory(){if(stageNumber>=3){if(state!=='playing')return;if(stageNumber===3&&boss){const oldZaku=boss.units[1];materialDrop(oldZaku.x,oldZaku.y,3,4);}score+=stageNumber===9?stageNine.bonus:5000;boss=null;enemies=[];bullets=[];shots=[];state='victory';victoryAge=0;releaseTouch();keys.clear();hud();return;}if(state==='victory'||state==='clear'||boss?.dying)return;if(!groundStage&&boss)materialDrop(boss.x,boss.y,3,4);if(groundStage){score+=2000;boss=null;enemies=[];bullets=[];shots=[];state='victory';victoryAge=0;releaseTouch();hud();return;}setCharMoveSound(false);charZaku=null;charTrail=[];boss.dying=true;victoryAge=0;victoryBlast=0;score+=5000;enemies=[];bullets=[];shots=[];wrecks=[];releaseTouch();keys.clear();state='victory';explode(boss.x+225,boss.y-78,'#ffcc73',60,'ship');hud();}
function updateVictory(dt){updateMaterials(dt);updateWrecks(dt);victoryAge+=dt;shake=Math.max(0,shake-22*dt);if(boss){boss.y+=9*dt;victoryBlast-=dt;if(victoryAge<3.5&&victoryBlast<=0){victoryBlast=.16+Math.random()*.12;explode(boss.x+rand(-270,240),boss.y+rand(-45,80),'#ffbe6b',24,'silent')}if(victoryAge>=3.5&&!boss.finalBurst){boss.finalBurst=true;for(const x of [-210,-80,60,210])explode(boss.x+x,boss.y+rand(-30,60),'#ffe2a3',50,x===-210?'ship':'silent')}if(victoryAge>=4.1)boss=null;}else scroll+=110*dt;for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);if(victoryAge>=(stageNumber>=3?0:5.3)){state='clear';const newRecord=score>best;save();showArcadeResults(newRecord);if(state==='clear')overlay('MISSION COMPLETE',(stageNumber===7?'コア・ファイター帰還・降下完了！ SCORE ':stageNumber===6?'荒野突破成功！  SCORE ':stageNumber===5?'大気圏突入・着艦成功！  SCORE ':stageNumber===4?'ルナツー脱出成功！  SCORE ':stageNumber===3?'補給艦・旧ザク撃破！  SCORE ':'ムサイ撃破！  SCORE ')+String(score).padStart(6,'0')+'  /  BEST '+String(best).padStart(6,'0'),'もう一度出撃')}hud();}
const speedLevels=[120,230,350,520,780];
const held=code=>keys.has(code)||Array.from(touchKeys.values()).includes(code);
function releaseTouch(){touchKeys.clear();drag=null;mouseHeld=false;mouseAnchor=null;moveTarget=null;}
function enemyLaserTouches(b){let x=player.x-b.x,y=player.y-b.y;if(b.charBeam){const c=Math.cos(b.angle),s=Math.sin(b.angle);const px=x*c+y*s;y=-x*s+y*c;x=px;}return Math.abs(x)<b.w/2+playerHitRadius()&&Math.abs(y)<b.h/2+playerHitRadius();}
function skyTop(){return stageNumber===9?stageNine.skyTop:stageNumber===10&&stageTen.manual?-window.TenStreets.sky:0;}
function playerCeiling(){return stageNumber===9?stageNine.ceiling:stageNumber===10&&stageTen.manual?window.TenStreets.ceiling:35;}
function movePlayer(dt,dx,dy,strength=1){afterimages=afterimages.filter(p=>(p.life-=dt)>0);trailClock=Math.max(0,trailClock-dt);if(player.dying>0){afterimages=[];return}const speed=speedLevels[player.speed]*strength,oldX=player.x,oldY=player.y;if(dx||dy){moveTarget=null;const length=Math.hypot(dx,dy);player.x+=dx/length*speed*dt;player.y+=dy/length*speed*dt;}else if(moveTarget){const x=moveTarget.x-player.x,y=moveTarget.y-player.y,length=Math.hypot(x,y),step=Math.min(length,speed*dt);if(length>0){player.x+=x/length*step;player.y+=y/length*step}}player.x=clamp(player.x,40,W-45);player.y=clamp(player.y,playerCeiling(),H-35);if(player.x<oldX-.01)player.backBoost=.12;else if(player.x>oldX+.01)player.backBoost=0;if(player.speed===4&&Math.hypot(player.x-oldX,player.y-oldY)>.3&&trailClock===0){afterimages.push({x:oldX,y:oldY,suit:stageNumber!==10&&player.backBoost>0?'gundamBack':'gundam',left:stageNumber===10&&(Math.abs(player.x-oldX)>.1?player.x<oldX:stageTen.facing<0),life:.22});trailClock=.025;}}
function drawAfterimages(){if(stageNumber===8&&stageEight.kaiActive){for(const p of afterimages)stageEight.drawKaiTrail(p,p.life/.22*.32);return;}if(stageNumber===9&&!stageNine.counter||stageNumber===8&&stageEight.weaponBlocked)return;for(const p of afterimages){const im=images[p.suit];if(p.left){ctx.save();ctx.translate(2*p.x,0);ctx.scale(-1,1);}sprite(p.suit,p.x,p.y,65*images.zaku.sh/images.zaku.sw*im.sw/im.sh,p.life/.22*.32);if(p.left)ctx.restore();}}
let battleDialogue=null,airComms=null;
let state='loading',time=0,scroll=0,score=0,lives=3,best=0,selection=-1,player,boss=null,shots=[],enemies=[],bullets=[],capsules=[],particles=[],history=[],wave=0,turret=0,eruption=0,fireClock=0,missileClock=0,shake=0,muted=false,audio=null,ready=false;
try{best=Number(gameStorage.getItem('volcanic-best'))||0}catch{}
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const stars=Array.from({length:160},()=>({x:rand(0,W),y:rand(0,H),r:rand(.6,1.9),depth:rand(.1,.65)}));
function tone(freq,duration=.08,type='square',volume=.025){if(muted||voiceRemaining>0||battleDialogue?.audible||airComms?.audible)return;if(voiceRemaining>0)volume*=.08;try{audio??=window.GameSound?.context()||new(window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(35,freq*.4),audio.currentTime+duration);g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
const bgm=document.getElementById('bgm');
window.GameSound?.prepareBgm?.(bgm);
const stageBgm={ground:'game-assets/audio/gundam-kidou-m7.mp4?v=476',space:'game-assets/audio/nagai-nemuri.mp4?v=476'};
let resultBgmActive=false,stage3CharMusicActive=false,magellanBgmGain=1;
const stage3CharPreludeVolume=.80;
const stage3CharMusicSource='game-assets/audio/gundam-in-peril-v185.mp4?v=476';
const bufferedStage3CharMusic=window.GameSound?.create(stage3CharMusicSource);
let stage3CharMusic=bufferedStage3CharMusic||(window.Audio?new window.Audio(stage3CharMusicSource):null);
if(stage3CharMusic){stage3CharMusic.preload='none';stage3CharMusic.loop=true;}
const stage8EndingMusic=window.GameSound?.create('game-assets/audio/stage8-saint-ange-music.wav?v=476')||(window.Audio?new window.Audio('game-assets/audio/stage8-saint-ange-music.wav?v=476'):null);
if(stage8EndingMusic){stage8EndingMusic.preload='none';stage8EndingMusic.loop=false;}
let stage8EndingMusicActive=false;
function stage8EndingMusicWanted(){return !!stage8EndingMusic&&stageNumber===8&&state==='playing'&&!resultBgmActive&&!!stageEight?.endingMusicActive;}
const stage7AirMusic=window.GameSound?.create('game-assets/audio/stage7-air-combat.mp4?v=476')||(window.Audio?new window.Audio('game-assets/audio/stage7-air-combat.mp4?v=476'):null);
if(stage7AirMusic){stage7AirMusic.preload='none';stage7AirMusic.loop=true;}
let stage7AirMusicActive=false;const audioMixTest={active:false,mode:'both',key:'stage7SaylaReturn',scene:{}};
function stage7AirMusicWanted(){return !(audioMixTest.active&&audioMixTest.mode==='voice')&&!!stage7AirMusic&&stageNumber===7&&!resultBgmActive&&state==='playing'&&['fall','landing','shipExit','charDescent'].includes(stageSeven.snapshot().phase);}
// One continuous track: the intro plays once, then six returns to the drum
// passage, followed by the original ending. Never loop back to the intro.
const sortieMusicFile='game-assets/audio/stage9-fear-of-battle-6x.mp4?v=476';
const stage9SortieMusic=window.GameSound?.createStream?.(sortieMusicFile)||(window.Audio?new window.Audio(sortieMusicFile):null);
if(stage9SortieMusic){stage9SortieMusic.preload='none';stage9SortieMusic.loop=false;}
let stage9SortieActive=false,stage9SortieDone=false;
function currentBgm(){return stage9SortieActive&&!resultBgmActive?stage9SortieMusic:stage8EndingMusicActive&&!resultBgmActive?stage8EndingMusic:stage7AirMusicActive&&!resultBgmActive?stage7AirMusic:stage3CharMusicActive?stage3CharMusic:bgm;}
function beginStage3CharMusic(){if(!stage3CharMusic||stage3CharMusicActive)return;stopBgm();stage3CharMusicActive=true;bgmBlocked=false;rewindMedia(stage3CharMusic);stage3CharMusic.volume=stage3CharPreludeVolume;}
function endStage3CharMusic(){if(!stage3CharMusicActive)return;stopBgm();stage3CharMusicActive=false;bgmBlocked=false;}

const resultBgmTracks=['game-assets/audio/result-affection.mp4?v=476','game-assets/audio/result-relief.mp4?v=476'];
function selectStageBgm(){stage9SortieActive=false;stage8EndingMusicActive=false;stage7AirMusicActive=false;endStage3CharMusic();resultBgmActive=false;const source=groundStage||stageNumber===6||stageNumber===8||stageNumber===9||stageNumber===10?stageBgm.ground:stageBgm.space;if(!(bgm.src||'').endsWith(source))bgm.src=source;}
const scriptedVoiceDurations={stage8MsReport:4.15,stage8Cabin:9.97,stage8Approach:57.35002267573696,stage8ForcedLanding:26,stage8Landing:34.05,stage8Family:21,stage8ReconReturn:14,stage8Sniper:5.5,stage8SniperAmuro:1.46,stage8SniperZeon:1.93,stage8SniperWish:1.61,stage8SniperCrash:4.16,stage8GarmaOrder:6.4,stage9Catapult:16,stage8CannonDrop:19.77,stage8Epilogue:33.25,stage7GroundEpilogue:55,stage7SaylaReturn:16.0,stage7BeamOveruse:1.75,stage7WhereChar:0.64,stage7CharFreefall:4.58,stage7FallThought:5.1,stage7FallShout:1.85,stage7GundamLaunch:1.3,stage7ZakuDescentWarning:3.42,stage7AmuroSaylaRefit:16,stage7CharSortieOrder:10,stage7BrightAttackOrder:1.75,stage7AmuroWbSighting:42,stage7ChaseReinforcements:7,stage7CharRetreatOrder:6.8,stage7AmuroWbSupport:13,stage7AmuroBrightCall:18,stage7AmuroStopChar:2.75,stage7KomusaiDescend:4.62,stage7GarmaSupport:3.4,stage7SaylaCall:46,stage7KomusaiIntro:43.3,stage7CoreDialogue:30.55,stage7CoreCountdown:32.85,stage6FinaleGarma:22,stage6FinaleAmuro:2.8,stage6FinaleHayato:.71,stage6Battle152_1:1.14,stage6Battle158:5.05,stage6Battle169:3.63,stage6Battle170:2.67,stage6Battle175:2,stage6Battle177:2.21,stage6Battle178:2.41,stage6Battle183:5,stage6Battle184:5,stage6Battle186:5,stage6Battle069:1.79,stage6Battle107:2.55,stage6AmuroFall:15.7,stage6AmuroHold:9.5,stage6AmuroLaunch:26.05,stage4AmuroCharIdentity:4.27,stage5DuelFinish:0.98,stage5DuelDefy:1.08,stage5DuelPilot:3.15,stage5DuelTime:1.13,stage5DuelCrown:4.62,stage5KomChargeDialogue:14.4,stage5KomPraise:1.35,stage5KomDeath:9.6,stage5CrownBackgroundOrder:14.58,stage5CapsuleAttackerDeath:14.65,stage5CapsuleRecovery:12.6,stage5CharSpareRetreat:2.23,stage5SecondMissileWave:10.23,stage5CapsuleMissiles:10,stage5CharAttackOrder:6.3,stage5DrenMissileOrder:11.7,stage5EarthDescent:21.45,stage5AfterReentry:47.8,stage5MiraiCountdown:17.4,stage5CharAfterCooling:17.7,stage5AmuroCooling:28,stage5CrownScream:4.85,stage5BrightReturn:3.54,stage5TellAmuro:31.9,stage5CrownFinal:27.95,stage5CharRecovery:11.5,stage4CharArrivalVoice:6.89,charStage3Voice:6.89,charStage3Retreat:12,charTauntAmai:.46,charTauntPilot:1.09,charTauntOsoi:.76,gademSupplyOrders:13.53,gademSupplyDelivered:1.68,gademChargeDialogue:18,charStopGadem:2.47,gademTooFar:1.67,gademDefeatDialogue:10,brightFallBack:5.37,charStage3Epilogue:28,magellanSortieVoice:9.85,magellanMainGunOrderVoice:12.78,magellanMainGunFireVoice:40.48,magellanDemolitionVoice:4.4,magellanWakkeinVoice:.87,magellanCharDialogueVoice:39,stage4BoardingVoice:5.73,stage4BoardingReplyVoice:7.62};
const boardingVoices={order:'stage4BoardingVoice',reply:'stage4BoardingReplyVoice'};
const magellanFinisherVoices={order:'magellanMainGunOrderVoice',fire:'magellanMainGunFireVoice'};
const sfxFiles={stage8MsReport:'stage7-char-sortie-order',stage8Cabin:'stage8-parent-concern',stage8Approach:'stage8-approach',stage8ForcedLanding:'stage8-forced-landing',stage8Landing:'stage8-landing-farewell',stage8Family:'stage8-family',stage8ReconReturn:'stage8-recon-return',stage8Sniper:'stage8-sniper-dialogue',stage8SniperAmuro:'stage8-amuro-spotted',stage8SniperZeon:'stage8-sniper-zeon',stage8SniperWish:'stage8-sniper-wish',stage8SniperCrash:'stage8-sniper-crash',stage8GarmaOrder:'stage8-garma-order',stage9Catapult:'stage9-sayla-amuro',stage8CannonDrop:'stage8-cannon-drop',stage8Epilogue:'stage8-saint-ange-epilogue',stage7GroundEpilogue:'stage7-ground-epilogue',stage7SaylaReturn:'stage7-sayla-return-support',stage7BeamOveruse:'stage7-amuro-beam-overuse',stage7WhereChar:'stage7-amuro-where-char',stage7CharFreefall:'stage7-char-freefall',stage7FallThought:'stage7-amuro-fall-thought',stage7FallShout:'stage7-amuro-fall-shout',stage7GundamLaunch:'stage7-amuro-launch',stage7ZakuDescentWarning:'stage7-zaku-descent-warning',stage7AmuroSaylaRefit:'stage7-amuro-sayla-refit',stage7CharSortieOrder:'stage7-char-sortie-order',stage7BrightAttackOrder:'stage7-bright-attack-order',stage7AmuroWbSighting:'stage7-amuro-wb-sighting',stage7ChaseReinforcements:'stage7-chase-reinforcements',stage7CharRetreatOrder:'stage7-char-retreat-order',stage7AmuroWbSupport:'stage7-amuro-wb-support',stage7AmuroBrightCall:'stage7-amuro-bright-call',stage7AmuroStopChar:'stage7-amuro-stop-char',stage7KomusaiDescend:'stage7-komusai-descend',stage7GarmaSupport:'stage7-garma-support',stage7SaylaCall:'stage7-sayla-call',stage7KomusaiIntro:'stage7-komusai-intro',stage7CoreDialogue:'stage7-core-dialogue',stage7CoreCountdown:'stage7-core-countdown',stage6FinaleGarma:'stage6-finale-garma',stage6FinaleSlash:'beam-saber-swing',stage6FinaleAmuro:'stage6-finale-amuro',stage6FinaleHayato:'stage6-finale-hayato',stage6Battle152_1:'stage6-battle-152-1',stage6Battle158:'stage6-battle-158',stage6Battle169:'stage6-battle-169',stage6Battle170:'stage6-battle-170',stage6Battle175:'stage6-battle-175',stage6Battle177:'stage6-battle-177',stage6Battle178:'stage6-battle-178',stage6Battle183:'stage6-battle-183',stage6Battle184:'stage6-battle-184',stage6Battle186:'stage6-battle-186',stage6Battle069:'stage6-battle-069',stage6Battle107:'stage6-battle-107',stage6Land:'stage6-land',stage6AmuroFall:'stage6-amuro-fall',stage6AmuroHold:'stage6-amuro-hold',stage6AmuroLaunch:'stage6-amuro-launch',stage4AmuroCharIdentity:'stage4-amuro-char-identity',stage5DuelFinish:"stage5-duel-finish",stage5DuelDefy:"stage5-duel-defy",stage5DuelPilot:"stage5-duel-pilot",stage5DuelTime:"stage5-duel-time",stage5DuelCrown:"stage5-duel-crown",stage5KomChargeDialogue:'stage5-kom-charge-dialogue',stage5KomPraise:'stage5-kom-praise',stage5KomDeath:'stage5-kom-death',stage5CrownBackgroundOrder:'stage5-crown-background-order',stage5CapsuleAttackerDeath:'stage5-capsule-attacker-death',stage5CapsuleRecovery:'stage5-capsule-recovery',stage5CharSpareRetreat:'stage5-char-spare-retreat',stage5SecondMissileWave:'stage5-second-missile-wave',stage5CapsuleMissiles:'stage5-capsule-missile-dialogue',stage5CharAttackOrder:'stage5-char-attack-order',stage5DrenMissileOrder:'stage5-dren-missile-order',stage5EarthDescent:'stage5-earth-descent',stage5AfterReentry:'stage5-after-reentry-dialogue',stage5MiraiCountdown:'stage5-mirai-countdown',stage5CharAfterCooling:'stage5-char-after-cooling',stage5AmuroCooling:'stage5-amuro-cooling',stage5CrownScream:'stage5-crown-scream',stage5BrightReturn:'stage5-bright-return',stage5TellAmuro:'stage5-tell-amuro',stage5CrownFinal:'stage5-crown-final',stage5CharRecovery:'stage5-char-recovery',magellanMainGunOrderVoice:'magellan-main-gun-order',magellanMainGunFireVoice:'magellan-main-gun-fire',stage4CharArrivalVoice:'stage4-char-arrival',magellanWakkeinVoice:'magellan-wakkein-reaction',magellanCharDialogueVoice:'magellan-char-dialogue',stage4BoardingReplyVoice:'stage4-boarding-reply',stage4BoardingVoice:'stage4-boarding-dialogue',magellanSortieVoice:'magellan-sortie-voice',magellanDemolitionVoice:'magellan-demolition.mp4',damage:'suit-damage',zaku:'zaku-destroy',explosion:'suit-explosion',charMove:'char-original-6-10',ship:'ship-explosion',charVoice:'char-entrance-voice-loud',charStage3Voice:'char-stage3-sortie-v180',charStage3Retreat:'char-stage3-retreat',charTauntAmai:'char-stage3-amai',charTauntPilot:'char-stage3-pilot',charTauntOsoi:'char-stage3-osoi',gademSupplyOrders:'gadem-supply-orders',gademSupplyDelivered:'gadem-supply-delivered',gademChargeDialogue:'gadem-charge-dialogue',charStopGadem:'char-stop-gadem',gademTooFar:'gadem-too-far',gademDefeatDialogue:'gadem-defeat-dialogue',brightFallBack:'bright-fall-back',charStage3Epilogue:'char-stage3-epilogue',charRushImpact:'beam-saber-swing',pickup:'item-pickup',equip:'equipment-on',amuroVoice:'amuro-launch-voice',amuroGroundVoice:'amuro-ugokuzo-voice',equipVoice0:'voice-candidate-124',equipVoice1:'voice-candidate-125',equipVoice2:'voice-candidate-126',equipVoice3:'voice-candidate-127',equipVoice4:'voice-candidate-128',equipVoice7:'voice-candidate-129',equipVoice5:'voice-candidate-130',rifleShot:'beam-rifle-shot',saberSwing:'beam-saber-swing',vulcanShot:'vulcan-shot',scoreCounter:'score-counter',materialPickup:'material-pickup',titleStart:'title-start',geneVoice:'gene-machinegun-voice',denimVoice:'denim-retreat-voice',temVoice:'tem-escort-voice',geneRallyVoice:'gene-rally-voice',geneTauntVoice:'gene-taunt-voice',geneDeathVoice:'gene-death-voice',denimReactionVoice:'denim-reaction-voice',geneJumpVoice:'gene-jump-dialogue',denimFuryVoice:'denim-fury-voice',geneExplosion:'gene-explosion',breachVoice:'colony-breach-voice'},sfxPool={};
let lastRifleSound=-Infinity;
let sfxUnlocked=false,voiceRemaining=0,voicePending=null,voiceEpoch=0,requestedVoiceMedia=null;
function mixVoiceLevels(){const spoken=voiceRemaining>0||!!battleDialogue?.audible||airComms?.audible;for(const [name,pool] of Object.entries(sfxPool))for(const media of pool){if(media.volume===0)continue;const volume=name==='stage6FinaleSlash'?.30:name==='titleStart'?.9:name==='materialPickup'?.55:(name==='breachVoice'||name==='denimFuryVoice'||name==='geneJumpVoice'||name==='denimReactionVoice'||name==='geneDeathVoice'||name==='geneTauntVoice'||name==='geneRallyVoice'||name==='temVoice'||name==='denimVoice'||name==='geneVoice'||name==='charVoice'||scriptedVoiceDurations[name]||(name==='amuroVoice'||name==='amuroGroundVoice')||name.startsWith('equipVoice'))?1:name==='geneExplosion'?.8:name==='charRushImpact'?(spoken?.32:.5):spoken?(name==='charMove'?.05:.08):(name==='charMove'?.65:name==='scoreCounter'?.6:name==='vulcanShot'?.22:name==='rifleShot'?.28:name==='saberSwing'?.5:.9);if(media.volume!==volume)media.volume=volume;}}
const stageNineCounts=[
 {key:'stage9Count1',file:'stage9-count-1',seconds:1.14},
 {key:'stage9Count3',file:'stage9-count-3',seconds:1.82},
 {key:'stage9Count6',file:'stage9-count-6',seconds:1.08},
 {key:'stage9Next7',file:'stage9-next-7',seconds:1.26},
 {key:'stage9Count7',file:'stage9-count-7',seconds:1.5}
];
for(const {key,file,seconds} of [...stageNineCounts,...(window.StageEightKaiRadio||[]),...(window.StageEightHandoffRadio||[])]){
 sfxFiles[key]=file;scriptedVoiceDurations[key]=seconds;
}
// Prepare one upcoming clip at a time. Foreground playback never waits for this queue.
const timedAudio={
 1:[[10,'temVoice'],[66,'groundIntro']],
 2:[[22,'charVoice']],
 3:[
  [7,'charMusic'],[11,'charStage3Voice'],[14,'charTauntAmai'],[17,'charTauntPilot'],
  [20,'charTauntOsoi'],[26,'charStage3Retreat'],[68,'gademSupplyOrders'],
  [72,'gademSupplyDelivered'],[76,'gademChargeDialogue'],[80,'charStopGadem'],
  [83,'gademTooFar'],[86,'gademDefeatDialogue'],[90,'brightFallBack'],[95,'charStage3Epilogue']
 ]
};
// Follow story triggers rather than the battle clock during cutscenes.
const followingClip={
 geneRallyVoice:'geneTauntVoice',geneDeathVoice:'breachVoice',
 stage4BoardingVoice:'stage4BoardingReplyVoice',stage4BoardingReplyVoice:'magellanSortieVoice',
 magellanSortieVoice:'magellanCharDialogueVoice',magellanCharDialogueVoice:'magellanDemolitionVoice',
 magellanDemolitionVoice:'magellanWakkeinVoice',magellanMainGunOrderVoice:'magellanMainGunFireVoice',
 stage4CharArrivalVoice:'stage4AmuroCharIdentity',
 stage5CharAttackOrder:'stage5DrenMissileOrder',stage5DrenMissileOrder:'stage5CapsuleMissiles',
 stage5CapsuleMissiles:'stage5SecondMissileWave',stage5KomChargeDialogue:'stage5KomPraise',
 stage5CrownFinal:'stage5CrownScream',stage5AmuroCooling:'stage5CharAfterCooling',
 stage5MiraiCountdown:'stage5AfterReentry',stage5AfterReentry:'stage5EarthDescent',
 stage6AmuroHold:'stage6AmuroLaunch',stage6AmuroLaunch:'stage6AmuroFall',
 stage6AmuroFall:'stage6Battle069',stage6Battle107:'stage6Battle169',
 stage7CoreCountdown:'stage7CoreDialogue',stage7CoreDialogue:'stage7KomusaiIntro',
 stage7KomusaiIntro:'stage7SaylaCall',stage7SaylaCall:'stage7GarmaSupport',
 stage7AmuroStopChar:'stage7KomusaiDescend',stage7KomusaiDescend:'stage7AmuroWbSupport',
 stage7AmuroWbSupport:'stage7AmuroBrightCall',stage7AmuroBrightCall:'stage7CharRetreatOrder',
 stage7CharRetreatOrder:'stage7ChaseReinforcements',stage7ChaseReinforcements:'stage7AmuroWbSighting',
 stage7AmuroWbSighting:'stage7BrightAttackOrder',stage7BrightAttackOrder:'stage7AmuroSaylaRefit',
 stage7AmuroSaylaRefit:'stage7CharSortieOrder',stage7CharSortieOrder:'stage7ZakuDescentWarning',
 stage7ZakuDescentWarning:'stage7GundamLaunch',stage7GundamLaunch:'airMusic',
 stage7FallThought:'stage7FallShout',stage7WhereChar:'stage7CharFreefall',stage7SaylaReturn:'stage7GroundEpilogue',
 stage8Sniper:'stage8SniperAmuro',stage8SniperAmuro:'stage8SniperCrash',stage8SniperCrash:'stage8GarmaOrder',
 stage8GarmaOrder:'stage8CannonDrop',stage8CannonDrop:'stage8KaiTargeted',stage8Kai07:'stage8CharGarmaLake',
 stage8CharGarmaLake:'stage8KaiCallsAmuro',stage8KaiCallsAmuro:'stage8GawFinal',
 stage8Approach:'stage8ForcedLanding',stage8ForcedLanding:'stage8Landing',stage8MsReport:'stage8Landing',
 stage8Landing:'stage8Family',stage8Family:'stage8ReconReturn',stage8Epilogue:'endingMusic'
};
const radioClips=window.StageEightKaiRadio||[];
for(let i=1;i<radioClips.length;i++)followingClip[radioClips[i-1].key]=radioClips[i].key;
let warmQueue=[],warming=null,warmDelay=0,warmIndex=0;
function queueAudio(key){
 if(muted||!key||warming===key||warmQueue.includes(key))return;
 warmQueue.push(key);
}
function prepareFollowing(name){
 const queued=warmQueue.indexOf(name);
 if(queued>=0)warmQueue.splice(queued,1);
 if(name==='amuroVoice'){
  if(stageNumber===4)queueAudio('stage4BoardingVoice');
  if(stageNumber===5)queueAudio('stage5CharAttackOrder');
 }else queueAudio(followingClip[name]);
}
function clearEpisodeAudio(){
 warmQueue=[];warming=null;warmDelay=1;warmIndex=0;
 if(resultMusicPreload){
  resultMusicPreload.removeAttribute('src');resultMusicPreload.load();resultMusicPreload=null;
 }
 pendingResultTrack=null;
 window.GameSound?.clearEpisode?.();
}
function advanceAudioQueue(dt){
 if(state!=='playing'||muted||document.hidden||audioMixTest.active||dt<=0)return;
 const plan=timedAudio[stageNumber];
 while(plan&&warmIndex<plan.length&&plan[warmIndex][0]<=time){
  const [at,key]=plan[warmIndex++];
  if(time>at+8||(stageNumber===3&&at<26&&charAppeared))continue;
  queueAudio(key);
 }
 if(stageNumber===5&&launch&&!launch.voiceStarted&&warmIndex===0){
  warmIndex++;queueAudio('amuroVoice');
 }
 warmDelay=Math.max(0,warmDelay-dt);
 if(warming||voicePending||warmDelay>0||!warmQueue.length)return;
 const music=currentBgm();
 if(!music.paused&&music.readyState<2)return;
 const key=warmQueue.shift();
 if(key==='resultMusic'){
  if(!pendingResultTrack||!resultMusicPreload)return;
  resultMusicPreload.src=pendingResultTrack;
 }
 const media=key==='charMusic'?stage3CharMusic:key==='airMusic'?stage7AirMusic:
  key==='sortieMusic'?stage9SortieMusic:key==='endingMusic'?stage8EndingMusic:key==='resultMusic'?resultMusicPreload:
  key.startsWith('radio9-')?airComms?.clip(key.slice(7)):sfxPool[key]?.[0];
 if(key!=='groundIntro'&&(!media||media===requestedVoiceMedia||media===music&&!music.paused))return;
 const batch=warmQueue;
 warming=key;warmDelay=1;
 const done=()=>{if(batch===warmQueue)warming=null;};
 try{
  const ready=key==='groundIntro'?groundBossIntro?.prime():window.GameSound?.preload(media);
  Promise.resolve(ready).then(done,done);
 }catch{done();}
}
if(window.Audio)for(const [name,file] of Object.entries(sfxFiles))sfxPool[name]=Array.from({length:(scriptedVoiceDurations[name]||name==='geneVoice'||name==='denimVoice'||name==='temVoice'||name==='geneRallyVoice'||name==='geneTauntVoice'||name==='geneDeathVoice'||name==='denimReactionVoice'||name==='geneJumpVoice'||name==='breachVoice'||name==='denimFuryVoice'||name==='geneExplosion')?1:3},()=>{const src='game-assets/audio/'+file+(file.endsWith('.mp4')?'':'.wav')+'?v=476',spoken=name.endsWith('Voice')||name.startsWith('equipVoice')||scriptedVoiceDurations[name],media=(spoken?window.GameSound?.createVoice?.(src,{clean:name.startsWith('magellan')||name.startsWith('stage7')||name.startsWith('stage8')||name.startsWith('stage9'),end:name==='stage8MsReport'?4.15:undefined}):null)||window.GameSound?.create(src)||new window.Audio(src);media.preload='none';return media;});
function rewindMedia(media){try{media.currentTime=0;}catch{ /* Some mobile browsers reject seeks before metadata is available. */ }}
function resetSoundPlayback(){airComms?.close();clearEpisodeAudio();pausedVoice=null;stage8EndingMusicActive=false;stage8EndingMusic?.pause();if(stage8EndingMusic)rewindMedia(stage8EndingMusic);magellanBgmGain=1;requestedVoiceMedia=null;lastRifleSound=-Infinity;voiceEpoch++;voicePending=null;voiceRemaining=0;charMoveActive=false;for(const pool of Object.values(sfxPool))for(const media of pool){media.pause();rewindMedia(media);media.volume=.9;}}
function voiceUnavailable(media){
 return !media||!!media.error&&voicePending?.media!==media;
}
function reloadNativeMedia(media){
 if(media.readyState===undefined)return;
 const at=media.currentTime||0;
 media.load();
 if(at)try{media.currentTime=at;}catch{}
}
function startSoundMedia(media){
 if(media.error)reloadNativeMedia(media);
 media.muted=false;return media.play();
}
function unlockSfx(){if(!ready)return;sfxUnlocked=true;try{window.GameSound?.unlock()?.catch(()=>{});}catch{}}

function requestCharVoice(name='charVoice',resume=false){if(stageNumber===7&&name.startsWith('stage7')&&!stage7AirMusicWanted()){currentBgm().volume=0;stopBgm();}const media=sfxPool[name]?.[0];if(!media)return false;requestedVoiceMedia=media;voiceEpoch++;prepareFollowing(name);
 const counting=name.startsWith('stage9')&&name!=='stage9Catapult';
 for(const [key,pool] of Object.entries(sfxPool)){
  if(counting&&!scriptedVoiceDurations[key]&&!key.endsWith('Voice')&&!key.startsWith('equipVoice'))continue;
  for(const sound of pool)sound.pause();
 }
 charMoveActive=false;const duration=scriptedVoiceDurations[name]??(name==='breachVoice'?9:name==='denimFuryVoice'?4.5:name==='geneJumpVoice'?10:name==='denimReactionVoice'?5.2:name==='geneDeathVoice'?2:name==='geneTauntVoice'?4:name==='geneRallyVoice'?3:name==='temVoice'?8:name==='denimVoice'?3:name==='amuroGroundVoice'?3.7:name==='amuroVoice'?5.442653061224489:5);voiceRemaining=resume?Math.max(0,duration-(media.currentTime||0)):duration;media.volume=1;if(!resume)rewindMedia(media);voicePending={media,duration,epoch:voiceEpoch,attempts:0,delay:0,inFlight:false};mixVoiceLevels();attemptCharVoice();return true;}
function attemptCharVoice(){
 const pending=voicePending;
 if(!pending||pending.inFlight||document.hidden||state!=='playing')return;
 pending.inFlight=true;pending.attempts++;
 const failed=err=>{
  if(pending.epoch!==voiceEpoch)return;
  pending.inFlight=false;
  // Give the next tap a chance to unlock the line after an automatic scene change.
  pending.delay=err?.name==='NotAllowedError'?Math.min(1.5,voiceRemaining/2):.25;
  if(pending.attempts>=3){voicePending=null;voiceRemaining=0;}
  console.warn('Char voice playback:',err?.name);
 };
 try{
  Promise.resolve(startSoundMedia(pending.media)).then(()=>{
   if(pending.epoch!==voiceEpoch){if(requestedVoiceMedia!==pending.media)pending.media.pause();return;}
   voicePending=null;
   voiceRemaining=Math.max(0,(Number.isFinite(pending.media.duration)&&pending.media.duration>0?pending.media.duration:pending.duration)-pending.media.currentTime);
  }).catch(failed);
 }catch(err){failed(err);}
}
function playSfx(name,force=false){if(name==='breachVoice'||name==='denimFuryVoice'||name==='geneJumpVoice'||name==='denimReactionVoice'||name==='geneDeathVoice'||name==='geneTauntVoice'||name==='geneRallyVoice'||name==='temVoice'||name==='denimVoice'||name==='geneVoice'||name==='charVoice'||scriptedVoiceDurations[name]||(name==='amuroVoice'||name==='amuroGroundVoice'))return requestCharVoice(name);if(voiceRemaining>0&&name!=='ship'&&!force)return true;if(name==='ship'&&voiceRemaining>0){voiceEpoch++;voicePending=null;voiceRemaining=0;for(const key of ['charVoice',...Object.keys(scriptedVoiceDurations),'amuroVoice','amuroGroundVoice','geneVoice','denimVoice','temVoice','geneRallyVoice','geneTauntVoice','geneDeathVoice','denimReactionVoice','geneJumpVoice','denimFuryVoice','breachVoice'])for(const voice of sfxPool[key]||[])voice.pause();}const pool=sfxPool[name];if(!pool)return false;const media=pool.find(m=>m.paused||m.ended)||pool[0];media.volume=.9;mixVoiceLevels();rewindMedia(media);startSoundMedia(media)?.catch(err=>console.warn('SE playback:',name,err.name));return true;}

let charMoveActive=false;
function setCharMoveSound(moving){const media=sfxPool.charMove?.[0];if(!media)return;moving=!!moving&&voiceRemaining<=0&&!muted&&!document.hidden&&state==='playing';if(!moving){if(charMoveActive){media.pause();rewindMedia(media);charMoveActive=false}return}if(charMoveActive)return;charMoveActive=true;media.loop=true;media.volume=voiceRemaining>0?.05:.65;rewindMedia(media);startSoundMedia(media)?.catch(err=>{charMoveActive=false;console.warn('Char movement SE:',err.name)});}
window.resultCounterSound=function(active){const media=sfxPool.scoreCounter?.[0];if(!media)return;media.pause();rewindMedia(media);if(active&&!document.hidden){media.loop=true;media.volume=.6;startSoundMedia(media)?.catch(err=>console.warn('Score counter playback:',err.name));}};
let bgmPlaying=false,bgmBlocked=false,seDuck=0,bgmPlayEpoch=0;
bgm.volume=.65;
function duckBgm(duration=.65){seDuck=Math.max(seDuck,duration);const gain=stageNumber===4?magellanBgmGain:1;bgm.volume=Math.min(bgm.volume,(voiceRemaining>0?.30:.24)*gain);}
let bgmRetryAt=0,bgmNoProgress=0,bgmPosition=-1;
function stopBgm(){bgmPlayEpoch++;bgmNoProgress=0;bgmPosition=-1;setCharMoveSound(false);bgm.pause();stage3CharMusic?.pause();stage7AirMusic?.pause();stage8EndingMusic?.pause();stage9SortieMusic?.pause();bgmPlaying=false;}
function beginStageFiveRelief(){if(resultBgmActive&&(bgm.src||'').includes('result-relief.mp4'))return;endStage3CharMusic();stopBgm();resultBgmActive=true;seDuck=0;bgm.src=resultBgmTracks[1];rewindMedia(bgm);bgm.volume=.5;bgmBlocked=false;updateBgm(0);}
let pendingResultTrack=null,resultMusicPreload=null;
function preloadStageSixFinale(){
 for(const name of ['stage6FinaleAmuro','stage6FinaleHayato','stage6FinaleGarma','stage6FinaleSlash'])queueAudio(name);
 const portrait=new Image();portrait.src='assets/result-gundam.webp?v=476';
 pendingResultTrack=resultBgmTracks[Math.floor(Math.random()*resultBgmTracks.length)];
 if(window.Audio){
  resultMusicPreload=new window.Audio();resultMusicPreload.preload='none';
  queueAudio('resultMusic');
 }
}
function ensureResultMusic(){if(!resultBgmActive){endStage3CharMusic();stopAllAudio(false);seDuck=0;resultBgmActive=true;stage9SortieActive=false;stage7AirMusicActive=false;stage8EndingMusicActive=false;bgm.src=pendingResultTrack||resultBgmTracks[Math.floor(Math.random()*resultBgmTracks.length)];pendingResultTrack=null;rewindMedia(bgm);bgm.volume=.5;}bgmBlocked=false;updateBgm(0);}
function updateBgm(dt=0){
 // Both movies carry their own dialogue, sound effects and music.
 if((stageNumber===9&&stageNine?.farewellActive||stageNumber===10&&stageTen.filmActive)&&!resultBgmActive){
  if(bgmPlaying||!currentBgm()?.paused)stopBgm();
  window.GameSound?.setMixSafety?.(false);
  return;
 }
 const sortie=!!stage9SortieMusic&&stageNumber===9&&stageNine?.sortie&&!resultBgmActive;
 window.GameSound?.setMixSafety?.(sortie||(stageNumber===7&&state==='playing'&&!resultBgmActive)||stage8EndingMusicWanted());
 if(luna2Test&&stageNumber===4&&!resultBgmActive)return;if(voicePending&&state==='playing'){voicePending.delay-=dt;if(voicePending.delay<=0&&voicePending.attempts<3)attemptCharVoice();}voiceRemaining=Math.max(0,voiceRemaining-dt);mixVoiceLevels();if(document.hidden){stopBgm();return}if(!['playing','victory','clear','customizing'].includes(state)){if(bgmPlaying)stopBgm();return}seDuck=Math.max(0,seDuck-dt);if(audioMixTest.active&&audioMixTest.mode==='voice'){stopBgm();return;}const endingMix=stage8EndingMusicWanted();if(endingMix&&!stage8EndingMusicActive){stopBgm();stage8EndingMusicActive=true;rewindMedia(stage8EndingMusic);try{stage8EndingMusic.currentTime=stageEight.endingMusicOffset;}catch{}bgmBlocked=false;}else if(!endingMix&&stage8EndingMusicActive){stopBgm();stage8EndingMusicActive=false;bgmBlocked=false;}const airMix=stage7AirMusicWanted();if(airMix&&!stage7AirMusicActive){stopBgm();stage7AirMusicActive=true;rewindMedia(stage7AirMusic);stage7AirMusic.volume=.4;bgmBlocked=false;}
 if(sortie&&!stage9SortieActive){
  stopBgm();stage9SortieActive=true;stage9SortieDone=false;bgmBlocked=false;
  rewindMedia(stage9SortieMusic);stage9SortieMusic.volume=.55;
 }
 const music=currentBgm();
 if(sortie&&(stage9SortieDone||music.ended)){
  stage9SortieDone=true;bgmPlaying=false;return;
 }
 if(stageNumber===8&&state==='playing'&&stageEight?.storyMusicOff&&!endingMix){stopBgm();bgmBlocked=false;return;}
 const stage7Voice=stageNumber===7&&state==='playing'&&!airMix&&(['launch','charLanding','conversation','fade'].includes(stageSeven.snapshot().phase)||Object.entries(sfxPool).some(([name,pool])=>name.startsWith('stage7')&&pool.some(media=>!media.paused&&!media.ended||voicePending?.media===media)));if(stage7Voice){music.volume=0;if(bgmPlaying||!music.paused){bgmPlayEpoch++;music.pause();bgmPlaying=false;}bgmBlocked=false;return;}
 const epilogueGain=!resultBgmActive?(stageNumber===3?stageThree.epilogueBgmGain():stageNumber===4?(stageFour.epilogueBgmGain?.()??1):1):1;
 if(epilogueGain===0){if(bgmPlaying||!music.paused)stopBgm();return;}
 if(stage3CharMusicActive){
 // The encounter file is boosted for the prelude. Compensate once Char arrives.
 const battleVolume=(voiceRemaining>0?.28:seDuck>0?.24:.43)*.5;
 music.volume=charZaku===null?stage3CharPreludeVolume:Math.min(battleVolume,music.volume+dt*.10);
 }else if(sortie){
  const spoken=voiceRemaining>0||!!voicePending||battleDialogue?.audible||airComms?.audible;
  // This master is louder than the episode 7 track. Bring it back gradually.
  const level=spoken?.24:seDuck>0?.38:.55;
  music.volume=Math.min(level,music.volume+dt*.85, .55*stageNine.musicGain);
 }else if(endingMix){const spoken=voiceRemaining>0||!!voicePending||Object.entries(sfxPool).some(([name,pool])=>name.startsWith('stage8')&&pool.some(m=>!m.paused&&!m.ended));music.volume=spoken?.4:.75;}else if(airMix){const spoken=voiceRemaining>0||!!voicePending||Object.entries(sfxPool).some(([name,pool])=>name.startsWith('stage7')&&pool.some(m=>!m.paused&&!m.ended));music.volume=spoken?.4:seDuck>0?.65:.85;}else music.volume=voiceRemaining>0?.30:seDuck>0?.24:Math.min(resultBgmActive?.5:.65,music.volume+dt*.9);
 if(epilogueGain<1)music.volume=Math.min(music.volume,.30*epilogueGain);
 const magellanVoice=Object.entries(sfxPool).some(([name,pool])=>name.startsWith('magellan')&&scriptedVoiceDurations[name]&&pool.some(media=>!media.paused&&!media.ended||voicePending?.media===media));
 const magellanIntro=state==='playing'&&stageNumber===4&&(stageFour?.magellanBgmFade||magellanVoice);
 magellanBgmGain=clamp(magellanBgmGain+(magellanIntro?-1/1.5:1/3)*dt,0,1);
 if(stageNumber===10&&stageTen.reporting)music.volume=Math.min(music.volume,.12);
 if(magellanBgmGain<1)music.volume=Math.min(music.volume,.65*magellanBgmGain);
 if(magellanIntro&&magellanBgmGain<=.001){music.volume=0;bgmPlayEpoch++;music.pause();bgmPlaying=false;bgmBlocked=false;return;}
 if(stageNumber===9&&!sortie&&state==='playing'&&!resultBgmActive)music.volume=Math.min(music.volume,.65*stageNine.musicGain);
 if(stageNumber===8&&!endingMix&&stageEight.battleMusicGain<1){music.volume=Math.min(music.volume,.65*stageEight.battleMusicGain);if(stageEight.battleMusicGain<=.001){stopBgm();return;}}
 // Keep intentional silence and fades above. Only recover a track the scene wants.
 if(bgmBlocked){
  if(performance.now()<bgmRetryAt)return;
  bgmBlocked=false;
 }
 if(bgmPlaying){
  if(music.ended&&!music.loop)return;
  if(music.currentTime!==bgmPosition){bgmPosition=music.currentTime;bgmNoProgress=0;}
  else bgmNoProgress+=dt;
  if(music.readyState===undefined){
   if(!music.paused||music.pending||bgmNoProgress<1)return;
  }else if(!music.error&&!music.paused&&bgmNoProgress<8)return;
  if(bgmNoProgress>=8&&music.readyState!==undefined)reloadNativeMedia(music);
 }
 if(music.error)reloadNativeMedia(music);
 bgmNoProgress=0;
 bgmPlaying=true;
 const epoch=++bgmPlayEpoch;
 const failed=error=>{
  if(epoch!==bgmPlayEpoch||currentBgm()!==music)return;
  bgmPlaying=false;
  if(stage3CharMusicActive&&music===bufferedStage3CharMusic&&window.Audio){
   music.pause();
   stage3CharMusic=new window.Audio(stage3CharMusicSource);
   window.GameSound?.prepareBgm?.(stage3CharMusic);
   stage3CharMusic.loop=true;
   updateBgm(0);
   return;
  }
  bgmBlocked=true;
  bgmRetryAt=error?.name==='NotAllowedError'?Infinity:performance.now()+2000;
 };
 try{music.play()?.catch(failed);}catch(error){failed(error);}
}
function unlockBgm(){
 if(document.hidden||!ready)return;
 unlockSfx();
 if(voicePending){voicePending.attempts=0;attemptCharVoice();}
 else if(state==='playing'&&!muted&&voiceRemaining>0&&requestedVoiceMedia?.paused&&!requestedVoiceMedia.ended){
  const name=Object.keys(sfxPool).find(key=>sfxPool[key][0]===requestedVoiceMedia);
  if(name)requestCharVoice(name,true);
 }
 const music=currentBgm();
 if(['playing','victory','clear','customizing'].includes(state)&&(bgmBlocked||music.paused||music.error)){
  if(music.readyState!==undefined&&(music.paused||music.error))bgmPlaying=false;
  bgmBlocked=false;updateBgm();
 }
}
window.addEventListener('pointerdown',unlockBgm);window.addEventListener('touchstart',unlockBgm,{passive:true});
window.addEventListener('touchend',unlockBgm,{passive:true,capture:true});
let explosionNoise=null,lastExplosionSound=-1;
let lastZakuSound=-1;
function zakuDestroySound(){if(muted)return;duckBgm();if(playSfx('zaku'))return;try{audio??=window.GameSound?.context()||new(window.AudioContext||window.webkitAudioContext)();audio.resume();const now=audio.currentTime;if(now-lastZakuSound<.035)return;lastZakuSound=now;for(const [offset,high,low,duration,volume] of [[0,1800,240,.095,.17],[.07,1250,110,.12,.13]]){const start=now+offset,osc=audio.createOscillator(),gain=audio.createGain(),filter=audio.createBiquadFilter();osc.type='triangle';osc.frequency.setValueAtTime(high,start);osc.frequency.exponentialRampToValueAtTime(low,start+duration);filter.type='lowpass';filter.frequency.setValueAtTime(3600,start);gain.gain.setValueAtTime(.001,start);gain.gain.linearRampToValueAtTime(volume,start+.003);gain.gain.exponentialRampToValueAtTime(.001,start+duration);osc.connect(filter);filter.connect(gain);gain.connect(audio.destination);osc.start(start);osc.stop(start+duration+.005)}}catch{}}
function explosionSound(big=false){if(muted)return;duckBgm(big?1:.65);if(playSfx('explosion'))return;try{audio??=window.GameSound?.context()||new(window.AudioContext||window.webkitAudioContext)();audio.resume();const now=audio.currentTime;if(now-lastExplosionSound<.045)return;lastExplosionSound=now;const duration=big?.24:.16;if(!explosionNoise){explosionNoise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.3),audio.sampleRate);const data=explosionNoise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.8;}const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();noise.buffer=explosionNoise;filter.type='bandpass';filter.Q.setValueAtTime(.65,now);filter.frequency.setValueAtTime(2600,now);filter.frequency.exponentialRampToValueAtTime(240,now+duration);gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(big?.22:.16,now+.004);gain.gain.exponentialRampToValueAtTime(.001,now+duration);noise.connect(filter);filter.connect(gain);gain.connect(audio.destination);noise.start(now);noise.stop(now+duration);const body=audio.createOscillator(),bodyGain=audio.createGain();body.type='triangle';body.frequency.setValueAtTime(big?180:230,now);body.frequency.exponentialRampToValueAtTime(55,now+.11);bodyGain.gain.setValueAtTime(big?.18:.13,now);bodyGain.gain.exponentialRampToValueAtTime(.001,now+.13);body.connect(bodyGain);bodyGain.connect(audio.destination);body.start(now);body.stop(now+.14);}catch{}}
let assetProgress='画像を読み込み中…',assetLoadError='';
async function loadGameAssets(tasks){let next=0,finished=0;const active=new Set();const report=()=>{$('loading').textContent=assetProgress='画像 '+finished+' / '+tasks.length+' 読込中'+(active.size?'：'+Array.from(active).join(' / '):'');};async function worker(){while(next<tasks.length){const index=next++,task=tasks[index],label=task.assetLabel||(task.toString().match(/['"]([^'"]+\.png)['"]/)||[])[1]?.split('/').pop()||'機体素材';active.add(label);report();try{await task();}catch(err){throw new Error(label+'：'+err.message);}active.delete(label);finished++;report();}}await Promise.all([worker(),worker()]);}
function decodeImage(im){if(typeof setTimeout!=='function')return im.decode();return new Promise((resolve,reject)=>{let settled=false;const finish=err=>{if(settled)return;settled=true;clearTimeout(timer);im.removeEventListener?.('load',loaded);im.removeEventListener?.('error',failed);err?reject(err):resolve();},loaded=()=>finish(),failed=()=>finish(new Error('画像を取得できません'));const timer=setTimeout(()=>finish(new Error('読み込みが30秒間完了しません')),30000);im.addEventListener?.('load',loaded,{once:true});im.addEventListener?.('error',failed,{once:true});if(im.complete&&im.naturalWidth>0){finish();return;}im.decode().then(()=>finish()).catch(err=>{if(im.complete)finish(err);});});}
function luna2ArtTasks(){
 const maze=window.Luna2Maze;
 if(!maze)return [];
 images.luna2Tiles={};
 return maze.tileIds.map(id=>async()=>{
  const im=new Image();
  im.src='game-assets/backgrounds/stage4/luna2-tile-'+id+'-open.png?v=476';
  await decodeImage(im);
  const sample=document.createElement('canvas');
  sample.width=maze.tileCols;sample.height=maze.tileRows;
  const context=sample.getContext('2d',{willReadFrequently:true});
  context.drawImage(im,0,0,sample.width,sample.height);
  maze.prepareTile(id,context.getImageData(0,0,sample.width,sample.height).data);
  sample.width=sample.height=1;
  images.luna2Tiles[id]=im;
 });
}
async function loadBazooka(){const im=new Image();im.src='game-assets/player-sd-gundam/bazooka-source-sheet.png';await decodeImage(im);images.gundamBazooka={im,sx:1085,sy:180,sw:395,sh:265};}
function stageFourArtTasks(){const shared=new Map();return Object.entries(window.StageFourGeneratedArt||{}).map(([name,asset])=>{const task=async()=>{let pending=shared.get(asset.uri);if(!pending){pending=(async()=>{const im=new Image();im.src=asset.uri;await decodeImage(im);return im;})();shared.set(asset.uri,pending);}const im=await pending;images[name]={im,...asset};};task.assetLabel='4面 '+name;return task;});}
async function load(name,path){const im=new Image();im.src=path;await decodeImage(im);const measured=window.GameSpriteMetadata?.singles[path];if(measured){images[name]={im,...measured};return;}const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const data=g.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,r=0,b=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(data[(y*c.width+x)*4+3]>35){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}images[name]={im,sx:l,sy:t,sw:r-l+1,sh:b-t+1};c.width=c.height=1;}
async function loadGroundSheet(prefix,path,cols,rows){const im=new Image();im.src=path;await decodeImage(im);const measured=window.GameSpriteMetadata?.sheets[path];if(measured){measured.forEach((f,i)=>images[prefix+i]={im,...f});return;}const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;const q=canvas.getContext('2d');q.drawImage(im,0,0);const pixels=q.getImageData(0,0,im.width,im.height).data;for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const x0=Math.floor(col*im.width/cols),x1=Math.floor((col+1)*im.width/cols),y0=Math.floor(row*im.height/rows),y1=Math.floor((row+1)*im.height/rows);let l=x1,r=x0,t=y1,b=y0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(pixels[(y*im.width+x)*4+3]>100){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}let bodyTop=t;if(prefix==='groundZakuAction'&&[4,5].includes(row*cols+col)){bodyTop=b;for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){const i=(y*im.width+x)*4;if(pixels[i+3]>160&&pixels[i+1]>pixels[i]*1.06&&pixels[i+1]>pixels[i+2]*1.2&&pixels[i+1]>45)bodyTop=Math.min(bodyTop,y);}}images[prefix+(row*cols+col)]={im,sx:l,sy:t,sw:Math.max(1,r-l+1),sh:Math.max(1,b-t+1),bodyHeight:bodyTop<b?b-bodyTop+1:Math.max(1,b-t+1)};}canvas.width=canvas.height=1;}
// Split the three opaque character silhouettes, so a hand/boot near a cell
// boundary is preserved instead of clipping at an assumed equal-width grid.
async function loadFederationCrew(path){
 const im=new Image();im.src=path;await decodeImage(im);
 const sheet=document.createElement('canvas');sheet.width=im.width;sheet.height=im.height;
 const q=sheet.getContext('2d');q.drawImage(im,0,0);
 const pixels=q.getImageData(0,0,im.width,im.height),data=pixels.data,n=im.width*im.height;
 const labels=new Int32Array(n),queue=new Int32Array(n),parts=[];let id=0;
 for(let start=0;start<n;start++){
  if(labels[start]||data[start*4+3]<=100)continue;
  id++;let head=0,tail=1,l=im.width,r=0,t=im.height,b=0;queue[0]=start;labels[start]=id;
  while(head<tail){const p=queue[head++],x=p%im.width,y=Math.floor(p/im.width);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
   for(const next of [x>0?p-1:-1,x<im.width-1?p+1:-1,y>0?p-im.width:-1,y<im.height-1?p+im.width:-1])if(next>=0&&!labels[next]&&data[next*4+3]>100){labels[next]=id;queue[tail++]=next;}
  }
  parts.push({id,area:tail,l,r,t,b});
 }
 const chosen=parts.sort((a,b)=>b.area-a.area).slice(0,3).sort((a,b)=>a.l-b.l);
 for(let i=0;i<chosen.length;i++){
  const p=chosen[i],sprite=document.createElement('canvas');sprite.width=p.r-p.l+1;sprite.height=p.b-p.t+1;
  const g=sprite.getContext('2d'),out=g.createImageData(sprite.width,sprite.height);
  for(let y=0;y<sprite.height;y++)for(let x=0;x<sprite.width;x++){const index=(y+p.t)*im.width+x+p.l;if(labels[index]!==p.id)continue;const to=(y*sprite.width+x)*4;for(let c=0;c<4;c++)out.data[to+c]=data[index*4+c];}
  g.putImageData(out,0,0);images['federationCrew'+i]={im:sprite,sx:0,sy:0,sw:sprite.width,sh:sprite.height};
 }
 sheet.width=sheet.height=1;
}

function groundSuit(name){const frame=Math.floor(time/.09)%8;if(name.startsWith('gundam')){const action={gundam:2,gundamUnarmed:0,gundamVulcan:7,gundamBazooka:6,gundamDual:6,gundamBack:10,gundamSaberReady:4,gundamSaberSlash:5}[name];return ['gundamUnarmed'].includes(name)?'groundGundamRun'+frame:'groundGundamAction'+(action??0);}if(name==='zakuMissile')return 'groundZakuAction8';if(name==='zakuHawkReady')return 'groundZakuAction4';if(name==='zakuHawkSlash')return 'groundZakuAction5';if(name==='zakuShield')return 'groundZakuAction3';if(name==='zakuBack')return 'groundZakuAction10';if(name==='zaku')return 'groundZakuRun'+frame;return name;}
const stage5CleanSprites=new WeakMap();
function stage5CleanSpriteImage(im){if(stageNumber!==5&&stageNumber!==6)return im;if(stage5CleanSprites.has(im))return stage5CleanSprites.get(im);const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.src=im.src;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height);for(let i=3;i<d.data.length;i+=4){const a=d.data[i];if(a<=12)d.data[i]=0;else if(a<32)d.data[i]=Math.round(a*(a-12)/20);}g.putImageData(d,0,0);stage5CleanSprites.set(im,c);return c;}
function sprite(name,x,y,w,alpha=1){if(name.startsWith('javelinVertical')){drawVerticalMelee(name,x,y,65*images.zaku.sh/images.zaku.sw*(groundStage?1.28:1),alpha);return;}if(name.startsWith('javelinArt')){weaponArt.drawSuit(name,x,y,65*images.zaku.sh/images.zaku.sw*(groundStage?1.28:1),alpha,150+35*lv('javelinLength'));return;}if(groundStage&&(name==='gundam'||name==='gundamBack'&&player?.laser)&&images.rifleWalk0){weaponArt.drawSuit('rifleWalk'+(Math.floor(time/.09)%8),x,y,65*images.zaku.sh/images.zaku.sw*1.28,alpha);return;}if(groundStage&&(name.startsWith('gundam')||['zaku','zakuShield','zakuBack','zakuHawkReady','zakuHawkSlash','zakuMissile'].includes(name))){const original=images[name],mapped=groundSuit(name),frame=images[mapped],base=images[name.startsWith('gundam')?'groundGundamAction0':'groundZakuAction0'];if(original&&frame&&base){const gundam=name.startsWith('gundam'),height=65*images.zaku.sh/images.zaku.sw*(gundam?1.28:1.23);w=height/(gundam?base.sh:(frame.bodyHeight||frame.sh))*frame.sw;y+=height/2-w*frame.sh/frame.sw/2;name=mapped;}}const a=images[name];if(!a)return;if(groundStage&&/^(gundam|zaku|char|gm|ball|guncannon|guntank)/.test(name)){ctx.save();ctx.globalAlpha=alpha*.25;ctx.fillStyle='#142317';ctx.beginPath();ctx.ellipse(x,y+w*a.sh/a.sw*.42,w*.42,5,0,0,Math.PI*2);ctx.fill();ctx.restore();}ctx.save();ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(name.startsWith('stage5_hotRocks')?a.im:stage5CleanSpriteImage(a.im),a.sx,a.sy,a.sw,a.sh,x-w/2,y-w*a.sh/a.sw/2,w,w*a.sh/a.sw);ctx.restore();}
function turretOffset(){const im=images.turret;return im?60*im.sh/im.sw/2:25;}
function drawTurret(e){ctx.save();ctx.translate(e.x,e.y);if(e.top)ctx.scale(1,-1);sprite(player&&player.x>e.x?'turretRight':'turret',0,0,60);ctx.restore();}
async function loadBattlefield(){const im=new Image();im.src=groundStage?'game-assets/backgrounds/ground-field.png':'game-assets/backgrounds/colony-battlefield.png';await decodeImage(im);images.battlefield={im};if(groundDefinition){const space=new Image();space.src='game-assets/backgrounds/colony-battlefield.png';await decodeImage(space);images.spaceBattlefield={im:space};if(groundStage)images.groundBattlefield={im};else{const ground=new Image();ground.src='game-assets/backgrounds/ground-field.png';await decodeImage(ground);images.groundBattlefield={im:ground};}}}
function drawBattlefield(){if(!images.battlefield)return;if(groundStage){groundStage.background(ctx,images.battlefield.im,W,H,visualScroll());return;}ctx.save();ctx.imageSmoothingEnabled=false;const backgroundScroll=visualScroll(),drift=Math.sin(backgroundScroll/2800)*38;ctx.drawImage(images.battlefield.im,-65-drift,-38,W+130,H+76);ctx.fillStyle='#03091435';ctx.fillRect(0,0,W,H);ctx.globalAlpha=.45;for(let i=0;i<9;i++){const x=((i*157+170-backgroundScroll*.23)%(W+100)+W+100)%(W+100)-50,y=H-40-(i%3)*55;ctx.save();ctx.translate(x,y);ctx.rotate(i*1.7+time*.025);ctx.fillStyle='#243644';ctx.strokeStyle='#405565';ctx.lineWidth=1;ctx.fillRect(-9,-3,18+(i%3)*7,6);ctx.strokeRect(-9,-3,18+(i%3)*7,6);ctx.restore()}ctx.restore();}
const groundBossIntro=window.createGroundBossIntro?.({canvas,ctx,width:W,height:H,images,background:()=>groundDefinition.background(ctx,images.groundBattlefield.im,W,H,visualScroll()+W)});
const stageThree=window.createStageThree?.({W,H,ctx,images,player:()=>player,enemies:()=>enemies,add:e=>enemies.push(e),fire:aimed,level:()=>updateCombatStrength().level,addBullet:b=>bullets.push(b),spawnChar,playCharPrelude:()=>{if(!muted){beginStage3CharMusic();updateBgm(0);}},charPreludeFinished:duration=>!stage3CharMusicActive||bgmBlocked||stage3CharMusic.currentTime>=duration,charPresent:()=>!!charZaku,enemyShotsPresent:()=>bullets.length>0,charCueFinished:stageThreeCharTauntFinished,bossCueFinished:(scene,name,dt)=>dialogueCueFinished(scene,name,scriptedVoiceDurations[name],dt),bossCuePosition:name=>{
 const media=sfxPool[name]?.[0];
 return muted||voiceUnavailable(media)?null:media.currentTime;
},playerSuit:playerCombatSuit,beginExtraction:()=>{
 bullets=[];shots=[];keys.clear();releaseTouch();
},hitRadius:playerHitRadius,charHit:(amount,cost)=>{const hp=player.hp,shield=player.shield;hit(amount,cost);if(!muted&&(player.hp<hp||player.shield<shield))playSfx('charRushImpact',true);},damage:damageEnemy,explode,material:materialDrop,capsule:(x,y)=>capsules.push({x,y,age:0}),sprite,drawDamageSparks,complete:beginVictory,setBoss:b=>{boss=b;},hit,meleeSafe:meleeContactSafe,score:n=>{score+=n;},detonate,destroyOld:e=>destroySuit(e.stage3Kind==='old'?'oldZaku':'zaku',e.x,e.y),stopTarget:body=>{if(body===player&&moveTarget)moveTarget={x:body.x,y:body.y};}});
const stageFive=window.createStageFive?.({
 W,H,ctx,images,sprite,player:()=>player,playerSuit:playerCombatSuit,launching:()=>!!launch,drawLaunchStars:drawSpaceStars,
 voiceBusy:()=>!muted&&(!!voicePending||voiceRemaining>0),drawDamageSparks,
 fireCapsule:(x,y,speed,angle)=>enemyBulletFan(x,y,speed,angle,{capsuleShot:true},1),
 beginReliefMusic:beginStageFiveRelief,
 fuelPickup:()=>{if(!muted)playSfx('materialPickup');},
 storyPosition:(scene,name)=>muted?(scene.voiceCue?.elapsed||0):(sfxPool[name]?.[0]?.currentTime||0),
 storyVoice:name=>requestCharVoice(name),storyFinished:(scene,name,dt)=>dialogueCueFinished(scene,name,scriptedVoiceDurations[name],dt),
 recoveryVoice:()=>requestCharVoice('stage5CharRecovery'),recoveryFinished:(scene,dt)=>muted||dialogueCueFinished(scene,'stage5CharRecovery',11.5,dt),add:e=>enemies.push(e),fire:aimed,
 hit,hitRadius:playerHitRadius,meleeSafe:meleeContactSafe,explode,
 score:n=>{score+=n;},material:materialDrop,capsule:(x,y)=>capsules.push({x,y,age:0}),
 setBoss:b=>{boss=b;},clearThreats:()=>{enemies=[];bullets=[];shots=[];},
 hammerDefense:()=>player?.hammer&&player.dying<=0?{...hammerPoint(),level:custom.selected('hammerErase'),power:custom.selected('hammerPower')}:null,
 fireAtAngle:(x,y,speed,angle)=>enemyBulletFan(x,y,speed,angle,{},1),
 playerShots:()=>shots,fireSingle:(x,y,speed)=>enemyBulletFan(x,y,speed,Math.atan2(player.y-y,player.x-x)+(Math.random()-.5)*.24,{},1),
 clearPickups:()=>{capsules=[];materials=[];materialLabels=[];},
 fail:reason=>{state='gameover';lives=0;player.hp=0;custom.fail();materials=[];stopAllAudio();releaseTouch();keys.clear();save();overlay('着艦失敗',reason,'再出撃する');hud();},
 stopTarget:body=>{if(body===player)moveTarget=null;},complete:beginVictory
});
const stageEight=window.createStageEight?.({W,H,ctx,images,pendingMaterials:()=>custom.pending,tankVolley:rounds=>shots.push(...rounds),preloadApproach:()=>queueAudio('stage8Approach'),player:()=>player,enemies:()=>enemies,add:e=>enemies.push(e),addBullet:b=>bullets.push(b),hit,meleeSafe:meleeContactSafe,explode,score:n=>{score+=n;},material:materialDrop,capsule:(x,y)=>capsules.push({x,y,age:0}),floor:()=>terrainFloor(),clearInput:()=>{keys.clear();releaseTouch();moveTarget=null;},clearThreats:()=>{enemies=[];bullets=[];shots=[];},resetTrail:()=>{history=[{x:player.x,y:player.y}];afterimages=[];},legMissile:e=>launchLegMissile(e),contact:(x,y)=>{explode(x,y,'#ffcd86',12,'silent');if(!muted){playSfx('damage',true);tone(110,.08,'triangle',.06);}},communication:()=>{if(!muted)tone(660,.13,'triangle',.05);},supportShot:()=>{if(!muted)playSfx('rifleShot',true);},settleEndingPickups:(dt,gain)=>{for(const c of capsules){c.x-=100*gain*dt;c.age+=dt;}for(const m of materials){m.x-=55*gain*dt;m.age=(m.age||0)+dt;}for(const m of materialLabels)m.life=Math.max(0,m.life-dt);explosionSprites=explosionSprites.filter(e=>(e.age+=dt)<(e.duration||.7));blastRings=blastRings.filter(r=>(r.life-=dt)>0);},clearEndingPickups:()=>{capsules=[];materials=[];materialLabels=[];},clearHandoffEffects:()=>{gmSlashes=[];explosionSprites=[];blastRings=[];particles=[];wrecks=[];shake=0;},endingMusicTime:()=>muted||!stage8EndingMusic||stage8EndingMusic.error?null:{time:stage8EndingMusic.currentTime,duration:stage8EndingMusic.duration,ended:stage8EndingMusic.ended,playing:!stage8EndingMusic.paused},stopStoryVoice:name=>finishDialogueCue(name),startStoryVoice:(name,offset=0)=>{if(!muted){if(offset>0){const m=sfxPool[name]?.[0];if(m)try{m.currentTime=offset;}catch{}requestCharVoice(name,true);}else requestCharVoice(name);
 }},storyVoiceTime:(scene,dt,name)=>{if(name==='stage8MsReport'&&(sfxPool[name]?.[0]?.currentTime||0)>=4.135){finishDialogueCue(name);return 4.15;}return sceneDialogueTime(scene,dt,name);},captureFrame:()=>{const shot=document.createElement('canvas');shot.width=W;shot.height=H;shot.getContext('2d').drawImage(canvas,0,0);return shot;},threatCount:()=>bullets.length+enemies.filter(e=>e.stage8Kind&&e.hp>0&&!e.retreated&&e.x<W+150&&e.y> -100).length,coast:coastStageEightThreats,complete:beginVictory});
function coastStageEightThreats(dt){
 for(const b of bullets){
  if(!b.sceneCoast){b.sceneCoast=true;if(b.type==='legMissile'&&b.start&&b.c1&&b.c2&&b.target){const u=clamp((b.age||0)/(b.duration||2.4),0,1),v=1-u,dx=3*v*v*(b.c1.x-b.start.x)+6*v*u*(b.c2.x-b.c1.x)+3*u*u*(b.target.x-b.c2.x),dy=3*v*v*(b.c1.y-b.start.y)+6*v*u*(b.c2.y-b.c1.y)+3*u*u*(b.target.y-b.c2.y),d=Math.hypot(dx,dy)||1;b.vx=dx/d*220;b.vy=dy/d*220;}if(Math.hypot(b.vx||0,b.vy||0)<1){b.vx=-180;b.vy=0;}}
  b.x+=(b.vx||0)*dt;b.y+=(b.vy||0)*dt;if(Array.isArray(b.trail)){b.trail.push({x:b.x,y:b.y});if(b.trail.length>14)b.trail.shift();}
 }
 bullets=bullets.filter(b=>b.x> -150&&b.x<W+150&&b.y> -100&&b.y<H+100);
 for(const b of shots){b.x+=(b.vx??500)*dt;b.y+=(b.vy||0)*dt;b.life-=dt;}
 shots=shots.filter(b=>b.life>0&&b.x> -150&&b.x<W+150&&b.y> -100&&b.y<H+100);
}

const stageSeven=window.createStageSeven?.({W,H,ctx,images,sprite,startLaunchVoice:()=>{if(!muted)requestCharVoice('stage7CoreCountdown');},launchVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7CoreCountdown',true),startCoastVoice:()=>{if(!muted)requestCharVoice('stage7CoreDialogue');},coastVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7CoreDialogue',true),startKomusaiVoice:()=>{if(!muted)requestCharVoice('stage7KomusaiIntro');},komusaiVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7KomusaiIntro',true),drawPassMissile:m=>drawMissileProjectile(m),startSaylaVoice:()=>{if(!muted)requestCharVoice('stage7SaylaCall');},saylaVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7SaylaCall',true),startGarmaVoice:()=>{if(!muted)requestCharVoice('stage7GarmaSupport');},garmaVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7GarmaSupport',true),startKomusaiDefeatVoice:step=>{if(!muted)requestCharVoice(step==='amuro'?'stage7AmuroStopChar':'stage7KomusaiDescend');},komusaiDefeatVoiceTime:(scene,dt,step)=>sceneDialogueTime(scene,dt,step==='amuro'?'stage7AmuroStopChar':'stage7KomusaiDescend',true),startPostKomusaiVoice:step=>{if(!muted)requestCharVoice(step==='support'?'stage7AmuroWbSupport':'stage7AmuroBrightCall');},postKomusaiVoiceTime:(scene,dt,step)=>sceneDialogueTime(scene,dt,step==='support'?'stage7AmuroWbSupport':'stage7AmuroBrightCall',true),startReturnCharVoice:()=>{if(!muted)requestCharVoice('stage7CharRetreatOrder');},returnCharVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7CharRetreatOrder',true),startChaseOrderVoice:()=>{if(!muted)requestCharVoice('stage7ChaseReinforcements');},chaseOrderVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7ChaseReinforcements',true),startWbSightingVoice:()=>{if(!muted)requestCharVoice('stage7AmuroWbSighting');},wbSightingVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7AmuroWbSighting',true),startWbAttackVoice:()=>{if(!muted)requestCharVoice('stage7BrightAttackOrder');},wbAttackVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7BrightAttackOrder',true),startRefitVoice:()=>{if(!muted)requestCharVoice('stage7AmuroSaylaRefit');},refitVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7AmuroSaylaRefit',true),startCharSortieVoice:()=>{if(!muted)requestCharVoice('stage7CharSortieOrder');},charSortieVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7CharSortieOrder',true),startZakuWarningVoice:()=>{if(!muted)requestCharVoice('stage7ZakuDescentWarning');},zakuWarningVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7ZakuDescentWarning',true),startGundamLaunchVoice:()=>{if(!muted)requestCharVoice('stage7GundamLaunch');},gundamLaunchVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7GundamLaunch',true),startGroundEpilogueVoice:()=>{if(!muted)requestCharVoice('stage7GroundEpilogue');},groundEpilogueVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7GroundEpilogue',true),startFallReturnVoice:()=>{if(!muted)requestCharVoice('stage7SaylaReturn');},fallReturnVoiceTime:(scene,dt)=>sceneDialogueTime(scene,dt,'stage7SaylaReturn',true),startBeamOveruseVoice:()=>{if(!muted)requestCharVoice('stage7BeamOveruse');},startCharFallVoice:step=>{if(!muted)requestCharVoice(step==='where'?'stage7WhereChar':'stage7CharFreefall');},charFallVoiceTime:(scene,dt,step)=>sceneDialogueTime(scene,dt,step==='where'?'stage7WhereChar':'stage7CharFreefall',true),startFallBattleVoice:step=>{if(!muted)requestCharVoice(step===0?'stage7FallThought':'stage7FallShout');},fallBattleVoiceTime:(scene,dt,step)=>sceneDialogueTime(scene,dt,step===0?'stage7FallThought':'stage7FallShout',true),coastProjectiles:dt=>{for(const b of bullets){b.x+=(b.vx||0)*dt;b.y+=(b.vy||0)*dt;}bullets=bullets.filter(b=>b.x> -180&&b.x<W+180&&b.y> -180&&b.y<H+180);for(const shot of shots){shot.x+=(shot.vx||0)*dt;shot.y+=(shot.vy||0)*dt;shot.life-=dt;}shots=shots.filter(shot=>shot.life>0&&shot.x> -180&&shot.x<W+180&&shot.y> -180&&shot.y<H+180);updateParticles(dt);},material:materialDrop,capsule:(x,y)=>capsules.push({x,y,age:0}),playerSuit:playerCombatSuit,hit,player:()=>player,enemies:()=>enemies,bullets:()=>bullets,add:e=>enemies.push(e),addBullet:b=>bullets.push(b),clearInput:()=>{keys.clear();releaseTouch();moveTarget=null;},clearProjectiles:()=>{shots=[];bullets=[];},clearEnemies:()=>{enemies=[];},shiftTarget:(dx,dy)=>{if(moveTarget){moveTarget.x+=dx;moveTarget.y+=dy;}},stopTarget:axis=>{if(moveTarget)moveTarget[axis]=player[axis];},damage:damageEnemy,detonate,explode,score:n=>{score+=n;},addLives:n=>{lives+=n;},complete:beginVictory});
battleDialogue=window.createStageNineDialogue?.({W,H,ctx});
airComms=window.createStageNineComms?.(()=>muted);
const stageNine=window.createStageNine?.({
 comms:airComms,prepareComms:(...ids)=>{for(const id of ids)queueAudio('radio9-'+id);},
 radio:battleDialogue,phoneLandscape,
 prepareDeckVoice:()=>{if(sfxPool.stage9Catapult)queueAudio('stage9Catapult');queueAudio('sortieMusic');},
 prepareCountVoices:(from=0,to=stageNineCounts.length)=>{for(const {key} of stageNineCounts.slice(from,to))queueAudio(key);},
 countVoiceFinished:(call,dt)=>{
  const name=call.name;
  if(!call.voiceCue&&!muted)requestCharVoice(name);
  return dialogueCueFinished(call,name,scriptedVoiceDurations[name],dt,3);
 },
 deckVoiceFinished:(deck,dt)=>{
  if(!deck.voiceCue&&!muted)requestCharVoice('stage9Catapult');
  return dialogueCueFinished(deck,'stage9Catapult',scriptedVoiceDurations.stage9Catapult,dt);
 },
 W,H,ctx,images,sprite,playerSuit:playerCombatSuit,player:()=>player,enemies:()=>enemies,shots:()=>shots,
 add:e=>enemies.push(e),addBullet:b=>bullets.push(b),hit,damage:damageEnemy,meleeSafe:meleeContactSafe,
 legMissile:launchLegMissile,explode,score:n=>{score+=n;},
 material:e=>{
  materialDrop(e.x,e.y,e.stage9Kind==='garma'?3:e.stage9Kind==='zaku'?2:1);
  if(e.raid)materials[materials.length-1].landY=stageNine.supplyY;
 },
 capsule:(x,y)=>capsules.push({x,y,age:0}),floor:terrainFloor,gundamFlightUnlocked,
 restoreStats:()=>applyCustomStats(true),
 resetTrail:()=>{history=[{x:player.x,y:player.y}];afterimages=[];gmSlashes=[];},
 clampTarget:(low,high,right)=>{
  if(!moveTarget)return;
  moveTarget.y=clamp(moveTarget.y,low,high);
  if(right!=null)moveTarget.x=Math.min(moveTarget.x,right);
 },
 clearInput:()=>{keys.clear();releaseTouch();},
 clearFront:()=>{enemies=[];bullets=[];shots=[];},
 ceaseFire:()=>{shots=[];bullets=[];shake=0;},
 clearDrops:()=>{capsules=[];materials=[];materialLabels=[];},
 warning:()=>tone(970,.19,'square',.04),
 land:()=>{if(!muted)playSfx('stage6Land',true);},
 communication:()=>tone(665,.11,'triangle',.045),
 supportShot:()=>{if(!muted){tone(100,.13,'triangle',.08);playSfx('rifleShot',true);}},
 complete:beginVictory
});
const stageTen=window.createStageTen({
 W,H,ctx,images,sprite,hitRadius:playerHitRadius,player:()=>player,enemies:()=>enemies,
 shots:()=>shots,playerSuit:playerCombatSuit,equip:upgrade,land:()=>{if(!muted)playSfx('stage6Land',true);},
 prepareLand:()=>window.GameSound?.preload(sfxPool.stage6Land?.[0])?.catch?.(()=>{}),
 move(dt,falling){
  const axis=(pos,a,neg,b)=>Number(held(pos)||held(a))-Number(held(neg)||held(b));
  movePlayer(dt,axis('ArrowRight','KeyD','ArrowLeft','KeyA'),falling?0:axis('ArrowDown','KeyS','ArrowUp','KeyW'));
 },
 pan(dx){
  player.x=clamp(player.x+dx,40,W-45);
  if(moveTarget)moveTarget.x=clamp(moveTarget.x+dx,40,W-45);
 },
 muted:()=>muted,
 volleyDelay:()=>player.missile&&!player.laser?bazookaInterval():.14,
 manualVolley(id){
  const first=shots.length;
  fireEquippedWeapon(player.x,player.y,true);
  fireOptions(0,true);
  for(let i=first;i<shots.length;i++)shots[i].volley10=id;
 },
 active:()=>stageNumber===10&&state==='playing'&&!episodePreview&&!savePause&&!intermissionActive&&!document.hidden,
 fail:reason=>{
  if(stageNumber!==10||state!=='playing')return;
  state='gameover';custom.fail();materials=[];materialLabels=[];enemies=[];bullets=[];shots=[];
  stopAllAudio();resultBgmActive=false;releaseTouch();keys.clear();save();
  overlay('作戦失敗',reason,'再出撃する');hud();
 },
 tone,explosionSound,
 stopTarget:(p,axis)=>{if(moveTarget)moveTarget[axis]=p[axis];},
 add:e=>enemies.push(e),addBullet:b=>bullets.push(b),hit,meleeSafe:meleeContactSafe,
 explode,score:n=>{score+=n;},material:(e,value)=>materialDrop(e.x,e.y,value),
 capsule:(x,y)=>capsules.push({x,y,age:0}),floor:terrainFloor,attackLevel:enemyAttackLevel,
 warning:()=>tone(970,.19,'square',.04),signal:()=>tone(740,.12,'triangle',.055),
 closeDoor:()=>{if(!muted)playSfx('stage6Land',true);},
 resetTrail:()=>{history=[{x:player.x,y:player.y}];afterimages=[];gmSlashes=[];},
 clearFront:()=>{enemies=[];bullets=[];shots=[];wrecks=[];},
 clearFlightEffects:()=>{capsules=[];particles=[];explosionSprites=[];blastRings=[];},
 clearInput:()=>{keys.clear();releaseTouch();},
 clampTarget:(top,bottom)=>{if(moveTarget)moveTarget.y=clamp(moveTarget.y,top,bottom);},
 complete:beginVictory
});
function syncBattleDialogue(){stageTen.syncMedia?.();stageNine?.syncMedia(stageNumber===9&&state==='playing'&&!document.hidden&&!savePause&&!intermissionActive&&!episodePreview,muted);}
function battleDialogueGesture(){if(!ready)return;syncBattleDialogue();stageTen.gesture?.();battleDialogue?.gesture();airComms?.gesture();}
for(const event of ['touchend','click','keydown'])window.addEventListener(event,battleDialogueGesture,{passive:true});
function gundamFlightUnlocked(){return stageNumber>=9;}
const stageSix=window.createStageSix?.({W,H,ctx,images,sprite,gundamFlightUnlocked,floor:()=>terrainFloor(),player:()=>player,enemies:()=>enemies,bullets:()=>bullets,level:()=>updateCombatStrength().level,preloadFinale:preloadStageSixFinale,finaleStrike:()=>{if(!muted)playSfx('stage6FinaleSlash',true);},beginFinale:()=>{keys.clear();releaseTouch();moveTarget=null;enemies=[];bullets=[];shots=[];charZaku=null;voiceEpoch++;voicePending=null;voiceRemaining=0;for(const [name,pool] of Object.entries(sfxPool))if(name.startsWith('stage6Battle'))for(const media of pool)media.pause();},finaleSpark:(x,y)=>{for(let i=0;i<6;i++)particles.push({x,y,vx:rand(-80,80),vy:rand(-90,25),r:2,life:.18,color:'#fff3a6'});},launching:()=>!!launch,launchAge:()=>launch?.age||0,launchTravel:()=>launchBackdropOffset,launchPhase:()=>launch?.stage6Phase,voiceBusy:()=>!!voicePending||voiceRemaining>0,battleVoicePosition:name=>muted?null:(sfxPool[name]?.[0]?.currentTime??0),battleVoiceFinished:(scene,name,dt)=>dialogueCueFinished(scene,name,scriptedVoiceDurations[name],dt),battleVoice:name=>{if(!muted)requestCharVoice(name);},landingSound:()=>{if(!muted)playSfx('stage6Land',true);},
 supportShot:(x,y,target)=>{const angle=Math.atan2(target.y-y,target.x-x);for(const offset of [-5,5])shots.push({x:x+20,y:y+offset,vx:Math.cos(angle)*600,vy:Math.sin(angle)*600,w:12,h:7,damage:1.5,kind:'vulcan',life:2,range:900,travel:0,hitTargets:new Set(),support:true});},
 add:e=>enemies.push(e),addBullet:b=>bullets.push(b),fire:(x,y,speed,count=1)=>enemyBulletFan(x,y,speed,Math.atan2(player.y-y,player.x-x),{stage6Bullet:true},count),
 shiftView:dy=>{for(const list of [enemies,bullets,shots,capsules,materials,materialLabels,history,afterimages,blastRings,particles,wrecks,explosionSprites,gmSlashes])for(const o of list){o.y+=dy;for(const point of o.trail||[])point.y+=dy;}if(moveTarget)moveTarget.y+=dy;},
 hit,hitRadius:playerHitRadius,meleeSafe:meleeContactSafe,explode,score:n=>{score+=n;},material:materialDrop,capsule:(x,y)=>capsules.push({x,y,age:0}),stopTarget:(body,axis)=>{if(body===player&&moveTarget){if(axis==='y')moveTarget.y=player.y;else if(axis==='x')moveTarget.x=player.x;else moveTarget=null;}},clearVerticalTarget:()=>{if(moveTarget)moveTarget.y=player.y;},burnerWarning:()=>tone(1460,.09,'triangle',.1),complete:beginVictory});
function failStageFour(reason){if(stageNumber!==4||state!=='playing')return;state='gameover';custom.fail();materials=[];materialLabels=[];enemies=[];bullets=[];shots=[];boss=null;stopAllAudio();resultBgmActive=false;releaseTouch();keys.clear();save();overlay('脱出失敗',reason,'第4面をやり直す');hud();}
let luna2Layout=null;
function createStageFourSession(layout){return window.createStageFour?.({W,H,ctx,images,sprite,explorationTest:luna2Test,duelRush:stageThree,fireCharMachinegun,
 magellanBgmSilent:()=>magellanBgmGain<=.001&&bgm.volume<=.001&&bgm.paused,
 magellanSortieDuration:scriptedVoiceDurations.magellanSortieVoice,
 playMagellanFinisher:phase=>!muted&&playSfx(magellanFinisherVoices[phase]),
 magellanFinisherDuration:phase=>scriptedVoiceDurations[magellanFinisherVoices[phase]],
 magellanFinisherTime:(scene,dt,phase)=>sceneDialogueTime(scene,dt,magellanFinisherVoices[phase]),
 magellanAudioEnabled:()=>!muted,
 playMagellanSortieVoice:()=>!muted&&playSfx('magellanSortieVoice'),
 magellanSortieVoiceFinished:(scene,dt)=>dialogueCueFinished(scene,'magellanSortieVoice',scriptedVoiceDurations.magellanSortieVoice,dt),
 playMagellanCharDialogue:()=>!muted&&playSfx('magellanCharDialogueVoice'),
 magellanCharDialogueTime:(scene,dt)=>sceneDialogueTime(scene,dt,'magellanCharDialogueVoice'),
 playDuelOutro:()=>!muted&&playSfx('stage4AmuroCharIdentity'),
 duelOutroFinished:(scene,dt)=>dialogueCueFinished(scene,'stage4AmuroCharIdentity',scriptedVoiceDurations.stage4AmuroCharIdentity,dt),
 playDuelArrival:()=>!muted&&playSfx('stage4CharArrivalVoice'),
 playMagellanReaction:()=>!muted&&playSfx('magellanWakkeinVoice'),
 playMagellanDemolition:()=>!muted&&playSfx('magellanDemolitionVoice'),
 magellanDemolitionTime,
 playBoardingDialogue:phase=>!muted&&playSfx(boardingVoices[phase]),
 boardingDialogueTime:(scene,dt,phase)=>sceneDialogueTime(scene,dt,boardingVoices[phase]),
 boardingDialogueDuration:phase=>scriptedVoiceDurations[boardingVoices[phase]],
 collectPrototypeLife:()=>{lives++;if(!muted&&!playSfx('pickup'))tone(1300,.1);},
 collectPrototypeMaterial:value=>{custom.collect(value);if(!muted)playSfx('materialPickup');},
 reachPrototypeGoal:()=>{$('luna2-extract').hidden=false;},
 burnerWarning:()=>tone(1460,.09,'triangle',.1),level:()=>updateCombatStrength().level,drawVertical:drawVerticalMelee,scroll:()=>scroll,floor:()=>terrainFloor(),addBullet:b=>bullets.push(b),player:()=>player,enemies:()=>enemies,add:e=>enemies.push(e),fire:aimed,damage:damageEnemy,detonate,explode,hit,hitRadius:playerHitRadius,meleeSafe:meleeContactSafe,score:n=>{score+=n;},material:materialDrop,capsule:(x,y)=>capsules.push({x,y,age:0}),clearThreats:()=>{enemies=[];bullets=[];shots=[];},setBoss:b=>{boss=b;},stopTarget:body=>{if(body===player&&moveTarget)moveTarget={x:body.x,y:body.y};},clearHumanVerticalTarget:()=>{if(moveTarget)moveTarget.y=player.y;},complete:beginVictory,fail:failStageFour,
shiftHuman:(dx,dy)=>{for(const list of [enemies,bullets,shots,capsules,materials,history,afterimages,blastRings])for(const o of list){o.x-=dx;o.y-=dy;for(const p of o.trail||[]){p.x-=dx;p.y-=dy;}}if(moveTarget){moveTarget.x-=dx;moveTarget.y-=dy;}},
carryState:()=>JSON.parse(JSON.stringify({speed:player.speed,missile:player.missile,double:player.double,laser:player.laser,spread:player.spread,hammer:player.hammer,javelin:player.javelin,javelinVertical:!!player.javelinVertical,options:player.options,evolved:player.evolved,shield:player.shield,hp:player.hp,maxHp:player.maxHp,equipmentHistory:player.equipmentHistory,lives,score,selection,custom:custom.snapshot()})),
freezeBoarding:()=>{releaseTouch();keys.clear();},boardHuman:()=>{enemies=[];bullets=[];shots=[];capsules=[];player.x=240;player.y=H/2;player.melee=null;history=[{x:player.x,y:player.y}];moveTarget=null;scroll=3630;}
},layout);}
let stageFour=createStageFourSession(null);
function reset(atBoss=false,carry=false,opening=false){
 // A single play can reach reset only through its authorized opening or a stage transition.
 if(invite&&(atBoss||!invite.active||state==='title'||invite.once&&!carry&&!opening))return;
 episodePreview?.close();
 if(luna2Test){
 stageNumber=4;groundStage=null;atBoss=false;carry=false;
 images.battlefield=images.spaceBattlefield;
 custom=window.createCustomization(testMaterialStorage);
 workshopUI=window.createWorkshopUI({custom});
 $('luna2-reroll').hidden=false;
 $('luna2-extract').hidden=true;
}else if(developerConfig&&!carry){stageNumber=developerConfig.stage;groundStage=stageNumber===1?groundDefinition:null;images.battlefield=stageNumber===1?images.groundBattlefield:images.spaceBattlefield;atBoss=atBoss||developerConfig.boss;}
 if(stageNumber===4&&!atBoss&&window.Luna2Maze){
  luna2Layout=window.Luna2Maze.createSideScroll(Math.random,luna2Layout?.signature);
  stageFour=createStageFourSession(luna2Layout);
 }else if(luna2Layout){
  stageFour=createStageFourSession(null);
 }
 if(stageNumber>=6)atBoss=false;stageThree?.reset();stageFour?.reset();stageFive?.reset(atBoss);stageSix?.reset();stageSeven?.reset();stageEight?.reset();stageNine?.reset();stageTen.reset();gameTitle?.hide();enemyFanSequence=0;clearMaterialReward=0;resultUI.update(0,false);if(!carry){custom.resetRun();}else custom.startStage();materials=[];materialLabels=[];gmSlashes=[];gmSlashClocks=[0,0,0,0];hammerAngle=0;materialCombo=0;materialSoundAt=-10;$('custom-panel').style.display='none';colonyBreach=null;groundBossIntro?.reset();stopIntermission();resetSoundPlayback();resetGroundMission();$('arcade-results').style.display='none';$('arcade-results').src='about:blank';voiceEpoch++;voicePending=null;voiceRemaining=0;for(const name of ['charVoice',...Object.keys(scriptedVoiceDurations),'amuroVoice','amuroGroundVoice','geneVoice','denimVoice','temVoice','geneRallyVoice','geneTauntVoice','geneDeathVoice','denimReactionVoice','geneJumpVoice','denimFuryVoice','breachVoice'])for(const media of sfxPool[name]||[])media.pause();charZaku=null;charTrail=[];charAppeared=atBoss;optionClocks=[0,0,0,0];unlockSfx();stopBgm();selectStageBgm();seDuck=0;bgm.volume=.65;bgmBlocked=false;rewindMedia(bgm);time=atBoss?90:0;scroll=atBoss?9900:0;score=0;lives=3;selection=-1;wrecks=[];explosionSprites=[];blastRings=[];afterimages=[];trailClock=0;shots=[];enemies=[];bullets=[];capsules=[];particles=[];history=[];wave=0;turret=0;eruption=0;fireClock=0;missileClock=0;shake=0;boss=null;player={x:160,y:H/2,inv:3,dying:0,backBoost:0,speed:0,missile:false,double:false,laser:false,options:0,evolved:false,shield:0,rapid:true,melee:null,meleeCooldown:0,equipmentHistory:[]};launchBackdropOffset=0;launchBackdropSpeed=0;launch=atBoss?null:{age:0,kind:groundStage?'truck':'catapult'};if(launch)player.x=80;if(stageNumber===6)player.y=H*.32;history=[{x:player.x,y:player.y}];applyCustomStats(true);player.spread=false;player.hammer=false;player.javelin=false;player.javelinVertical=false;if(atBoss){player.laser=true;player.options=1;player.shield=3;player.rapid=true}if(developerConfig&&!carry){window.DeveloperTools.apply(player,developerConfig);lives=developerConfig.lives;$('training').checked=developerConfig.invincible;if(developerConfig.skipLaunch){launch=null;player.x=160;if(stageNumber===6)stageSix.restorePlayer();if(stageNumber===7)stageSeven.restore();}}if(stageNumber===4&&!atBoss||stageNumber===7||stageNumber===8||stageNumber===9||stageNumber===10)launch=null;if(stageNumber===10&&!carry)stageTen.begin(developerConfig?.stage10Start);if(stageNumber===5&&developerConfig&&earthTest&&!carry)stageFive.startEarthForTest();if(stageNumber===9&&!carry)stageNine.begin(developerConfig?.stage9Part||'defense');if(stageNumber===8&&developerConfig&&!carry){if(developerConfig.stage8Part==='family')stageEight.startSuccessForTest('family');else if(developerConfig.stage8Part==='forced-landing')stageEight.startSuccessForTest('forced-landing');else if(developerConfig.stage8Part==='success-landing')stageEight.startSuccessForTest();else if(developerConfig.stage8Part==='approach')stageEight.startApproachForTest();else if(developerConfig.stage8Part==='gaw')stageEight.startGawForTest();else if(developerConfig.stage8Part==='handoff')stageEight.startHandoffForTest();else if(developerConfig.stage8Part==='cannon')stageEight.startSuccessForTest('cannon');else if(developerConfig.stage8Part==='sniper')stageEight.startSuccessForTest('snipe');else if(developerConfig.stage8Part==='window')stageEight.startWindowForTest();else if(developerConfig.stage8Part==='landing')stageEight.startLandingForTest(false);else if(developerConfig.stage8Part==='ending')stageEight.startEndingForTest();else if(developerConfig.stage8Part==='success')stageEight.startGroundForTest(true);else if(developerConfig.stage8Part==='failed')stageEight.startGroundForTest(false);else if(developerConfig.skipLaunch)stageEight.skipIntro();}if(stageNumber===7&&developerConfig?.skipLaunch&&!carry)stageSeven.skipLaunch();state='playing';if(stageNumber===5&&developerConfig&&earthTest&&!carry)beginStageFiveRelief();$('overlay').style.display='none';keys.clear();releaseTouch();tone(650,.2);if(!luna2Test&&!atBoss&&!muted&&!developerConfig?.skipLaunch&&stageNumber!==5&&stageNumber!==6&&stageNumber!==7&&stageNumber!==8&&stageNumber!==9&&stageNumber!==10)playSfx(groundStage?'amuroGroundVoice':'amuroVoice');updateBgm(0);hud();}
// Results are settled before the workshop. Only its continue button starts the trailer.
let episodePreview=null;
function showArcadeResults(newRecord){
 if(invite?.once&&stageNumber===10){
  settleCustomClear();stopAllAudio();state='complete';
  overlay('MISSION COMPLETE','全10話クリア！','');
  return;
 }
 state='clear';
 openCustomMenu(newRecord);
}
function advanceAfterResults(){
 state='clear';
 if(stageNumber<10)nextStage();else reset();
 render();
}
function beginIntermission(opening=false,trialEpisode=0){
 if(intermissionActive||episodePreview||(!opening&&!trialEpisode&&state!=='clear'))return;
 const mobile=window.matchMedia?.('(pointer: coarse)').matches||
  (window.navigator?.maxTouchPoints>0&&window.matchMedia?.('(max-width: 900px), (hover: none)').matches);
 // Episode 9's score/workshop Continue button starts the new trailer on both PC and mobile.
 const hasTrailer=stageNumber===9||(stageNumber===10&&stageTen.nextPreview)||(mobile&&stageNumber>=1&&stageNumber<=8);
 if(!opening&&(luna2Test||customizationTest||!hasTrailer)){
  advanceAfterResults();
  return;
 }
 stopAllAudio(false);
 window.resultCounterSound(false);
 releaseTouch();keys.clear();
 $('overlay').style.display='none';
 state='preview';
 if(opening)gameTitle?.hide();
 playEpisodeClip(opening?'opening':'preview',opening?1:trialEpisode||stageNumber+1,mobile);
}
function trialCard(){
 $('loading').textContent='';
 if(stageTen.testPreview!==11&&stageTen.snapshot().phase==='ending')stageTen.reset();
 state='title';render();syncSaveButton();
 overlay('第10話　ガルマ散る',stageTen.briefing,stageTen.testPreview===11?'予告を再生':stageTen.testPreview===10?'予告から開始':'テスト出撃');
}
function playEpisodeClip(kind,episode,mobile){
 const opening=kind==='opening',title=kind==='title',label=opening?'ナレーション':title?'タイトルコール':'予告',subject='第'+episode+'話';
 const file=opening?(mobile?'opening-mobile-01':'opening-01'):kind+'-'+String(episode).padStart(2,'0');
 const source='game-assets/video/'+file+'.mp4?v=488';
 const panel=document.createElement('section');panel.id='episode-preview';panel.setAttribute('aria-label',subject+' '+(opening?'冒頭ナレーション':title?label:'次回予告'));
 panel.innerHTML='<video preload="none" playsinline webkit-playsinline disablepictureinpicture></video>'+
  '<span role="status" hidden></span><button type="button" id="preview-resume" hidden>タップして'+label+'を再生</button><button type="button" id="preview-skip">スキップ ▶▶</button>';
 $('intermission').before(panel);
 const video=panel.querySelector('video'),resume=$('preview-resume'),status=panel.querySelector('[role="status"]');
 let attempt=0,timer,watchdog,retried=false,started=false,recoveryNeeded=false,retryAt=0,reloadId=0,preparing=false,lastPosition=0,lastProgress=Date.now();
 const session=episodePreview={close,pause,opening,kind,episode};
 function close(){if(episodePreview!==session)return;episodePreview=null;clearTimeout(timer);clearInterval(watchdog);video.onended=video.onerror=video.onpause=video.onplaying=video.onloadedmetadata=null;video.pause();video.removeAttribute('src');video.load();panel.remove();}
 function finish(){
  if(episodePreview!==session)return;
  close();
  if(opening){reset(false,false,true);render();}
  else if(episode===11&&stageTen.nextPreview){
   if(stageTenTest&&developerConfig)trialCard();
   else returnToTitle('第10話 クリア');
  }
  // Episodes 10 and 11 include their own title cards.
  else if(title||episode===10)advanceAfterResults();
  else playEpisodeClip('title',episode,mobile);
 }
 function pause(){if(episodePreview!==session)return;attempt++;video.pause();status.hidden=true;resume.textContent=video.currentTime>0?'続きを再生':'タップして'+label+'を再生';resume.hidden=false;}
 function play(){if(episodePreview!==session||document.hidden)return;resume.hidden=status.hidden=true;lastProgress=Date.now();const id=++attempt;const blocked=()=>{if(id===attempt&&!video.error)pause();};try{video.play()?.catch(blocked);}catch{blocked();}}
 function recover(){
  if(episodePreview!==session)return;retryAt=Math.max(retryAt,video.currentTime||0,lastPosition);preparing=true;video.pause();status.hidden=resume.hidden=true;
  const id=++reloadId,at=retryAt;video.onloadedmetadata=()=>{if(episodePreview!==session||id!==reloadId)return;if(at>0)try{video.currentTime=Number.isFinite(video.duration)?Math.min(at,Math.max(0,video.duration-.05)):at;}catch{}preparing=false;};
  video.src=source+'&retry='+id+'-'+Date.now();video.load();recoveryNeeded=false;lastPosition=at;lastProgress=Date.now();if(document.hidden)pause();else play();
 }
 function offerRecovery(){if(episodePreview!==session)return;recoveryNeeded=true;retryAt=Math.max(retryAt,video.currentTime||0,lastPosition);attempt++;video.pause();status.hidden=true;resume.textContent=retryAt>0?'続きから読み込み直す':label+'を読み込み直す';resume.hidden=false;}
 window.bindMenuTap(panel,e=>{const button=e.target.closest('button');if(!button||episodePreview!==session)return;if(button===resume){if(recoveryNeeded||video.error){retried=false;recover();}else play();}else finish();});
 video.onended=finish;
 video.onpause=()=>{if(started&&!preparing&&video.paused&&!video.ended&&!video.error&&resume.hidden)pause();};
 video.onplaying=()=>{if(document.hidden){pause();return;}preparing=false;started=true;recoveryNeeded=false;status.hidden=resume.hidden=true;lastPosition=video.currentTime||0;lastProgress=Date.now();};
 video.onerror=()=>{if(episodePreview!==session)return;attempt++;clearTimeout(timer);retryAt=Math.max(retryAt,video.currentTime||0,lastPosition);status.hidden=true;if(!started&&!retried){retried=true;preparing=true;timer=setTimeout(recover,600);return;}offerRecovery();};
 // Local Wi-Fi can stall without a media error. Do not silently skip the movie.
 watchdog=setInterval(()=>{if(episodePreview!==session)return;if(document.hidden||video.paused||video.ended||recoveryNeeded){lastProgress=Date.now();return;}const at=video.currentTime||0;if(at>lastPosition+.03){lastPosition=at;lastProgress=Date.now();}else if(Date.now()-lastProgress>=12000)offerRecovery();},1000);
 video.muted=muted;video.volume=1;video.src=source;if(document.hidden)pause();else play();
}
window.addEventListener('message',event=>{const panel=$('arcade-results');if(event.origin===location.origin&&event.source===panel.contentWindow&&event.data?.type==='gundam-results-restart'&&(state==='clear'||state==='paused'&&pausedFrom==='clear')){openCustomMenu();}});
let intermissionActive=null;
const eyecatchSource=$('eyecatch-video').getAttribute('src');
let eyecatchBlob='',eyecatchFetching=false;
async function prepareEyecatch(){
 if(eyecatchBlob||eyecatchFetching||!window.URL?.createObjectURL)return;
 eyecatchFetching=true;
 try{
  const response=await fetch(eyecatchSource);
  if(response.status!==200)return;
  const clip=await response.blob();
  if(clip.size&&clip.type.startsWith('video/'))eyecatchBlob=URL.createObjectURL(clip);
 }catch{}finally{eyecatchFetching=false;}
}
function stopIntermission(){intermissionActive?.close();}
function finishIntermission(){intermissionActive?.finish();}
function playEyecatch(onDone,skipLabel='ゲームを再開'){
 if(intermissionActive||episodePreview)return;
 stopAllAudio(false);window.resultCounterSound(false);keys.clear();releaseTouch();
 $('arcade-results').style.display='none';$('arcade-results').src='about:blank';$('overlay').style.display='none';
 const panel=$('intermission'),video=$('eyecatch-video'),resume=$('eyecatch-resume'),skip=$('eyecatch-skip');
 const session=intermissionActive={pause,finish,close};
 let timer,attempt=0,lastTime=0,retried=false,reloadNeeded=false;
 state='intermission';panel.style.display='flex';skip.textContent=skipLabel;
 function close(){
  if(intermissionActive!==session)return;
  intermissionActive=null;clearTimeout(timer);
  video.onended=video.onerror=video.onpause=video.ontimeupdate=video.onplaying=video.onloadedmetadata=null;
  resume.onclick=skip.onclick=null;resume.style.display='none';panel.style.display='none';video.pause();
 }
 function finish(){
  if(intermissionActive!==session)return;
  close();onDone();
 }
 // Only a real end or the explicit skip button should leave this screen.
 function watch(){
  clearTimeout(timer);
  timer=setTimeout(()=>{if(document.hidden)pause();else offerRetry();},9000);
 }
 function pause(){
  if(intermissionActive!==session)return;
  attempt++;clearTimeout(timer);resume.style.display='block';
  resume.textContent=reloadNeeded?'アイキャッチを読み込み直す':lastTime>0?'続きを再生':'タップして再生';
  video.pause();
 }
 function offerRetry(){
  reloadNeeded=true;pause();
 }
 function play(){
  if(intermissionActive!==session)return;
  if(document.hidden){pause();return;}
  const id=++attempt;
  resume.style.display='none';watch();
  function blocked(error){
   if(intermissionActive!==session||id!==attempt)return;
   if(video.error||error?.name==='NotSupportedError')offerRetry();else pause();
  }
  try{video.play()?.catch(blocked);}catch{blocked();}
 }
 function reload(){
  attempt++;reloadNeeded=false;
  const at=lastTime;
  video.onloadedmetadata=()=>{
   if(intermissionActive!==session||!at)return;
   try{video.currentTime=Math.min(at,video.duration-.05);}catch{}
  };
  try{
   if(eyecatchBlob&&video.src===eyecatchBlob){
    URL.revokeObjectURL(eyecatchBlob);eyecatchBlob='';
   }
   video.src=eyecatchBlob||eyecatchSource+'&retry='+Date.now();
   video.load();
  }catch{offerRetry();return;}
  play();
 }
 resume.onclick=()=>{if(reloadNeeded||video.error)reload();else play();};skip.onclick=finish;
 video.onended=finish;
 video.onerror=()=>{
  if(intermissionActive!==session)return;
  if(retried){offerRetry();return;}
  retried=true;reload();
 };
 video.onpause=()=>{if(video.paused&&!video.ended&&!video.error&&resume.style.display==='none')pause();};
 video.onplaying=()=>{if(document.hidden)pause();};
 video.ontimeupdate=()=>{
  if(!video.paused&&video.currentTime>lastTime+.02){lastTime=video.currentTime;watch();}
 };
 // Reuse a ready clip. Reloading it on every tap can discard a good buffer.
 if(eyecatchBlob&&video.src!==eyecatchBlob){video.src=eyecatchBlob;play();}
 else if(video.error)reload();
 else{if(video.currentTime>0)rewindMedia(video);play();}
}
function nextStage(){if((state!=='clear'&&!(state==='paused'&&pausedFrom==='clear'))||stageNumber>=10)return;const equipment={speed:player.speed,missile:player.missile,double:player.double,laser:player.laser,options:player.options,evolved:player.evolved,shield:player.shield,rapid:player.rapid,spread:player.spread,hammer:player.hammer,javelin:player.javelin,javelinVertical:!!player.javelinVertical,hp:player.hp,equipmentHistory:(player.equipmentHistory||[]).map(entry=>({...entry,before:{...entry.before}}))},previousScore=score,previousLives=lives;stageNumber++;groundStage=null;images.battlefield=images.spaceBattlefield;reset(false,true);Object.assign(player,equipment);if(stageNumber===9)stageNine.begin();if(stageNumber===10)stageTen.begin();score=previousScore;lives=previousLives;hud();}
function overlay(title,message,button){
 if(invite?.once&&(state==='gameover'||state==='complete')){
  invite.finish();
  message=(state==='complete'?message:'ゲームオーバー')+'　SCORE '+String(score).padStart(6,'0')+'　1プレイ終了';
  button='ログイン画面へ';
 }
 $('title').textContent=title;$('message').textContent=message;$('start').innerHTML=button+' <span>ENTER ↵</span>';$('overlay').style.display='flex';$('eyebrow').textContent=state==='paused'?'SIMULATION PAUSED':(stageNumber===10?'第10話 / ガルマ散る':stageNumber===9?'第9話 / 翔べ！ガンダム':stageNumber===8?'第8話 / 民間人搬送作戦':stageNumber===7?'第7話 / コア・ファイター脱出せよ':stageNumber===6?'第6話 / ガルマ出撃す':stageNumber===5?'第5話 / 大気圏突入':stageNumber===4?'第4話 / ルナツー脱出作戦':stageNumber===3?'第3話 / 敵の補給艦を叩け！':groundStage?'STAGE 01 / GROUND FRONT':'STAGE 02 / COLONY GRAVEYARD');}
function kaiManual(){return stageNumber===8&&stageEight.kaiActive&&!stageEight.locked;}
function renderCannonBar(){
 const power=$('power');
 if(!power.querySelector?.('.cannon-track')){
  power.innerHTML='<span class="cannon-name">二連キャノン</span><span class="cannon-track"><i></i></span><span class="cannon-status"></span>';
 }
 const remaining=kaiManual()?stageEight.cannonCooldown:stageNine.cooldown;
 const fill=power.querySelector?.('.cannon-track i'),status=power.querySelector?.('.cannon-status');
 if(fill)fill.style.transform='scaleX('+clamp(1-remaining/.9,0,1)+')';
 if(status)status.textContent=remaining>0?'装填 '+remaining.toFixed(1):'発射可能';
 $('equipment').textContent='手動射撃';
}
function hud(){syncSaveButton();
 document.body?.classList?.toggle('stage9-farewell',stageNumber===9&&stageNine.farewellActive&&state==='playing');
 document.body?.classList?.toggle('stage9-gaw',stageNumber===9&&!!battleDialogue?.showingGaw());
 const jumpWaiting=stageNumber===9&&stageNine.counter&&!stageNine.jumpReady;
 document.body?.classList?.toggle('stage9-jump-wait',jumpWaiting);
 document.body?.classList?.toggle('stage9-jump-pulse',stageNumber===9&&stageNine.jumpHighlight);
 const jumpButton=document.querySelector?.('.burner-control button');
 if(jumpButton&&jumpButton.disabled!==jumpWaiting)jumpButton.disabled=jumpWaiting;
 const scopeVisible=stageNumber===8&&stageEight.scopeVisible&&state==='playing';document.body?.classList?.toggle('stage8-scope',scopeVisible);document.body?.classList?.toggle('stage8-sniper-result',scopeVisible&&!stageEight.sniperActive);const defending=kaiManual()||stageNumber===9&&stageNine.defense;document.body?.classList?.toggle('stage9-counter',stageNumber===9&&stageNine.counter);document.body?.classList?.toggle('stage9-defense',defending);document.body?.classList?.toggle('stage9-chase',stageNumber===9&&stageNine.chasing);document.body?.classList?.toggle('stage9-scene',(stageNumber===9&&stageNine.locked||stageNumber===10&&!stageTen.piloting)&&state==='playing');const sniperAim=defending||state==='playing'&&stageNumber===8&&stageEight.sniperActive,equipmentButton=document.querySelector?.('.mobile-actions [data-key="KeyX"]');if(equipmentButton){const air=stageNumber===9&&stageNine.counter||stageNumber===10&&stageTen.piloting,waiting=stageNumber===8&&sniperAim&&stageEight.sniperWaiting;
 if(equipmentButton.textContent!==(air?'E':'A'))equipmentButton.textContent=air?'E':'A';
 equipmentButton.setAttribute?.('aria-label',air?'装備':waiting?'A 射撃待機':sniperAim?'A 射撃':'A 装備');const label=equipmentButton.parentElement?.querySelector?.('span');if(label)label.textContent=defending?'砲撃':waiting?'待機':sniperAim?'射撃':'装備';}const burnerLabel=document.querySelector?.('.burner-control span');if(burnerLabel){
 const caption=stageNumber===10?stageTen.jumpCaption:stageNumber===9?(stageNine.flying?'降下':'ジャンプ'):stageNumber===8?'低速飛行':'バーニア';
 if(burnerLabel.textContent!==caption){
  burnerLabel.textContent=caption;
  burnerLabel.parentElement?.querySelector?.('button')?.setAttribute?.('aria-label','B '+caption);
 }
}document.body?.classList?.toggle("stage4-active",stageNumber===4);document.body?.classList?.toggle("stage6-active",stageNumber===6);document.body?.classList?.toggle("stage8-transport",stageNumber===8&&stageEight.transport); $('stage-number').textContent='第'+stageNumber+'話';$('score').textContent=String(score).padStart(6,'0');$('best').textContent=String(Math.max(score,best)).padStart(6,'0');$('lives').textContent=String(lives).padStart(2,'0');$('zone').textContent=stageNumber===10?stageTen.zone:stageNumber===9?stageNine.zone:stageNumber===8?stageEight.zone:stageNumber===7?stageSeven.zone:stageNumber===6?stageSix.zone:stageNumber===5?stageFive.zone:stageNumber===4?stageFour.zone:stageNumber===3?(stageThree.bossStarted?'BOSS / 補給艦・旧ザク':'隕石群 / ルナツー遠景'):groundStage?(time<90?groundStage.zone(time):'BOSS / ZAKU SQUAD'):time<18?'AIR BATTLE':time<67?'COLONY WRECKAGE':time<90?'COLONY OUTSKIRTS':'BOSS / MUSAI';$('progress').style.width=Math.min(100,stageNumber===10?stageTen.progress*100:stageNumber===9?stageNine.progress*100:stageNumber===8?stageEight.progress*100:time/(stageNumber===6?120:90)*100)+'%';if(defending){renderCannonBar();customStatsHud();return;}$('power').innerHTML=custom.order.map((key,i)=>'<span class="'+(selection===i&&!equipmentMax(i)?'selected ':'')+(equipmentMax(i)?'maxed ':'')+(!equipmentAvailable(i)?'locked ':'')+'">'+(key==='speed'?'SPEED '+((player?.speed||0)+1)+'/5':key==='option'?'OPTION '+(player?.options||0)+'/4':stageNumber===4&&stageFour.humanActive&&key==='javelinVertical'?'上下電子警棒':stageNumber===4&&stageFour.humanActive&&key==='javelin'?'電子警棒':custom.labels[key])+'</span>').join('');$('equipment').textContent=(player?.laser?'BEAM RIFLE':player?.missile?'BAZOOKA':player?.spread?'SPREAD VULCAN':'VULCAN')+(player?.options?' / OPTION ×'+player.options:'');customStatsHud();}
function equipmentMax(i){if(!player)return false;const key=custom.order[i];return {speed:player.speed>=4,spread:player.spread&&(!(player.laser||player.missile)||lv('vulcanMix')>0),bazooka:player.missile&&!player.laser,rifle:player.laser,hammer:player.hammer,javelin:player.javelin,javelinVertical:player.javelin&&player.javelinVertical,option:player.options>=4,barrier:player.shield>=3,evolve:player.evolved}[key]||false;}
function equipmentAvailable(i){if(stageNumber===7&&stageSeven.coreActive&&['rifle','hammer','javelin','javelinVertical'].includes(custom.order[i]))return false;return i>=0&&i<names.length&&((custom.order[i]!=='evolve'||player?.options===4)&&(custom.order[i]!=='javelinVertical'||player?.javelin));}
function nextEquipment(){for(let count=0;count<names.length;count++){selection=(selection+1)%names.length;if(!equipmentMax(selection)&&equipmentAvailable(selection))return;}selection=-1;}
function announceEquipment(index){if(battleDialogue?.audible||airComms?.audible)return;if(voiceRemaining>0||voicePending)return;const pool=sfxPool['equipVoice'+index];if(!pool)return;for(const [key,sounds] of Object.entries(sfxPool))if(key.startsWith('equipVoice'))for(const sound of sounds)sound.pause();const media=pool[0];media.volume=1;rewindMedia(media);startSoundMedia(media)?.catch(err=>console.warn('Equipment voice:',err.name));duckBgm(2.24);}
function loseLatestEquipment(){const history=player.equipmentHistory||[];while(history.length){const entry=history.pop(),k=entry.key,active=k==='speed'?player.speed>0:k==='option'?player.options>0:k==='barrier'?player.shield>0:k==='rifle'?player.laser:k==='bazooka'?player.missile:k==='spread'?player.spread:player[k==='evolve'?'evolved':k];if(!active)continue;if(k==='speed')player.speed=Math.max(0,player.speed-1);else if(k==='option'){player.options=Math.max(0,player.options-1);if(player.options<4)player.evolved=false;}else if(k==='barrier')player.shield=0;else Object.assign(player,entry.before);optionClocks=[0,0,0,0];updateCombatStrength();return k;}updateCombatStrength();return null;}
function upgrade(){if(kaiManual()||stageNumber===10&&stageTen.locked)return;if(stageNumber===9&&!stageNine.counter)return;if(state==='playing'&&stageNumber===8&&stageEight.sniperActive){stageEight.activateSnipeShot();return;}if(stageNumber===8&&stageEight.locked)return;if(stageNumber===7&&stageSeven.locked)return;if(stageNumber===6&&stageSix.inFinale)return;if(stageNumber===3&&stageThree.playerEvacuating()||stageNumber===4&&(stageFour.inBoarding||stageFour.inBlockadeIntro))return;if(state!=='playing'||launch||groundBossIntro?.active||selection<0||equipmentMax(selection)||!equipmentAvailable(selection))return;const key=custom.order[selection],voice={speed:0,bazooka:1,rifle:3,option:4,barrier:5,evolve:7}[key];const fields={speed:['speed'],spread:['spread','laser','missile','double'],bazooka:['spread','laser','missile','double'],rifle:['spread','laser','missile','double'],hammer:['hammer'],javelin:['javelin'],javelinVertical:['javelinVertical'],option:['options'],barrier:['shield'],evolve:['evolved']}[key],before=Object.fromEntries(fields.map(field=>[field,player[field]]));switch(key){case 'speed':player.speed=Math.min(4,player.speed+1);break;case 'spread':player.spread=true;if(!lv('vulcanMix')){player.laser=false;player.missile=false;player.double=false;}break;case 'bazooka':player.missile=true;player.double=true;player.laser=false;if(!lv('vulcanMix'))player.spread=false;break;case 'rifle':player.laser=true;player.missile=false;player.double=false;if(!lv('vulcanMix'))player.spread=false;break;case 'hammer':player.hammer=true;break;case 'javelin':player.javelin=true;break;case 'javelinVertical':player.javelinVertical=true;break;case 'option':player.options=Math.min(4,player.options+1);break;case 'barrier':player.shield=3;break;case 'evolve':player.evolved=true;optionClocks=[0,0,0,0];break;}(player.equipmentHistory||=[]).push({key,before});updateCombatStrength();selection=-1;if(!muted&&!playSfx('equip'))tone(1100,.16,'triangle');if(!muted&&voice!==undefined)announceEquipment(voice);hud();}
function explode(x,y,color='#ffaa64',n=18,sound='explosion'){explosionSprites.push({x,y,age:0,size:n>=50?180:n>=24?100:65});for(let i=0;i<Math.min(n,8);i++)particles.push({x,y,vx:rand(-180,180),vy:rand(-180,180),life:rand(.25,.7),color,r:rand(2,6)});shake=Math.max(shake,5);if(sound==='zaku'||sound==='suit')zakuDestroySound();else if(sound==='ship'){if(!muted){duckBgm(1.6);if(!playSfx('ship'))explosionSound(true)}}else if(sound!=='silent')explosionSound(n>=60);}
function destroySuit(suit,x,y,color='#ffaa64',duration=.48,silent=false){const height=65*images.zaku.sh/images.zaku.sw;wrecks.push({suit,x,y,height,age:0,duration,burst:false,seed:rand(0,1000)});if(!silent)zakuDestroySound();duckBgm(1);}
function updateWrecks(dt){for(const w of wrecks){w.age+=dt;if(!w.burst&&w.age>=w.duration){w.burst=true;explode(w.x,w.y,'#ffaf63',26,'silent');if(w.explosionDuration){const blast=explosionSprites[explosionSprites.length-1];blast.duration=w.explosionDuration;if(w.openBreach){blast.size=460;blast.breachBlast=true;for(let i=0;i<5;i++)explosionSprites.push({x:w.x+Math.cos(i*2.4)*75,y:w.y+Math.sin(i*2.4)*45,age:-i*.18,duration:2.6,size:170+i*15,breachBlast:true});shake=Math.max(shake,18);}}if(w.openBreach&&!colonyBreach)createColonyBreach(w.x,w.y);if(w.geneExplosion&&!muted)playSfx('geneExplosion',true);}}wrecks=wrecks.filter(w=>w.age<w.duration+(w.explosionDuration||.65));}
// SPEED improves projectile evasion without changing movement or body contacts.
function playerHitRadius(){return [13,11,9,7,5][clamp(Math.floor(player?.speed||0),0,4)];}
function hit(damage=25,barrierCost=1,source=null){if(stageNumber===10&&stageTen.inCover)return;if(stageNumber===4&&stageFour.coverBlocks?.(source))return;if(player.dying>0||player.inv>0||$('training').checked)return;if(player.shield>0){player.shield=Math.max(0,player.shield-barrierCost);player.inv=1;explode(player.x,player.y,'#78efff',10);hud();return;}player.hp=Math.max(0,player.hp-damage);player.inv=1;if(player.hp>0){explode(player.x,player.y,'#ff8877',8,'silent');hud();return;}if(stageNumber===9&&stageNine.defense){stageNine.lost();destroySuit('guncannon',player.x,player.y);}else{destroySuit(player.backBoost>0?'gundamBack':'gundam',player.x,player.y);loseLatestEquipment();}lives--;player.dying=.48;player.inv=3;releaseTouch();keys.clear();hud();}
function sparkPaths(seed,tick,height){let value=(Math.floor(seed*10000)^Math.imul(tick+1,2654435761))>>>0;const random=()=>{value=(Math.imul(value,1664525)+1013954223)>>>0;return value/4294967296};const paths=[];if(random()<.16)return paths;const count=1+Math.floor(random()*3);for(let i=0;i<count;i++){let x=(random()-.5)*height*.95,y=(random()-.5)*height*.75;const points=[[x,y]],angle=random()*Math.PI*2,length=height*(.22+random()*.65),steps=3+Math.floor(random()*4);for(let k=1;k<=steps;k++){const jitter=(random()-.5)*height*.25;x+=Math.cos(angle)*length/steps-Math.sin(angle)*jitter;y+=Math.sin(angle)*length/steps+Math.cos(angle)*jitter;points.push([x,y])}paths.push(points);if(random()<.45){const origin=points[1+Math.floor(random()*(points.length-2))],branch=[origin];let bx=origin[0],by=origin[1];const direction=angle+(random()<.5?-1:1)*(.6+random());for(let k=0;k<2+Math.floor(random()*2);k++){bx+=Math.cos(direction)*height*.13+(random()-.5)*height*.14;by+=Math.sin(direction)*height*.13+(random()-.5)*height*.14;branch.push([bx,by])}paths.push(branch)}}return paths;}
function drawExplosionSprites(){const atlas=images.explosionAtlas;if(!atlas)return;ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=false;for(const e of explosionSprites){if(e.age<0)continue;const frame=Math.min(14,1+Math.floor(e.age/(e.duration||.7)*14));ctx.drawImage(atlas.im,(frame%8)*64,Math.floor(frame/8)*64,64,64,e.x-e.size/2,e.y-e.size/2,e.size,e.size);}ctx.restore();}
function drawDamageSparks(x,y,height,seed,age){
 const tick=Math.floor(age*26);
 ctx.save();ctx.translate(x,y);ctx.lineJoin='miter';ctx.lineCap='round';for(const points of sparkPaths(seed,tick,height)){ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.shadowColor='#46dcff';ctx.shadowBlur=5;ctx.strokeStyle='#69d9ff';ctx.lineWidth=1.1;ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#edffff';ctx.lineWidth=.45;ctx.stroke()}ctx.restore();
}
function drawWrecks(){for(const w of wrecks){if(w.burst)continue;const im=images[w.suit];sprite(w.suit,w.x+Math.sin(w.age*95)*1.2,w.y,w.height*im.sw/im.sh,.9);drawDamageSparks(w.x,w.y,w.height,w.seed,w.age);}}
function save(){best=Math.max(best,score);if(developerConfig)return;try{gameStorage.setItem('volcanic-best',best)}catch{}}
function terrainFloor(){return terrainFloorY;}
function measureTerrainFloor(){const mobile=window.matchMedia?.('(max-width:900px), (any-pointer:coarse)').matches,landscape=window.matchMedia?.('(orientation:landscape)').matches;if(!mobile||!landscape)return H;const height=canvas.getBoundingClientRect().height;return height>0?H-Math.min(H*.3,64*H/height):H;}
function terrain(wx,top=false){if(stageNumber===4)return stageFour.boundary(wx,top);const floor=terrainFloor();if(groundStage)return groundStage.boundary(wx,top,floor);if(wx<1950||wx>10150)return top?0:floor;const fade=Math.min(1,(wx-1950)/450,(10150-wx)/450);const depth=50+12*Math.sin(wx/250)+8*Math.sin(wx/83);return top?depth*fade:floor-depth*fade;}
function surfaceBounds(x,halfWidth=24,halfHeight=24){let ceiling=skyTop(),floor=terrainFloor();if(terrainActive()){for(const offset of [-halfWidth,0,halfWidth]){ceiling=Math.max(ceiling,terrain(scroll+x+offset,true));floor=Math.min(floor,terrain(scroll+x+offset));}}return {top:ceiling+halfHeight,bottom:floor-halfHeight};}
function stopAtTerrain(body,halfWidth=24,halfHeight=24){const limits=surfaceBounds(body.x,halfWidth,halfHeight),old=body.y;body.y=clamp(body.y,limits.top,limits.bottom);return body.y!==old;}
function constrainPlayerTerrain(){if(stageNumber===4&&stageFour.humanActive)return;const height=65*images.zaku.sh/images.zaku.sw;if(stopAtTerrain(player,25,height/2)&&moveTarget)moveTarget.y=player.y;}

function aimed(x,y,speed=180,cap=5){enemyBulletFan(x,y,speed,Math.atan2(player.y-y,player.x-x),{},cap);}
function groundBossSingleShot(x,y,speed=220){const angle=Math.atan2(player.y-y,player.x-x)+rand(-.16,.16);enemyBulletFan(x,y,speed,angle);}
const groundBossBehavior=window.createGroundBossBehavior({W,H,random:rand,player:()=>player,fire:groundBossSingleShot,missile:launchLegMissile});
function denimProtected(e){return !!groundStage&&!!e.bossUnit&&!!e.chief&&boss?.kind==='zakuPair'&&(e.furyMode&&e.bossMode!=='recover'||groundBossBehavior.protectedDenim(e,boss.units));}
function moveZakuBoss(e,dt){avoidColonyHole(e);groundBossBehavior.update(e,dt,boss.units);avoidColonyHole(e);}

let groundMission={covers:[],coverIndex:0,lastCoverArt:-1,hawkIndex:0,hawkRushIndex:0,urbanIndex:0,missileIndex:0,truck:null,escortStarted:false,temVoiceAt:null,temVoicePlayed:false,escortWave:0,message:'',messageUntil:0};
function resetGroundMission(){groundMission={covers:[],coverIndex:0,lastCoverArt:-1,hawkIndex:0,hawkRushIndex:0,urbanIndex:0,missileIndex:0,truck:null,escortStarted:false,temVoiceAt:null,temVoicePlayed:false,escortWave:0,message:'',messageUntil:0};}
function groundNotice(text,seconds=3){groundMission.message=text;groundMission.messageUntil=time+seconds;}
function groundZaku(x,y,extra={}){return {x,y,base:y,age:0,hp:2,type:'zaku',red:false,phase:0,shot:2,size:65,canRetreat:false,independent:false,retreat:0,nextRetreat:999,groundFormation:true,...extra};}
function damageCover(cover,damage){if(!cover||cover.hp<=0)return;cover.hp=Math.max(0,cover.hp-damage);cover.flash=.12;for(let i=0;i<3;i++)particles.push({x:cover.x+rand(-40,40),y:cover.y+rand(-50,50),vx:rand(-90,90),vy:rand(-70,80),life:.6,color:'#aaa18b',r:5});if(cover.hp===0){score+=150;explode(cover.x,cover.y,'#b1a489',20,'silent');for(let i=0;i<14;i++)particles.push({x:cover.x+rand(-48,48),y:cover.y+rand(-70,65),vx:rand(-150,150),vy:rand(-100,100),life:1.2,color:'#8b8372',r:rand(4,10)});groundNotice('遮蔽物崩壊 — ザクが露出',2);}}
function summonBossTruck(){const m=groundMission;if(m.bossTruck)return;m.bossTruck={x:W+90,y:H-70,targetX:W-150,absorbed:false};}
function waitingTruckCrew(t){return [{kind:'tem',x:t.x-100,y:t.y+35,index:0},...Array.from({length:3},(_,i)=>({kind:'soldier',x:t.x-62+i*34,y:t.y+43,index:i}))];}
function updateBossTruck(dt){const t=groundMission.bossTruck;if(!t||t.absorbed)return;t.x=Math.max(t.targetX,t.x-150*dt);}
function updateGroundMission(dt){if(!groundStage)return;updateBossTruck(dt);if(time>=90)return;const m=groundMission;
 if(!m.escortStarted&&time>=22&&time<53){m.escortStarted=true;m.truck={x:W+140,y:0,hp:6,max:6,inv:0,done:false};groundNotice('護衛任務 — 味方トラックを守れ',4);m.temVoiceAt=time+3;}
 if(m.escortStarted&&!m.temVoicePlayed&&time>=m.temVoiceAt){m.temVoicePlayed=true;if(!muted)playSfx('temVoice');}
 const truck=m.truck;if(truck){truck.inv=Math.max(0,truck.inv-dt);if(!truck.done){truck.x=Math.max(400,truck.x-100*dt);truck.y=terrain(scroll+truck.x)-30;if(time>=52){truck.done=true;score+=1500;for(let i=0;i<2;i++)capsules.push({x:truck.x+30+i*45,y:truck.y-75,age:0});groundNotice('護衛成功 +1500 / 装備補給',4);}}else{truck.x+=240*dt;truck.y=terrain(scroll+truck.x)-30;}}
 if(truck&&!truck.done&&time>=27+m.escortWave*8&&m.escortWave<3){for(let i=0;i<2;i++)enemies.push(groundZaku(-80-i*85,clamp(truck.y-110-i*65,120,H-150),{pursuit:true,escortAttacker:true,shot:2+i*.8}));m.escortWave++;}
 const hawkSchedule=[18,38];if(m.hawkIndex<2&&time>=hawkSchedule[m.hawkIndex]&&time<80){enemies.push(groundZaku(W+100,clamp(player.y+(m.hawkIndex%2?90:-90),130,terrainFloor()-110),{hp:4,hawk:true,hawkMode:'enter',hawkClock:0,shot:999}));m.hawkIndex++;}
 updateGroundHawkRush(m);
 const missileSchedule=[36,68];if(m.missileIndex<2&&time>=missileSchedule[m.missileIndex]&&time<80){enemies.push(groundZaku(W+100,clamp(terrain(scroll+W+100)-80,180,terrainFloor()-90),{missileTrooper:true,shot:3,formationSpeed:85}));m.missileIndex++;}
 const schedule=[48,64];if(m.coverIndex<2&&time>=schedule[m.coverIndex]&&time<79){const x=W+150,choices=Array.from({length:10},(_,i)=>i).filter(i=>i!==m.lastCoverArt),artIndex=choices[Math.floor(Math.random()*choices.length)],cover={x,y:terrain(scroll+x)-90,hp:8,max:8,flash:0,artIndex};m.lastCoverArt=artIndex;m.covers.push(cover);enemies.push(groundZaku(x,cover.y,{cover,shot:2.5}));m.coverIndex++;}
 updateGroundUrban(m);
 for(const cover of m.covers){cover.x-=110*dt;if(!cover.urban)cover.y=terrain(scroll+cover.x)-90;cover.flash=Math.max(0,cover.flash-dt);}m.covers=m.covers.filter(c=>c.x>-160);
}
// Same eight-second slots and normal-Zaku durability/fire interval; vary approach and lanes.
function spawnGroundWave(group){
 if(time>=80)return;
 const patterns=['line','cross','feint','flank','weave','cross','breather','flank','weave','feint'];
 const pattern=patterns[group%patterns.length];
 if(pattern==='breather'||enemies.filter(e=>e.hp>0&&!e.bossUnit).length>=9)return;
 const count=group===9?2:3,base=rand(210,360);
 if(groundMission.messageUntil<=time&&['cross','flank','feint'].includes(pattern))groundNotice(pattern==='cross'?'上下から接近 — 進路に注意':pattern==='flank'?'後方から敵機接近':'敵機が射撃位置へ接近',2.2);
 for(let i=0;i<count;i++){
  const back=pattern==='flank'&&i===2;
  const y=pattern==='cross'?(i%2?H-205:190):clamp(base+(i-1)*90,170,H-170);
  enemies.push(groundZaku(back?-70:W+80+i*135,y,{
   phase:group,red:i===count-1&&group%3!==2,shot:2+i*.8,
   formationSpeed:105,formationPhase:i*.35,
   ...(pattern==='line'?{}:{groundTactic:pattern,tacticStartY:y,tacticEndY:i%2?190:H-205,tacticClock:0,tacticPhase:'enter',pursuit:back,formationSpeed:back?170:145})
  }));
 }
}
function updateGroundTactic(e,dt){
 if(e.groundTactic==='feint'){
  if(e.tacticPhase==='enter'){e.x-=185*dt;if(e.x<=W-260){e.tacticPhase='aim';e.tacticClock=1.15;e.shot=Math.min(e.shot,.25);}}
  else if(e.tacticPhase==='aim'){e.tacticClock-=dt;if(e.tacticClock<=0){e.tacticPhase='back';e.tacticClock=.65;}}
  else if(e.tacticPhase==='back'){e.x+=120*dt;e.retreat=.1;e.tacticClock-=dt;if(e.tacticClock<=0)e.tacticPhase='exit';}
  else e.x-=225*dt;
 }else e.x+=(e.pursuit?1:-1)*e.formationSpeed*dt;
 if(e.groundTactic==='cross'){
  const t=clamp((e.age-.7)/4.3,0,1),p=t*t*(3-2*t);e.y=e.tacticStartY+(e.tacticEndY-e.tacticStartY)*p;
 }else if(e.groundTactic==='weave')e.y=e.tacticStartY+Math.sin(e.age*1.7+e.formationPhase)*65;
 else e.y=e.tacticStartY+Math.sin(e.age*.9+e.formationPhase)*18;
}
function hawkDashProtected(e){return !!e?.hawk&&e.hawkMode==='dash';}
function updateHawkZaku(e,dt){
 if(e.hawkMode==='hide'){
  const cover=e.ambushCover;e.hawkClock-=dt;
  if(!cover||cover.hp<=0){e.ambushCover=null;e.hawkMode='windup';e.hawkClock=.1;e.hawkTarget={x:player.x,y:player.y};e.pursuit=player.x>e.x;return;}
  const direction=player.x<cover.x?-1:1,progress=clamp(1-e.hawkClock/.45,0,1);
  e.x=cover.x+direction*100*progress;e.y=cover.y;
  if(e.hawkClock<=0){e.ambushCover=null;e.hawkMode='windup';e.hawkClock=.1;e.hawkTarget={x:player.x,y:player.y};e.pursuit=player.x>e.x;}
 }else if(e.hawkMode==='enter'){
  e.x+=(e.hawkEntry==='left'?1:-1)*340*dt;
  if(e.hawkEntry==='left'?e.x>85:e.x<W-95){e.hawkMode='windup';e.hawkClock=.1;e.hawkTarget={x:player.x,y:player.y};e.pursuit=player.x>e.x;}
 }else if(e.hawkMode==='windup'){
  e.hawkClock-=dt;
  if(e.hawkClock<=0){const dx=e.hawkTarget.x-e.x,dy=e.hawkTarget.y-e.y,a=Math.atan2(dy,dx);e.hawkVx=Math.cos(a)*720;e.hawkVy=Math.sin(a)*720;e.hawkMode='dash';e.hawkClock=clamp(Math.hypot(dx,dy)/720+.12,.45,1.7);e.hawkStrikes=(e.hawkStrikes||0)+1;}
 }else if(e.hawkMode==='dash'){
  e.x+=e.hawkVx*dt;e.y+=e.hawkVy*dt;e.hawkClock-=dt;
  if(Math.hypot(e.x-player.x,e.y-player.y)<63)hit();
  if(e.hawkClock<=0){e.hawkMode='recover';e.hawkClock=.7;}
 }else if(e.hawkMode==='recover'){
  e.hawkClock-=dt;
  if(e.hawkClock<=0){if((e.hawkStrikes||0)<2&&e.x>45&&e.x<W+30){e.hawkMode='windup';e.hawkClock=.1;e.hawkTarget={x:player.x,y:player.y};e.pursuit=player.x>e.x;}else e.hawkMode='exit';}
 }else e.x-=260*dt;
}

function updateGroundHawkRush(m){
 if(time<56||time>=76||(m.hawkRushIndex||0)>=8)return;
 const index=m.hawkRushIndex||0;
 if(time<56+index*2.2||enemies.filter(e=>e.hawk&&e.hp>0&&e.hawkMode!=='exit').length>=4)return;
 const left=index%2===1,high=index%4<2;
 const available=m.covers.filter(c=>c.urban&&c.hp>0&&c.x>240&&c.x<W-95&&!enemies.some(e=>e.hp>0&&e.ambushCover===c));
 const cover=available.length?available[index%available.length]:null;
 enemies.push(groundZaku(cover?cover.x:left?-70:W+100,cover?cover.y:high?175:H-175,{hp:4,hawk:true,hawkMode:cover?'hide':'enter',hawkClock:cover?.45:0,ambushCover:cover,hawkEntry:left?'left':'right',pursuit:left,hawkRush:true,shot:999}));
 m.hawkRushIndex=index+1;
 if(index===0)groundNotice('市街地の伏兵 — 建物の陰から突進',3);
 else groundNotice(cover?'建物の陰に突進機！':(left?'左':'右')+(high?'上':'下')+'から突進機接近',1.2);
}

// Scrolling city obstacles share their drawn 130x170 footprint with collision.
function updateGroundUrban(m){
 const index=m.urbanIndex||0;
 if(index>=11||time<44+index*2.8||time>=75)return;
 const artIndex=(index*3+2)%10;
 m.covers.push({x:W+140,y:index%2?450:250,hp:80,max:80,flash:0,artIndex,urban:true});
 m.urbanIndex=index+1;
 if(index===0)groundNotice('市街地へ — 建物の隙間を抜けろ',3);
}
function constrainUrbanBuildings(body,halfWidth=25,halfHeight=33){
 if(!groundStage||time>=90)return false;let blocked=false;
 for(const c of groundMission.covers){
  if(!c.urban||c.hp<=0||body.hawkMode==='hide'&&body.ambushCover===c)continue;
  const w=65+halfWidth,h=85+halfHeight;
  if(Math.abs(body.x-c.x)>=w||Math.abs(body.y-c.y)>=h)continue;
  const limits=surfaceBounds(body.x,halfWidth,halfHeight);
  const choices=[{x:c.x-w-.1,y:body.y},{x:c.x+w+.1,y:body.y},{x:body.x,y:c.y-h-.1},{x:body.x,y:c.y+h+.1}]
   .filter(p=>p.y>=limits.top&&p.y<=limits.bottom&&(body!==player||p.x>=40&&p.x<=W-45));
  choices.sort((a,b)=>Math.hypot(a.x-body.x,a.y-body.y)-Math.hypot(b.x-body.x,b.y-body.y));
  const p=choices[0];if(!p)continue;
  if(body===player&&moveTarget){if(p.x!==body.x)moveTarget.x=p.x;if(p.y!==body.y)moveTarget.y=p.y;}
  body.x=p.x;body.y=p.y;blocked=true;
 }
 return blocked;
}
function urbanBuildingBlocksBullet(b){
 if(!groundStage||!groundMission.covers.some(c=>c.urban&&c.hp>0&&Math.abs(b.x-c.x)<65+(b.r||0)&&Math.abs(b.y-c.y)<85+(b.r||0)))return false;
 if(b.type==='legMissile'||b.type==='grenade')explode(b.x,b.y,'#ffc17a',8,'silent');
 b.x=-100;return true;
}

function launchLegMissile(e){e.missileFlash=.3;const sx=e.x-12,sy=e.y+30,target={x:player.x,y:player.y},side=target.y<sy?-1:1;bullets.push({x:sx,y:sy,vx:0,vy:0,r:7,type:'legMissile',age:0,duration:2.4,start:{x:sx,y:sy},c1:{x:sx-25,y:Math.min(sy+95,terrainFloor()-30)},c2:{x:target.x+180,y:clamp(target.y+side*155,skyTop()+65,terrainFloor()-45)},target,trail:[]});}
function updateLegMissile(b,dt){b.age+=dt;const t=clamp(b.age/b.duration,0,1),u=1-t;b.trail.push({x:b.x,y:b.y});if(b.trail.length>10)b.trail.shift();const x=u*u*u*b.start.x+3*u*u*t*b.c1.x+3*u*t*t*b.c2.x+t*t*t*b.target.x,y=u*u*u*b.start.y+3*u*u*t*b.c1.y+3*u*t*t*b.c2.y+t*t*t*b.target.y;b.angle=Math.atan2(y-b.y,x-b.x);b.x=x;b.y=y;if(t>=1){explode(b.x,b.y,'#ffb36b',7,'silent');b.x=-100;}}
function groundEnemyFire(e){if(e.missileTrooper){launchLegMissile(e);return;}const truck=groundMission.truck;e.groundVolleys=(e.groundVolleys||0)+1;const target=e.escortAttacker&&truck&&!truck.done&&e.groundVolleys%2===1?truck:player;const a=Math.atan2(target.y-e.y,target.x-e.x);enemyBulletFan(e.x,e.y,210,a,{truckShot:target===truck});}
function hitEscortBullet(b){const t=groundMission.truck;if(!groundStage||!t||t.done||t.hp<=0||Math.abs(b.x-t.x)>70||Math.abs(b.y-t.y)>29)return false;if(t.inv<=0){t.hp--;t.inv=.55;if(t.hp===0){t.done=true;explode(t.x,t.y,'#ffb36b',30);groundNotice('護衛失敗 — 作戦は継続',4);}}b.x=-100;return true;}
function drawGroundMission(){if(!groundStage||launch)return;const m=groundMission,t=m.truck,waiting=m.bossTruck;if(waiting&&!waiting.absorbed){const im=images.transportTruck;if(im){ctx.save();ctx.drawImage(im.im,im.sx,im.sy,im.sw,im.sh,waiting.x-78,waiting.y-32,156,64);ctx.restore();}for(const person of waitingTruckCrew(waiting)){ctx.save();ctx.translate(person.x,person.y);drawFederationCrew(person.kind,0,person.index,true);ctx.restore();}}if(t&&t.hp>0&&t.x<W+150){const truck=images.transportTruck;if(truck){ctx.save();ctx.globalAlpha=t.inv>0?.55:1;ctx.drawImage(truck.im,truck.sx,truck.sy,truck.sw,truck.sh,t.x-78,t.y-32,156,64);ctx.restore();}ctx.fillStyle='#071d25';ctx.fillRect(t.x-60,t.y-55,120,7);ctx.fillStyle='#8de3b4';ctx.fillRect(t.x-60,t.y-55,120*t.hp/t.max,7);ctx.fillStyle='#bfffe0';ctx.font='14px sans-serif';ctx.fillText('護衛 '+t.hp+'/'+t.max,t.x-35,t.y-65);}
 for(const c of m.covers){const art=images['ruinedCover'+(c.artIndex??0)];if(!art)continue;ctx.save();ctx.imageSmoothingEnabled=false;if(c.hp<=0){ctx.globalAlpha=.8;ctx.drawImage(art.im,art.sx,art.sy+art.sh*.8,art.sw,art.sh*.2,c.x-70,c.y+65,140,22);ctx.restore();continue;}ctx.drawImage(art.im,art.sx,art.sy,art.sw,art.sh,c.x-65,c.y-85,130,170);if(c.flash>0){ctx.globalAlpha=c.flash*2;ctx.fillStyle='#ffe3ac';ctx.fillRect(c.x-50,c.y-50,100,120);ctx.globalAlpha=1;}if(c.hp<=4){ctx.strokeStyle='#191c19';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(c.x+8,c.y-57);ctx.lineTo(c.x-8,c.y-30);ctx.lineTo(c.x+13,c.y-3);ctx.lineTo(c.x-2,c.y+35);ctx.lineTo(c.x+18,c.y+65);ctx.stroke();}if(c.urban){ctx.restore();continue;}ctx.fillStyle='#101e25';ctx.fillRect(c.x-60,c.y-108,120,6);ctx.fillStyle='#e2bf7e';ctx.fillRect(c.x-60,c.y-108,120*c.hp/c.max,6);ctx.fillStyle='#ffe4a5';ctx.font='13px sans-serif';ctx.fillText('遮蔽物 '+c.hp+'/'+c.max,c.x-42,c.y-116);ctx.restore();}
 if(m.messageUntil>time){ctx.save();ctx.textAlign='center';ctx.fillStyle='#081b27df';ctx.fillRect(W/2-260,72,520,34);ctx.fillStyle='#e7ebc3';ctx.font='18px sans-serif';ctx.fillText(m.message,W/2,95);ctx.restore();}}
function spawnWave(){const group=wave++,base=rand(150,520),red=group%2===0;if(groundStage){spawnGroundWave(group);return;}for(let i=0;i<(groundStage?3:5);i++)enemies.push({x:W+55+i*80,y:base,base,age:-i*.3,hp:2,type:'zaku',red:red&&i===4,phase:group%3,shot:rand(6,7.5),size:65,canRetreat:Math.random()<.35,independent:false,soloGoal:0,soloClock:0,retreat:0,nextRetreat:rand(1.5,3.5)});}
const guardFormations=[{name:'横一列',points:[[-60,-100],[0,-100],[60,-100],[120,-100]]},{name:'四角',points:[[80,-135],[140,-135],[80,-65],[140,-65]]},{name:'ひし形',points:[[80,-165],[20,-105],[140,-105],[80,-45]]}];
function createGuardFormation(index=Math.floor(Math.random()*guardFormations.length)){const f=guardFormations[index];return {formation:f.name,guards:f.points.map(([x,y],i)=>({x,y,hp:3,max:3,shot:2+i*.65,flash:0}))};}
function guardPosition(g){return {x:boss.x+g.x,y:boss.y+g.y};}
function meleePosition(m){return m.kind==='guard'?guardPosition(m.target):m.target;}
function meleeContactSafe(target){return player.melee?.target===target&&player.melee.age<.42;}
function startMelee(){if(stageNumber===9&&!stageNine.counter||stageNumber===8&&stageEight.weaponBlocked)return;if(stageNumber===7&&(stageSeven.coreActive||stageSeven.locked))return false;if(stageNumber===5&&stageFive.weaponBlocked)return false;if(player.javelin)return startJavelin();if(launch||player.dying>0||player.melee||player.meleeCooldown>0)return false;const candidates=[];if(boss&&!boss.dying&&boss.x<=900)for(const g of boss.guards||[])if(g.hp>0)candidates.push({kind:'guard',target:g});for(const e of enemies)if(canTargetWithMelee(e))candidates.push({kind:'enemy',target:e});if(charZaku&&charZaku.hp>0&&!['retreat','retreatSpeech'].includes(charZaku.mode))candidates.push({kind:'char',target:charZaku});const close=candidates.filter(m=>{const p=meleePosition(m);const human=stageNumber===4&&stageFour.humanActive,dx=(p.x-player.x)*(human?stageFour.facing:stageNumber===7?stageSeven.facing:1);return !m.target.hidden&&dx>=-10&&dx<=95&&Math.abs(p.y-player.y)<=48&&(!human||meleeLineClear(p));}).sort((a,b)=>{const p=meleePosition(a),q=meleePosition(b);return Math.hypot(p.x-player.x,p.y-player.y)-Math.hypot(q.x-player.x,q.y-player.y)});if(!close.length)return false;player.melee={...close[0],direction:stageNumber===7?stageSeven.facing:stageNumber===4&&stageFour.humanActive?stageFour.facing:1,age:0,hit:false};player.meleeCooldown=.65;return true;}
function enemyDropsItem(e){if(e.red)return !boss||Math.random()<.4;return e.type==='turret'&&Math.random()<(boss?.15:.6);}
function dropBossItem(x,y){if(Math.random()<.65)capsules.push({x,y,age:0});}
function meleeStrike(m){if((stageNumber===4||stageNumber===5||stageNumber===6||stageNumber===7||stageNumber===8||stageNumber===9||stageNumber===10)&&m.kind==='enemy'&&!m.javelin){const p=meleePosition(m);if(m.target.hp>0&&(p.x-player.x)*(m.direction||1)>=-20&&(p.x-player.x)*(m.direction||1)<=110&&Math.abs(p.y-player.y)<=60&&meleeLineClear(p)){damageEnemy(m.target,3,{x:p.x,y:p.y,r:1});if(!muted)playSfx('saberSwing');}return;}if(m.javelin){strikeJavelin(m);return;}const p=meleePosition(m);if(m.target.hp<=0||p.x-player.x< -20||p.x-player.x>110||Math.abs(p.y-player.y)>60)return;if(!muted&&!playSfx('saberSwing'))tone(900,.09,'triangle',.04);if(m.kind==='enemy'&&(denimProtected(m.target)||m.target.recoveryShield||hawkDashProtected(m.target)))return;if(m.kind==='enemy'&&m.target.geneRetreat){killRetreatingGene(m.target);return;}if(m.kind==='enemy'&&(m.target.cover?.hp>0||m.target.ambushCover?.hp>0)){damageCover(m.target.cover||m.target.ambushCover,3);return}if(m.kind==='char'){hitChar({x:p.x,y:p.y,w:1,h:1,damage:3,life:1});return}const strikeDamage=stageNumber===3?stageThree.filterDamage(m.target,3,{x:player.x,y:player.y,r:110}):3;m.target.hp=Math.max(0,m.target.hp-strikeDamage);if(m.target.hp>0)return;if(stageNumber===3&&m.kind==='enemy'&&stageThree.onKilled(m.target))return;if(m.kind==='enemy'&&beginGeneRecovery(m.target))return;if(m.kind==='guard'){score+=300;destroySuit('zakuShield',p.x,p.y);materialDrop(p.x,p.y,2);}else{const e=m.target;score+=e.type==='turret'?200:100;if(e.type==='zaku')destroyEnemySuit(e);else explode(e.x,e.y,'#a6efbe');enemyReward(e);}}
function updateMelee(dt){player.meleeCooldown=Math.max(0,(player.meleeCooldown||0)-dt);if(player.dying>0){player.melee=null;return}if(player.melee){const m=player.melee;m.age+=dt;if(!m.hit&&m.age>=.12){m.hit=true;meleeStrike(m)}if(m.age>=.42)player.melee=null;}else if(stageNumber!==9&&!(stageNumber===10&&stageTen.manual))startMelee();}
function updateGuards(dt){if(!boss||boss.dying)return;for(const g of boss.guards||[]){g.flash=Math.max(0,g.flash-dt);if(g.hp<=0)continue;g.shot-=dt;const p=guardPosition(g);if(g.shot<=0&&boss.x<=900){g.shot=4;aimed(p.x-26,p.y,160)}if(Math.hypot(p.x-player.x,p.y-player.y)<36&&!meleeContactSafe(g))hit();}}
function drawGuards(){if(!boss||boss.dying)return;for(const g of boss.guards||[]){if(g.hp<=0)continue;const p=guardPosition(g);sprite('zakuShield',p.x,p.y,65,g.flash>0?.55:1);ctx.fillStyle='#253627';ctx.fillRect(p.x-22,p.y-38,44,3);ctx.fillStyle='#b8e889';ctx.fillRect(p.x-22,p.y-38,44*g.hp/g.max,3);}}
function playerCombatSuit(){if(player.melee?.javelin){const m=player.melee;if(m.axis==='y')return 'javelinVertical'+(m.direction<0?0:1);return 'javelinArt'+(m.age<.12||m.age>=.38?0:m.direction<0?3:m.age<.3?1:2);}return player.melee?(player.melee.age<.12?'gundamSaberReady':'gundamSaberSlash'):player.backBoost>0?'gundamBack':player.missile||player.double?'gundamBazooka':player.laser?'gundam':'gundamUnarmed';}

function weaponFacing(){return stageNumber===10?stageTen.facing:stageNumber===7?stageSeven.facing:stageNumber===4&&stageFour.humanActive?stageFour.facing:1;}
function orientCoreShot(s,x,y){if(stageNumber===7&&s.kind==='laser'&&!stageSeven.coreActive){const aim=stageSeven.beamAim(x,y);if(aim!==null){const speed=Math.hypot(s.vx,s.vy);s.vx=Math.cos(aim)*speed;s.vy=Math.sin(aim)*speed;s.x=x+Math.cos(aim)*28;s.y=y+Math.sin(aim)*28;s.aimedBeam=true;}return s;}if(stageNumber!==7||!stageSeven.coreActive)return s;const a=stageSeven.flightAngle,c=Math.cos(a),n=Math.sin(a),vx=s.vx,vy=s.vy;s.vx=vx*c-vy*n;s.vy=vx*n+vy*c;s.x=x+c*28;s.y=y+n*28;s.guidedBazooka=false;s.coreFlight=true;return s;}
function shoot(x,y,forceVulcan=false,support,damageScale=1){
 const laser=player.laser&&!forceVulcan,count=!laser&&player.spread?3+2*lv('spread'):1;
 const facing=weaponFacing();
 for(let i=0;i<count;i++){
  const angle=(i-(count-1)/2)*.12;
  shots.push(orientCoreShot({x:x+28*facing,y:y+(laser?0:-18),vx:(laser?950:780)*Math.cos(angle)*facing,
   vy:laser?0:780*Math.sin(angle),w:laser?64:12,h:laser?5+4*lv('rifleWidth'):3,
   damage:(laser?2*(1+.2*lv('riflePower')):1)*damageScale,kind:laser?'laser':'vulcan',
   life:2,range:laser?W:360,travel:0,hitTargets:new Set(),support},x,y));
 }
 if(support||muted)return;
 if(laser){
  if(time-lastRifleSound>=.26){lastRifleSound=time;if(!playSfx('rifleShot'))tone(700,.035,'triangle',.012);}
 }else if(!playSfx('vulcanShot'))tone(950,.035,'triangle',.012);
}
function bazookaInterval(){return lv('bazookaRapid')?.35:.7;}
function fireEquippedWeapon(x,y,missileReady,support,damageScale=1,blastRadius=65){
 const bazooka=player.missile&&!player.laser;
 if(!bazooka)shoot(x,y,false,support,damageScale);
 if((bazooka||player.laser)&&lv('vulcanMix'))shoot(x,y,true,support,damageScale);
 if(!bazooka||!missileReady)return;
 const facing=weaponFacing();
 shots.push(orientCoreShot({x:x+28*facing,y,vx:185*facing,vy:0,w:16,h:7,damage:3*damageScale,
  kind:'bazooka',guidedBazooka:true,life:3,range:500,travel:0,support,blastRadius},x,y));
}
function bazookaTargets(){
 const targets=enemies.filter(e=>e.hp>0&&!e.hidden&&!e.retreatUntil&&!e.retreated&&!['mine','debris'].includes(e.stage4Kind)&&!['asteroid','supply'].includes(e.stage3Kind));
 if(charZaku?.hp>0&&!['retreat','retreatSpeech'].includes(charZaku.mode))targets.push(charZaku);
 if(stageNumber===2&&boss&&!boss.dying){
  for(const turret of boss.turrets||[])if(turret.hp>0)targets.push({x:boss.x+turret.x,y:boss.y+turret.y});
  if(!(boss.guards||[]).some(guard=>guard.hp>0))targets.push({x:boss.x+225,y:boss.y-78});
 }
 return targets;
}
function fireKaiCannons(){
 if(state!=='playing'||player.dying>0||!stageEight.kaiVolley())return;
 // Same two muzzle positions, arc and reload as Episode 9. The stage camera mirrors both shots.
 const life=500/420,gravity=196;
 const tips=stageEight.cannonMuzzles;
 for(const [i,[dx,dy,rise]] of [[16,-23,6],[31,-19,58]].entries()){
  const y=player.y+dy;
  const vy=Math.min(rise,terrainFloor()-y)/life-gravity*life/2;
  shots.push({kind:'cannon',x:player.x+dx,y,vx:420,vy,muzzleDX:tips[i][0]-dx,muzzleDY:tips[i][1]-dy,muzzleLife:life,kaiGravity:gravity,w:15,h:6,damage:3,blastRadius:55,life,travel:0});
 }
 if(!muted)playSfx('rifleShot',true);
}
function fireVolley(){if(stageNumber===10&&stageTen.manual){if(state==='playing')stageTen.shoot();return;}if(stageNumber===10&&stageTen.locked)return;if(kaiManual()){fireKaiCannons();return;}if(stageNumber===9&&!stageNine.counter){if(state==='playing')stageNine.shoot();return;}if(state==='playing'&&stageNumber===8&&stageEight.sniperActive){stageEight.activateSnipeShot();return;}if(stageNumber===8&&stageEight.weaponBlocked)return;if(stageNumber===7&&stageSeven.locked)return;if(stageNumber===6&&stageSix.inFinale)return;if(stageNumber===5&&stageFive.weaponBlocked)return;
 if(state!=='playing'||launch||groundBossIntro?.active||player.dying>0||
  stageNumber===3&&stageThree.playerEvacuating()||
  stageNumber===4&&(stageFour.playerHidden||stageFour.inBoarding||stageFour.inBlockadeIntro))return;
 if(stageNumber===9&&!stageNine.airborne)return;
 if(player.melee||startMelee())return;
 fireEquippedWeapon(player.x,player.y,missileClock<=0);
 if(stageNumber===9)fireOptions(0,true);
 if(player.missile&&!player.laser&&missileClock<=0)missileClock=bazookaInterval();
 fireClock=.14;
}
function destroyEnemySuit(e){const finalGene=!!groundStage&&e.bossUnit&&!e.chief&&e.recoveryUsed;if(finalGene&&!muted)playSfx('geneDeathVoice');destroySuit(e.retreat>0?'zakuBack':'zaku',e.x,e.y,'#ffaa64',finalGene?1.3:.48,finalGene);if(finalGene){const wreck=wrecks[wrecks.length-1];wreck.explosionDuration=4;wreck.geneExplosion=true;wreck.openBreach=true;}}
function disableGene(e){if(e.geneDisabled)return true;e.hp=0;e.geneDisabled=true;e.geneRecovering=false;e.recoveryShield=true;e.conversationHold=true;e.bossMode='disabled';e.burstLeft=0;boss.exchange=null;boss.geneTauntAt=null;boss.geneExitScene={phase:'blast',elapsed:0};explode(e.x+10,e.y-8,'#ffb274',10,'silent');if(!muted)playSfx('damage',true);return true;}
function killRetreatingGene(gene){if(!gene.geneRetreat||gene.hp<=0)return;gene.hp=0;gene.geneRetreat=false;gene.geneDisabled=false;gene.recoveryShield=false;gene.geneKilled=true;boss.geneExitScene=null;score+=100;destroyEnemySuit(gene);for(const offset of [-18,18])capsules.push({x:gene.x+offset,y:gene.y,age:0});const denim=boss.units.find(e=>e.chief);if(denim?.hp>0){denim.furyMode=true;denim.conversationHold=true;denim.conversationGoal=null;denim.bossMode='fury-wait';denim.shielding=false;boss.denimFury={phase:'blast',elapsed:0};}}
function startDenimFuryCombat(){const denim=boss?.kind==='zakuPair'&&boss.units.find(e=>e.chief);if(!denim?.furyMode||denim.hp<=0)return;denim.conversationHold=false;denim.bossMode='windup';denim.bossClock=.6;denim.slashTarget={x:player.x,y:player.y};boss.denimFury={phase:'combat',elapsed:0};}
function beginGeneRetreat(){const gene=boss?.kind==='zakuPair'&&boss.units.find(e=>!e.chief);if(!gene?.geneDisabled||gene.geneRetreat)return;gene.geneRetreat=true;gene.hp=3;gene.max=3;gene.recoveryShield=false;gene.conversationHold=false;gene.bossMode='retreat';boss.geneExitScene={phase:'retreat',elapsed:0};}
// Dialogue completion follows media playback, never the time spent downloading it.
// A bounded no-progress watchdog also handles a play() Promise that never settles.
function finishDialogueCue(name){
 const media=sfxPool[name]?.[0];media?.pause();if(requestedVoiceMedia===media)requestedVoiceMedia=null;
 if(voicePending?.media===media){voiceEpoch++;voicePending=null;}
 voiceRemaining=0;
}
function dialogueCueFinished(scene,name,duration,dt,stallLimit=12){
 const media=sfxPool[name]?.[0];
 const cue=scene.voiceCue?.name===name?scene.voiceCue:(scene.voiceCue={name,elapsed:0,position:0,stalled:0,pendingAge:0,retries:0});
 cue.elapsed+=dt;
 if(muted||voiceUnavailable(media)){if(cue.elapsed<duration)return false;finishDialogueCue(name);return true;}
 const total=Number.isFinite(media.duration)&&media.duration>0?media.duration:duration;
 const position=Number.isFinite(media.currentTime)?media.currentTime:0;
 if(media.ended||position>=total-(name.startsWith('stage8Sniper')||name==='stage8GarmaOrder'||name==='stage8CannonDrop'||name.startsWith('stage9')||name==='stage8CharGarmaLake'||name==='stage8Approach'||name==='stage8ForcedLanding'||name==='stage8Family'||name==='stage8ReconReturn'||name==='stage8GawFinal'||name.startsWith('stage8Kai')?0:.015)){finishDialogueCue(name);return true;}
 if(position>cue.position+.002){cue.stalled=0;cue.position=position;if(name.startsWith('stage9'))cue.retries=0;}else cue.stalled+=dt;
 voiceRemaining=Math.max(voiceRemaining,total-position,.2);
 if(voicePending?.media===media){
  cue.pendingAge+=dt;
  if(voicePending.attempts>=3&&!voicePending.inFlight){voiceEpoch++;voicePending=null;cue.retries=3;}
  else if(voicePending.inFlight&&cue.pendingAge>=9&&cue.retries<2){voiceEpoch++;voicePending=null;cue.pendingAge=0;}
 }else cue.pendingAge=0;
 if(media.paused&&!voicePending&&cue.retries<3){cue.retries++;requestCharVoice(name,true);}
 // Skip unavailable audio after the active-scene stall limit.
 // Pauses do not advance this timer; real playback progress resets it.
 if(cue.stalled>=stallLimit&&cue.elapsed>=total){finishDialogueCue(name);return true;}
 return false;
}

function magellanDemolitionTime(scene,dt){return sceneDialogueTime(scene,dt,'magellanDemolitionVoice');}
function sceneDialogueTime(scene,dt,name,replaceBgm=false){
 const duration=scriptedVoiceDurations[name],media=sfxPool[name]?.[0];
 if(muted||voiceUnavailable(media)){finishDialogueCue(name);return null;}
 if(dialogueCueFinished(scene,name,duration,dt))return duration;
 if(scene.voiceCue.stalled>=12){finishDialogueCue(name);return null;}
 if(replaceBgm&&!media.paused&&!stage7AirMusicWanted())currentBgm().volume=0;
 return Math.min(duration-.001,media.currentTime||0);
}

function stageThreeCharTauntFinished(scene,name,dt){
 if(!scene.tauntStarted){
  const intro=sfxPool.charStage3Voice?.[0];
  if(intro&&requestedVoiceMedia===intro&&!dialogueCueFinished(scene,'charStage3Voice',scriptedVoiceDurations.charStage3Voice,dt,3))return false;
  scene.tauntStarted=true;
  if(!muted)requestCharVoice(name);
 }
 return dialogueCueFinished(scene,name,scriptedVoiceDurations[name],dt,3);
}

function updateGeneExit(dt){
 const scene=boss?.geneExitScene;if(!scene)return;scene.elapsed+=dt;
 if(scene.phase==='blast'){
  if(scene.elapsed<.6)return;
  const prior=sfxPool.geneTauntVoice?.[0];
  if(boss.geneTauntPlayed&&prior&&!prior.ended&&(prior.currentTime||0)<4){
   scene.waitCue??={};if(!dialogueCueFinished(scene.waitCue,'geneTauntVoice',4,dt))return;
  }
  scene.phase='reaction';scene.elapsed=0;if(!muted)playSfx('denimReactionVoice');return;
 }
 if(!['reaction','jump'].includes(scene.phase))return;
 const name=scene.phase==='reaction'?'denimReactionVoice':'geneJumpVoice',duration=scene.phase==='reaction'?5.2:10;
 if(!dialogueCueFinished(scene,name,duration,dt))return;
 if(scene.phase==='reaction'){scene.phase='jump';scene.elapsed=0;if(!muted)playSfx('geneJumpVoice');}else beginGeneRetreat();
}

function beginGeneRecovery(e){if(!groundStage||!e.bossUnit||e.chief||boss?.kind!=='zakuPair')return false;if(e.recoveryUsed)return disableGene(e);e.hp=0;e.recoveryUsed=true;summonBossTruck();e.geneRecovering=true;e.recoveryShield=true;e.conversationHold=true;e.bossMode='conversation';e.burstLeft=0;boss.geneVoicePlayed=true;boss.exchange={phase:'gene',elapsed:0};if(!muted)playSfx('geneVoice');return true;}
function updateDenimFury(dt){
 const scene=boss?.denimFury;if(!scene||scene.phase==='combat')return;scene.elapsed+=dt;
 if(scene.phase==='blast'){
  if(scene.elapsed>=5.3&&!explosionSprites.some(e=>e.breachBlast)){scene.phase='breach';scene.elapsed=0;startBreachScene();}return;
 }
 if(scene.phase==='breach'){
  if(colonyBreach?.cinematic)return;
  scene.phase='line';scene.elapsed=0;if(!muted)playSfx('denimFuryVoice');return;
 }
 if(dialogueCueFinished(scene,'denimFuryVoice',4.5,dt))startDenimFuryCombat();
}

function updateBossExchange(dt){if(!groundStage||boss?.kind!=='zakuPair')return;updateDenimFury(dt);const gene=boss.units.find(e=>!e.chief),denim=boss.units.find(e=>e.chief);let exchange=boss.exchange;if(gene?.geneDisabled){updateGeneExit(dt);return;}
 const release=()=>{for(const e of boss.units){e.conversationHold=false;e.recoveryShield=false;e.conversationGoal=null;e.conversationArrived=false;if(e.bossMode==='conversation')e.bossMode=null;e.shot=Math.max(1,e.shot);}boss.exchange=null;};
 if(!gene||gene.hp<=0&&!gene.geneRecovering||!denim||denim.hp<=0){if(exchange){release();voiceEpoch++;voicePending=null;voiceRemaining=0;for(const key of ['geneVoice','denimVoice','geneRallyVoice'])for(const media of sfxPool[key]||[])media.pause();}return;}
 if(!exchange){if(boss.geneTauntAt!=null&&!boss.geneTauntPlayed&&time>=boss.geneTauntAt){boss.geneTauntPlayed=true;if(!muted)playSfx('geneTauntVoice');}return;}exchange.elapsed+=dt;
 if(exchange.phase==='approach'){denim.conversationGoal={x:gene.x,y:gene.y};if(denim.conversationArrived){gene.hp=gene.max;gene.geneRecovering=false;exchange.phase='denim';exchange.elapsed=0;if(!muted)playSfx('denimVoice');}return;}
 const name=exchange.phase==='gene'?'geneVoice':exchange.phase==='rally'?'geneRallyVoice':'denimVoice',duration=exchange.phase==='gene'?5:3,media=sfxPool[name]?.[0];
 if(!dialogueCueFinished(exchange,name,duration,dt))return;
 if(exchange.phase==='gene'){exchange.phase='approach';exchange.elapsed=0;gene.conversationHold=true;gene.bossMode='conversation';gene.burstLeft=0;denim.bossMode='conversation';denim.burstLeft=0;denim.conversationGoal={x:gene.x,y:gene.y};denim.conversationArrived=false;}else if(exchange.phase==='denim'){exchange.phase='rally';exchange.elapsed=0;if(!muted)playSfx('geneRallyVoice');}else{for(const e of boss.units){e.enraged=true;e.singleShotClock=.25;e.shot=.4;}boss.geneTauntAt=time+3;boss.geneTauntPlayed=false;release();}
}
function damageEnemy(e,damage,source){if(stageNumber===10){damage=stageTen.filterDamage(e,damage);if(damage<=0)return;}if(stageNumber===9&&(e.hidden9||e.retreated||stageNine.locked||stageNine.counter&&!stageNine.airborne))return;if(stageNumber===8){damage=stageEight.filterDamage(e,damage);if(damage<=0)return;}if(stageNumber===7){damage=stageSeven.filterDamage(e,damage);if(damage<=0)return;}if(stageNumber===5){damage=stageFive.filterDamage(e,damage);if(damage<=0)return;}if(stageNumber===4){damage=stageFour.filterDamage(e,damage,source);if(damage<=0)return;}if(stageNumber===3){damage=stageThree.filterDamage(e,damage,source||{x:player.x,y:player.y,r:110});if(damage<=0)return;}if(e.hp<=0||e.geneRetreat||e.recoveryShield||hawkDashProtected(e)||denimProtected(e)||e.cover?.hp>0||e.ambushCover?.hp>0||e.bossUnit&&e.shielding)return;
 if(stageNumber===9){
  damage=stageNine.filterDamage(e,damage);
  if(damage<=0)return;
 }
 e.hp=Math.max(0,e.hp-damage);if(e.hp>0)return;if(stageNumber===3&&stageThree.onKilled(e))return;if(stageNumber===4&&stageFour.onKilled(e))return;if(stageNumber===5&&stageFive.onKilled(e))return;if(stageNumber===6&&stageSix.onKilled(e))return;if(stageNumber===7&&stageSeven.onKilled(e))return;if(stageNumber===8&&stageEight.onKilled(e))return;if(stageNumber===9&&stageNine.onKilled(e))return;if(stageNumber===10&&stageTen.onKilled(e))return;if(beginGeneRecovery(e))return;score+=e.type==='turret'?200:100;if(e.type==='zaku')destroyEnemySuit(e);else explode(e.x,e.y,e.red?'#ff7866':'#a6efbe');enemyReward(e);}
function detonate(s){if(s.burst)return;s.burst=true;s.life=0;explode(s.x,s.y,'#ffb665',20,'silent');const radius=s.blastRadius||65;for(const e of enemies)if(e.hp>0&&Math.hypot(e.x-s.x,e.y-s.y)<radius+e.size*.3){if(s.guidedBazooka&&stageNumber===4&&stageFour.humanActive&&!stageFour.meleeLineClear(s,e))continue;if(e.cover?.hp>0||e.ambushCover?.hp>0)damageCover(e.cover||e.ambushCover,s.damage);else damageEnemy(e,s.damage,{x:s.x,y:s.y,r:radius});}if(charZaku&&Math.hypot(charZaku.x-s.x,charZaku.y-s.y)<radius+28)hitChar({x:charZaku.x,y:charZaku.y,w:1,h:1,damage:s.damage,life:1});if(boss&&!groundStage&&stageNumber===2&&!boss.dying){for(const t of boss.turrets)if(t.hp>0&&Math.hypot(boss.x+t.x-s.x,boss.y+t.y-s.y)<radius+15){t.hp=Math.max(0,t.hp-s.damage);if(t.hp===0){score+=400;explode(boss.x+t.x,boss.y+t.y,'#ffb665',28);dropBossItem(boss.x+t.x,boss.y+t.y);}}if(!(boss.guards||[]).some(g=>g.hp>0)&&Math.hypot(boss.x+225-s.x,boss.y-78-s.y)<radius+25){boss.hp-=s.damage;if(boss.hp<=0)beginVictory();}}}
function updateShot(s,dt){if(s.life<=0)return;if(s.kaiGravity){dt=Math.min(dt,s.life);s.vy+=s.kaiGravity*dt;}const oldX=s.x,oldY=s.y;if(s.kind==='bazooka')sampleBazookaTrail(s);if(s.guidedBazooka)stageFour.guideBazooka(s,dt,bazookaTargets(),stageNumber===4&&stageFour.humanActive);s.x+=s.vx*dt;s.y+=s.vy*dt;s.travel=(s.travel||0)+Math.hypot(s.x-oldX,s.y-oldY);s.life-=dt;const explosive=s.kind==='bazooka'||s.kind==='cannon';if(stageNumber===7&&stageSeven.intercept(s,{x:oldX,y:oldY}))return;if(stageNumber===3&&s.life>0&&stageThree.interceptShot(s))return;if(stageNumber===4&&s.life>0&&stageFour.interceptShot(s,s.guidedBazooka?{x:oldX,y:oldY}:undefined))return;if(stageNumber===5&&s.life>0&&stageFive.intercept(s,{x:oldX,y:oldY}))return;if(s.travel>=(s.range||Infinity)||s.life<=0){if(explosive)detonate(s);else s.life=0;return}if(s.kind==='bazooka'&&!s.guidedBazooka&&terrainActive()&&stageNumber!==4){if(s.y>terrain(scroll+s.x)-5){s.surface=1;}else if(s.y<terrain(scroll+s.x,true)+5){s.surface=-1;}if(s.surface){s.y=terrain(scroll+s.x,s.surface<0)-s.surface*6;s.vx=420;s.vy=0;}}else if(explosive&&terrainActive()&&stageNumber!==4&&(s.y>terrain(scroll+s.x)-5||s.y<terrain(scroll+s.x,true)+5)){detonate(s);return}if(stageNumber===10&&stageTen.blocks(s,true)){if(explosive)detonate(s);else s.life=0;return;}if(groundStage){const cover=groundMission.covers.find(c=>c.hp>0&&Math.abs(s.x-c.x)<65+s.w/2&&Math.abs(s.y-c.y)<85+s.h/2);if(cover){if(explosive)detonate(s);else{damageCover(cover,s.damage);s.life=0;}return;}}const piercing=s.kind==='laser';s.hitTargets ||= new Set();if(charZaku&&!s.hitTargets.has(charZaku)){const target=charZaku;if(explosive&&target.mode!=='retreat'&&Math.abs(s.x-target.x)<s.w/2+27&&Math.abs(s.y-target.y)<s.h/2+29){detonate(s);return}hitChar(s);if(s.life<=0){if(explosive){s.life=1;detonate(s);return}if(piercing){s.life=2;s.hitTargets.add(target)}}}for(const e of enemies)if(s.life>0&&!['asteroid','supply'].includes(e.stage3Kind)&&!e.stage4Kind&&!e.stage7Kind&&e.hp>0&&!s.hitTargets.has(e)&&Math.abs(e.x-s.x)<s.w/2+e.size*.4&&Math.abs(e.y-s.y)<e.size*.36+s.h/2){if(e.geneRetreat||e.recoveryShield||hawkDashProtected(e)||denimProtected(e)||e.bossUnit&&e.shielding){s.life=0;particles.push({x:s.x,y:s.y,vx:-80,vy:0,life:.15,color:'#b8f8ff',r:4});return}if(explosive){detonate(s);return}damageEnemy(e,s.damage);s.hitTargets.add(e);if(!piercing){s.life=0;break}}if(boss&&!groundStage&&stageNumber===2&&s.life>0){const shield=(boss.guards||[]).find(g=>g.hp>0&&Math.abs(s.x-boss.x-g.x)<s.w/2+28&&Math.abs(s.y-boss.y-g.y)<s.h/2+32);const target=boss.turrets.find(t=>t.hp>0&&Math.abs(s.x-boss.x-t.x)<s.w/2+25&&Math.abs(s.y-boss.y-t.y+8)<s.h/2+15)||boss;if(!piercing||!s.hitTargets.has(target)){if(explosive&&!shield&&boss.x<=900&&(target!==boss||musaiHull(s.x,s.y,s.h/2)||Math.abs(s.x-boss.x-225)<s.w/2+33&&Math.abs(s.y-boss.y+78)<s.h/2+47)){detonate(s);return}hitMusai(s);if(s.life<=0&&!shield){if(explosive){s.life=1;detonate(s)}else if(piercing&&target!==boss){s.life=2;s.hitTargets.add(target)}}}}}
function burstGuardGrenade(grenade){
 const {x,y,blastRadius}=grenade;
 explode(x,y,'#ffb665',28);
 blastRings.push({x,y,r:blastRadius,life:.4});
 if(Math.hypot(x-player.x,y-player.y)<blastRadius+playerHitRadius()&&stageFour.meleeLineClear(grenade,player)){
  hit(25,2,grenade);
 }
 grenade.x=-100;
}
function updateParticles(dt){
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;p.vx*=.97;p.vy*=.97;}
 particles=particles.filter(p=>p.life>0);
}
function update(dt){advanceAudioQueue(dt);if(stageNumber===8&&stageEight?.locked&&state==='playing'){updateBgm(dt);if(stageEight.sniperActive){const dx=(held('ArrowRight')||held('KeyD')?1:0)-(held('ArrowLeft')||held('KeyA')?1:0),dy=(held('ArrowDown')||held('KeyS')?1:0)-(held('ArrowUp')||held('KeyW')?1:0);movePlayer(dt,dx,dy);stageEight.afterMove(dt);}stageEight.update(time,dt);updateParticles(dt);hud();return;}if(audioMixTest.active){updateBgm(dt);if(audioMixTest.mode!=='bgm')sceneDialogueTime(audioMixTest.scene,dt,audioMixTest.key,true);hud();return;}if((state==='playing'||state==='victory')&&player?.hammer&&player.dying<=0)hammerAngle+=dt*(2.5+.75*custom.selected('hammerSpeed'));if(stageNumber===4&&stageFour.inBoarding){updateBgm(dt);stageFour.advanceBoarding(dt);hud();return;}if(stageNumber===4&&stageFour.pending)return;updateCombatStrength();if(state==='playing'||state==='victory')explosionSprites=explosionSprites.filter(e=>(e.age+=dt)<(e.duration||.7));blastRings=blastRings.filter(r=>(r.life-=dt)>0);updateBgm(dt);resultUI.update(dt,state==='customizing'&&!document.hidden);if(state==='victory'){updateVictory(dt);return}if(state==='clear'){scroll+=110*dt;}if(state!=='playing'){particles=particles.filter(p=>(p.life-=dt)>0);return}if(launch){updateLaunch(dt);return}if(stageNumber===9&&stageNine.locked){shake=0;stageNine.update(dt);updateParticles(dt);hud();return;}if(stageNumber===7&&stageSeven.locked){shake=0;stageSeven.update(time,dt);updateParticles(dt);hud();return;}if(stageNumber===6&&stageSix.inFinale){stageSix.updateFinale(dt);updateParticles(dt);hud();return;}if(groundStage&&time>=90&&!boss&&groundBossIntro&&!groundBossIntro.done){if(!groundBossIntro.active){keys.clear();releaseTouch();shots=[];bullets=[];shake=0;groundBossIntro.start();}groundBossIntro.update(dt,muted);bgm.volume=groundBossIntro.talking?.30:.65;if(!groundBossIntro.active){keys.clear();releaseTouch();player.inv=Math.max(player.inv,2);}return;}updateWrecks(dt);if(player.dying>0){player.dying=Math.max(0,player.dying-dt);if(player.dying===0){if(lives<=0){state='gameover';custom.fail();materials=[];stopBgm();save();overlay('MISSION FAILED',stageNumber===10?(stageTen.failureHint||'爆撃やビームの予告線から離れて、反撃の機会を狙おう。'):stageNumber===9?'残機がなくなりました。ガンキャノンで防衛線を守ろう。':stageNumber===4?'残機がなくなりました。再出撃してルナツー港の脱出路を開こう。':'残機がなくなりました。再出撃してコロニー残骸地帯を突破しよう。','再出撃する');return}applyCustomStats(true);player.x=player.holeRespawn?60:140;player.y=H/2;player.holeRespawn=false;if(stageNumber===4)stageFour.restoreHuman?.();if(stageNumber===6)stageSix.restorePlayer();if(stageNumber===7)stageSeven.restore();if(stageNumber===9)stageNine.respawn();if(stageNumber===10)stageTen.respawn();history=[{x:player.x,y:player.y}];player.inv=3;bullets=bullets.filter(b=>Math.hypot(b.x-player.x,b.y-player.y)>260)}}time+=dt;if(stageNumber!==4&&(stageNumber===3?!stageThree.bossStarted:time<90))scroll+=110*dt;updateGroundMission(dt);if(stageNumber===10){stageTen.update(dt);if(stageTen.locked||state!=='playing'){shake=Math.max(0,shake-22*dt);updateParticles(dt);hud();return;}}if(stageNumber===9){stageNine.update(dt);if(stageNine.locked||state!=='playing'){hud();return;}}if(stageNumber===8){stageEight.update(time,dt);if(stageEight.locked||state!=='playing'){hud();return;}}if(stageNumber===7){stageSeven.update(time,dt);if(stageSeven.locked||state!=='playing'){shake=0;hud();return;}}if(stageNumber===3){stageThree.update(time,dt);if(stageThree.playerEvacuating()){hud();return;}}if(stageNumber===6){stageSix.update(time,dt);if(stageSix.inFinale||state!=='playing'){hud();return;}}if(stageNumber===5){stageFive.update(time,dt);if(state!=='playing'){hud();return;}}if(stageNumber===4){stageFour.update(time,dt);scroll=stageFour.routeScroll??scroll;if(stageFour.inBoarding){hud();return;}}if(stageNumber===2&&time>=45&&time<90&&!charAppeared)spawnChar();updateChar(dt);player.inv=Math.max(0,player.inv-dt);shake=Math.max(0,shake-22*dt);
 let dx=(held('ArrowRight')||held('KeyD')?1:0)-(held('ArrowLeft')||held('KeyA')?1:0),dy=(held('ArrowDown')||held('KeyS')?1:0)-(held('ArrowUp')||held('KeyW')?1:0);if(stageNumber===4&&stageFour.playerHidden){dx=dy=0;moveTarget=null;}if(stageNumber===4&&stageFour.humanActive&&stageFour.burnerStatus().phase!=='active'){dy=0;if(moveTarget)moveTarget.y=player.y;}if(stageNumber===9&&stageNine.falling||stageNumber===6&&stageSix.fallingMode){dy=0;if(moveTarget)moveTarget.y=player.y;}if(stageNumber===5&&stageFive.horizontalOnly){dy=0;if(moveTarget)moveTarget.y=player.y;}const old9X=player.x,old9Y=player.y;if(!(stageNumber===10&&stageTen.manual)){player.backBoost=Math.max(0,player.backBoost-dt);movePlayer(dt,inputX(dx),dy,stageNumber===9&&stageNine.defense ? .7 : 1);}if(stageNumber===5)stageFive.applyGravity(dt);if(stageNumber===6)stageSix.applyGravity(dt);updateColonyBreach(dt);if(stageNumber===9)stageNine.afterMove(dt,old9X,old9Y);else if(stageNumber===10)stageTen.afterMove();else constrainPlayerTerrain();if(stageNumber===3)stageThree.constrain(player);if(stageNumber===4)stageFour.constrain(player);if(stageNumber===6)stageSix.constrain(player);if(stageNumber===7)stageSeven.constrain(player);if(stageNumber===8)stageEight.afterMove(dt);constrainUrbanBuildings(player,25,65*images.zaku.sh/images.zaku.sw/2);recordOptionTrail();if(stageNumber===4&&stageFour.inBlockadeIntro){updateParticles(dt);hud();return;}if(!(stageNumber===4&&stageFour.playerHidden))updateMelee(dt);
 fireClock-=dt;missileClock-=dt;if(stageNumber!==9&&!(stageNumber===10&&stageTen.manual)&&player.dying===0&&player.rapid&&fireClock<=0&&!kaiManual())fireVolley();fireOptions(dt);updateCustomWeapons(dt);updateMaterials(dt);
 if(stageNumber<3&&time<(groundStage?80:86)){if(Math.floor(time/(groundStage?8:3.5))>=wave)spawnWave();if(!groundStage&&time>22&&scroll>turret){turret=scroll+rand(310,500);const top=Math.random()<.4,x=W+50;enemies.push({x,y:terrain(scroll+x,top)+(top?turretOffset():-turretOffset()),age:0,hp:4,type:'turret',top,shot:8,size:44})}}
 if(groundStage&&time>=90&&!boss&&state==='playing'&&(!groundBossIntro||groundBossIntro.done)){enemies=[];bullets=[];const units=[{chief:true,hp:32,max:32,y:240},{chief:false,hp:20,max:20,y:430}].map((u,i)=>({...u,x:W+60+i*90,base:u.y,age:0,type:'zaku',red:false,phase:i,shot:2+i,size:75,canRetreat:false,independent:false,retreat:0,nextRetreat:999,bossUnit:true}));enemies=units;boss={kind:'zakuPair',units,x:900,y:350,hp:52,max:52,age:0,guards:[],turrets:[]};}if(stageNumber===2&&time>=90&&!boss&&state==='playing'){if(charZaku)charZaku.mode='retreat';enemies=[];bullets=[];boss={x:W+310,y:395,hp:100,max:100,age:0,zakuClock:4,zakuLaunches:0,charReinforced:false,...createGuardFormation(),turrets:[{x:-38,y:-2,hp:18,max:18,shot:1.5},{x:52,y:-17,hp:18,max:18,shot:2.2},{x:135,y:-37,hp:18,max:18,shot:2.9}]};tone(110,.5,'sawtooth')}
 if(boss&&!groundStage&&stageNumber===2){boss.age+=dt;if(boss.age>=20&&!boss.charReinforced&&!charZaku){boss.charReinforced=true;spawnChar()}boss.x=Math.max(875,boss.x-42*dt);boss.y=395+Math.sin(boss.age*.23)*65;for(const t of boss.turrets){if(t.hp<=0)continue;t.shot-=dt;if(t.shot<=0&&boss.x<1090){t.shot=2.6;aimed(boss.x+t.x-20,boss.y+t.y-10,190);for(let i=0,count=Math.ceil(enemyAttackLevel()/2);i<count;i++){const offset=i===0?0:(i===1?-60:60);bullets.push({x:boss.x+t.x-24,y:boss.y+t.y-10+offset,vx:-280,vy:0,r:10,w:48,h:20,type:'laser'});}}}boss.zakuClock-=dt;if(boss.zakuClock<=0&&boss.x<1100){boss.zakuClock=5.5;boss.zakuLaunches+=2;for(let i=0;i<2;i++)enemies.push({x:boss.x-190+i*45,y:boss.y+45,base:boss.y+45,age:0,hp:2,type:'zaku',red:false,musaiReinforcement:true,phase:i,shot:6+i*.5,size:65,canRetreat:Math.random()<.35,independent:true,soloGoal:clamp(player.y+rand(-90,90),80,H-80),soloClock:1.5,retreat:0,nextRetreat:2})}if(musaiHull(player.x,player.y,18)||Math.abs(player.x-(boss.x+225))<43&&Math.abs(player.y-(boss.y-78))<58)hit();}
 updateGuards(dt);
 for(const e of enemies){if(stageNumber===9||stageNumber===10)continue;if(stageNumber===8&&e.hp>0&&stageEight.updateEnemy(e,dt))continue;if(stageNumber===7&&e.hp>0&&stageSeven.updateEnemy(e,dt))continue;if(stageNumber===6&&e.hp>0&&stageSix.updateEnemy(e,dt))continue;if(stageNumber===5&&e.hp>0&&stageFive.updateEnemy(e,dt))continue;if(stageNumber===3&&e.hp>0&&stageThree.updateEnemy(e,dt))continue;if(stageNumber===4&&e.hp>0&&stageFour.updateEnemy(e,dt))continue;if(e.geneRetreat){e.x+=330*dt;e.y-=220*dt;avoidColonyHole(e);if(e.x>W+100||e.y< -100){e.retreated=true;e.hp=0;}continue;}if(e.hp<=0)continue;e.age+=dt;e.missileFlash=Math.max(0,(e.missileFlash||0)-dt);if(e.type==='zaku'){e.retreat=Math.max(0,e.retreat-dt);e.nextRetreat-=dt;if(e.canRetreat&&e.retreat===0&&e.nextRetreat<=0&&e.x< W-80&&e.x>100){e.retreat=rand(.5,.9);e.nextRetreat=rand(2.5,4);e.independent=true;e.soloGoal=clamp(e.y+(e.y<H/2?1:-1)*rand(130,210),110,H-110);e.soloClock=rand(1.4,2.2)}if(e.bossUnit){moveZakuBoss(e,dt)}else if(groundStage&&time>=80)e.x-=300*dt;else if(e.cover){e.x=e.cover.x;e.y=e.cover.y;}else if(e.hawk)updateHawkZaku(e,dt);else if(e.groundTactic)updateGroundTactic(e,dt);else if(e.pursuit)e.x+=150*dt;else if(e.groundFormation)e.x-=(e.formationSpeed||105)*dt;else if(e.ambush)e.x-=e.age<1.6?0:250*dt;else e.x+=(e.retreat>0?105:-180)*dt;if(e.independent){e.soloClock-=dt;if(e.soloClock<=0){e.soloGoal=clamp(player.y+rand(-140,140),100,H-100);e.soloClock=rand(1.3,2.4)}const top=terrain(scroll+e.x,true)+40,bottom=terrain(scroll+e.x)-40;const goal=clamp(e.soloGoal,top,bottom);e.y=clamp(e.y+clamp(goal-e.y,-165*dt,165*dt),top,bottom)}else if(!e.bossUnit&&!e.ambush&&!e.cover&&!e.hawk&&!e.groundTactic){e.y=e.base+Math.sin(e.age*(groundStage?.9:2)+e.phase+(e.formationPhase||0))*(groundStage?22:65)}stopAtTerrain(e,32.5,65*images.zaku.sh/images.zaku.sw/2);if(stageNumber===3)stageThree.constrain(e,33);avoidColonyHole(e);if(constrainUrbanBuildings(e,32.5,65*images.zaku.sh/images.zaku.sw/2)&&e.hawkMode==='dash'){e.hawkMode='recover';e.hawkClock=.7;}e.shot-=dt;if(!e.hawk&&!e.bossMode&&e.shot<0&&e.x<W&&(!groundStage||e.x>20&&e.x<W-30)&&(!groundStage||e.bossUnit||time<80)&&(!e.ambush||e.age>=1.6)){e.shot=6;if(groundStage&&!e.bossUnit){groundEnemyFire(e);}else if(e.bossUnit){groundBossBehavior.attack(e,boss.units);}else if(e.thrower){const flight=1.1;bullets.push({x:e.x,y:e.y,vx:clamp((player.x-e.x)/flight,-350,350),vy:-270,gravity:480,r:8,type:'grenade',fuse:1.1,blastRadius:95});}else aimed(e.x-22,e.y,150)}}else{e.x-=110*dt;e.y=terrain(scroll+e.x,e.top)+(e.top?turretOffset():-turretOffset());e.shot-=dt;if(e.shot<=0){e.shot=8;aimed(e.x+(player.x>e.x?27:-27),e.y+(e.top?4:-4))}}if(e.hp>0&&Math.hypot(e.x-player.x,e.y-player.y)<(e.size/2+17)&&!meleeContactSafe(e))hit(25,1,e);}
 updateBossExchange(dt);for(const s of shots)updateShot(s,dt);
 for(const b of bullets){
  if(b.type==='guardGrenade'){
   if(stageFour.updateGuardGrenade(b,dt))burstGuardGrenade(b);
   continue;
  }
  const previous=b.huntShot||stageNumber===4&&stageFour.usesTileMaze?{x:b.x,y:b.y}:undefined;
  if(b.stage7Missile)stageSeven.updateMissile(b,dt);else if(b.stage6Shell){if(stageSix.updateShell(b,dt))continue;}else if(b.stage6Missile)stageSix.updateMissile(b,dt);else if(b.gattleHoming)stageThree.updateMissile(b,dt);else if(b.type==='legMissile')updateLegMissile(b,dt);else{b.x+=b.vx*dt;b.y+=b.vy*dt;}if(b.gravity&&!b.stage6Shell)b.vy+=b.gravity*dt;if(stageNumber===4&&stageFour.blocksEnemyBullet?.(b,previous)){b.x=-100;continue;}if(stageNumber===5&&stageFive.hitCapsuleBullet(b,previous))continue;if(stageNumber===9&&b.tankRun&&stageNine.hitTank(b)){b.x=-100;continue;}if(stageNumber===10&&stageTen.blocks(b,false)){b.x=-100;continue;}if(urbanBuildingBlocksBullet(b)||hitEscortBullet(b))continue;if(b.type==='grenade'){b.fuse-=dt;if(b.fuse<=0||b.y>=terrain(scroll+b.x)-8){explode(b.x,b.y,'#ffb665',35);blastRings.push({x:b.x,y:b.y,r:b.blastRadius,life:.4});if(Math.hypot(b.x-player.x,b.y-player.y)<b.blastRadius+playerHitRadius())hit(35,2,b);b.x=-100;continue;}}if(b.type==='laser'?enemyLaserTouches(b):Math.hypot(b.x-player.x,b.y-player.y)<b.r+playerHitRadius()){hit(b.damage??(b.type==='laser'?50:['legMissile','missile','grenade','rock'].includes(b.type)?35:25),b.type==='laser'?3:['legMissile','missile','grenade','rock'].includes(b.type)?2:1,b);b.x=-100}}
 for(const c of capsules){c.x-=(stageNumber===4&&stageFour.humanActive?0:100*dt);c.age+=dt;if(Math.hypot(c.x-player.x,c.y-player.y)<42){nextEquipment();c.collected=true;score+=50;if(!muted&&!playSfx('pickup'))tone(1300,.1);}}
 // Terrain stops suits at its surface without damage.
 updateParticles(dt);
 if(groundStage&&boss?.kind==='zakuPair'&&boss.units.every(e=>e.hp<=0))beginVictory();
 shots=shots.filter(s=>s.life>0&&s.x<W+180&&s.y>skyTop()-50&&s.y<H+40);enemies=enemies.filter(e=>(e.hp>0||e.geneRecovering||e.geneDisabled||e.stage5Disabled)&&!e.retreated&&(e.stage9Kind||e.stage7Kind||e.stage4Kind==='humanGuard'||e.x>-100&&(!e.pursuit||e.x<W+100)));bullets=bullets.filter(b=>b.x>-80&&b.x<W+150&&b.y>skyTop()-180&&b.y<H+100);capsules=capsules.filter(c=>!c.collected&&(stageNumber===4&&stageFour.humanActive||c.x>-40));hud();}
function drawTerrain(top){const floor=terrainFloor();if(groundStage){groundStage.terrain(ctx,W,floor,scroll,top);return;}ctx.beginPath();ctx.moveTo(0,top?0:floor);for(let x=0;x<=W;x+=8)ctx.lineTo(x,terrain(scroll+x,top));ctx.lineTo(W,top?0:floor);ctx.closePath();const g=ctx.createLinearGradient(0,top?0:floor,0,top?180:floor-180);g.addColorStop(0,'#0c1725');g.addColorStop(.65,'#243545');g.addColorStop(1,'#4d6676');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#819aaa';ctx.lineWidth=2;ctx.stroke();ctx.save();ctx.clip();for(let i=-1;i<22;i++){const x=i*70-scroll%70;ctx.fillStyle=i%3===0?'#2b414f':'#1a2b3a';ctx.fillRect(x,top?0:floor-260,64,260);ctx.strokeStyle='#526673';ctx.lineWidth=1;for(let j=0;j<4;j++){const y=top?j*52:floor-j*52;ctx.strokeRect(x+5,y-25,54,43);ctx.fillStyle='#0a1722';ctx.fillRect(x+10,y-19,4,4);ctx.fillRect(x+50,y+10,4,4)}ctx.strokeStyle='#7992a166';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,top?0:floor);ctx.lineTo(x+70,top?220:floor-220);ctx.moveTo(x+70,top?0:floor);ctx.lineTo(x,top?220:floor-220);ctx.stroke();if(i%4===0){ctx.fillStyle='#d6af42';for(let k=0;k<3;k++)ctx.fillRect(x+18+k*10,top?66:floor-70,5,4)}}ctx.restore();}
function musaiHull(x,y,pad=0){if(!boss)return false;const dx=x-boss.x,dy=y-boss.y;return dx>-300-pad&&dx<285+pad&&dy>20-pad&&dy<88+pad||dx>65-pad&&dx<285+pad&&dy>-43-pad&&dy<50+pad;}
function hitMusai(s){if(boss.dying||boss.x>900)return;const b=boss,overlap=(x,y,w,h)=>Math.abs(s.x-(b.x+x))<s.w/2+w/2&&Math.abs(s.y-(b.y+y))<s.h/2+h/2;const shield=(b.guards||[]).find(g=>g.hp>0&&overlap(g.x,g.y,56,64));if(shield){s.life=0;shield.flash=.12;return}const turret=b.turrets.find(t=>t.hp>0&&overlap(t.x,t.y-8,50,30));if(turret){s.life=0;turret.hp=Math.max(0,turret.hp-s.damage);if(turret.hp===0){score+=400;explode(b.x+turret.x,b.y+turret.y,'#ffb665',28);dropBossItem(b.x+turret.x,b.y+turret.y)}return}if(overlap(225,-78,66,94)){s.life=0;if((b.guards||[]).some(g=>g.hp>0))return;b.hp-=s.damage;particles.push({x:b.x+195,y:s.y,vx:-70,vy:0,life:.2,color:'#fff0a0',r:5});if(b.hp<=0)beginVictory();return}if(musaiHull(s.x,s.y,s.h/2))s.life=0;}
function drawBoss(){if(stageNumber===5)return;if(stageNumber===4){stageFour.drawBoss();return;}if(stageNumber===3){stageThree.drawBoss();return;}if(groundStage){if(boss){ctx.fillStyle='#fff0bb';ctx.font='16px monospace';ctx.save();ctx.textAlign='center';ctx.font='13px monospace';for(let i=0;i<boss.units.length;i++){const unit=boss.units[i],x=330+i*290,hp=Math.max(0,unit.hp);ctx.fillStyle='#0c1725dd';ctx.fillRect(x,22,250,44);ctx.fillStyle=unit.chief?'#ffe49a':'#a8e7b6';ctx.fillText((unit.chief?'デニム':'ジーン')+(denimProtected(unit)?' [無敵]':unit.geneRetreat?' [逃走/近接のみ]':unit.retreated?' [逃走済]':unit.geneDisabled?' [停止]':unit.furyMode&&unit.bossMode==='recover'?' [攻撃機会]':unit.geneRecovering?' [救援待ち]':unit.recoveryShield?' [回復]':'')+'  HP '+hp+' / '+unit.max,x+125,40);ctx.fillStyle='#293957';ctx.fillRect(x+12,49,226,8);ctx.fillStyle=unit.chief?'#ffe49a':'#a8e7b6';ctx.fillRect(x+12,49,226*hp/unit.max,8);}ctx.restore();}return;}const b=boss;if(!b)return;if(b.dying){sprite('musai',b.x+Math.sin(victoryAge*70)*2,b.y,600,clamp((4.1-victoryAge)/.6,0,1));if(victoryAge>=3.5&&victoryAge<3.75){ctx.fillStyle='rgba(255,240,200,'+((3.75-victoryAge)*2)+')';ctx.fillRect(0,0,W,H)}return;}ctx.save();ctx.translate(b.x,b.y);sprite('musai',0,0,600);for(const t of b.turrets){if(t.hp<=0){ctx.fillStyle='#101c19';ctx.fillRect(t.x-28,t.y-24,54,30);ctx.fillStyle='#754e36';ctx.fillRect(t.x-18,t.y-5,30,6);ctx.fillStyle='#ef984c';ctx.fillRect(t.x-5,t.y-3,4,3)}else{ctx.fillStyle='#15271b';ctx.fillRect(t.x-22,t.y-32,44,3);ctx.fillStyle='#a5d277';ctx.fillRect(t.x-22,t.y-32,44*t.hp/t.max,3)}}ctx.strokeStyle='#ffe68d';ctx.lineWidth=1;ctx.setLineDash([4,5]);ctx.strokeRect(192,-125,66,94);ctx.setLineDash([]);ctx.fillStyle='#ffe68d';ctx.font='11px monospace';ctx.fillText('司令塔',197,-133);ctx.restore();ctx.fillStyle='#253d50';ctx.fillRect(360,55,480,7);ctx.fillStyle='#ffcb6e';ctx.fillRect(360,55,480*Math.max(0,b.hp)/b.max,7);ctx.fillStyle='#c7e1f3';ctx.font='12px monospace';ctx.textAlign='center';ctx.fillText((b.guards||[]).some(g=>g.hp>0)?'MUSAI  /  護衛ザクを接近サーベルで突破':'MUSAI  /  司令塔を破壊せよ',W/2,42);ctx.textAlign='left';}
// Colony rupture persists for this sortie. Input and speed levels remain unchanged.
let colonyBreach=null;
function createColonyBreach(x,y){
 colonyBreach={x,y,scrollAtCreation:visualScroll(),age:0,revealed:false,cinematic:false,shown:false,sceneAge:0,actors:[],caught:0};
}
function breachScreenPosition(b=colonyBreach){return b?{x:b.x-(visualScroll()-b.scrollAtCreation),y:b.y}:null;}
function startBreachScene(){
 const b=colonyBreach;if(!b||b.shown)return;
 b.revealed=true;b.shown=true;b.cinematic=true;b.sceneAge=0;
 const truck=groundMission.truck;
 b.actors=[{kind:'tem',sx:b.x-240,sy:b.y+150,delay:.8},...Array.from({length:3},(_,i)=>({kind:'soldier',sx:b.x-330-i*28,sy:b.y+110+i*35,delay:1.2+i*.35}))];
 const waiting=groundMission.bossTruck;if(waiting&&!waiting.absorbed){const scrollDelta=visualScroll()-b.scrollAtCreation;b.actors=[{kind:'truck',sx:waiting.x+scrollDelta,sy:waiting.y,delay:0},...waitingTruckCrew(waiting).map(person=>({kind:person.kind,sx:person.x+scrollDelta,sy:person.y,crewIndex:person.index,delay:person.kind==='tem'?.8:1.2+person.index*.35}))];waiting.absorbed=true;if(truck)truck.x=W+1000;}
 if(!muted)playSfx('breachVoice');for(const e of enemies)avoidColonyHole(e);
}
function updateColonyBreach(dt){
 const b=colonyBreach;if(!groundStage||!b)return;b.age+=dt;
 if(b.cinematic){
  b.sceneAge+=dt;
  if(b.sceneAge>=9&&dialogueCueFinished(b,'breachVoice',9,dt)){b.cinematic=false;groundNotice('隔壁破損 — 穴から離れろ',4);}
  else if(b.sceneAge<9)dialogueCueFinished(b,'breachVoice',9,dt);
 }
 if(!b.shown||player.dying>0)return;
 const position=breachScreenPosition(b),dx=position.x-player.x,dy=position.y-player.y,d=Math.hypot(dx,dy);
 // Environmental pull is separate from the approved player controls and SPEED.
 const step=Math.min(d,(45+195*Math.pow(Math.max(0,1-d/600),2))*dt);
 if(d>0){player.x=clamp(player.x+dx/d*step,40,W-45);player.y=clamp(player.y+dy/d*step,35,H-35);}
 // Move the pending relative-input destination with external displacement, so release
 // remains a stop and a stale target cannot silently cancel the environmental force.
 if(moveTarget&&d>0){moveTarget.x=clamp(moveTarget.x+dx/d*step,40,W-45);moveTarget.y=clamp(moveTarget.y+dy/d*step,35,H-35);}
 b.caught=Math.max(0,b.caught-dt);
 if(Math.hypot(position.x-player.x,position.y-player.y)<45)destroyPlayerInHole();
}
function destroyPlayerInHole(){if(player.dying>0)return;player.hp=0;player.holeRespawn=true;destroySuit(player.backBoost>0?'gundamBack':'gundam',player.x,player.y);loseLatestEquipment();lives--;player.dying=.48;player.inv=3;releaseTouch();keys.clear();hud();}
function avoidColonyHole(e){const b=colonyBreach;if(!groundStage||!b?.shown||e.hp<=0)return;const p=breachScreenPosition(b),radius=180;
 const safe=(x,y)=>{let dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);if(d>=radius)return {x,y};const angle=d>.01?Math.atan2(dy,dx):Math.PI;for(let i=0;i<32;i++){const a=angle+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/16,nx=p.x+Math.cos(a)*radius,ny=p.y+Math.sin(a)*radius;if(nx>=65&&nx<=W-65&&ny>=80&&ny<=H-80)return {x:nx,y:ny};}return {x,y};};
 if(Number.isFinite(e.goalX)&&Number.isFinite(e.goalY)){const g=safe(e.goalX,e.goalY);e.goalX=g.x;e.goalY=g.y;}
 if(e.slashTarget){e.slashTarget=safe(e.slashTarget.x,e.slashTarget.y);}
 const next=safe(e.x,e.y);if(next.x!==e.x||next.y!==e.y){e.x=next.x;e.y=next.y;e.moveClock=0;if(e.bossMode==='slash'){const dx=e.x-p.x,dy=e.y-p.y,a=Math.atan2(dy,dx)+Math.PI/2;e.slashVx=Math.cos(a)*600;e.slashVy=Math.sin(a)*600;}}
}
function drawFederationCrew(kind,t,index=0,standing=false){
 const art=images['federationCrew'+(kind==='tem'?0:1+index%2)];if(!art)return;
 const height=kind==='tem'?22:20,width=height*art.sw/art.sh;
 if(!standing)ctx.rotate(-.35+t*1.4);ctx.imageSmoothingEnabled=true;
 ctx.drawImage(art.im,art.sx,art.sy,art.sw,art.sh,-width/2,-height/2,width,height);
}
function breachActorPose(actor,b){
 const t=clamp((b.sceneAge-actor.delay)/6.6,0,1),p=t*t*(3-2*t);
 return {x:actor.sx+(b.x-actor.sx)*p-(visualScroll()-b.scrollAtCreation),y:actor.sy+(b.y-actor.sy)*p,scale:actor.kind==='truck'?clamp(Math.hypot(b.x-actor.sx,b.y-actor.sy)*(1-p)/130,0,1):Math.pow(1-t,1.7),alpha:t>.94?(1-t)/.06:1,t};
}
function drawColonyBreach(){
 const b=colonyBreach;if(!groundStage||!b||!b.revealed)return;
 const art=images.colonyBreach;
 const position=breachScreenPosition(b);ctx.save();ctx.translate(position.x,position.y);
 if(art){const width=270,height=width*art.sh/art.sw;ctx.imageSmoothingEnabled=true;ctx.drawImage(art.im,art.sx,art.sy,art.sw,art.sh,-width/2,-height/2,width,height);}
 ctx.strokeStyle='#cee9ee66';ctx.lineWidth=1;for(let i=0;i<16;i++){const a=i*Math.PI/8,drift=(b.age*85+i*19)%150,r=112+drift;ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r*.65);ctx.lineTo(Math.cos(a)*(r-22),Math.sin(a)*(r-22)*.65);ctx.stroke();}
 ctx.restore();
 if(!b.cinematic)return;
 for(let i=0;i<b.actors.length;i++){const actor=b.actors[i],pose=breachActorPose(actor,b);if(pose.t>=1)continue;
 ctx.save();ctx.translate(pose.x,pose.y);ctx.scale(pose.scale,pose.scale);ctx.globalAlpha=pose.alpha;
 if(actor.kind==='truck'){const im=images.transportTruck;ctx.rotate((1-pose.scale)*2.4);if(im)ctx.drawImage(im.im,im.sx,im.sy,im.sw,im.sh,-78,-32,156,64);}
 else drawFederationCrew(actor.kind,pose.t,actor.crewIndex??i,pose.t===0);
 ctx.restore();}
 ctx.save();ctx.textAlign='center';ctx.fillStyle='#08131cdf';ctx.fillRect(W/2-230,75,460,39);ctx.fillStyle='#f0d2a2';ctx.font='bold 20px sans-serif';ctx.fillText('隔壁崩壊 — 宇宙へ流出',W/2,101);ctx.restore();
}

function drawLunaTwo(){sprite('lunaTwo',880-visualScroll()*.015,150,330,.62);}
function drawMissileProjectile(p,playerOwned=false){
 const trail=p.trail||[];
 ctx.save();
 if(trail.length){
  ctx.strokeStyle=playerOwned?'#ffb45470':'#ffb45488';ctx.lineWidth=playerOwned?2:3;
  ctx.beginPath();ctx.moveTo(trail[0].x,trail[0].y);
  for(let i=1;i<trail.length;i++)ctx.lineTo(trail[i].x,trail[i].y);
  if(playerOwned)ctx.lineTo(p.x,p.y);
  ctx.stroke();
 }
 ctx.translate(p.x,p.y);ctx.rotate(playerOwned?Math.atan2(p.vy,p.vx):p.angle||0);
 ctx.fillStyle='#d9e4ce';ctx.fillRect(-9,-4,18,8);
 ctx.fillStyle='#f58b39';ctx.fillRect(-16,-2,8,4);
 if(playerOwned){
  ctx.fillStyle='#779aa7';ctx.fillRect(-8,-6,5,2);ctx.fillRect(-8,4,5,2);
  ctx.fillStyle='#87dcf2';ctx.fillRect(5,-3,5,6);ctx.fillRect(10,-2,3,4);
  ctx.fillStyle='#fff1b0';ctx.fillRect(-13,-1,5,2);
 }else{
  ctx.fillStyle='#ffcf70';ctx.fillRect(5,-3,6,6);
 }
 ctx.restore();
}
function sampleBazookaTrail(s){
 const trail=s.trail??=[];
 const last=trail[trail.length-1];
 if(!last||Math.hypot(s.x-last.x,s.y-last.y)>=6){
  trail.push({x:s.x,y:s.y});
  if(trail.length>8)trail.shift();
 }
}
function drawSpaceStars(){for(const s of stars){let x=((s.x-visualScroll()*s.depth)%W+W)%W;ctx.fillStyle=s.r>1.5?'#8ca8c6':'#435f7e';ctx.fillRect(x,s.y,s.r+launchBackdropSpeed*.018*s.depth,s.r)}}
// Keep simulation coordinates consistent across both routes. Mirror the battle
// layer and convert horizontal input once. UI and hit tests keep their own axes.
function kaiLeft(){return stageNumber===8&&stageEight?.kaiActive;}
function inputX(x){return kaiLeft()?-x:x;}
function render(){syncBattleDialogue();updateCoverButton();if(stageNumber===9&&stageNine.farewellActive){stageNine.drawFarewell();return;}if(stageNumber===8&&stageEight?.sceneActive){stageEight.drawScene();return;}if(groundBossIntro?.active){groundBossIntro.draw();return;}ctx.save();ctx.fillStyle='#030914';ctx.fillRect(0,0,W,H);if(!launch&&shake>0&&!(stageNumber===7&&stageSeven.locked)&&(state==='playing'||state==='victory'))ctx.translate(rand(-shake,shake),rand(-shake,shake));if(stageNumber===5){const vibration=stageFive.entryMotion();ctx.translate(vibration.x,vibration.y);}if(stageNumber<3)drawBattlefield();if(!groundStage&&stageNumber!==9&&stageNumber!==10){const neb=ctx.createRadialGradient(920,220,10,920,220,600);neb.addColorStop(0,'#172e453f');neb.addColorStop(1,'#02081000');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);drawSpaceStars();}
 if(stageNumber===3){drawLunaTwo();stageThree.drawBackdrop();}if(stageNumber===4)stageFour.drawBackdrop();if(stageNumber===5)stageFive.drawBackdrop();if(stageNumber===6)stageSix.drawBackdrop();if(stageNumber===7)stageSeven.drawBackdrop();const mirror=kaiLeft();if(mirror){ctx.save();ctx.translate(W,0);ctx.scale(-1,1);}if(stageNumber===8)stageEight.drawBackdrop();if(stageNumber===10)stageTen.drawBackdrop();if(stageNumber===9){ctx.save();ctx.translate(0,stageNine.camera);stageNine.drawBackdrop();}if(launch){drawLaunch();drawLaunchTitle();ctx.restore();return}if(stageNumber!==4&&terrainActive()){drawTerrain(true);drawTerrain(false)}
 drawColonyBreach();ctx.save();if(stageNumber===10&&stageTen.locked)ctx.globalAlpha=0;if(stageNumber===8)ctx.globalAlpha*=stageEight.endingPickupAlpha;if(stageNumber===9)ctx.globalAlpha*=stageNine.itemAlpha;for(const c of capsules){ctx.save();ctx.translate(c.x,c.y);if(mirror)ctx.scale(-1,1);ctx.rotate(Math.sin(c.age*5)*.15);ctx.shadowColor='#ffa536';ctx.shadowBlur=15;ctx.fillStyle='#ffb54b';ctx.fillRect(-12,-9,24,18);ctx.shadowBlur=0;ctx.fillStyle='#773950';ctx.font='bold 12px monospace';ctx.fillText('P',-4,4);ctx.restore()}ctx.restore();
 for(const e of enemies){if(stageNumber===10&&stageTen.drawEnemy(e))continue;if(stageNumber===9&&stageNine.drawEnemy(e))continue;if(stageNumber===8&&stageEight.drawEnemy(e))continue;if(stageNumber===7&&stageSeven.drawEnemy(e))continue;if(stageNumber===6&&stageSix.drawEnemy(e))continue;if(stageNumber===5&&stageFive.drawEnemy(e))continue;if(stageNumber===4&&stageFour.drawEnemy(e))continue;if(stageNumber===3&&stageThree.drawEnemy(e))continue;if(e.type==='zaku'){const suit=e.geneRetreat?'zakuBack':e.bossMode==='windup'?'zakuHawkReady':e.bossMode==='slash'?'zakuHawkSlash':e.missileFlash>0?'zakuMissile':e.hawk?(e.hawkMode==='dash'?'zakuHawkSlash':'zakuHawkReady'):e.shielding?'zakuShield':e.retreat>0?'zakuBack':'zaku';ctx.save();if(e.pursuit){ctx.translate(e.x*2,0);ctx.scale(-1,1);}sprite(suit,e.x,e.y,e.size*images.zaku.sh/images.zaku.sw*images[suit].sw/images[suit].sh);ctx.restore();if(e.bossMode==='windup'){ctx.strokeStyle='#ffc76d';ctx.lineWidth=2;ctx.setLineDash([7,9]);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.slashTarget.x,e.slashTarget.y);ctx.stroke();ctx.setLineDash([]);}if(e.hawk&&e.hawkMode==='windup'){ctx.strokeStyle='#ffc76d';ctx.lineWidth=2;ctx.setLineDash([6,10]);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.hawkTarget.x,e.hawkTarget.y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#ffda79';ctx.font='bold 24px sans-serif';ctx.fillText('!',e.x-5,e.y-55);}if(e.ambush&&e.age<1.6){ctx.fillStyle='#ffdb6b';ctx.font='bold 22px monospace';ctx.fillText('!',e.x-6,e.y-42);}if(e.red||e.chief){ctx.strokeStyle=e.chief?'#fff0a0':'#ffac65';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,36,0,Math.PI*2);ctx.stroke()}}else drawTurret(e);}
 if(stageNumber===9)stageNine.drawDialogue();if(stageNumber===3)stageThree.drawDebris();ctx.save();if(stageNumber===10&&stageTen.locked)ctx.globalAlpha=0;if(stageNumber===8)ctx.globalAlpha*=stageEight.endingPickupAlpha;if(stageNumber===9)ctx.globalAlpha*=stageNine.itemAlpha;drawMaterials(mirror);ctx.restore();drawCustomWeapons();drawGroundMission();drawChar();drawBoss();drawGuards();for(const s of shots){
 if(s.kind==='bazooka'){drawMissileProjectile(s,true);continue;}
 ctx.fillStyle=s.kind==='cannon'?'#ffbd73':s.kind==='laser'?'#7ff7ff':'#a0ffa5';
 ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=10;
 if(s.muzzleLife&&s.life>s.muzzleLife-.08){
   const blend=1-(s.muzzleLife-s.life)/.08;
   ctx.fillRect(s.x+s.muzzleDX*blend-s.w/2,s.y+s.muzzleDY*blend-s.h/2,s.w,s.h);
  }else if(s.coreFlight||s.aimedBeam){ctx.save();ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(s.vy,s.vx));ctx.fillRect(-s.w/2,-s.h/2,s.w,s.h);ctx.restore();}else ctx.fillRect(s.x-s.w/2,s.y-s.h/2,s.w,s.h);ctx.shadowBlur=0;
 }
 for(const b of bullets){if(b.type==='guardGrenade'){stageFour.drawGuardGrenade(b);continue;}if(b.type==='legMissile'||b.gattleHoming||b.stage6Missile||b.stage6Straight||b.stage7Missile){drawMissileProjectile(b);continue;}ctx.fillStyle=b.stage6Bullet?'#ff5446':b.truckShot?'#ff826e':b.type==='rock'?'#7896ac':b.type==='laser'?'#ff5d8f':'#ffb193';if(b.type==='laser'){if(b.charBeam){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle);ctx.shadowColor='#ff416f';ctx.shadowBlur=10;ctx.fillRect(-b.w/2,-b.h/2,b.w,b.h);ctx.fillStyle='#ffe0eb';ctx.fillRect(-b.w/2,-1.5,b.w,3);ctx.restore();continue;}ctx.shadowColor='#ff416f';ctx.shadowBlur=12;ctx.fillRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h);ctx.shadowBlur=0;ctx.fillStyle='#ffe0eb';ctx.fillRect(b.x-b.w/2,b.y-3,b.w,6);}else if(b.type==='rock'){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(time*3+b.r);ctx.beginPath();ctx.moveTo(-b.r,-b.r*.5);ctx.lineTo(b.r*.4,-b.r);ctx.lineTo(b.r,b.r*.3);ctx.lineTo(-b.r*.2,b.r);ctx.closePath();ctx.fill();ctx.strokeStyle='#c0d0db';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#ffb57b';ctx.fillRect(-2,-2,4,3);ctx.restore()}else{ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();if(b.stage6Bullet){ctx.strokeStyle='#67122a';ctx.lineWidth=1.5;ctx.stroke();}ctx.fillStyle='#ffe6b0';ctx.fillRect(b.x-2,b.y-2,4,4)}}
 if(player&&player.dying===0&&lives>0&&!(stageNumber===10&&stageTen.hidden)&&!(stageNumber===3&&stageThree.playerEvacuating())){if(!(stageNumber===4&&stageFour.humanActive)&&!(stageNumber===7&&stageSeven.locked))drawAfterimages();if(!(stageNumber===5&&stageFive.playerHidden)&&!(stageNumber===6&&stageSix.inFinale)&&!(stageNumber===7&&stageSeven.locked))drawOptions();const suit=playerCombatSuit();const alpha=player.inv>0&&Math.floor(player.inv*12)%2===0?.35:1;const humanDraw=stageNumber===10?stageTen.drawPlayer(alpha):stageNumber===9?stageNine.drawPlayer(alpha):stageNumber===8?stageEight.drawPlayer(alpha):stageNumber===7?stageSeven.drawPlayer(alpha):stageNumber===6?stageSix.drawPlayer(alpha):stageNumber===5?stageFive.drawPlayer(alpha):stageNumber===4&&stageFour.drawPlayer?.(alpha);if(!humanDraw&&player.melee&&!groundStage&&!player.melee.javelin){const im=images[suit].im,scale=65*images.zaku.sh/images.zaku.sw/430;ctx.save();ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(im,player.x-770*scale,player.y-560*scale,im.width*scale,im.height*scale);ctx.restore();}else if(!humanDraw)sprite(suit,player.x,player.y,65*images.zaku.sh/images.zaku.sw*images[suit].sw/images[suit].sh,alpha);if(player.shield>0&&!(stageNumber===10&&stageTen.locked)&&!(stageNumber===9&&stageNine.locked)&&!(stageNumber===7&&stageSeven.locked)){ctx.strokeStyle='#86edff88';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(player.x+13,player.y,46,48,0,0,Math.PI*2);ctx.stroke()}if($('training').checked){ctx.fillStyle='#85e7ba';ctx.font='12px monospace';ctx.save();if(mirror){ctx.translate(W,0);ctx.scale(-1,1);}ctx.fillText('INVINCIBLE TEST',20,stageNumber===9?30-stageNine.camera:30);ctx.restore()}}else if(ready&&!player){sprite('gundamUnarmed',230,340,150*images.zaku.sh/images.zaku.sw*images.gundamUnarmed.sw/images.gundamUnarmed.sh);sprite('zaku',970,340,150)}
 for(const ring of blastRings){ctx.save();ctx.globalAlpha=ring.life/.4;ctx.fillStyle='#ff9c3333';ctx.strokeStyle='#ffe1a0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(ring.x,ring.y,ring.r*(1-ring.life/.4),0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}drawWrecks();drawExplosionSprites();for(const p of particles){ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.r,p.r)}ctx.globalAlpha=1;if(state==='playing'&&time<4&&stageNumber!==4&&stageNumber!==8&&stageNumber!==9&&stageNumber!==10){ctx.fillStyle='#e1f3ff';ctx.font='18px monospace';ctx.textAlign='center';ctx.fillText(stageNumber===7?'第7話 コア・ファイター脱出せよ':stageNumber===6?'第6話 ガルマ出撃す':stageNumber===5?'第5話 大気圏突入':stageNumber===4?'第4話 ルナツー脱出作戦':stageNumber===3?'第3話 敵の補給艦を叩け！':groundStage?'第1話 ガンダム大地に立つ!!':'STAGE 02  —  COLONY FRONT',W/2,100);ctx.textAlign='left'}if(mirror)ctx.restore();if(stageNumber===10)stageTen.drawOverlay();if(stageNumber===8)stageEight.drawOverlay();if(stageNumber===9){stageNine.drawArtillery();ctx.restore();stageNine.drawOverlay();}if(stageNumber===7)stageSeven.drawOverlay();if(stageNumber===5)stageFive.drawOverlay();if(stageNumber===6){stageSix.drawSupport();stageSix.drawOverlay();}if(stageNumber===4)stageFour.drawOverlay?.();if(stageNumber===3)stageThree.drawFade();ctx.restore();}
function phoneLandscape(){return !!window.matchMedia?.('(orientation: landscape) and (max-width: 900px), (orientation: landscape) and (any-pointer: coarse)').matches;}function enterFullscreen(){const frame=document.querySelector(phoneLandscape()?'main':'.game-frame');try{frame.requestFullscreen?.()?.catch(()=>{})}catch{}}
function playTitleSelection(){return new Promise(resolve=>{const media=sfxPool.titleStart?.[0];if(!media||muted){resolve();return;}let finished=false;const finish=()=>{if(finished)return;finished=true;clearTimeout(timer);media.removeEventListener('ended',finish);media.removeEventListener('error',finish);media.pause();resolve();};const timer=setTimeout(finish,12000);media.addEventListener('ended',finish,{once:true});media.addEventListener('error',finish,{once:true});media.volume=.9;rewindMedia(media);try{startSoundMedia(media)?.catch(finish);}catch{finish();}});}
let developerFocusUntil=0;
function startDeveloperTest(config){if(invite||!ready)return;developerFocusUntil=Date.now()+750;developerConfig=window.DeveloperTools.normalize(config,custom.defs);custom=window.createCustomization(window.DeveloperTools.storage(developerConfig),{vulcanMix:developerConfig.levels.vulcanMix});workshopUI=window.createWorkshopUI({custom});best=0;reset();hud();}
const developerMenu=invite?null:window.createDeveloperMenu?.({defs:custom.defs,canStart:()=>ready,onStart:startDeveloperTest,onOpen:()=>{if(['playing','victory','clear'].includes(state))pause();keys.clear();releaseTouch();},onExit:()=>window.location.assign(window.location.pathname)});
const gameTitle=window.createGameTitleMenu?.({onContinue:continueRun,onStart:async()=>{
 if(invite){
  if(!invite.canStart)return;
  unlockSfx();
  const [allowed]=await Promise.all([invite.start(),playTitleSelection()]);
  if(!allowed||!invite.active)return;
 }else await playTitleSelection();
 if(document.hidden){await new Promise(resolve=>{const resume=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',resume);resolve();}};document.addEventListener('visibilitychange',resume);});}if(state==='title'&&stageNumber===1&&!developerConfig&&!luna2Test&&!customizationTest)beginIntermission(true);else startAction();},onFullscreen:()=>{if(document.fullscreenElement)document.exitFullscreen?.();else enterFullscreen();},onTraining:value=>{$('training').checked=value;},training:$('training').checked,onDeveloper:code=>developerMenu?.unlock(code)||false});
// Save one connected graph: bullets, hit sets and formations share references with the live enemies.
const saveButton=$('save-game'),saveDialog=$('save-dialog');
let savedSlots={},savePause=null,writingSave=false,pausedVoice=null;
function stageSession(){return [null,null,null,stageThree,stageFour,stageFive,stageSix,stageSeven,stageEight,stageNine,stageTen][stageNumber]}
function soundPosition(m){return Number.isFinite(m?.currentTime)?m.currentTime:0}
function captureRunAudio(){
 const voice=Object.keys(sfxPool).find(name=>{
  const m=sfxPool[name][0];
  return m&&m===requestedVoiceMedia&&(!m.paused||voicePending?.media===m||voiceRemaining>0)&&!m.ended;
 });
 const tracks={};
 for(const [name,pool] of Object.entries(sfxPool)){
  const m=pool[0];
  if(m&&(name===voice||scriptedVoiceDurations[name]||name.endsWith('Voice')||name.startsWith('stage6Battle'))){
   const at=soundPosition(m);
   if(at||name===voice||!m.paused)tracks[name]={at,playing:!m.paused&&!m.ended};
  }
 }
 return {voice,tracks,main:soundPosition(bgm),sortie:stage9SortieActive?soundPosition(stage9SortieMusic):null,sortieLoop:stage9SortieActive,sortieDone:stage9SortieActive&&(stage9SortieDone||stage9SortieMusic.ended),char:soundPosition(stage3CharMusic),air:soundPosition(stage7AirMusic),ending:soundPosition(stage8EndingMusic),stage8EndingMusicActive,
  resultBgmActive,stage3CharMusicActive,stage7AirMusicActive,magellanBgmGain,seDuck,
  resultTrack:resultBgmTracks.findIndex(t=>bgm.src.endsWith(t)),pendingTrack:resultBgmTracks.indexOf(pendingResultTrack)};
}
function resumeRunAudio(s){
 ({resultBgmActive,stage3CharMusicActive,stage7AirMusicActive,magellanBgmGain,seDuck}=s);stage8EndingMusicActive=!!s.stage8EndingMusicActive;
 stage9SortieActive=stageNumber===9&&stageNine.sortie&&!!stage9SortieMusic&&!resultBgmActive&&Number.isFinite(s.sortie);
 stage9SortieDone=stage9SortieActive&&!!s.sortieDone;
 pendingResultTrack=resultBgmTracks[s.pendingTrack]||null;
 const source=resultBgmTracks[s.resultTrack]||(stageNumber===1||stageNumber===6||stageNumber===8||stageNumber===9||stageNumber===10?stageBgm.ground:stageBgm.space);
 if(!bgm.src.endsWith(source))bgm.src=source;
 const seek=(m,at)=>{if(m)try{m.currentTime=at;}catch{}};
 if(stage9SortieActive){
  // v470/471 saved time on the untrimmed recording. Match the same musical position.
  const at=s.sortieLoop?s.sortie:Math.max(0,s.sortie-1.07036);
  seek(stage9SortieMusic,at);
 }
 seek(bgm,s.main);seek(stage3CharMusic,s.char);seek(stage7AirMusic,s.air);seek(stage8EndingMusic,stageNumber===8&&stageEight.endingMusicRebased?stageEight.endingMusicOffset:(s.ending||0));
 unlockSfx();bgmBlocked=false;
 for(const [name,clip] of Object.entries(s.tracks)){
  const m=sfxPool[name]?.[0];if(!m)continue;
  seek(m,clip.at);
  if(clip.playing&&!s.voice&&!muted)startSoundMedia(m)?.catch(()=>{});
 }
 if(s.voice&&!muted)requestCharVoice(s.voice,true);
 updateBgm(0);
}
function captureRun(){
 return {format:1,savedAt:Date.now(),stageNumber,time,scroll,score,lives,selection,player,boss,shots,enemies,bullets,capsules,
  particles,history,wave,turret,eruption,fireClock,missileClock,shake,materials,materialLabels,materialSoundAt,materialCombo,
  hammerAngle,gmSlashClocks,gmSlashes,enemyFanSequence,optionClocks,explosionSprites,blastRings,wrecks,afterimages,trailClock,
  launch,launchBackdropOffset,launchBackdropSpeed,charZaku,charAppeared,charTrail,groundMission,colonyBreach,developerConfig,
  training:$('training').checked,custom:custom.saveState(),session:stageSession()?.saveState(),
  intro:stageNumber===1?groundBossIntro?.saveState():null,audio:savePause.audio};
}
function restoreRun(s){
 stopAllAudio(false);resetSoundPlayback();releaseTouch();keys.clear();
 groundBossIntro?.reset();stageThree?.reset();stageFive?.reset();stageSix?.reset();stageSeven?.reset();stageEight?.reset();stageNine?.reset();stageTen.reset();
 ({stageNumber,time,scroll,score,lives,selection,player,boss,shots,enemies,bullets,capsules,
  particles,history,wave,turret,eruption,fireClock,missileClock,shake,materials,materialLabels,materialSoundAt,materialCombo,
  hammerAngle,gmSlashClocks,gmSlashes,enemyFanSequence,optionClocks,explosionSprites,blastRings,wrecks,afterimages,trailClock,
  launch,launchBackdropOffset,launchBackdropSpeed,charZaku,charAppeared,charTrail,groundMission,colonyBreach,developerConfig}=s);
 groundStage=stageNumber===1?groundDefinition:null;
 images.battlefield=groundStage?images.groundBattlefield:images.spaceBattlefield;
 if(developerConfig){
  custom=window.createCustomization(window.DeveloperTools.storage(developerConfig));
  best=0;
 }else custom=window.createCustomization(gameStorage);
 custom.loadState(s.custom,{restorePermanent:!!developerConfig});
 workshopUI=window.createWorkshopUI({custom});
 developerMenu?.restore?.(developerConfig);
 $('training').checked=s.training;
 if(stageNumber===4){
  luna2Layout=window.restoreStageFourLayout(s.session);
  stageFour=createStageFourSession(luna2Layout);
 }else{
  luna2Layout=null;stageFour=createStageFourSession(null);
 }
 // v459 used the 21-second family clip a second time during the return.
 const scene=stageNumber===8?s.session?.story:null;
 if(scene?.stage==='reconReturn'&&scene.turnRadio&&!scene.turnRadio.key){
  const key='stage8ReconReturn';
  const at=clamp((scene.turnRadio.talk??scene.age??0)/scriptedVoiceDurations.stage8Family,0,1)*scriptedVoiceDurations[key];
  scene.age=at;scene.turnRadio={key,talk:at,cue:{},voiceStarted:true};
  delete s.audio.tracks.stage8Family;
  s.audio.tracks[key]={at,playing:true};s.audio.voice=key;
 }
 stageSession()?.loadState(s.session);
 state='playing';pausedFrom='playing';clearMaterialReward=0;victoryAge=victoryBlast=0;
 $('overlay').style.display='none';$('custom-panel').style.display='none';
 if(s.intro)groundBossIntro?.loadState(s.intro,render);
 updateCombatStrength();hud();render();resumeRunAudio(s.audio);
 if(document.hidden)backgroundPause();
}
function syncSaveButton(){
 stageTen.syncControls?.();
 if(!saveButton)return;
 const visible=state==='playing'&&!audioMixTest.active&&!luna2Test&&!customizationTest&&!developerMenu?.visible;
 if(saveButton.hidden===visible)saveButton.hidden=!visible;
}
function saveClock(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')}
function askSave(){
 if(!ready||state!=='playing'||savePause||document.hidden||developerMenu?.visible)return;
 savePause={audio:captureRunAudio()};
 state='saving';keys.clear();releaseTouch();stopAllAudio(false);syncSaveButton();
 const slot=developerConfig?'test':'game',previous=savedSlots[slot];
 $('save-episode').textContent=(developerConfig?'TEST  ':'')+'第'+stageNumber+'話';
 $('save-stats').innerHTML='<span>TIME '+saveClock(time)+'</span><span>HP '+Math.ceil(player.hp)+'</span><span>SCORE '+String(score).padStart(6,'0')+'</span>';
 $('save-note').textContent=(previous?'第'+previous.stageNumber+'話（'+saveClock(previous.time)+'）のデータを上書きします。\n':'')+
  (developerConfig?'テスト用に保存してタイトルに戻ります。':'このブラウザに保存してタイトルに戻ります。');
 saveDialog.hidden=false;
 $('save-cancel').focus({preventScroll:true});
}
function cancelSave(){
 if(!savePause||writingSave||document.hidden)return;
 const sound=savePause.audio;
 savePause=null;saveDialog.hidden=true;state='playing';syncSaveButton();resumeRunAudio(sound);
}
function returnToTitle(message){
 stopAllAudio(false);clearEpisodeAudio();releaseTouch();keys.clear();
 developerMenu?.restore?.(null);developerConfig=null;
 custom=window.createCustomization(gameStorage);workshopUI=window.createWorkshopUI({custom});
 $('training').checked=false;
 try{best=Number(gameStorage.getItem('volcanic-best'))||0}catch{}
 stageNumber=1;groundStage=groundDefinition;images.battlefield=images.groundBattlefield;
 state='title';syncSaveButton();$('overlay').style.display='none';
 gameTitle.setSaves(savedSlots);gameTitle.show(best,message);
}
async function writeRun(){
 if(!savePause||writingSave||document.hidden||intermissionActive||episodePreview)return;
 const ok=$('save-ok'),cancel=$('save-cancel');
 ok.disabled=cancel.disabled=writingSave=true;
 $('save-note').textContent='セーブ中…';
 let clip;
 try{
  const record=captureRun();
  if(invite?.once)record.saveKey=invite.nonce();
  const writing=window.RunStore.write(record);
  // Start video in the OK tap while it still has user activation on mobile.
  // Keep the confirmation on top until IndexedDB has committed the record.
  clip=new Promise(done=>playEyecatch(done,'タイトルへ'));
  await writing;
  if(invite&&!await invite.save(record.saveKey))return;
 }catch(error){
  stopIntermission();state='saving';
  console.warn('Save failed',error);
  $('save-note').textContent='保存できませんでした。空き容量やブラウザの保存設定をご確認ください。キャンセルで戦闘に戻れます。';
  return;
 }finally{ok.disabled=cancel.disabled=writingSave=false;}
 // Keep only display data here. A new run can mutate arrays from the previous game.
 savedSlots[developerConfig?'test':'game']={time,stageNumber,developerConfig};
 savePause=null;saveDialog.hidden=true;
 developerMenu?.restore?.(null);
 await clip;
 returnToTitle('セーブしました。CONTINUE で再開できます。');
}
function continueRun(slot){
 if(invite&&(slot!=='game'||!invite.canContinue))return;
 if(!ready||state!=='title'||!savedSlots[slot]||intermissionActive||document.hidden)return;
 if(invite)unlockSfx();
 gameTitle.hide();
 const loading=window.RunStore.read().catch(()=>null);
 playEyecatch(async()=>{
  state='loading-save';
  const slots=await loading;
  if(state!=='loading-save')return;
  try{
   if(!slots?.[slot])throw Error('Saved run unavailable');
   if(invite&&(!await invite.resume(slots[slot].saveKey)||!invite.active))return;
   restoreRun(slots[slot]);syncSaveButton();
  }
  catch(error){console.error('Continue failed',error);returnToTitle('セーブを読み込めませんでした。');}
 });
}
if(window.RunStore&&gameTitle){
 window.bindMenuTap(saveButton,askSave);
 window.bindMenuTap($('save-ok'),writeRun);
 window.bindMenuTap($('save-cancel'),cancelSave);
 window.RunStore.read().then(records=>{
  savedSlots={...records,...savedSlots};gameTitle.setSaves(savedSlots);
 }).catch(error=>console.warn('No saved game available',error));
}
function startAction(){if(!ready){if(assetLoadError){window.location.reload();return;}$('loading').textContent=assetProgress;return;}try{action();}catch(err){console.error('Launch failed:',err);$('overlay').style.display='flex';$('loading').textContent='出撃エラー：'+err.name+' / '+err.message;}}
function action(){
 if(invite?.blocked)return;
 if(ready&&state==='title'&&stageTenTest&&stageNumber===10&&stageTen.testPreview&&!document.hidden){
  beginIntermission(false,stageTen.testPreview);return;
 }
 if(invite?.once&&(state==='gameover'||state==='complete')){invite.logout();return;}
 if(!ready||state==='loading-save'||savePause||document.hidden||intermissionActive||episodePreview)return;if(state==='customizing')return;if(state==='clear'||state==='paused'&&pausedFrom==='clear'){openCustomMenu();return;}if(state==='paused'){state=pausedFrom;bgmBlocked=false;unlockSfx();if(pausedVoice&&!muted)requestCharVoice(pausedVoice,true);pausedVoice=null;updateBgm();if(state==='clear')overlay('MISSION COMPLETE',(stageNumber===4?'ルナツー脱出成功！  SCORE ':stageNumber===3?'補給艦・旧ザク撃破！  SCORE ':'ムサイ撃破！  SCORE ')+String(score).padStart(6,'0')+'  /  BEST '+String(best).padStart(6,'0'),'もう一度出撃');else $('overlay').style.display='none'}else if(state!=='playing')reset();}
function pause(){if(['playing','victory','clear'].includes(state)){pausedFrom=state;pausedVoice=state==='playing'?captureRunAudio().voice:null;state='paused';stopAllAudio();keys.clear();releaseTouch();overlay('一時停止','再開ボタンで戦闘を再開します。','戦闘を再開')}else if(state==='paused')action();}
if(invite)window.addEventListener('invite-block',()=>{
 if(intermissionActive)intermissionActive.pause();
 else if(episodePreview)episodePreview.pause();
 else backgroundPause();
});
window.addEventListener('keydown',e=>{if(savePause){if(e.code==='Escape'){e.preventDefault();cancelSave();}return;}if(episodePreview||intermissionActive||state==='loading-save')return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(stageNumber===9&&state==='playing'&&stageNine.farewellActive&&['Space','Enter','KeyB','KeyZ'].includes(e.code)){stageNine.salute();return;}if(e.code==='Space'||e.code==='KeyZ')fireVolley();if(e.code==='Enter')action();if(e.code==='KeyX'){if(kaiManual())fireVolley();else upgrade();}if(e.code==='KeyC')togglePlayerCover();if(e.code==='KeyB'&&state==='playing'&&stageNumber===4)stageFour.activateBurner?.();if(e.code==='KeyB'&&state==='playing'&&stageNumber===6&&gundamFlightUnlocked())stageSix.activateBurner();if(e.code==='KeyB'&&state==='playing'&&stageNumber===8)stageEight.activateB();if(e.code==='KeyB'&&state==='playing'&&stageNumber===9)stageNine.flight();if(e.code==='KeyP'||e.code==='Escape')pause();if(!invite?.once&&e.code==='KeyR'&&ready&&state!=='customizing')reset()});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',backgroundPause);document.addEventListener('visibilitychange',()=>{if(document.hidden)backgroundPause();else if(resultBgmActive&&(state==='customizing'||$('arcade-results').style.display==='block')){if(state==='paused'&&pausedFrom==='clear')state='clear';bgmBlocked=false;updateBgm(0);}});$('start').onclick=startAction;$('start').addEventListener('touchend',e=>{e.preventDefault();startAction();},{passive:false});$('boss-test').onclick=()=>{if(!invite&&ready)reset(true)};
if(luna2Test){
 const reroll=$('luna2-reroll');
 reroll.onclick=()=>{if(ready)reset();};
 reroll.addEventListener('touchend',event=>{event.preventDefault();if(ready)reset();},{passive:false});
 const extract=$('luna2-extract');
 const finish=()=>{if(state==='playing'&&!extract.hidden){state='clear';extract.hidden=true;openCustomMenu();}};
 extract.onclick=finish;
 extract.addEventListener('touchend',event=>{event.preventDefault();finish();},{passive:false});
}$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else enterFullscreen()};
 for(const b of document.querySelectorAll('[data-key]')){b.addEventListener('pointerdown',e=>{e.preventDefault();touchKeys.set(e.pointerId,b.dataset.key);try{b.setPointerCapture(e.pointerId)}catch{}if(b.dataset.key==='KeyX'){if(kaiManual()||stageNumber===9&&stageNine.defense)fireVolley();else upgrade();}if(b.dataset.key==='KeyB'&&state==='playing'&&stageNumber===4)stageFour.activateBurner?.();if(b.dataset.key==='KeyB'&&state==='playing'&&stageNumber===6&&gundamFlightUnlocked())stageSix.activateBurner();if(b.dataset.key==='KeyB'&&state==='playing'&&stageNumber===8)stageEight.activateB();if(b.dataset.key==='KeyB'&&state==='playing'&&stageNumber===9)stageNine.flight();if(b.dataset.key==='KeyB'&&state==='playing'&&stageNumber===10&&stageTen.piloting)stageTen.jump();if(b.dataset.key==='KeyZ')fireVolley()});const up=e=>touchKeys.delete(e.pointerId);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);b.addEventListener('contextmenu',e=>e.preventDefault())}
 const surface=document.querySelector('.screen');
 function handleFarewell(e,touch){
  if(state!=='playing'||stageNumber!==9||!stageNine.farewellActive)return false;
  if(e.target?.closest?.('button,a'))return false;
  e.preventDefault();stageNine.salute(touch);return true;
 }
 const coverControl=$('cover-control'),coverButton=$('cover-button');
 function togglePlayerCover(){
  if(state==='playing'&&stageNumber===4&&stageFour.toggleCover?.()){
   moveTarget=null;
   updateCoverButton();
  }
 }
 function updateCoverButton(){
  if(!coverControl||!coverButton)return;
  const visible=state==='playing'&&stageNumber===4&&stageFour.humanActive&&!stageFour.inBoarding;
  coverControl.hidden=!visible;
  if(!visible)return;
  const label=stageFour.playerHidden?'出る':'隠れる';
  if(coverButton.textContent!==label)coverButton.textContent=label;
  coverButton.disabled=!stageFour.canToggleCover();
 }
 if(coverButton){
  coverButton.onclick=togglePlayerCover;
  coverButton.addEventListener('touchend',e=>{
   e.preventDefault();
   togglePlayerCover();
  },{passive:false});
 }
 window.installGameTouchScrollGuard?.({document,isActive:()=>state==='playing'||state==='victory'});
 function beginDrag(id,x,y){if(state!=='playing')return;drag={id,x,y};}
 function moveDrag(id,x,y){if(!drag||drag.id!==id||state!=='playing'||player.dying>0)return;const rect=canvas.getBoundingClientRect(),scale=Math.min(rect.width/W,rect.height/H),stretch=window.getComputedStyle?.(canvas).objectFit==='fill',scaleX=stretch?rect.width/W:scale,scaleY=stretch?rect.height/H:scale;if(scaleX<=0||scaleY<=0)return;const target=moveTarget||player;moveTarget={x:clamp(target.x+(x-drag.x)/scaleX,40,W-45),y:clamp(target.y+(y-drag.y)/scaleY,playerCeiling(),H-35)};drag.x=x;drag.y=y;}
 function finishDrag(id){if(drag?.id===id){drag=null;if(id!=='mouse')moveTarget=null;}}
 // Use native touch events on phones; keep pointer events for mouse/pen only.
 surface.addEventListener('touchstart',e=>{if(handleFarewell(e,e.changedTouches[0]))return;if(e.target?.closest?.('#cover-control')||e.target?.closest?.('#luna2-reroll, #luna2-extract')||state!=='playing'||player.dying>0||drag||e.touches?.length>1)return;e.preventDefault();const t=e.changedTouches[0],rect=surface.getBoundingClientRect();if(t.clientX>=(rect.left||0)+rect.width/2)return;moveTarget=null;beginDrag('touch:'+t.identifier,inputX(t.clientX),t.clientY);},{passive:false});
 surface.addEventListener('touchmove',e=>{if(e.target?.closest?.('#cover-control')||e.target?.closest?.('#luna2-reroll, #luna2-extract')||!drag||state!=='playing')return;e.preventDefault();for(const t of Array.from(e.changedTouches))moveDrag('touch:'+t.identifier,inputX(t.clientX),t.clientY);},{passive:false});
 const endTouch=e=>{for(const t of Array.from(e.changedTouches))finishDrag('touch:'+t.identifier)};surface.addEventListener('touchend',endTouch,{passive:false});surface.addEventListener('touchcancel',endTouch,{passive:false});
 surface.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')mouseAnchor={x:e.clientX,y:e.clientY}});
 surface.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'&&e.button===0&&handleFarewell(e,e))return;if(e.target?.closest?.('.mobile-actions')||e.target?.closest?.('#cover-control')||e.target?.closest?.('#luna2-reroll, #luna2-extract')||e.pointerType==='touch'||state!=='playing')return;e.preventDefault();if(e.pointerType==='mouse'){if(e.button===2){upgrade();return}if(e.button!==0)return;mouseHeld=true;mouseAnchor={x:e.clientX,y:e.clientY};fireVolley();try{surface.setPointerCapture(e.pointerId)}catch{}return}beginDrag(e.pointerId,inputX(e.clientX),e.clientY);try{surface.setPointerCapture(e.pointerId)}catch{}});
 surface.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(e.pointerType==='mouse'){if(state!=='playing'||player.dying>0){mouseAnchor=null;return}if(mouseAnchor){beginDrag('mouse',inputX(mouseAnchor.x),mouseAnchor.y);moveDrag('mouse',inputX(e.clientX),e.clientY);finishDrag('mouse')}mouseAnchor={x:e.clientX,y:e.clientY};return}if(drag)e.preventDefault();moveDrag(e.pointerId,inputX(e.clientX),e.clientY)});
 const endDrag=e=>{if(e.pointerType==='mouse'){if(e.button!==2)mouseHeld=false}else if(e.pointerType!=='touch')finishDrag(e.pointerId)};surface.addEventListener('pointerup',endDrag);surface.addEventListener('pointercancel',()=>{mouseHeld=false;mouseAnchor=null;drag=null;moveTarget=null});surface.addEventListener('lostpointercapture',endDrag);surface.addEventListener('pointerleave',()=>{mouseAnchor=null;mouseHeld=false;moveTarget=null});surface.addEventListener('contextmenu',e=>e.preventDefault());
 window.addEventListener('blur',releaseTouch);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseTouch()});
 $('spark-test').onclick=()=>{if(invite||!ready)return;if(state!=='playing')reset();destroySuit('gundam',430,H/2,undefined,2.4);destroySuit('zaku',770,H/2,undefined,2.4)};
 $('zaku-sound-test').onclick=()=>{if(invite)return;muted=false;zakuDestroySound()};
 let customizationTestOpened=false;
 let last=performance.now();function frame(now){
 if(invite?.blocked){last=now;requestAnimationFrame(frame);return;}
 if(customizationTest&&!customizationTestOpened&&ready){customizationTestOpened=true;reset(true);custom.collect(200);state='clear';openCustomMenu();customNotice='テスト用素材200pt：このモードの恒久改造と素材は保存されません。';renderCustomMenu();}const dt=Math.min(.04,(now-last)/1000);last=now;syncBattleDialogue();if(!episodePreview&&!savePause&&!intermissionActive&&state!=='title'&&state!=='loading-save'){update(dt);render();}syncSaveButton();requestAnimationFrame(frame)}requestAnimationFrame(frame);
 loadGameAssets([...Object.entries(window.StageTenArt).map(([name,path])=>()=>load('stage10_'+name,path)),...Object.entries(window.StageNineArt||{}).map(([name,path])=>()=>load('stage9_'+name,path)),...Object.entries(window.StageEightArt||{}).map(([name,path])=>()=>load('stage8_'+name,path)),...Object.entries(window.StageSevenSheets||{}).map(([name,[path,cols,rows]])=>()=>loadGroundSheet('stage7_'+name,path,cols,rows)),...Object.entries(window.StageSevenArt||{}).map(([name,path])=>()=>load('stage7_'+name,path)),...Object.entries(window.StageSixArt||{}).map(([name,path])=>()=>load('stage6_'+name,path)),...Object.entries(window.StageFiveArt||{}).map(([name,[path]])=>()=>name==='hotRocks'?loadGroundSheet('stage5_hotRocks',path,3,2):load('stage5_'+name,path)),...luna2ArtTasks(),...stageFourArtTasks(),()=>load('lunaTwo','assets/luna-two-pixel.png'),()=>load('coreFighter','assets/sd-core-fighter-right-v2.png'),()=>loadGroundSheet('charKick','assets/sd-char-zaku-tackle-kick-v2.png',2,1),()=>loadGroundSheet('charPunch','assets/sd-char-zaku-punches.png',2,1),()=>load('asteroidAtlas','assets/space-asteroids-six.png').then(()=>{const im=images.asteroidAtlas.im;[[40,180,330,285],[500,90,420,415],[970,30,540,500],[40,680,370,280],[460,630,430,345],[950,535,560,455]].forEach(([sx,sy,sw,sh],i)=>images['asteroidArt'+i]={im,sx,sy,sw,sh});}),()=>load('papua','assets/papua-supply-ship-left-v2.png'),()=>load('papuaParts','assets/papua-parts-damage.png'),()=>load('charMusaiBackground','assets/char-musai-background.png'),()=>loadGroundSheet('supplyCargo','assets/zeon-floating-supplies.png',3,2),()=>load('gattle','assets/sd-gattle-left-v2.png'),()=>load('oldZaku','assets/sd-zaku-i-left-v7.png'),()=>loadGroundSheet('javelinArt','assets/sd-gundam-beam-javelin-actions.png',2,2).then(()=>weaponArt.annotateBody('javelinArt',4)),()=>loadGroundSheet('rifleWalk','assets/sd-gundam-beam-rifle-walk.png',4,2).then(()=>weaponArt.annotateBody('rifleWalk',8)),()=>load('hammerArt0','assets/gundam-hammer-three-lengths.png').then(()=>weaponArt.annotateHammers()),()=>load('colonyBreach','game-assets/ground/colony-breach-v135.png'),()=>loadFederationCrew('game-assets/ground/federation-spacesuits-v135.png'),()=>loadGroundSheet('ruinedCover','game-assets/ground/ruined-buildings-atlas.png',5,2),()=>load('explosionAtlas','game-assets/universe-explosion.png'),()=>loadGroundSheet('truckRise','assets/sd-gundam-truck-rise-20frames.png',5,4),()=>load('transportTruck','assets/sd-gundam-transport-truck-v2.png'),()=>loadGroundSheet('groundGundamRun','assets/sd-gundam-ground-run.png',4,2),()=>loadGroundSheet('groundGundamAction','assets/sd-gundam-ground-actions.png',4,3),()=>loadGroundSheet('groundZakuRun','assets/sd-zaku-ground-run-v2.png',4,2),()=>loadGroundSheet('charZakuRun','assets/sd-char-zaku-ground-run-v481.png',4,2),()=>loadGroundSheet('groundZakuAction','assets/sd-zaku-ground-actions-v2.png',4,3),()=>load('whiteBase','assets/white-base-side-approved-v425.png'),()=>load('whiteBaseCatapult','assets/white-base-catapult-v2.png'),()=>load('whiteBaseTurn','assets/white-base-true-side-turn-8frames-v3.png'),()=>load('guncannon','game-assets/guncannon/idle.png'),()=>load('guntank','assets/sd-guntank-colors-v11.png'),()=>load('gundamUnarmed','game-assets/player-sd-gundam/unarmed-v62.png'),()=>loadBazooka(),()=>load('gundamDual','game-assets/player-sd-gundam/dual-bazooka.png'),()=>load('gundamVulcan','game-assets/player-sd-gundam/vulcan.png'),()=>load('gundamSaberReady','game-assets/player-sd-gundam/saber-ready.png'),()=>load('gundamSaberSlash','game-assets/player-sd-gundam/saber-slash.png'),()=>load('zakuShield','game-assets/enemy-zaku-ii/shoulder-shield.png'),()=>load('gm','assets/sd-gm-right.png'),()=>load('ball','assets/sd-ball-right-v2.png'),()=>load('turret','assets/zeon-twin-turret.png'),()=>load('turretRight','assets/zeon-twin-turret-right.png'),()=>loadChar(),()=>load('musai','assets/musai-pixel-side.png'),()=>load('gundam','game-assets/player-sd-gundam/idle.png'),()=>load('gundamBack','game-assets/player-sd-gundam/back-boost.png'),()=>load('zaku','game-assets/enemy-zaku-ii/idle-machinegun.png'),()=>load('zakuBack','game-assets/enemy-zaku-ii/back-boost.png'),()=>loadBattlefield()]).then(()=>{images.zakuHawkReady=images.zaku;images.zakuHawkSlash=images.zaku;images.zakuMissile=images.zaku;ready=true;state='title';prepareEyecatch();if(stageTenTest){
 const route=new URLSearchParams(location.search).get('route');
 startDeveloperTest({stage:10,stage10Start:route,...stageTen.testKit?.()});
 if(stageTen.briefing){trialCard();return;}
 state='title';render();
 overlay('第10話　ガルマ散る',route==='gaw'?'ガウを引きつけろ。赤い予告線を避け、黄色い枠を狙って誘導ゲージを満たせ。':route==='raid'?'ガウの爆撃をかわし、ザク隊を引きつけろ。':'ニューヤークの夜。ホワイトベースはドームに潜伏した。ガンダムで敵を引きつけ、ガウを味方の射線へ誘い込め。','テスト出撃');
}else if(stageNineTest){const route=new URLSearchParams(location.search).get('route'),part=['gaw','catapult','counter','garma','ending'].includes(route)?route:'defense';startDeveloperTest({stage:9,stage9Part:part});state='title';overlay('第9話 翔べ！ガンダム',part==='ending'?'エンディングから開始します。敬礼は画面をタップ、または B キーで。':part==='gaw'?'3秒後に右上のガウ艦内へ。会話終了後にガンダム出撃。':part==='defense'?'両艦の会話終了まで防衛。A・左クリックで二連砲、後半はBでジャンプ。':part==='catapult'?'セイラとアムロの会話後、カタパルトから降下。':(part==='garma'?'ガルマ専用ドップ戦。':'上空のドップ7機を撃墜。')+'Bでジャンプし、空中でA・左クリックを押すたびに射撃。','テスト出撃');}else if(stageEightTest){const route=new URLSearchParams(location.search).get('route');startDeveloperTest({stage:8,stage8Part:['success','failed','landing','ending','window','success-landing','forced-landing','family','sniper','cannon','handoff','gaw','approach'].includes(route)?route:'transport'});state='title';if(route==='success')overlay('第8話　素材回収ボーナス','ガンキャノンで素材を拾おう。Aを押すたびに二連砲を発射。','テスト出撃');else if(route==='family')overlay('第8話　親子の旅立ち','湖畔を離れる親子から、パイロットの脱出と偵察機の追跡へ。','テスト出撃');else if(route==='forced-landing')overlay('第8話　ガンペリー不時着','湖畔で民間人が降りる間、偵察機が上空で待機します。','テスト出撃');else if(route==='approach')overlay('第8話　湖畔への不時着','偵察機の群れが去り、最後の1機がガンペリーに接近する。','テスト出撃');else if(route==='gaw')overlay('第8話　ガンキャノン合流','ガンダムで最後の防衛線を突破。上空のガウが旋回し、撤退する。','テスト出撃');else if(route==='handoff')overlay('第8話　カイからアムロへ','会話のあいだはガンキャノンで戦闘。カメラが止まったらガンダムを操縦。','テスト出撃');else if(route==='cannon')overlay('第8話　ガンキャノン出撃','通信途絶報告のあと、カイのガンキャノンで地上戦へ。','テスト出撃');else overlay('第8話 民間人搬送作戦','60秒の搬送で奇襲の成否が変わる。B＝低速飛行。','テスト出撃');}else if(stageSevenTest){startDeveloperTest({stage:7});state='title';overlay('第7話 コア・ファイター脱出せよ','前半は上昇戦、後半は110秒の自由落下戦。','テスト出撃');}else if(stageSixTest){startDeveloperTest({stage:6});state='title';overlay('第6話 ガルマ出撃す','地上エリアは上下左右に移動。上空へはBバーニア。地上・上空の銃撃を突破。','テスト出撃');}else if(stageFiveTest){startDeveloperTest({stage:5,skipLaunch:true});state='title';overlay('第5話 大気圏突入',earthTest?'着艦直後から開始します。地球が画面下からせり上がります。':'カプセルを護衛し、シャア隊を突破して地球へ。','テスト出撃');}else if(luna2Test){
 gameTitle?.hide();
 $('eyebrow').textContent='第4話 / 地形探索テスト';
 overlay('ルナ2内部','素材を回収しながら最深部の動力室へ。B（PCはBキー）で上昇し、再出撃すると通路が変わります。','探索を開始');
}else gameTitle?.setReady(true,best);$('loading').textContent='画像読み込み完了 / READY';hud()}).catch(err=>{console.error(err);$('loading').textContent='画像の読み込みに失敗。ローカルサーバーから開いてください。'});
 // Read-only diagnostics for local QA.
 window.gameDiagnostics=()=>({stageNumber,stageTen:stageNumber===10?stageTen.snapshot():null,stageNine:stageNumber===9?stageNine.snapshot():null,stageEight:stageNumber===8?stageEight.snapshot():null,stageSeven:stageNumber===7?stageSeven.snapshot():null,stageSix:stageNumber===6?stageSix.snapshot():null,stageFive:stageNumber===5?stageFive.snapshot():null,stageFour:stageNumber===4?stageFour.snapshot():null,testMode:!!developerConfig,combatStrength:{...combatStrength},customization:custom.snapshot(),materialCount:materials.length,state,time,score,lives,ready,afterimageCount:afterimages.length,shotCount:shots.length,shotStates:shots.map(s=>({support:s.support,damage:s.damage,kind:s.kind})),optionPositions:player?Array.from({length:player.options},(_,i)=>optionPosition(i)):[],optionNames:player?Array.from({length:player.options},(_,i)=>optionName(i)):[],mouseHeld,wreckStates:wrecks.map(w=>({suit:w.suit,age:w.age,duration:w.duration,burst:w.burst})),charState:charZaku?{...charZaku}:null,charAppeared,bossHP:boss?.hp,scroll,victoryAge,bossState:boss?{x:boss.x,y:boss.y,age:boss.age,formation:boss.formation,charReinforced:boss.charReinforced,guards:(boss.guards||[]).map(g=>({...g})),zakuLaunches:boss.zakuLaunches,turrets:boss.turrets.map(t=>({...t}))}:null,enemyCount:enemies.length,bulletCount:bullets.length,selection,images:Object.keys(images),zakuStates:enemies.filter(e=>e.type==='zaku').map(e=>({x:e.x,y:e.y,base:e.base,age:e.age,phase:e.phase,independent:e.independent,retreat:e.retreat,canRetreat:e.canRetreat})),player:player?{...player}:null});

if(!invite&&new URLSearchParams(location.search).has('audio-test')){
 const level=media=>{const gain=media?._gain,c=window.GameSound?.context?.();if(!gain||!c?.createAnalyser)return {rms:0,peak:0};if(media._testMeterGain!==gain){media._testMeter=c.createAnalyser();media._testMeter.fftSize=1024;gain.connect(media._testMeter);media._testMeterGain=gain;media._testSamples=new Float32Array(1024);}media._testMeter.getFloatTimeDomainData(media._testSamples);let sum=0,peak=0;for(const x of media._testSamples){sum+=x*x;peak=Math.max(peak,Math.abs(x));}return {rms:Math.sqrt(sum/1024),peak};};
 window.gameAudioTest={get ready(){return ready;},async start(mode='both',key='stage7SaylaReturn'){if(!ready)throw Error('素材を読込中です');await window.GameSound?.unlock?.();if(!audioMixTest.active){stageNumber=7;groundStage=null;reset();stageSeven.startFallForTest();}else stopAllAudio(false);audioMixTest.active=true;audioMixTest.mode=mode;audioMixTest.key=key;audioMixTest.scene={};state='playing';muted=false;bgmBlocked=false;gameTitle?.hide();$('overlay').style.display='none';$('training').checked=true;if(mode!=='bgm')requestCharVoice(key);updateBgm(.016);},stop(){audioMixTest.active=false;state='paused';stopAllAudio(false);},effects(){playSfx('zaku',true);playSfx('rifleShot',true);},status(){const voice=sfxPool[audioMixTest.key]?.[0];return {active:audioMixTest.active,state,phase:stageSeven.snapshot().phase,mode:audioMixTest.mode,bgm:{playing:!stage7AirMusic.paused,time:stage7AirMusic.currentTime,volume:stage7AirMusic.volume,error:stage7AirMusic.error?.message||null,...level(stage7AirMusic)},voice:{playing:!!voice&&!voice.paused,time:voice?.currentTime||0,duration:scriptedVoiceDurations[audioMixTest.key],error:voice?.error?.message||null,...level(voice)},context:window.GameSound?.context?.().state};}};
}

})();









































