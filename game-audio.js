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
async function audioResponse(src){const saved=await savedAudio(src);if(saved)return saved;try{const response=await fetch(src);if(!response.ok)throw Error('Audio HTTP '+response.status);return response;}catch(error){const cached=await savedAudio(src);if(cached)return cached;throw error;}}
function decode(src){if(buffers.has(src))return buffers.get(src);const promise=(async()=>{const c=context(),response=await audioResponse(src);const bytes=await response.arrayBuffer();return await new Promise((resolve,reject)=>{const result=c.decodeAudioData(bytes,resolve,reject);result?.then?.(resolve,reject);});})();buffers.set(src,promise);promise.catch(()=>buffers.delete(src));return promise;}
class BufferedAudio{
 constructor(src='',voice=false,clean=false,end=Infinity){this._endTime=Number.isFinite(end)&&end>0?end:Infinity;this._cleanVoice=clean;this.src=src;this._voice=voice;this.preload='none';this.error=null;this.ended=false;this._buffer=null;this._source=null;this._gain=null;this._offset=0;this._start=0;this._token=0;this._pending=null;this._volume=1;this._muted=false;this._loop=false;this._events=new Map();}
 addEventListener(name,fn,options){const list=this._events.get(name)||[];list.push({fn,once:!!options?.once});this._events.set(name,list);}
 removeEventListener(name,fn){this._events.set(name,(this._events.get(name)||[]).filter(e=>e.fn!==fn));}
 _emit(name){for(const e of [...(this._events.get(name)||[])]){if(e.once)this.removeEventListener(name,e.fn);e.fn.call(this,{type:name,target:this});}}
 get duration(){return this._buffer?Math.min(this._buffer.duration,this._endTime):NaN;}get paused(){return !this._source;}
 get currentTime(){const t=this._offset+(this._source?Math.max(0,context().currentTime-this._start):0);return this._buffer?(this._loop?t%this.duration:Math.min(t,this.duration)):t;}
 set currentTime(value){if(!Number.isFinite(+value)||+value<0)return;const wasPlaying=!this.paused;this.pause();this._offset=this._buffer?Math.min(+value,this.duration):+value;this.ended=false;if(wasPlaying)this.play().catch(()=>{});}
 get volume(){return this._volume;}set volume(value){const next=Math.max(0,Math.min(1,+value||0));if(next===this._volume)return;this._volume=next;this._mix();}
 get muted(){return this._muted;}set muted(value){this._muted=!!value;this._mix();}
 get loop(){return this._loop;}set loop(value){this._loop=!!value;if(this._source)this._source.loop=this._loop;}
 _mix(){if(!this._gain)return;const gain=this._gain.gain,value=this._muted?0:this._volume;if(this._gain._volumeApplied&&gain.setTargetAtTime){const t=context().currentTime;gain.cancelScheduledValues(t);gain.setTargetAtTime(value,t,.015);}else gain.value=value;this._gain._volumeApplied=true;}
 load(){const src=this.src;decode(src).then(b=>{if(this.src===src){this._buffer=b;this.error=null;}}).catch(e=>{this.error=e;});}
 play(){if(this._source)return Promise.resolve();if(this._pending)return this._pending;const token=++this._token,src=this.src;this.error=null;this.ended=false;const task=(async()=>{try{const c=context();await c.resume();const b=await decode(src);if(this._token!==token||this.src!==src)return;if(c.state==='suspended')throw Object.assign(Error('Audio context suspended'),{name:'NotAllowedError'});this._buffer=b;if(this._offset>=this.duration)this._offset=0;const source=c.createBufferSource(),gain=c.createGain();source.buffer=b;source.loop=this._loop;source.connect(gain);gain.connect(this._voice?(this._cleanVoice?cleanVoiceBus(c):voiceBus(c)):mixBus(c));this._source=source;this._gain=gain;this._start=c.currentTime;this._mix();source.onended=()=>{if(this._source!==source)return;this._source=null;this._gain=null;this._offset=this.duration;this.ended=true;source.disconnect();gain.disconnect();this._emit('ended');};if(Number.isFinite(this._endTime))source.start(0,this._offset,Math.max(0,this.duration-this._offset));else source.start(0,this._offset);}catch(e){if(this._token===token){this.error=e;this._emit('error');}throw e;}})();this._pending=task;task.then(()=>{if(this._pending===task)this._pending=null;},()=>{if(this._pending===task)this._pending=null;});return task;}
 pause(){const offset=this.currentTime;this._token++;this._pending=null;if(this._source){const source=this._source,gain=this._gain;this._source=null;this._gain=null;source.onended=null;try{source.stop();}catch{}source.disconnect();gain?.disconnect();}this._offset=offset;}
}
// Match the bounded voice behavior on browsers using HTMLAudio fallback.
function boundedVoice(media,end){if(!Number.isFinite(end)||end<=0)return media;let timer=null,finished=false;const getter=name=>{let proto=media;while(proto){const d=Object.getOwnPropertyDescriptor(proto,name);if(d?.get)return d.get;proto=Object.getPrototypeOf(proto);}return null;},duration=getter('duration'),ended=getter('ended'),clear=()=>{if(timer!==null){clearTimeout(timer);timer=null;}};
 media._endTime=end;Object.defineProperty(media,'duration',{get(){const value=duration?.call(media);return Number.isFinite(value)?Math.min(value,end):NaN;}});Object.defineProperty(media,'ended',{get(){return finished||!!ended?.call(media);}});
 const finish=()=>{clear();media.pause();try{media.currentTime=end;}catch{}finished=true;media.dispatchEvent(new root.Event('ended'));};
 const arm=()=>{clear();if(media.paused||media.ended)return;const remaining=end-media.currentTime;if(remaining<=.005){finish();return;}timer=setTimeout(arm,Math.max(5,remaining/(media.playbackRate||1)*1000));};
 media.addEventListener('play',()=>{finished=false;arm();});media.addEventListener('playing',arm);media.addEventListener('timeupdate',arm);media.addEventListener('ratechange',arm);media.addEventListener('pause',clear);media.addEventListener('ended',clear);media.addEventListener('seeking',()=>{if(media.currentTime<end-.005)finished=false;clear();});media.addEventListener('seeked',arm);return media;}
root.GameSound={context,setMixSafety(enabled){safeMix=!!enabled;configureMix();},unlock(){const c=context();return c?c.resume():Promise.resolve();},create(src){return root.AudioContext||root.webkitAudioContext?new BufferedAudio(src):new root.Audio(src);},createVoice(src,options={}){return root.AudioContext||root.webkitAudioContext?new BufferedAudio(src,true,!!options.clean,options.end):boundedVoice(new root.Audio(src),options.end);}};
})(window);

