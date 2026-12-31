(()=>{'use strict';window.createGameTitleMenu=function({onStart,onContinue,onFullscreen,onTraining,onDeveloper,training=false}){
 const root=document.getElementById('title-menu');if(!root)return null;const start=document.getElementById('title-start'),help=document.getElementById('title-help'),options=document.getElementById('title-options'),panel=document.getElementById('title-dialog'),status=document.getElementById('title-status');let ready=false,starting=false;
 const resume=document.getElementById('title-continue'),test=document.getElementById('title-test-continue');
 const invite=window.InvitePlay;
 let activeSlot=null,secondTest=false;
 if(invite)window.addEventListener('invite-state',refresh);
 function refresh(){
  start.disabled=!ready||starting||!!(invite&&!invite.canStart);
  resume.disabled=!ready||starting||!activeSlot||!!(invite&&!invite.canContinue);
  test.disabled=!ready||starting||!secondTest;
  test.hidden=!secondTest;
 }
 function setSaves(slots){
  if(invite)slots={game:slots.game};
  activeSlot=slots.game?'game':slots.test?'test':null;
  secondTest=!!(slots.game&&slots.test);
  const s=slots[activeSlot],minutes=Math.floor((s?.time||0)/60);
  const label=s?(s.developerConfig?'TEST  ':'')+'第'+s.stageNumber+'話  '+String(minutes).padStart(2,'0')+':'+String(Math.floor(s.time%60)).padStart(2,'0'):'';
  resume.querySelector('small').textContent=label;
  resume.setAttribute('aria-label',s?'CONTINUE　'+label:'CONTINUE　セーブデータなし');
  refresh();
 }
 function load(slot){if(ready&&!starting&&slot&&!root.hidden&&panel.hidden&&(!invite||invite.canContinue&&slot==='game'))onContinue(slot)}
 window.bindMenuTap(resume,()=>load(activeSlot));window.bindMenuTap(test,()=>load('test'));
 document.getElementById('title-fullscreen').onclick=()=>onFullscreen();
 document.body.classList.add('title-active');const open=kind=>{panel.hidden=false;panel.innerHTML=kind==='help'?'<h2>HOW TO PLAY / 操作方法</h2><p>スマホ：画面の左半分を指で滑らせて移動。指を離すと停止します。</p><p>右のAボタンで装備を決定。射撃は自動です。</p><p>PC：マウスの相対移動、または矢印・WASDで移動。左クリックで射撃、右クリック・Xで装備決定。</p><p>敵を倒してカプセルと素材を集め、クリア後に機体を改造できます。Pで一時停止。</p><p>戦闘中のSAVEで途中経過をこのブラウザに保存します。CONTINUEで保存した位置から再開できます。</p><footer><button data-title-close>戻る</button></footer>':'<h2>OPTION / 表示設定</h2><p>音声は常時オンです。音量は端末側で調整してください。</p><button data-title-fullscreen>全画面に切り替える</button><label>開発コード <input data-dev-code type="text" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" aria-label="4桁の開発コード"></label><button data-dev-unlock>コードを入力</button><p data-dev-error role="status"></p><footer><button data-title-close>戻る</button></footer>';if(invite)panel.querySelectorAll('label,[data-dev-unlock],[data-dev-error]').forEach(el=>el.remove());panel.querySelector('button')?.focus();};
 const activate=()=>{if(!ready||starting||root.hidden||!panel.hidden||invite&&!invite.canStart)return;starting=true;root.classList.add('title-starting');refresh();help.disabled=true;options.disabled=true;Promise.resolve(onStart()).finally(()=>{starting=false;root.classList.remove('title-starting');refresh();help.disabled=false;options.disabled=false;});};start.onclick=activate;start.addEventListener('touchend',e=>{e.preventDefault();activate();},{passive:false});help.onclick=()=>open('help');options.onclick=()=>open('options');
 panel.addEventListener('click',e=>{if(e.target.closest('[data-title-close]')){panel.hidden=true;start.focus();}if(e.target.closest('[data-title-fullscreen]'))onFullscreen();if(e.target.closest('[data-dev-unlock]')){if(!onDeveloper?.(panel.querySelector('[data-dev-code]').value))panel.querySelector('[data-dev-error]').textContent='コードが違います。';}});panel.addEventListener('change',e=>{if(e.target.matches('[data-title-training]')){training=e.target.checked;onTraining(training);}});
 document.addEventListener('keydown',e=>{if(root.hidden||document.getElementById('developer-menu')?.hidden===false)return;if(['KeyR','KeyX','KeyZ','KeyP','KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();return;}if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();panel.hidden=true;start.focus();return;}if(!panel.hidden){if(e.code==='Enter')e.stopPropagation();return;}if((document.activeElement?.id==='title-fullscreen'||invite&&document.activeElement?.closest('#invite-user'))&&['Enter','Space'].includes(e.code))return;if(['ArrowDown','ArrowUp','Enter','Space'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const buttons=[start,help,options,resume,test].filter(b=>!b.disabled&&!b.hidden);if(!buttons.length)return;const i=buttons.indexOf(document.activeElement);if(e.code==='Enter'||e.code==='Space'){(i<0?invite&&start.disabled&&!resume.disabled?resume:start:buttons[i]).click();}else{const next=(i+(e.code==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next].focus();}}},true);
 const loading=document.getElementById('loading');if(loading&&window.MutationObserver)new MutationObserver(()=>{status.textContent=loading.textContent;}).observe(loading,{childList:true,characterData:true,subtree:true});
 return {setSaves,show(best,message){
  root.hidden=false;panel.hidden=true;document.body.classList.add('title-active');
  this.setReady(true,best);
  if(message)status.textContent=message;
 },setReady(value,best=0){ready=value;refresh();document.getElementById('title-high-score').textContent='HI '+String(Math.max(0,best)).padStart(7,'0');status.textContent=ready?'タップ / ENTER で選択':loading?.textContent||'読込中…';},hide(){root.hidden=true;panel.hidden=true;document.body.classList.remove('title-active');document.activeElement?.blur?.();}};
};})();
