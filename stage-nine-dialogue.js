(function(root){
'use strict';
// One stream at 24 fps: Kai, Garma and Char, White Base, then the Gaw bridge.
// Cut points in frames: 120, 696, 3879. Keep gawStart for the late developer route.
const KAI_INTRO=5,GARMA_CHAR=24,WHITE_BASE=132.625,GAW_BRIDGE=37;
const BUBBLE_START=KAI_INTRO+GARMA_CHAR,GAW_START=BUBBLE_START+WHITE_BASE,DURATION=GAW_START+GAW_BRIDGE;
const SOURCE='game-assets/video/stage9-defense-dialogue.mp4?v=476';
const JUMP_SOURCE='game-assets/video/stage9-garma-jump-v471.mp4?v=476',JUMP_DURATION=14.75;
root.StageNineDialogue={jumpSource:JUMP_SOURCE,jumpDuration:JUMP_DURATION,introDuration:KAI_INTRO,bubbleStart:BUBBLE_START,gawStart:GAW_START,duration:DURATION,source:SOURCE,width:768,height:432};
// The radio and kill calls have independent playheads. Only the cue ID and
// position go into a save. An unavailable sound must never lock the sixth hit.
const radioLengths={'001':2.82,'004':25.4851,'018':7.12,'022':11.415,'030':1.22,'031':1.63,'033':7.35,'036':31.56};
root.createStageNineComms=function(isMuted){
 const clips=new Map();
 let current=null,media=null,attempt=null,stalled=0,retry=0;
 function clip(id){
  if(!radioLengths[id])return null;
  if(!clips.has(id)){
   const url='game-assets/audio/stage9-radio-'+id+'.wav?v=476';
   const voice=root.GameSound?.createVoice(url,{clean:true})||(root.Audio?new root.Audio(url):null);
   if(voice){voice.preload='none';clips.set(id,voice);}
  }
  return clips.get(id);
 }
 function pause(){
  attempt=null;
  if(!media)return;
  if(current&&!media.paused)current.position=Math.max(current.position,media.currentTime||0);
  media.pause();media=null;
 }
 function close(){pause();current=null;stalled=retry=0;}
 function start(){
  const sound=media,token=attempt={};
  const failed=()=>{if(attempt===token){attempt=null;retry=.55;}};
  try{
   if(sound.error&&sound.readyState!==undefined)sound.load();
   sound.currentTime=current.position;
   sound.muted=false;
   Promise.resolve(sound.play()).then(()=>{
    if(attempt===token)attempt=null;
    else if(sound!==media)sound.pause();
   },failed);
  }catch{failed();}
 }
 function tick(cue,dt,duck){
  if(current!==cue){close();current=cue;}
  const duration=radioLengths[cue.id];
  if(!duration){close();return true;}
  if(isMuted()||stalled>=10){
   pause();cue.position+=dt;
   if(isMuted())stalled=0;
  }else{
   if(!media){
    media=clip(cue.id);
    if(media){media.pause();try{media.currentTime=cue.position;}catch{}}
   }
   const prev=cue.position;
   if(media){
    media.volume=duck?.26:.97;
    if(media.ended&&!attempt&&media.currentTime>=duration-.04)cue.position=duration;
    if(!media.paused)cue.position=Math.max(prev,media.currentTime||0);
    retry=Math.max(0,retry-dt);
    if(media.paused&&!attempt&&retry===0&&cue.position<duration-.005)start();
   }
   stalled=cue.position>prev?0:stalled+dt;
  }
  if(cue.position<duration-.005)return false;
  close();return true;
 }
 return {clip,pause,close,tick,gesture(){if(current&&media&&media.paused&&!attempt&&!isMuted())start();},
  get audible(){return !!(media&&!media.paused&&!media.ended);}};
};
function canvasMetrics(ctx,W,H){
 const canvas=ctx?.canvas,rect=canvas?.getBoundingClientRect?.();
 if(!rect?.width||!rect?.height)return {sx:1,sy:1,left:0,top:0};
 let sx=rect.width/W,sy=rect.height/H,left=rect.left,top=rect.top;
 const fit=root.getComputedStyle?.(canvas)?.objectFit;
 if(fit!=='fill'){const scale=Math.min(sx,sy);left+=(rect.width-W*scale)/2;top+=(rect.height-H*scale)/2;sx=sy=scale;}
 return {sx,sy,left,top};
}
// Episodes 9 and 10 share the approved 432 x 270 corner on a 1280-wide
// battlefield. Correct for non-uniform scaling on landscape phones.
function cornerBounds(ctx,W,H){
 const m=canvasMetrics(ctx,W,H),w=W*432/1280,h=w*(5/8)*m.sx/m.sy;
 return {...m,x:W-w,y:0,w,h,shape:'triangle'};
}
root.StageNineDialogue.cornerBounds=cornerBounds;
// An optional all-triangle clip shares the same mobile video element, seek
// recovery and corner geometry. It never enters episode 9's speech bubble.
root.createStageNineDialogue=function(api,cornerClip=null){
 const {ctx,W,H}=api;
 let jumpClip=false;
 // On iOS an audible video started by the landing timer can stay on frame
 // zero until another gesture. Use the already unlocked dialogue bus instead.
 // These are all 18 distinct poses from the 354 frames of the v471 clip.
 const jumpFrames=[0,23,45,64,90,117,124,132,148,164,184,191,192,205,222,225,279,326];
 const appleTouch=/iPhone|iPod|iPad/.test(root.navigator?.userAgent||'')||
  (root.navigator?.platform==='MacIntel'&&root.navigator.maxTouchPoints>1);
 let warmJump=null,jumpSheet=null;
 function prepareJump(){
  if(warmJump||!appleTouch||!root.Image||!root.GameSound?.createVoice||!root.GameSound.preload)return;
  const sheet=new root.Image();
  // This WAV already ends on the last sample. Let its natural end unlock B.
  const voice=root.GameSound.createVoice('game-assets/audio/stage9-garma-jump-v474.wav?v=476',{clean:true});
  const job=warmJump={sheet,voice,state:'loading'};
  const imageReady=new Promise((resolve,reject)=>{
   sheet.onload=resolve;sheet.onerror=reject;
   sheet.src='game-assets/video/stage9-garma-jump-v474.webp?v=476';
  });
  Promise.all([imageReady,root.GameSound.preload(voice)]).then(()=>{
   job.state=sheet.naturalWidth===2304&&sheet.naturalHeight===648&&voice.duration>=JUMP_DURATION-.001?'ready':'failed';
  },()=>{job.state='failed';});
 }
 const source=()=>cornerClip?.source||(jumpClip?JUMP_SOURCE:SOURCE);
 let record=null,video=null,wanted=false,muted=false,status='idle',epoch=0,attempt=0,inFlight=false;
 let pendingSeek=false,lastAt=0,lastProgress=0,retries=0,retryTimer=null,reloading=false,bounds=null,seekTimer=null,seekAttempts=0,seekTarget=0;
 const clock=()=>root.performance?.now?.()??Date.now();
 const finite=v=>Number.isFinite(v)?v:0;
 function position(){return Math.max(0,finite(video?.currentTime));}
 function capture(){if(record&&video&&!pendingSeek){if(Number.isFinite(video.duration)&&video.duration>0)record.duration=video.duration;record.position=Math.min(record.duration||DURATION,Math.max(record.position||0,position()));}}
 function finish(){
  if(!record)return;
  capture();record.done=true;record.started=true;bounds=null;status='finished';inFlight=false;video?.pause();
  if(jumpSheet){record.position=record.duration;video=null;jumpSheet=null;}
 }
 function pause(){wanted=false;capture();inFlight=false;attempt++;video?.pause();if(record&&!record.done)status='paused';}
 function close(){
  wanted=false;epoch++;attempt++;inFlight=false;clearTimeout(retryTimer);retryTimer=null;clearTimeout(seekTimer);seekTimer=null;seekAttempts=0;
  warmJump=null;
  if(jumpSheet){video.pause();video=null;jumpSheet=null;}
  if(video){const old=video;video=null;old.onloadedmetadata=old.oncanplay=old.onseeked=old.onplaying=old.onpause=old.onended=old.onerror=null;old.pause();old.removeAttribute('src');try{old.load();}catch{}old.remove?.();}
  jumpClip=false;record=null;status='idle';bounds=null;retries=0;pendingSeek=false;reloading=false;
 }
 function seekSettled(){
  if(!pendingSeek||!video||!record)return;
  if(Math.abs(position()-seekTarget)<=.08){pendingSeek=false;seekAttempts=0;clearTimeout(seekTimer);seekTimer=null;if(!wanted)status='paused';lastAt=position();lastProgress=clock();return;}
  // WebKit may accept the first seek then reset it while initializing the decoder.
  // Keep the saved position until a completed seek actually reaches it.
  if(seekTimer!==null)return;
  const run=epoch,current=video;
  seekTimer=setTimeout(()=>{seekTimer=null;if(run===epoch&&current===video)seek();},30);
 }
 function seek(){
  if(!pendingSeek||!video||!record)return true;
  if(video.readyState<1||video.seeking||seekTimer!==null)return false;
  if(seekAttempts>=6){attempt++;inFlight=false;status='stalled';video.pause();status='stalled';return false;}
  seekTarget=Math.min(record.position||0,Math.max(0,(Number.isFinite(video.duration)?video.duration:record.duration)-.02));
  try{seekAttempts++;video.currentTime=seekTarget;if(!video.seeking)seekSettled();return !pendingSeek;}catch{return false;}
 }
 function play(){
  if(!video||!record||record.done||!wanted||root.document?.hidden||inFlight)return;
  if(!video.paused&&!video.ended)return;
  seek();if(status==='stalled')return;video.muted=muted;video.volume=1;
  const current=video,id=++attempt,run=epoch;inFlight=true;
  const fail=()=>{if(run!==epoch||current!==video||id!==attempt)return;inFlight=false;if(jumpSheet){useOriginalClip();return;}status=video.error?'error':'blocked';};
  try{Promise.resolve(current.play()).then(()=>{if(run!==epoch||current!==video){current.pause();return;}if(!wanted){current.pause();return;}if(id!==attempt)return;inFlight=false;status='playing';record.started=true;lastAt=position();lastProgress=clock();}).catch(fail);}catch{fail();}
 }
 function useOriginalClip(){
  // Preserve the saved position if Web Audio cannot start or is interrupted.
  capture();attempt++;inFlight=false;video.pause();video=null;jumpSheet=null;
  ensure();if(wanted)play();
 }
 function reload(){
  clearTimeout(retryTimer);retryTimer=null;
  if(!video||!record||record.done)return;
  if(jumpSheet){useOriginalClip();return;}
  capture();clearTimeout(seekTimer);seekTimer=null;seekAttempts=0;reloading=true;attempt++;inFlight=false;pendingSeek=(record.position||0)>0;status='loading';
  video.pause();video.src=source()+'&retry='+(++retries);video.load();reloading=false;lastProgress=clock();if(wanted)play();
 }
 function ensure(){
  if(video||!record||record.done||!root.document)return;
  if(jumpClip&&warmJump){
   // A direct test or a mid-scene save may have no catapult preload time.
   // Give the downloads a short grace period, then fall back to the MP4.
   const job=warmJump;
   if(job.state==='loading'&&(!wanted||clock()<(job.deadline??=clock()+900)))return;
   warmJump=null;
   if(job.state==='ready'&&Number.isFinite(job.voice.duration)){
    // Share the pause, mute, seek, save and completion logic with the
    // native player. Only the image source differs for this one cut-in.
    jumpSheet=job.sheet;video=job.voice;
    video.currentTime=record.position;video.muted=muted;
    status='loading';lastAt=record.position;lastProgress=clock();
    return;
   }
  }
  const run=epoch;
  video=root.document.createElement('video');
  video.dataset.battleDialogue=cornerClip?.id||'stage9';
  video.id=video.dataset.battleDialogue+'-dialogue-video';
  video.preload='auto';video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
  video.controls=false;video.loop=false;video.muted=muted;video.volume=1;
  video.setAttribute('aria-hidden','true');video.tabIndex=-1;
  Object.assign(video.style,{position:'fixed',width:'768px',height:'432px',left:'-800px',top:'-440px',opacity:'.001',pointerEvents:'none'});
  const current=video;
  video.onloadedmetadata=()=>{if(run!==epoch||current!==video)return;if(Number.isFinite(video.duration)&&video.duration>0)record.duration=video.duration;seek();if(wanted)play();};
  video.oncanplay=()=>{if(run!==epoch||current!==video)return;seek();if(wanted)play();};
  video.onseeked=()=>{if(run!==epoch||current!==video)return;seekSettled();if(wanted&&!pendingSeek)play();};
  video.onplaying=()=>{if(run!==epoch||current!==video)return;if(!wanted){video.pause();return;}seek();record.started=true;status='playing';inFlight=false;lastAt=position();lastProgress=clock();};
  video.onpause=()=>{if(run!==epoch||current!==video)return;capture();if(wanted&&!record.done&&!video.ended&&!reloading&&!inFlight)status=video.error?'error':'blocked';};
  video.onended=()=>{if(run!==epoch||current!==video)return;finish();};
  video.onerror=()=>{if(run!==epoch||current!==video)return;capture();status='error';inFlight=false;if(retries===0){clearTimeout(retryTimer);retryTimer=setTimeout(()=>{if(run===epoch&&wanted&&!root.document.hidden)reload();},600);}};
  pendingSeek=(record.position||0)>0;status='loading';lastAt=record.position||0;lastProgress=clock();
  (root.document.body||root.document.documentElement).appendChild(video);video.src=source();video.load();
 }
 function bind(saved,part='defense'){
  if(record===saved)return;
  const prepared=part==='jump'?warmJump:null;
  close();record=saved;
  if(!record)return;
  if(cornerClip){
   record.duration=cornerClip.duration;
   record.position=Math.max(0,Math.min(record.duration,finite(record.position)));
   record.done=!!record.done;record.started=!!record.started;ensure();
   return;
  }
  jumpClip=part==='jump';
  if(jumpClip){
   record.position=Math.max(0,Math.min(JUMP_DURATION,finite(record.position)));
   record.duration=JUMP_DURATION;
   if(!record.done){warmJump=prepared;prepareJump();}
   record.done=!!record.done;record.started=!!record.started;ensure();
   return;
  }
  // Only migrate the media cursor. Enemy waves retain their own battle clock.
  const wasLength=seconds=>Math.abs(record.duration-seconds)<.1;
  const wbOnly=wasLength(WHITE_BASE); // v460 and v461
  const beforeKai=wbOnly||wasLength(WHITE_BASE+GAW_BRIDGE); // through v462
  const kaiOnlyIntro=wasLength(KAI_INTRO+WHITE_BASE+GAW_BRIDGE); // v463
  record.position=Math.max(0,finite(record.position));
  if(wbOnly&&record.done){
   record.position=GAW_START;record.done=false;
  }else if(beforeKai&&record.position>0){
   record.position=Math.min(DURATION,record.position+BUBBLE_START);
  }else if(kaiOnlyIntro&&record.position>=KAI_INTRO){
   record.position=Math.min(DURATION,record.position+GARMA_CHAR);
  }
  record.duration=DURATION;
  record.done=!!record.done;record.started=!!record.started;ensure();
 }
 function sync(running,isMuted){
  muted=!!isMuted;
  if(video?.ended&&record&&!record.done)finish();
  if(!record||record.done){wanted=false;video?.pause();return;}
  if(!running||root.document?.hidden){if(wanted||video&&!video.paused)pause();return;}
  const resuming=!wanted;wanted=true;ensure();if(!video)return;video.muted=muted;
  capture();const at=position(),now=clock();
  if(resuming){lastAt=at;lastProgress=now;}
  if(at>lastAt+.025){lastAt=at;lastProgress=now;}
  else if(jumpSheet&&now-lastProgress>1600){useOriginalClip();return;}
  else if((status==='loading'||status==='playing'&&!video.paused)&&!video.ended&&now-lastProgress>12000){status='stalled';attempt++;inFlight=false;video.pause();status='stalled';}
  if(resuming||status==='loading')play();
 }
 function gesture(){if(!record||record.done||!wanted||root.document?.hidden)return;if(status==='error'||status==='stalled')reload();else play();}
 function layout(){
  const metrics=canvasMetrics(ctx,W,H),hp=root.document?.querySelector?.('#player-hud')?.getBoundingClientRect?.();
  // Match the 1/3-size preview, compensating for stretched landscape canvases.
  const w=192,h=327.25/3*metrics.sx/metrics.sy;
  let x=284;const y=129.5;
  if(hp?.width&&metrics.sx>0&&metrics.sy>0){const b={left:metrics.left+x*metrics.sx,right:metrics.left+(x+w)*metrics.sx,top:metrics.top+y*metrics.sy,bottom:metrics.top+(y+h)*metrics.sy};if(b.left<hp.right&&b.right>hp.left&&b.top<hp.bottom&&b.bottom>hp.top)x=Math.min(W-w-16,Math.max(x,(hp.right-metrics.left)/metrics.sx+12));}
  return {x,y,w,h,...metrics};
 }
 function rounded(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
 function cloud(x,y,w,h){
  const lobes=[];
  for(const u of [.12,.27,.43,.59,.75,.88]){const edge=u<.15||u>.85;lobes.push([x+w*u,y+(edge?30:26),w*(edge?.09:.092),edge?27:24]);lobes.push([x+w*u,y+h-(edge?30:26),w*(edge?.09:.092),edge?27:24]);}
  for(const u of [.29,.51,.73]){lobes.push([x+25,y+h*u,23,h*.155]);lobes.push([x+w-25,y+h*u,23,h*.155]);}
  for(const [color,pad] of [['#203447',3],['#fffdf7',0]]){ctx.fillStyle=color;rounded(x+18-pad,y+18-pad,w-36+pad*2,h-36+pad*2,25);ctx.fill();for(const [cx,cy,rx,ry]of lobes){ctx.beginPath();ctx.ellipse(cx,cy,rx+pad,ry+pad,0,0,Math.PI*2);ctx.fill();}}
 }
 function drawStatus(x,y,w){
  if(!['loading','blocked','error','stalled'].includes(status))return;
  ctx.fillStyle='#081723df';ctx.fillRect(x,y,w,27);ctx.fillStyle='#fff6df';ctx.font='15px sans-serif';ctx.textAlign='center';
  ctx.fillText(status==='loading'?'会話を読み込み中…':status==='blocked'?'画面タップで会話を再生':'画面タップで会話を再読込',x+w/2,y+18);
 }
 // Both conversations use the same corner crop and mobile HUD clearance.
 function showingGaw(){
  if(!record||record.done)return false;
  if(jumpClip||cornerClip)return wanted;
  const t=record.position;
  return (t>=KAI_INTRO&&t<BUBBLE_START)||t>=GAW_START;
 }
 function drawGaw(){
  // Restore the 8:5 artwork inside the shared 16:9 video. The approved
  // 432x270 corner on a 1280-wide screen scales with the battlefield.
  bounds=cornerBounds(ctx,W,H);
  const {x,w,h}=bounds;
  ctx.save();ctx.resetTransform?.();
  ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(W,0);ctx.lineTo(W,h);ctx.closePath();ctx.clip();
  if(jumpSheet){
   const frame=Math.floor(record.position*24);
   let i=jumpFrames.length-1;
   while(i>0&&jumpFrames[i]>frame)i--;
   ctx.imageSmoothingEnabled=true;
   ctx.drawImage(jumpSheet,(i%6)*384,Math.floor(i/6)*216,384,216,x,0,w,h);
  }else if(!pendingSeek&&video?.readyState>=2){
   ctx.imageSmoothingEnabled=true;
   try{ctx.drawImage(video,x,0,w,h);}catch{}
  }else{ctx.fillStyle='#091a26';ctx.fillRect(x,0,w,h);}
  drawStatus(x+w*.32,h*.09,w*.68);
  ctx.restore();
 }
 function draw(anchor){
  if(!record||record.done||!ctx)return;
  if(showingGaw()){drawGaw();return;}
  if(jumpClip||cornerClip){bounds=null;return;}
  if(record.position<BUBBLE_START||pendingSeek){
   bounds=null;
   if(status==='blocked'||status==='error'||status==='stalled'){
    ctx.save();drawStatus(284,160,220);ctx.restore();
   }
   return;
  }
  const b=layout(),{x,y,w,h,sx,sy}=b;bounds=b;
  const kx=w/576,ky=h/327.25;
  const tipX=anchor.x+anchor.width*.37,tipY=anchor.y-16;
  ctx.save();ctx.globalAlpha=Math.min(1,(record.position-BUBBLE_START)/.18);
  ctx.save();ctx.translate(x,y);ctx.scale(kx,ky);
  ctx.fillStyle='#fffdf7';ctx.strokeStyle='#203447';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(18,70);ctx.lineTo((tipX-x)/kx,(tipY-y)/ky);ctx.lineTo(18,146);ctx.closePath();ctx.fill();ctx.stroke();
  cloud(0,0,576,327.25);ctx.restore();
  const insetX=33*kx,insetY=25*ky,iw=510*kx,ih=510*9/16*ky;
  ctx.fillStyle='#091a26';rounded(x+insetX,y+insetY,iw,ih,3);ctx.fill();ctx.save();ctx.clip();
  if(video&&video.readyState>=2){
   const naturalAspect=video.videoWidth>16&&video.videoHeight>9?video.videoWidth/video.videoHeight:16/9;
   const ar=naturalAspect*sy/sx;let dw=iw,dh=dw/ar;if(dh>ih){dh=ih;dw=dh*ar;}
   const dx=x+insetX+(iw-dw)/2,dy=y+insetY+(ih-dh)/2;
   try{ctx.imageSmoothingEnabled=true;ctx.drawImage(video,dx,dy,dw,dh);}catch{}
  }else{ctx.fillStyle='#d0e5ed';ctx.font='700 13px sans-serif';ctx.textAlign='center';ctx.fillText('ホワイトベース艦内',x+w/2,y+h*.45);}
  ctx.restore();drawStatus(x,y+insetY+ih-27,w);
  ctx.restore();
 }
 return {bind,close,pause,sync,gesture,draw,showingGaw,prepareJump,
  get unavailable(){return retries>=2&&(status==='error'||status==='stalled');},
  get audible(){return !!(wanted&&!muted&&video&&!video.paused&&!video.ended&&record&&!record.done);},
  snapshot:()=>({status,wanted,audible:!!(wanted&&!muted&&video&&!video.paused&&!video.ended),position:record?.position||0,duration:record?.duration||DURATION,done:!!record?.done,bounds:bounds?{...bounds}:null})};
};
})(window);
