// One IDB record per run. The object graph includes enemy references, Sets and cyclic formations.
(function(root){
'use strict';
const invite=root.InvitePlay;
const dbName=invite?'colony-front-runs:invite:'+invite.key:'colony-front-runs';
function database(){
 return new Promise((resolve,reject)=>{
  const request=root.indexedDB.open(dbName,1);
  request.onupgradeneeded=()=>request.result.createObjectStore('runs');
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(new Error('Save database is busy'));
  request.onsuccess=()=>resolve(request.result);
 });
}
async function transact(mode,action){
 const db=await database();
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('runs',mode);
   const req=action(tx.objectStore('runs'));
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=()=>reject(tx.error||new Error('Save cancelled'));
  });
 }finally{db.close()}
}
function valid(s){
 if(invite&&(s?.developerConfig||s?.training||(invite.once&&!s?.saveKey)))return false;
 return s?.format===1&&Number.isInteger(s.stageNumber)&&s.stageNumber>=1&&s.stageNumber<=10&&
  Number.isFinite(s.time)&&Number.isFinite(s.player?.x)&&Number.isFinite(s.player?.y)&&s.custom&&s.audio&&
  Array.isArray(s.enemies)&&Array.isArray(s.shots)&&Array.isArray(s.bullets);
}
root.RunStore={
 async read(){
  const records=await transact('readonly',store=>store.getAll());
  const slots={};
  for(const s of records)if(valid(s))slots[s.developerConfig?'test':'game']=s;
  return slots;
 },
 async write(s){
  if(!valid(s))throw new Error('Incomplete game data');
  await transact('readwrite',store=>store.put(s,s.developerConfig?'test':'game'));
 }
};
})(window);
