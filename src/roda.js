import {parseChartLines} from './chart-parser.js?v=0.21.2';
import {names,pc,transposeChord,parseChord} from './harmony.js?v=0.19.1';
import {diagram,escapeHtml as esc} from './chords.js?v=0.19.1';
import {resolveSongShape} from './song-arrangement.js?v=0.21.2';

const keys='C C# Db D Eb D# E F F# Gb G G# Ab A Bb A# B'.split(' ').flatMap(n=>[n,n+'m']);
const options=keys.map(k=>'<option>'+k+'</option>').join('');
const $=id=>document.getElementById(id);
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function keyOf(song){
 const k=song.key, offset=Number(song.arrangement?.transpose)||0;
 if(!keys.includes(k))return '';
 const m=k.endsWith('m');
 return names[(pc(k.replace(/m$/,''))+offset%12+12)%12]+(m?'m':'');
}
export function sequence(song){
 const text=song.text.replace(/^\s*(?:tom|key)\s*:.*$/gim,'');
 return parseChartLines(text).flatMap(l=>l.segments.filter(s=>s.type==='chord')
 .map(s=>s.recognized?transposeChord(s.symbol,Number(song.arrangement?.transpose)||0):null));
}
export const metaFields=`<label>Artista<input id="artist" maxlength="90"></label>
<label>Tom da cifra antes de transpor<select id="origin"><option value="">A definir</option>${options}</select></label>
<label>Andamento em BPM (opcional)<input type="number" id="bpm" min="30" max="300"></label>`;
export function metadata(){
 return {artist:$('artist').value.trim(),key:$('origin').value,bpm:$('bpm').value&&$('bpm').checkValidity()?Number($('bpm').value):null};
}
export function fill(s={}){
 $('artist').value=String(s.artist||'');
 $('origin').value=keys.includes(s.key)?s.key:'';
 $('bpm').value=s.bpm||'';
}
export const shelf=`<section id="shelf">
 <header><h1>Repertório</h1><button id="new-chart">+ Nova cifra</button></header>
 <div class="switcher"><button id="all-tab">Músicas <span></span></button><button id="set-tab">Minha roda <span></span></button></div>
 <div id="all-panel">
 <div class="searchline"><input id="query" type="search" aria-label="Buscar por música, artista ou acorde" placeholder="Música, artista ou acorde">
 <select aria-label="Filtrar pelo tom tocado" id="filter-key"><option value="">Tom</option><option value="?">Sem tom</option>${options}</select></div>
 <div class="set-note" id="recommend"></div><div id="catalog"></div>
 <p class="footnote">Toque no título para ler a cifra ou em + para montar a roda.</p></div>
 <div id="set-panel" hidden><button id="start-set">Tocar em sequência</button><div id="set"></div>
 <button id="more-songs">+ Escolher músicas</button></div>
 <div role="status" id="queue-feedback"></div>
 </section>`;
const queueKey='cavaco-fila-v1';
function read(key){
 try{const a=JSON.parse(localStorage.getItem(key));return Array.isArray(a)?a:[];}catch{return [];}
}
function write(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true;}
 catch{alert('Sem espaço para salvar. Exporte seus dados.');return false;}
}
export function catalog(getSongs,open){
 let ids=read(queueKey),list=[],queue=[],onSet=false;
 const tabs=next=>{
 onSet=next;
 $('all-panel').hidden=next;$('set-panel').hidden=!next;
 $('all-tab').setAttribute('aria-pressed',String(!next));
 $('set-tab').setAttribute('aria-pressed',String(next));
 $('queue-feedback').textContent='';
 };
 $('all-tab').onclick=$('more-songs').onclick=()=>tabs(false);
 $('set-tab').onclick=()=>tabs(true);
 $('start-set').onclick=()=>open(queue[0].id,queue);
 const edge=(a,b)=>esc(a.seq.at(-1)||'?')+' → '+esc(b.seq[0]||'?');
 function render(){
 const last=queue.at(-1),q=fold($('query').value.trim()),k=$('filter-key').value;
 const same=s=>!!last?.tone&&s.tone===last.tone&&!ids.includes(s.id);
 const matches=list.filter(s=>(!k||(s.tone||'?')===(k==='?'?k:keyOf({key:k})))&&
 (fold(s.title+' '+(s.artist||'')).includes(q)||s.seq.some(c=>c&&fold(c)===q)));
 matches.sort((a,b)=>Number(same(b))-Number(same(a))||a.title.localeCompare(b.title,'pt'));
 $('all-tab').firstElementChild.textContent=list.length;
 $('set-tab').firstElementChild.textContent=queue.length;
 $('recommend').textContent=matches.some(same)?'Em '+last.tone+', como a última da roda':'';
 const row=(s,i)=>{
 const inSet=ids.includes(s.id),artist=s.artist||s.title.split(' — ')[1]||'';
 const title=s.artist?s.title:s.title.split(' — ')[0];
 const detail=[artist,s.bpm&&s.bpm+' BPM',!s.seq.length?'Letra sem acordes':!s.tone&&'Tom a definir'].filter(Boolean).join(' · ');
 return `<div class="songrow">
 <button class="songpick" data-open="${s.idx}"><span class="keybadge">${esc(s.tone||'–')}</span>
 <span><b>${i==null?'':(i+1)+'. '}${esc(title)}</b><small>${esc(detail)}</small>
 ${i==null&&same(s)?'<em>Entrada · '+edge(last,s)+'</em>':''}</span></button>
 ${i==null?`<button class="pushsong" data-add="${s.idx}" aria-label="${inSet?'Retirar da roda':'Adicionar à roda'} · ${esc(title)}" aria-pressed="${inSet}">${inSet?'✓':'+'}</button>`:
 `${i?'<button data-up="'+i+'" aria-label="Subir na ordem">↑</button>':''}<button data-remove="${i}" aria-label="Tirar da roda">×</button>`}
 </div>`;
 };
 $('catalog').innerHTML=matches.map(s=>row(s)).join('')||(list.length?'<p>Nenhum resultado. <button id="clear-find">Limpar filtros</button></p>':'<h3>Sua primeira cifra</h3><p>Use Nova cifra para colar o texto ou importar um arquivo.</p>');
 $('start-set').hidden=!queue.length;
 $('set').innerHTML=queue.map((s,i)=>`${i?'<div class="linker">'+edge(queue[i-1],s)+' · '+(s.tone&&s.tone===queue[i-1].tone?'Mesmo tom':'Conferir tons')+'</div>':''}${row(s,i)}`).join('')||
 '<h3>Monte a ordem da roda</h3><p>Escolha uma música para começar. Depois, veja as opções no mesmo tom.</p>';
 }
 function refresh(){
 list=getSongs().map((s,idx)=>({...s,idx,tone:keyOf(s),seq:sequence(s)}));
 queue=ids.map(id=>list.find(s=>s.id===id)).filter(Boolean);
 render();
 }
 for(const id of ['catalog','set'])$(id).onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='clear-find'){$('query').value=$('filter-key').value='';render();return;}
 const d=b.dataset,next=queue.map(s=>s.id);
 if(d.open!=null)return open(list[d.open].id,onSet?queue:[]);
 if(d.add!=null){
 const key=list[d.add].id,i=next.indexOf(key);
 if(i>=0)next.splice(i,1);else next.push(key);
 }
 if(d.remove!=null)next.splice(+d.remove,1);
 if(d.up!=null){const i=+d.up;[next[i-1],next[i]]=[next[i],next[i-1]];}
 if(write(queueKey,next)){ids=next;refresh();$('queue-feedback').textContent=next.length?'Minha roda · '+next.length+(next.length===1?' música':' músicas'):'Roda vazia';}
 };
 $('query').oninput=$('filter-key').onchange=render;
 $('new-chart').onclick=()=>open('',[]);
 tabs(false);refresh();return refresh;
}
export function studies(){
 return `<div class="heading"><div class="eyebrow">ESTUDOS</div><h1>Treine uma troca</h1>
 <p>Escolha uma passagem do seu repertório. Comece devagar e escute cada corda.</p></div>
 <section class="card roda"><label>Música<select id="study-song"></select></label>
 <label>Troca na cifra<select id="pair"></select></label><label>Digitação<select id="shape-mode"><option value="full">Priorizar acordes completos</option><option value="saved">Usar posições da cifra</option></select></label><div id="lesson"></div></section>
 <div class="actions"><button class="secondary" data-view="library">Exercícios de base</button><button class="secondary" data-view="practice">Prática com metrônomo</button></div>`;
}
export function mountStudies(){
 const songs=read('mestre-songbook-v1').filter(s=>typeof s?.text==='string');
 const pick=$('study-song'),pair=$('pair');
 pick.innerHTML='<option value="">Exercício de posição · G#°7</option>'+songs.map((s,i)=>`<option value="${i}">${esc(s.title)} · ${esc(keyOf(s)||'?')}</option>`).join('');
 function draw(chord,s,shape){
 let v=shape;
 if(!v){
 const r=resolveSongShape(chord,s.arrangement,s.arrangement?.transpose||0);
 v=r.shape;
 if($('shape-mode').value!=='saved'&&v?.omitted?.length){
 v=r.data.results.find(candidate=>!candidate.omitted.length)||v;
 }
 }
 if(!v)return '<p>Sem posição disponível para '+esc(chord)+'</p>';
 const fingers=['','Indicador','Médio','Anelar','Mindinho'];
 const bars=v.fingering?.barres||[];
 return `<article><h2>${esc(chord)}</h2>${diagram(v)}
 <b>${bars.length?'Pestana na '+bars[0].fret+'ª casa':'Sem pestana'}</b>
 ${v.frets.map((f,i)=>'<div>'+(4-i)+'ª · '+(f>0?f+'ª casa · '+(fingers[v.fingering?.fingers[i]]||'rever dedo'):f===0?'Solta':'Abafada')+'</div>').join('')}
 ${v.omitted?.length?'<small>Omissões · '+esc(v.omitted.map(t=>t.note).join(', '))+'</small>':''}</article>`;
 }
 function update(){
 const s=songs[pick.value],seq=s?sequence(s):[],pairs=[];
 seq.forEach((c,i)=>{if(i&&c&&seq[i-1]&&c!==seq[i-1])pairs.push([seq[i-1],c]);});
 pair.innerHTML=s?pairs.map(([a,b],i)=>`<option value="${i}">${i+1}. ${esc(a)} → ${esc(b)}</option>`).join(''):'<option>3ª para 6ª casa</option>';
 pair.disabled=!pairs.length;
 pair.onchange=()=>{
 if(s&&!pairs.length){$('lesson').textContent='Nenhuma troca reconhecida. Confira a cifra no Repertório.';return;}
 const two=s?pairs[pair.value]:['G#dim7','G#dim7'];
 const key='troca:'+JSON.stringify([s?.id,pair.value,two,$('shape-mode').value]);
 const log=read(key);
 $('lesson').innerHTML='<div class="hands">'+two.map((c,i)=>draw(c,s,s?null:{frets:[3,4,3,6].map(f=>f+i*3),fingering:{fingers:[1,2,1,4],barres:[{fret:3+i*3,from:0,to:3}]}})).join('')+'</div>'+
 '<p>'+(s?'Monte as duas posições. Observe quais dedos podem ficar no lugar.':'Mantenha a forma da mão e deslize três casas. As mesmas quatro notas mudam de corda.')+
 ' Faça cinco trocas sem parar a pulsação. Em quantas todas as cordas soaram limpas?</p><div class="actions">'+[0,1,2,3,4,5].map(n=>'<button class="secondary" data-score="'+n+'">'+n+'</button>').join('')+'</div><p role="status" id="feedback"></p>';
 const feedback=n=>$('feedback').textContent='Último treino · '+n+'/5. '+(n<3?'Diminua o andamento e toque corda por corda.':n<5?'Repita devagar até acertar as cinco.':'Agora experimente a troca dentro da música.');
 if(log.length)feedback(log.at(-1));
 $('lesson').onclick=e=>{const n=e.target.dataset.score;if(n!=null&&write(key,[...log.slice(-29),+n])){log.push(+n);feedback(+n);}};
 };pair.onchange();
 }
 $('shape-mode').onchange=()=>pair.onchange();
 pick.onchange=update;update();
}
