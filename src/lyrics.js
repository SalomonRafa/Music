import {parseChartLines} from './chart-parser.js?v=0.21.0';
import {escapeHtml as esc,transposeChord} from './chords.js?v=0.19.1';

function expandTabs(line){
 let col=0;
 return Array.from(line,c=>{const n=c==='\t'?4-col%4:1;col+=n;return c==='\t'?' '.repeat(n):c;}).join('');
}
const isChord=p=>p.type==='chord';
const isMusic=l=>l.kind==='line'&&l.segments.some(isChord)&&
 l.segments.every(s=>isChord||!s.value.trim());
const isVerse=l=>l?.kind==='line'&&l.segments.length&&!l.segments.some(isChord)&&
 !/^\s*(?:\[|\{|intro\b|refrão\b|verso\b|ponte\b|solo\b|final\b|tom:)/i.test(l.segments[0].value)&&
 l.segments.some(p=>/\p{L}/u.test(p.value));

// Attach each change to its original lyric column before changing chord names.
export function chartRows(text){
 const lines=parseChartLines(String(text).normalize('NFC').split('\n').map(expandTabs).join('\n'));
 const out=[];
 for(let i=0;i<lines.length;i++){
  const line=lines[i],next=lines[i+1];
  if(isMusic(line)&&isVerse(next)){
   const chars=Array.from(next.segments.map(p=>p.value).join(''));
   const parts=[];let col=0,pos=0;
   for(const p of line.segments){
    if(isChord(p)){
     if(col>pos)parts.push({type:'text',value:chars.slice(pos,col).join('').padEnd(col-pos)});
     parts.push(p);pos=col;
    }
    col+=Array.from(p.symbol??p.value).length;
   }
   if(pos<chars.length)parts.push({type:'text',value:chars.slice(pos).join('')});
   out.push({...line,chordpro:true,segments:parts});i++;
  }else out.push(line);
 }
 return out;
}
export function videoLink(value){
 try{
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
  const id=u.hostname==='youtu.be'?u.pathname.slice(1):
    ['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(u.hostname)?
      (u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)$/)?.[1]):'';
  if(!id||!/^[-_a-zA-Z0-9]{11}$/.test(id))return '';
  const t=u.searchParams.get('t');
  return 'https://www.youtube.com/watch?v='+id+(t&&/^[0-9hms]+$/.test(t)?'&t='+t:'');
 }catch{return '';}
}
export function renderChart(text,steps=0,title=''){
 let n=0;
 function button(p){
  const symbol=transposeChord(p.symbol,steps);
  return `<button type="button" class="chord-link${p.recognized?'':' chord-unresolved'}" data-cue="${n++}" data-lookup="${esc(symbol)}" aria-label="Ver acorde ${esc(symbol)}" aria-pressed="false">${esc(symbol)}${p.recognized?'':' ?'}</button>`;
 }
 const rows=chartRows(text);
 if(title){
  const first=rows[0];
  if(first?.kind==='heading'&&first.text&&title.toLowerCase().split(' — ')[0]===first.text.toLowerCase())rows.shift();
 }
 return rows.map(line=>{
  if(line.chordpro&&line.segments.some(isChord)&&line.segments.every(p=>isChord(p)||/^[\s|│┃‖:%·•/()×0-9x-]*$/u.test(p.value))){
   return '<div class="chart-line instrumental">'+line.segments.map(p=>isChord(p)?button(p):esc(p.value)).join('')+'</div>';
  }
  if(line.kind==='heading')return '<div class="chart-heading">'+esc(line.text)+'</div>';
  if(!line.chordpro){
   if(!line.segments.length)return '<div class="chart-line blank-line"></div>';
   const music=line.segments.some(isChord);
   return '<div class="chart-line '+(music?'instrumental':'verse-only')+'">'+(line.segments.map(p=>isChord(p)?button(p):esc(p.value)).join('')||' ')+'</div>';
  }
  let pending=null,html='',word='';
  const flush=()=>{if(word)html+='<span class="lyric-word">'+word+'</span>';word='';};
  function piece(value){
   word+='<span class="chart-syllable">'+(pending?button(pending):'<span class="chord-spacer"></span>')+'<span class="lyric-text">'+esc(value)+'</span></span>';
   pending=null;
  }
  for(const p of line.segments){
   if(isChord(p)){if(pending)piece('');pending=p;continue;}
   for(const token of p.value.match(/\S+\s*|\s+/gu)||[]){
    piece(token);if(/\s$/.test(token))flush();
   }
  }
  if(pending)piece('');flush();
  return '<div class="chart-line paired">'+html+'</div>';
 }).join('');
}
