import {parseChartLines} from './chart-parser.js?v=0.19.1';
import {names,pc,transposeChord,parseChord} from './harmony.js?v=0.19.1';
import {diagram,escapeHtml as esc} from './chords.js?v=0.19.1';
import {resolveSongShape} from './song-arrangement.js?v=0.19.1';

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
export const shelf=`<section class="card roda">
<div class="head"><h2>Repertório</h2><button class="primary" id="new-chart">+ Nova cifra</button></div>
<div class="form-grid"><label>Buscar por título, artista ou acorde<input id="query" type="search" placeholder="Ex. G7"></label>
<label>Tom em que você toca<select id="filter-key"><option value="">Todos os tons</option><option value="?">A definir</option>${options}</select></label></div>
<div id="catalog"></div><div id="set"></div></section>`;
const queueKey='cavaco-fila-v1';
function read(key){
 try{const a=JSON.parse(localStorage.getItem(key));return Array.isArray(a)?a:[];}catch{return [];}
}
function write(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true;}
 catch{alert('Sem espaço para salvar. Exporte seus dados.');return false;}
}
export function catalog(getSongs,open){
 let ids=read(queueKey);
 const render=()=>{
 const list=getSongs().map(s=>({...s,tone:keyOf(s),seq:sequence(s)}));
 const queue=ids.map(id=>list.find(s=>s.id===id)).filter(Boolean);
 const last=queue.at(-1);
 const q=fold($('query').value.trim()),k=$('filter-key').value;
 const matches=list.filter(s=>(!k||(s.tone||'?')===(k==='?'?k:keyOf({key:k})))&&
 (fold(s.title+' '+(s.artist||'')).includes(q)||s.seq.some(c=>c&&fold(c)===q)));
 const same=s=>!!last?.tone&&s.tone===last.tone&&!ids.includes(s.id);
 const edge=(a,b)=>esc(a.seq.at(-1)||'?')+' → '+esc(b.seq[0]||'?');
 matches.sort((a,b)=>Number(same(b))-Number(same(a))||a.title.localeCompare(b.title,'pt'));
 $('catalog').innerHTML=matches.map(s=>`<div class="track"><button class="pick" data-open="${list.indexOf(s)}">
 <b>${esc(s.title)}</b> · ${esc(s.tone||'Tom a definir')}
 <small>${esc(s.artist||'')}${s.bpm?' · '+esc(s.bpm)+' BPM':''}</small>
 ${same(s)?'<em>Mesmo tom · '+edge(last,s)+'</em>':''}</button>
 <button class="secondary" data-add="${list.indexOf(s)}" ${ids.includes(s.id)?'disabled':''}>${ids.includes(s.id)?'Na roda':'+ Roda'}</button></div>`).join('')||'<p>Nenhuma cifra encontrada.</p>';
 $('set').innerHTML='<h3>Minha roda</h3><p>'+ (queue.length?'Confira a saída e a entrada na cifra. Mesmo tom não garante uma boa emenda.':'Adicione a primeira música. As próximas no mesmo tom aparecem no topo.')+'</p>'+
 queue.map((s,i)=>`${i?'<div class="linker">'+edge(queue[i-1],s)+' · '+(s.tone&&s.tone===queue[i-1].tone?'Mesmo tom':'Conferir tons')+'</div>':''}
 <div class="track"><button class="pick" data-open="${list.indexOf(s)}">${i+1}. ${esc(s.title)} · ${esc(s.tone||'?')}${s.bpm?' · '+esc(s.bpm)+' BPM':''}</button>
 ${i?'<button class="secondary" data-up="'+i+'" aria-label="Subir música">↑</button>':''}
 <button class="secondary" data-remove="${i}">Tirar</button></div>`).join('');
 for(const id of ['catalog','set'])$(id).onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset,next=queue.map(s=>s.id);
 if(d.open!=null)return open(list[d.open].id);
 if(d.add!=null)next.push(list[d.add].id);
 if(d.remove!=null)next.splice(+d.remove,1);
 if(d.up!=null){const i=+d.up;[next[i-1],next[i]]=[next[i],next[i-1]];}
 if(write(queueKey,next)){ids=next;render();}
 };
 };
 $('query').oninput=$('filter-key').onchange=render;
 $('new-chart').onclick=()=>open('');
 render();return render;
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
