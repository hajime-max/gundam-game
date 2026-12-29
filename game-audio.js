(function(root){
'use strict';
let shared=null,voiceOutput=null,cleanVoiceOutput=null,mixOutput=null,mixGain=null,mixCompressor=null,safeMix=false;const buffers=new Map();
function context(){if(!shared){const C=root.AudioContext||root.webkitAudioContext;if(!C)return null;shared=new C();}return shared;}
function configureMix(){if(!mixGain)return;mixGain.gain.value=safeMix?.72:.95;if(mixCompressor){mixCompressor.threshold.value=safeMix?-3:-1;mixCompressor.knee.value=0;mixCompressor.ratio.value=safeMix?12:20;mixCompressor.attack.value=0;mixCompressor.release.value=.15;}}
function mixBus(c){if(mixOutput)return mixOutput;mixGain=c.createGain();if(c.createDynamicsCompressor){mixCompressor=c.createDynamicsCompressor();mixCompressor.connect(mixGain);mixOutput=mixCompressor;}else mixOutput=mixGain;mixGain.connect(c.destination);configureMix();return mixOutput;}
function voiceBus(c){
 if(voiceOutput)return voiceOutput;
 // Boost quiet dialogue and soften peaks before they reach the output.
 const curve=new Float32Array(2049);
 for(let i=0;i<curve.length;i++){
  const sample=(i/1024-1)*2.25;
  const magnitude=Math.abs(sample);
  curve[i]=Math.sign(sample)*(magnitude<=.8?magnitude:.8+.18*(1-Math.exp(-((magnitude-.8)/.18))));
 }
 voiceOutput=c.createWaveShaper();
 voiceOutput.curve=curve;
 voiceOutput.connect(mixBus(c));
 return voiceOutput;
}
function cleanVoiceBus(c){
 if(cleanVoiceOutput)return cleanVoiceOutput;
 // Keep mastered dialogue distinct, while boosting it through the same peak ceiling.
 const curve=new Float32Array(2049);for(let i=0;i<curve.length;i++){const sample=(i/1024-1)*1.35,magnitude=Math.abs(sample);curve[i]=Math.sign(sample)*(magnitude<=.8?magnitude:.8+.18*(1-Math.exp(-((magnitude-.8)/.18))));}
 cleanVoiceOutput=c.createWaveShaper();cleanVoiceOutput.curve=curve;cleanVoiceOutput.connect(mixBus(c));return cleanVoiceOutput;
}
async function savedAudio(src){try{if(!root.caches||!root.location)return null;const url=new URL(src,root.location.href),prefix='gundam-'+new URL('./',root.location.href).href,names=(await root.caches.keys()).filter(n=>n.startsWith(prefix)).reverse();for(const name of names){const cached=await(await root.caches.open(name)).match(url.href,{ignoreSearch:true});if(cached?.ok)return cached;}}catch{}return null;}
async function audioResponse(src,signal){const saved=await savedAudio(src);if(saved)return saved;try{const response=await fetch(src,{signal});if(!response.ok)throw Error('Audio HTTP '+response.status);return response;}catch(error){if(signal?.aborted)throw error;const cached=await savedAudio(src);if(cached)return cached;throw error;}}
function decode(src){if(buffers.has(src))return buffers.get(src);const promise=(async()=>{const c=context(),signal=session?.signal,response=await audioResponse(src,signal);const bytes=await response.arrayBuffer();if(signal?.aborted)throw new DOMException("Cancelled","AbortError");return await new Promise((resolve,reject)=>{const result=c.decodeAudioData(bytes,resolve,reject);result?.then?.(resolve,reject);});})();buffers.set(src,promise);promise.catch(()=>{if(buffers.get(src)===promise)buffers.delete(src);});return promise;}
// Discard old downloads and both references to decoded PCM on a new sortie.
let session=root.AbortController?new root.AbortController():null;
const loaded=new Set(),nativeClips=new Set(),nativeSources=new WeakMap();
function clearEpisode(){
 session?.abort();
 session=root.AbortController?new root.AbortController():null;
 buffers.clear();
 for(const clip of loaded){clip._buffer=null;clip._duration=NaN;clip.error=null;}
 loaded.clear();
 for(const clip of nativeClips){
  clip.pause();clip.preload='none';clip.removeAttribute('src');clip.load();
 }
 nativeClips.clear();
}
// Some mobile media engines fetch even preload="none" sources. Attach only on use.
function attachSource(media){
 const src=nativeSources.get(media);
 if(!src||media.hasAttribute('src'))return;
 const at=media.currentTime;
 media.src=src;nativeClips.add(media);
 if(at>0)try{media.currentTime=at;}catch{}
}
function nativeAudio(src){
 const media=new root.Audio();
 media.preload='none';nativeSources.set(media,src);
 const play=media.play;
 media.play=function(){attachSource(media);return play.call(media);};
 return media;
}
const iPhone=/\biPhone\b/i.test(root.navigator?.userAgent||'')||root.navigator?.platform==='iPhone';
// iPhone may ignore HTMLMediaElement.volume and always return 1. Remember the
// game's target before the first play, including ducking and silent fades.
// One gain follows the element across src changes, save/continue and pauses.
function streamGain(media,mixed){
 const play=media.play;
 let connected=false,level=media.volume,gain=null;
 const volume={configurable:true,get:()=>level,set(value){
  const v=Math.max(0,Math.min(1,value));
  if(level===v)return;
  level=v;
  if(gain)gain.gain.setTargetAtTime(v,gain.context.currentTime,.015);
 }};
 if(iPhone)Object.defineProperty(media,'volume',volume);
 media.play=function(){
  if(!connected){
   connected=true;
   try{
    const c=context();
    if(c?.createMediaElementSource){
     // The normal BGM on Android plays outside the voice limiter. Only the
     // pre-mixed long stream (episode 9) uses the shared limiter.
     const output=mixed?mixBus(c):c.destination;
     const control=c.createGain();
     if(!iPhone)level=media.volume;
     control.gain.value=level;
     control.connect(output);
     c.createMediaElementSource(media).connect(control);
     gain=control;
     if(!iPhone){
      media.volume=1;
      Object.defineProperty(media,'volume',volume);
     }
    }
   }catch{/* Keep native playback when no media source is available. */}
   if(iPhone&&!gain){
    delete media.volume;
    media.volume=level;
   }
  }
  return play.call(media);
 };
 return media;
}
function prepareBgm(media){return iPhone&&media?streamGain(media,false):media;}
// Stream long, pre-edited tracks instead of allocating minutes of decoded PCM.
function createStream(src){return streamGain(nativeAudio(src),true);}
// HTMLAudio.load() returns before data arrives. Wait here, never in the game loop.
function preload(media){
 if(!media||!media.paused)return;
 if(media instanceof BufferedAudio)return media._buffer||media._pending?undefined:media.load();
 if(media.readyState>=2||media.networkState===2)return;
 return new Promise(resolve=>{
  const signal=session?.signal;
  const done=()=>{
   clearTimeout(timer);
   for(const event of ['canplay','error'])media.removeEventListener(event,done);
   signal?.removeEventListener('abort',done);resolve();
  };
  const timer=setTimeout(done,12000);
  signal?.addEventListener('abort',done);
  for(const event of ['canplay','error'])media.addEventListener(event,done);
  try{media.preload='auto';attachSource(media);media.load();}catch{done();}
 });
}
class BufferedAudio{
 constructor(src='',voice=false,clean=false,end=Infinity){this._endTime=Number.isFinite(end)&&end>0?end:Infinity;this._cleanVoice=clean;this.src=src;this._voice=voice;this.preload='none';this.error=null;this.ended=false;this._buffer=null;this._source=null;this._gain=null;this._offset=0;this._start=0;this._token=0;this._pending=null;this._volume=1;this._muted=false;this._loop=false;this._events=new Map();}
 addEventListener(name,fn,options){const list=this._events.get(name)||[];list.push({fn,once:!!options?.once});this._events.set(name,list);}
 removeEventListener(name,fn){this._events.set(name,(this._events.get(name)||[]).filter(e=>e.fn!==fn));}
 _emit(name){for(const e of [...(this._events.get(name)||[])]){if(e.once)this.removeEventListener(name,e.fn);e.fn.call(this,{type:name,target:this});}}
 get duration(){return this._duration??NaN;}get paused(){return !this._source;}get pending(){return !!this._pending;}
 get currentTime(){const t=this._offset+(this._source?Math.max(0,context().currentTime-this._start):0);return this._buffer?(this._loop?t%this.duration:Math.min(t,this.duration)):t;}
 set currentTime(value){if(!Number.isFinite(+value)||+value<0)return;const wasPlaying=!this.paused;this.pause();this._offset=this._buffer?Math.min(+value,this.duration):+value;this.ended=false;if(wasPlaying)this.play().catch(()=>{});}
 get volume(){return this._volume;}set volume(value){const next=Math.max(0,Math.min(1,+value||0));if(next===this._volume)return;this._volume=next;this._mix();}
 get muted(){return this._muted;}set muted(value){this._muted=!!value;this._mix();}
 get loop(){return this._loop;}set loop(value){this._loop=!!value;if(this._source)this._source.loop=this._loop;}
 _mix(){if(!this._gain)return;const gain=this._gain.gain,value=this._muted?0:this._volume;if(this._gain._volumeApplied&&gain.setTargetAtTime){const t=context().currentTime;gain.cancelScheduledValues(t);gain.setTargetAtTime(value,t,.015);}else gain.value=value;this._gain._volumeApplied=true;}
 _remember(buffer){
  this._buffer=buffer;this._duration=Math.min(buffer.duration,this._endTime);this.error=null;
  loaded.delete(this);loaded.add(this);
  // Only keep a few recent lines in long dialogue sequences. Preserve cue timing.
  if(!this._voice)return;
  let recent=0;
  for(const clip of [...loaded].reverse()){
   if(!clip._voice||++recent<=6||!clip.paused||clip._pending)continue;
   loaded.delete(clip);buffers.delete(clip.src);clip._buffer=null;
  }
 }
 load(){
  const src=this.src,read=decode(src);
  // A speculative failure must not mark an unplayed line as unavailable.
  return read.then(b=>{if(this.src===src&&buffers.get(src)===read)this._remember(b);},()=>{});
 }
 play(){if(this._source)return Promise.resolve();if(this._pending)return this._pending;const token=++this._token,src=this.src;this.error=null;this.ended=false;const task=(async()=>{try{const c=context();await c.resume();if(this._token!==token||this.src!==src)return;const b=await decode(src);if(this._token!==token||this.src!==src)return;if(c.state==='suspended'||c.state==='interrupted')throw Object.assign(Error('Audio context suspended'),{name:'NotAllowedError'});this._remember(b);if(this._offset>=this.duration)this._offset=0;const source=c.createBufferSource(),gain=c.createGain();source.buffer=b;source.loop=this._loop;source.connect(gain);gain.connect(this._voice?(this._cleanVoice?cleanVoiceBus(c):voiceBus(c)):mixBus(c));this._source=source;this._gain=gain;this._start=c.currentTime;this._mix();source.onended=()=>{if(this._source!==source)return;this._source=null;this._gain=null;this._offset=this.duration;this.ended=true;source.disconnect();gain.disconnect();this._emit('ended');};if(Number.isFinite(this._endTime))source.start(0,this._offset,Math.max(0,this.duration-this._offset));else source.start(0,this._offset);}catch(e){if(this._token===token){this.error=e?.name==='NotAllowedError'?null:e;this._emit('error');}throw e;}})();this._pending=task;task.then(()=>{if(this._pending===task)this._pending=null;},()=>{if(this._pending===task)this._pending=null;});return task;}
 pause(){const offset=this.currentTime;this._token++;this._pending=null;if(this._source){const source=this._source,gain=this._gain;this._source=null;this._gain=null;source.onended=null;try{source.stop();}catch{}source.disconnect();gain?.disconnect();}this._offset=offset;}
}
// Match the bounded voice behavior on browsers using HTMLAudio fallback.
function boundedVoice(media,end){if(!Number.isFinite(end)||end<=0)return media;let timer=null,finished=false;const getter=name=>{let proto=media;while(proto){const d=Object.getOwnPropertyDescriptor(proto,name);if(d?.get)return d.get;proto=Object.getPrototypeOf(proto);}return null;},duration=getter('duration'),ended=getter('ended'),clear=()=>{if(timer!==null){clearTimeout(timer);timer=null;}};
 media._endTime=end;Object.defineProperty(media,'duration',{get(){const value=duration?.call(media);return Number.isFinite(value)?Math.min(value,end):NaN;}});Object.defineProperty(media,'ended',{get(){return finished||!!ended?.call(media);}});
 const finish=()=>{clear();media.pause();try{media.currentTime=end;}catch{}finished=true;media.dispatchEvent(new root.Event('ended'));};
 const arm=()=>{clear();if(media.paused||media.ended)return;const remaining=end-media.currentTime;if(remaining<=.005){finish();return;}timer=setTimeout(arm,Math.max(5,remaining/(media.playbackRate||1)*1000));};
 media.addEventListener('play',()=>{finished=false;arm();});media.addEventListener('playing',arm);media.addEventListener('timeupdate',arm);media.addEventListener('ratechange',arm);media.addEventListener('pause',clear);media.addEventListener('ended',clear);media.addEventListener('seeking',()=>{if(media.currentTime<end-.005)finished=false;clear();});media.addEventListener('seeked',arm);return media;}
root.GameSound={context,preload,clearEpisode,prepareBgm,createStream,setMixSafety(enabled){safeMix=!!enabled;configureMix();},unlock(){const c=context();return c?c.resume():Promise.resolve();},create(src){return root.AudioContext||root.webkitAudioContext?new BufferedAudio(src):nativeAudio(src);},createVoice(src,options={}){return root.AudioContext||root.webkitAudioContext?new BufferedAudio(src,true,!!options.clean,options.end):boundedVoice(nativeAudio(src),options.end);}};
})(window);

