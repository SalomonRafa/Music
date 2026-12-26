export const syncUI=`<details id="sync-panel">
<summary id="sync-title">Sincronizar trocas</summary>
<p>Inicie junto com a música e toque em “Marcar” a cada troca. Inclua as repetições na cifra. Você também pode escolher um áudio do aparelho.</p>
<label>Áudio opcional<input type="file" id="backing" accept="audio/*"></label>
<audio id="track" controls hidden preload="metadata"></audio>
<small>O áudio fica no aparelho. Selecione o mesmo arquivo a cada sessão.</small>
<div class="actions"><button class="secondary" id="record">Iniciar marcação</button><button class="secondary" id="follow">Acompanhar</button><button class="secondary" id="restart">Voltar ao início</button></div>
</details>
<div id="cuebar" hidden><output id="clock"></output><button id="mark"></button><button id="pause-cue">Pausar</button><button id="undo-cue">Desfazer</button><button id="finish-cue">Salvar</button></div>
<div id="cue-note" role="status"></div>`;

export function validTimes(raw,count){
 if(!Array.isArray(raw)||raw.length>count||!raw.every((v,i)=>Number.isFinite(v)&&v>=0&&(!i||v>raw[i-1])))return [];
 return raw.slice();
}
export function cueAt(times,t){
 let l=0,r=times.length;
 while(l<r){const mid=(l+r)>>1;if(times[mid]<=t)l=mid+1;else r=mid;}
 return l-1;
}
export function setupCues(save,stopScroll){
 const $=id=>document.getElementById(id),audio=$('track'),chart=$('chart');
 let times=[],marks=[],buttons=[],url='',mode='',playing=false,offset=0,start=0,frame=0,current=-1,epoch=0;
 const now=()=>url?audio.currentTime:offset+(playing?(performance.now()-start)/1000:0);
 const note=text=>$('cue-note').textContent=text;
 function highlight(i){
  if(current===i)return;
  buttons[current]?.classList.remove('sounding');
  current=i;const el=buttons[i];if(!el)return;
  el.classList.add('sounding');
  const a=chart.getBoundingClientRect(),b=el.getBoundingClientRect();
  if(b.top<a.top+4||b.bottom>a.bottom-40)chart.scrollTop+=b.top-a.top-chart.clientHeight*.3;
  if(b.left<a.left||b.right>a.right)chart.scrollLeft+=b.left-a.left-16;
 }
 function update(){
  const rec=mode==='record',i=rec?marks.length:cueAt(times,now());
  highlight(rec&&i===buttons.length?i-1:i);
  $('mark').textContent=rec?(buttons[i]?'Marcar '+buttons[i].dataset.lookup:'Completo'):(buttons[i]?.dataset.lookup||'Aguardando');
  $('mark').disabled=!rec||i>=buttons.length||!playing;
  $('undo-cue').disabled=!marks.length;
  $('pause-cue').textContent=playing?'Pausar':'Retomar';
  $('clock').textContent=now().toFixed(1)+' s · '+(rec?marks.length:i+1)+'/'+buttons.length;
 }
 function tick(){
  if(!playing)return;
  if(url&&audio.paused){pause();return;}
  if(mode==='play'&&cueAt(times,now())!==current)update();
  const t=now();$('clock').textContent=t.toFixed(1)+' s · '+(mode==='record'?marks.length:current+1)+'/'+buttons.length;
  if(!url&&mode==='play'&&t>times.at(-1)+3){end();return;}
  frame=requestAnimationFrame(tick);
 }
 function pause(){
  if(playing)offset=now();
  epoch++;playing=false;cancelAnimationFrame(frame);audio.pause();if(mode)update();
 }
 function end(){
  pause();mode='';highlight(-1);$('cuebar').hidden=true;
  $('record').disabled=false;$('follow').disabled=!times.length;
  $('sync-title').textContent=times.length?'Trocas marcadas · '+times.length+'/'+buttons.length:'Sincronizar trocas';
 }
 function reset(){
  end();offset=0;if(url)audio.currentTime=0;chart.scrollTop=chart.scrollLeft=0;note('');
 }
 async function resume(){
  const id=++epoch;
  try{
   if(url)await audio.play();
   if(id!==epoch)return;
   start=performance.now();playing=true;cancelAnimationFrame(frame);update();tick();
  }catch{pause();note('Não consegui tocar o áudio. Confira o arquivo e tente novamente.');}
 }
 function begin(next){
  if(!buttons.length){note('Adicione acordes à cifra antes de marcar.');return;}
  if(!canExit())return;
  stopScroll();reset();marks=[];mode=next;
  $('sync-panel').open=false;$('cuebar').hidden=false;
  $('record').disabled=$('follow').disabled=true;
  $('undo-cue').hidden=next!=='record';$('finish-cue').textContent=next==='record'?'Salvar':'Parar';
  $('cuebar').scrollIntoView({block:'nearest'});resume();
 }
 function canExit(){return mode!=='record'||!marks.length||confirm('Descartar as marcações ainda não salvas?');}
 function release(){
  reset();if(url){audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);}
  url='';audio.hidden=true;$('backing').value='';$('sync-panel').open=false;
 }
 $('backing').onchange=e=>{
  const file=e.target.files[0];if(!file||!canExit())return;
  release();url=URL.createObjectURL(file);audio.src=url;audio.hidden=false;$('sync-panel').open=true;
 };
 $('record').onclick=()=>begin('record');
 $('follow').onclick=()=>begin('play');
 $('restart').onclick=()=>{if(canExit())reset();};
 $('pause-cue').onclick=()=>playing?pause():resume();
 $('mark').onclick=()=>{
  const t=now();if(t<=(marks.at(-1)??-1)){note('Avance além da marca anterior.');return;}
  note('');marks.push(t);if(marks.length===buttons.length)pause();update();
 };
 $('undo-cue').onclick=()=>{marks.pop();update();};
 $('finish-cue').onclick=()=>{
  pause();
  if(mode==='record'&&marks.length){
   if(times.length&&!confirm('Substituir as marcações anteriores por estas '+marks.length+'?'))return;
   if(!save(marks.slice()))return;
   times=marks.slice();note('Marcações salvas. Toque em Acompanhar para rever.');
  }
  end();$('sync-panel').open=true;
 };
 audio.onended=()=>{if(mode==='play')end();else pause();};
 audio.onseeked=()=>{if(mode)update();};
 audio.onplay=()=>{if(mode&&!playing&&audio.paused===false){playing=true;update();cancelAnimationFrame(frame);tick();}};
 return {release,pause,canExit,active:()=>!!mode,pending:()=>mode==='record'&&marks.length>0,
 bind(raw,enabled){
  reset();buttons=[...chart.querySelectorAll('[data-cue]')];times=validTimes(raw,buttons.length);end();
  $('sync-panel').hidden=!enabled||!buttons.length;
  $('sync-panel').open=false;
 }};
}
