// The ending is part of the running stage. Only the playhead and choice are saved.
(function(root){
'use strict';
const art=root.StageNineFarewellArt;
const files={faces:'portraits.png',turn:'turn.webp',wb:'white-base.png',bow:'bow.png'};
const track='game-assets/audio/stage9-farewell.mp4?v=477';
root.createStageNineFarewell=function({W,H,ctx,images}){
 let batch=null,clip=null,playing=false,quiet=false,pending=false,issue='',attempt=0,stall=0;
 function prepare(){
  if(batch)return;
  const b=batch={sprites:{medea:images.stage9_medea?.im},ready:false,error:false};
  const tasks=Object.entries(files).map(([name,file])=>new Promise((resolve,reject)=>{
   const im=new Image();
   im.onload=()=>{b.sprites[name]=im;resolve()};
   im.onerror=reject;
   im.src='assets/stage9-farewell/'+file+'?v=477';
  }));
  Promise.all([...tasks,art.prepare()]).then(()=>{b.ready=true},()=>{b.error=true});
  clip=root.GameSound.create(track);
  root.GameSound.preload(clip);
 }
 function pause(){
  if(!clip)return;
  if(pending||!clip.paused){attempt++;pending=false;clip.pause()}
  stall=0;
 }
 function close(){
  pause();attempt++;batch=null;clip=null;issue='';playing=false;quiet=false;
 }
 function sync(running,muted){
  playing=running;quiet=muted;
  if(!playing||quiet)pause();
 }
 function play(record){
  if(!clip||pending||!playing||quiet||issue||!batch.ready||record.done)return;
  const token=++attempt;
  pending=true;
  const fail=()=>{if(attempt===token){pending=false;issue='音声を再開するにはタップ'}};
  try{
   clip.currentTime=record.position;
   Promise.resolve(clip.play()).then(()=>{if(token===attempt)pending=false},fail);
  }catch{fail()}
 }
 function tick(r,dt){
  if(r.done)return true;
  if(!batch)prepare();
  if(!playing||!batch.ready)return false;
  if(quiet){
   r.position=Math.min(art.duration,r.position+dt);
  }else if(clip.ended){
   r.position=art.duration;
  }else{
   if(issue)return false;
   if(clip.paused&&!pending)play(r);
   const t=clip.currentTime;
   if(!pending&&Number.isFinite(t)&&t>r.position){
    r.position=Math.min(t,art.duration);
    stall=0;
   }else if((stall+=dt)>5){
    pause();issue='音声を再開するにはタップ';
   }
  }
  if(r.position<art.duration)return false;
  pause();r.done=true;
  return true;
 }
 function input(r,event){
  if(!playing||!r||r.done)return;
  if(batch?.error){close();prepare();return}
  if(issue&&!quiet){
   issue='';stall=0;
   root.GameSound.unlock().catch(()=>{});
   play(r);return;
  }
  if(r.pressedAt!=null||r.position<art.open||r.position>=art.close)return;
  if(event){
   // The 16:9 canvas is centred with object-fit:contain, including on wide phones.
   const b=ctx.canvas.getBoundingClientRect(),scale=Math.min(b.width/960,b.height/540);
   if(!scale)return;
   const x=(event.clientX-b.left-b.width/2)/scale+480;
   const y=(event.clientY-b.top-b.height/2)/scale+270;
   if(Math.hypot(x-830,y-433)>82)return;
  }
  r.pressedAt=r.position;
 }
 function draw(r){
  ctx.save();ctx.scale(W/960,H/540);
  if(batch?.ready&&!r.done)art.draw(ctx,batch.sprites,r.position,r.pressedAt??Infinity);
  else{ctx.fillStyle='#000';ctx.fillRect(0,0,960,540)}
  const msg=batch?.error?'画像を読み直すにはタップ':issue&&!quiet?issue:!batch?.ready?'読み込み中…':'';
  if(!r.done&&msg){
   ctx.fillStyle='#09132be0';ctx.fillRect(266,242,428,56);
   ctx.textAlign='center';ctx.fillStyle='#fff8cf';ctx.font='bold 22px sans-serif';ctx.fillText(msg,480,279);
  }
  ctx.restore();
 }
 return {prepare,close,pause,sync,tick,input,draw};
};
})(window);
