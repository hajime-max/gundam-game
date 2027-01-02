(function(root){
'use strict';
root.createTenControls=function(api,actions){
 const bar=document.createElement('div');
 bar.id='ten-actions';bar.hidden=true;
 bar.innerHTML='<button data-ten="skip">スキップ<kbd>Enter</kbd></button>'+
  '<button data-ten="signal"><b>◎</b><span>攻撃合図</span><kbd>X</kbd></button>'+
  '<button data-ten="lift"><b>▲</b><span>上昇</span><kbd>↑ 長押し</kbd></button>';
 const buttons=Array.from(bar.querySelectorAll('button'));
 const held=new Set();
 document.querySelector('.screen').append(bar);
 // The engine owns the same three touch buttons in every episode. Only
 // the signal, ship controls and skip are local to this episode.
 const shared=[['KeyX','equip'],['KeyZ','shoot'],['KeyB','jump']].map(([key,action])=>
  [document.querySelector('.mobile-actions [data-key="'+key+'"]'),action]);
 const modes={dome:'skip',zaku:'equip shoot jump',discovery:'skip',turn:'jump',raid:'signal jump',orders:'skip',salvo:'jump',betrayal:'skip',rush:'lift',fall:'lift',blast:'lift',aftermath:'skip',ending:''};
 const query=new URLSearchParams(location.search);
 if(query.get('stage10-test')==='1'){
  const nav=document.createElement('nav');nav.id='ten-tests';
  nav.setAttribute('aria-label','テスト開始地点');
  for(const [id,label] of [['preview10','第10話予告'],['','最初から'],['zaku','ザク隊'],['upper','上の街区'],['passage','通り抜け'],['char','シャア参戦'],['discovery','ドーム発見'],['raid','囮作戦'],['orders','号令から通し'],['salvo','一斉射撃'],['radio','シャア通信'],['gaw','特攻'],['fall','爆風回避'],['preview11','第11話予告']]){
   const a=document.createElement('a'),dest=new URLSearchParams(query);
   if(id)dest.set('route',id);else dest.delete('route');
   a.href='?'+dest;a.textContent=label;
   if((query.get('route')||'')===id)a.setAttribute('aria-current','page');
   nav.append(a);
  }
  document.querySelector('#overlay').append(nav);
 }
 let current='',mode='';
 function release(){
  held.clear();
  bar.classList.remove('lifting');
 }
 function sync(phase,film=false){
  const next=api.active()?phase:'';
  document.body.classList.toggle('ten-film',!!next&&film);
  if(next===current)return;
  current=next;
  const flags=document.body.classList;
  flags.toggle('ten-playing',!!next);
  flags.toggle('ten-report',next==='discovery');
  mode=modes[next]||'';
  const available=mode.split(' ');
  flags.toggle('ten-pilot',available.includes('jump'));
  flags.toggle('ten-equip',available.includes('equip'));
  if(mode!=='lift')release();
  for(const [button,action] of shared){
   if(available.includes(action))button.dataset.ten=action;
   else delete button.dataset.ten;
  }
  for(const b of buttons)b.hidden=!available.includes(b.dataset.ten);
  bar.hidden=buttons.every(b=>b.hidden);
  bar.classList.toggle('cinema',mode==='skip');
 }
 function press(action,id){
  if(!api.active()||!mode.split(' ').includes(action))return false;
  if(action==='lift'){held.add(id);bar.classList.add('lifting');}
  else actions[action]();
  return true;
 }
 function up(id){
  held.delete(id);
  if(!held.size)bar.classList.remove('lifting');
 }
 for(const b of buttons){
  b.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  b.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   e.preventDefault();e.stopPropagation();
   b.setPointerCapture?.(e.pointerId);
   press(b.dataset.ten,e.pointerId);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>up(e.pointerId));
  b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('click',e=>{if(e.detail===0&&b.dataset.ten!=='lift')press(b.dataset.ten,'keyboard');});
 }
 window.addEventListener('keydown',e=>{
  const key={Space:'shoot',KeyZ:'shoot',KeyB:'jump',KeyX:mode.includes('equip')?'equip':'signal',Enter:'skip'};
  if(mode==='lift')key.ArrowUp=key.KeyW='lift';
  const action=key[e.code];
  if(!action||e.altKey||e.ctrlKey||e.metaKey||!api.active())return;
  if(!e.repeat)press(action,e.code);
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 window.addEventListener('keyup',e=>up(e.code),true);
 window.addEventListener('blur',release);
 document.addEventListener('visibilitychange',release);
 return {sync,release,get lifting(){return held.size>0;}};
};
})(window);
