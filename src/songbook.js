import {keyOf,catalog,fill,metadata,metaFields,shelf} from './roda.js?v=0.21.2';
import {accompanimentShape} from './accompaniment-shapes.js?v=0.19.1';
import {migratedSongId} from './repertoire-update.js?v=0.19.1';
import {parseChartLines} from './chart-parser.js?v=0.21.2';
import {escapeHtml as esc,transposeChord,chordCards,parseChord,diagram,findVoicings,handlePrimaryButton} from './chords.js?v=0.19.1';
import {extractSongChords,resolveSongShape,songShapeKey,proposeArrangement} from './song-arrangement.js?v=0.21.2';
import {renderChart,videoLink} from './lyrics.js?v=0.21.2';
export {renderChart};
import {syncUI,setupCues} from './cues.js?v=0.21.0';
export function songbookPage(){return `<div id="book">${shelf}
<section id="editor" hidden>
<header><button class="back-list">‹ Voltar</button><h2 id="edit-name">Nova cifra</h2></header>
<select id="saved-songs" hidden aria-label="Música atual"></select>
<div class="card">
<label>Título<input id="song-title" maxlength="120" placeholder="Nome da música"></label>
<div class="form-grid">${metaFields}</div>
<label>Vídeo de referência (opcional)<input id="video-url" type="url" placeholder="Cole um link do YouTube"></label>
<label>Letra e acordes<textarea id="song-source" rows="9" maxlength="100000" placeholder="Cole os acordes na linha acima da letra ou use [C] antes da sílaba."></textarea></label>
<div id="place"><input id="symbol" placeholder="Ex. G7" aria-label="Acorde a inserir" maxlength="40" autocapitalize="off"><button id="insert" class="secondary">Inserir acorde</button></div>
<p id="hint">Toque na letra antes da sílaba da troca e insira o acorde. Use Prévia para conferir.</p>
<div class="actions"><button class="primary" id="save-song">Salvar e abrir</button><button class="secondary" id="preview-chart">Prévia</button></div>
<details><summary>Importar arquivo ou abrir PDF</summary>
<label>TXT, ChordPro, JSON ou PDF<input id="song-file" type="file" accept=".txt,.pro,.cho,.chordpro,.pdf,.json,text/plain,application/pdf,application/json"></label>
<p>PDF apenas para consulta. Salve as cifras neste navegador e exporte uma cópia de segurança.</p>
<div id="pdf-area"></div></details>
<details id="manage"><summary>Exportar ou excluir</summary>
<div class="actions"><button class="secondary" id="export-song">Baixar texto</button><button class="secondary" id="export-arrangement">Baixar com arranjo</button><button class="secondary" id="restore-song-backup" hidden>Restaurar versão anterior</button><button class="text-button danger" id="delete-song">Excluir cifra</button></div></details>
</div></section>
<section id="player" hidden>
<header><button class="back-list">‹ Repertório</button><a id="video-open" hidden target="_blank" rel="noopener noreferrer">Ver no YouTube ↗</a><button id="edit">Editar</button></header>
<div class="songhead"><h2 id="reading-title"></h2><small id="byline"></small></div>
<div class="tools"><button id="down" aria-label="Descer meio tom">−</button><strong id="current-key"></strong><button id="up" aria-label="Subir meio tom">+</button>
<button id="scroll-toggle">Rolar</button><button id="settings" aria-expanded="false">Ajustes</button></div>
<div id="preferences" class="card" hidden>
<div class="form-grid"><label>Transposição<select id="transpose">${Array.from({length:25},(_,i)=>i-12).map(n=>`<option value="${n}" ${n===0?'selected':''}>${n>0?'+':''}${n} semitons</option>`).join('')}</select></label>
<label>Velocidade da rolagem<input id="scroll-speed" type="range" min="5" max="60" value="20"></label>
<label>Tamanho da cifra<input id="fontsize" type="range" min="12" max="26" value="16"></label></div>
<label class="check-label"><input id="show-song-diagrams" type="checkbox">Mostrar todos os desenhos</label>
<details><summary>Adaptar posições ao cavaco</summary>
<label>Prioridade<select id="arrangement-style"><option value="low">Região grave e posições próximas</option><option value="simple">Menor abertura dos dedos</option></select></label>
<div class="actions"><button class="primary" id="adapt-song">Sugerir posições</button><button class="secondary" id="undo-arrangement" disabled>Desfazer</button></div>
<div id="arrangement-preview" role="status"></div></details></div>
<div id="song-diagrams" class="song-diagrams" hidden></div>
${syncUI}<div class="reading-workspace"><div id="chart" class="chart" tabindex="0" aria-label="Cifra em leitura"><p>Cole uma cifra acima ou importe um arquivo para começar.</p></div><div id="chord-popover" class="chord-popover" role="region" aria-label="Desenho do acorde selecionado" hidden><div class="section-head"><strong id="popover-title"></strong><button type="button" id="close-chord-popover" class="text-button" aria-label="Fechar desenho">Fechar ×</button></div><div id="popover-content"></div><button type="button" class="secondary" id="choose-song-shape">Escolher outra forma para esta música</button></div></div>
<div id="transport" hidden><button id="prev-song" aria-label="Música anterior">‹</button><span id="counter"></span><button id="next-song"></button></div>
<div id="lookup-area" style="margin-top:20px"></div>
</section><p id="song-status" role="status"></p></div>`;}
export function mountSongbook(requestedSong){
 const $=id=>document.getElementById(id),message=s=>{$('song-status').textContent=s;};
 let songs=[];try{const raw=JSON.parse(localStorage.getItem('mestre-songbook-v1'));if(Array.isArray(raw))songs=raw.filter(s=>s&&typeof s.id==='string'&&typeof s.title==='string'&&typeof s.text==='string');}catch{}
 let scroll=null,last=0,pdfUrl=null,disposed=false,activeSymbol=null,activeButton=null,proposal=null,undo=null,arrangement={shapes:{},transpose:0};
 const sync=setupCues(marks=>{
 const song=songs.find(s=>s.id===$('saved-songs').value);
 if(!song||dirty)return false;
 const before=song.arrangement;
 const next={...arrangement,cues:marks};
 song.arrangement=next;
 if(!persist()){song.arrangement=before;return false;}
 arrangement=copy(next);return true;
 },stop);
 $('insert').onclick=()=>{
 const box=$('song-source'),v=$('symbol').value.trim();
 if(!parseChord(v)){message('Confira o nome do acorde. Exemplo: G7.');return;}
 box.setRangeText('['+v+']',box.selectionStart,box.selectionStart,'end');
 box.dispatchEvent(new Event('input',{bubbles:true}));box.focus();$('symbol').value='';message('');
 };
 const copy=x=>JSON.parse(JSON.stringify(x));
 function cleanArrangement(raw){const a={shapes:{},transpose:Math.max(-12,Math.min(12,Number.isFinite(Number(raw?.transpose))?Math.trunc(Number(raw.transpose)):0))};if(Array.isArray(raw?.cues))a.cues=raw.cues.filter(Number.isFinite);if(raw?.shapes&&typeof raw.shapes==='object'&&!Array.isArray(raw.shapes))for(const [key,v]of Object.entries(raw.shapes))if(Array.isArray(v)&&v.length===4&&v.every(f=>Number.isInteger(f)&&f>=-1&&f<=12))a.shapes[key]=v;return a;}
 let repaint; function refresh(selected=''){$('saved-songs').innerHTML='<option value="">Escolha uma cifra salva</option>'+songs.map(s=>`<option value="${esc(s.id)}">${esc(s.title)}</option>`).join('');$('saved-songs').value=selected;repaint?.();}
 function persist(){try{localStorage.setItem('mestre-songbook-v1',JSON.stringify(songs));return true;}catch{message('Não foi possível salvar. Baixe a cifra com arranjo para guardar uma cópia.');return false;}}
 function saveArrangement(){const id=$('saved-songs').value,index=songs.findIndex(s=>s.id===id);if(index<0){message('Escolhas mantidas nesta tela. Use Salvar cifra para guardar na biblioteca.');return true;}const old=songs[index];songs[index]={...old,arrangement:copy(arrangement)};if(!persist()){songs[index]=old;return false;}repaint?.();message('');return true;}
 function displayedSymbols(){return extractSongChords($('song-source').value).map(s=>transposeChord(s,Number($('transpose').value)));}
 function closePopup(){if(!$('chord-popover'))return;$('chord-popover').hidden=true;$('chart').querySelectorAll('[data-lookup]').forEach(b=>{b.classList.remove('is-active');b.setAttribute('aria-pressed','false');});}
 function drawStrip(){const el=$('song-diagrams');el.hidden=!$('show-song-diagrams').checked;if(el.hidden)return;el.innerHTML=displayedSymbols().map(symbol=>{const r=resolveSongShape(symbol,arrangement,Number($('transpose').value));return `<button type="button" class="song-chord-card" data-open-chord="${esc(symbol)}"><strong>${esc(symbol)}</strong>${r.shape?diagram(r.shape):'<p>Sem posição reconhecida</p>'}<span>${r.shape?r.shape.frets.map(f=>f<0?'×':f).join('–'):'Conferir cifra'}</span><small>${r.shape?.requiresExternalBass?'Baixo '+esc(r.shape.externalBass)+' no acompanhamento':r.explicit?'Escolhida nesta música':'Ponto de partida'}</small></button>`;}).join('');}
 function preview(){stop();keyLabel();closePopup();proposal=null;$('arrangement-preview').innerHTML='';$('reading-title').textContent=$('song-title').value||'Área de leitura';$('chart').innerHTML=renderChart($('song-source').value,Number($('transpose').value),$('song-title').value);
 const link=videoLink($('video-url').value.trim());$('video-open').hidden=!link;
 if(link)$('video-open').href=link;else $('video-open').removeAttribute('href');$('lookup-area').innerHTML='';drawStrip();sync.bind(arrangement.cues,!dirty&&!!$('saved-songs').value);}
 function openDictionary(symbol,offset=0,pageSize=12){activeSymbol=symbol;const r=resolveSongShape(symbol,arrangement,Number($('transpose').value));$('lookup-area').dataset.chord=symbol;$('lookup-area').innerHTML=`<button class="secondary" data-close-lookup>Voltar à cifra</button><h2>Escolha a forma de ${esc(symbol)} nesta música</h2><p>A seleção abaixo altera apenas esta música. O dicionário e as outras músicas permanecem com suas próprias escolhas.</p>`+chordCards(symbol,{offset,pageSize,...(r.explicit?{preferredFrets:r.shape.frets}:{}),selectionAction:'song',songChoice:r.explicit});}
 function openPopup(symbol,button){if(sync.active())sync.pause();if(scroll)stop();activeSymbol=symbol;activeButton=button;const r=resolveSongShape(symbol,arrangement,Number($('transpose').value));$('popover-title').textContent=symbol;$('popover-content').innerHTML=r.shape?`${diagram(r.shape)}${r.shape.requiresExternalBass?'<p>Baixo '+esc(r.shape.externalBass)+' no acompanhamento</p>':''}<p>Casas: ${r.shape.frets.map(f=>f<0?'×':f).join('–')}<br>Notas: ${r.shape.notes.map(n=>n||'×').join('–')}${r.shape.omitted.length?'<br>Omitidas: '+r.shape.omitted.map(t=>esc(t.note)).join(', '):''}</p><small>${r.explicit?'Escolhida nesta música':'Forma de partida; escolha outra se preferir.'}</small>`:`<p>${esc(r.data.reason)}</p>`;const pop=$('chord-popover');pop.hidden=false;$('chart').querySelectorAll('[data-lookup]').forEach(b=>{b.classList.toggle('is-active',b===button);b.setAttribute('aria-pressed',String(b===button));});}
 $('song-source').oninput=()=>{proposal=null;$('arrangement-preview').innerHTML='';};$('arrangement-style').onchange=()=>{proposal=null;$('arrangement-preview').innerHTML='';};$('preview-chart').onclick=()=>{dirty=true;preview();show('player');document.querySelector('#player .back-list').textContent='‹ Voltar à edição';};
 $('transpose').onchange=()=>{if(sync.active()&&!sync.canExit()){$('transpose').value=String(arrangement.transpose);return;}const before=copy(arrangement);arrangement.transpose=Number($('transpose').value);if(!dirty&&!saveArrangement()){arrangement=before;$('transpose').value=String(before.transpose);return;}preview();};
 $('show-song-diagrams').onchange=drawStrip;
 $('saved-songs').onchange=e=>{const song=songs.find(s=>s.id===e.target.value);if(!song)return;fill(song);$('video-url').value=videoLink(song.video);$('restore-song-backup').hidden=!song.referenceIntroApplied;$('song-title').value=song.title;$('song-source').value=song.text;arrangement=cleanArrangement(song.arrangement);undo=null;$('undo-arrangement').disabled=true;$('transpose').value=String(arrangement.transpose);preview();};
 $('save-song').onclick=()=>{if(!$('bpm').reportValidity())return;
 if($('video-url').value.trim()&&!videoLink($('video-url').value.trim())){message('Confira o link do vídeo do YouTube.');$('video-url').focus();return;}
 const text=$('song-source').value,title=$('song-title').value.trim();if(!title||!text.trim()){message('Preencha o título e o texto. PDFs não são armazenados na biblioteca.');return;}const id=$('saved-songs').value||crypto.randomUUID(),existing=songs.find(s=>s.id===id);if(existing&&(existing.text!==text||existing.title!==title)&&!confirm('Substituir o texto da cifra selecionada?'))return;if(existing&&existing.text!==text&&arrangement.cues?.length){
 const order=t=>parseChartLines(t).flatMap(l=>l.segments.filter(x=>x.type==='chord').map(x=>x.symbol));
 if(JSON.stringify(order(existing.text))!==JSON.stringify(order(text))){
 if(!confirm('A ordem dos acordes mudou. Salvar e remover as marcações antigas?'))return;
 arrangement={...arrangement,cues:[]};
 }}
 const old=songs;songs=[...songs.filter(s=>s.id!==id),{...existing,...metadata(),video:videoLink($('video-url').value.trim()),id,title,text,arrangement:copy(arrangement)}];if(persist()){refresh(id);dirty=false;repaint();preview();show('player');}else songs=old;};
 $('restore-song-backup').onclick=()=>{try{const backup=JSON.parse(localStorage.getItem('mestre-song-backup-ainda-bem-v1')||'null'),id=$('saved-songs').value;if(!backup||backup.id!==id){message('Não há cópia de segurança para esta cifra.');return;}if(!confirm('Restaurar a cifra anterior? Alterações posteriores nesta música serão substituídas.'))return;const old=songs;songs=songs.map(s=>s.id===id?{...backup,referenceIntroApplied:true}:s);if(!persist()){songs=old;return;}refresh(id);$('saved-songs').onchange({target:$('saved-songs')});message('Cifra anterior restaurada. A introdução proposta não será reaplicada automaticamente.');}catch{message('Não foi possível restaurar a cópia de segurança.');}};
 $('delete-song').onclick=()=>{const id=$('saved-songs').value;if(!id){message('Selecione uma cifra salva para excluir.');return;}if(!confirm('Excluir esta cifra da biblioteca?'))return;const old=songs;songs=songs.filter(s=>s.id!==id);if(persist()){refresh();dirty=false;show('shelf');message('Cifra excluída.');}else songs=old;};
 function download(contents,name,type){const url=URL.createObjectURL(new Blob([contents],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function fileTitle(){return $('song-title').value.replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,80)||'cifra';}
 $('export-song').onclick=()=>{if(!$('song-source').value.trim()){message('Não há texto para exportar.');return;}download($('song-source').value,fileTitle()+'.txt','text/plain;charset=utf-8');};
 $('export-arrangement').onclick=()=>{if(!$('song-source').value.trim()){message('Não há cifra para exportar.');return;}download(JSON.stringify({format:'mestre-song-arrangement',version:1,...metadata(),video:videoLink($('video-url').value.trim()),title:$('song-title').value,text:$('song-source').value,arrangement},null,2),fileTitle()+'-cavaco.json','application/json');};
 $('song-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>10*1024*1024){message('Escolha um arquivo de até 10 MB.');return;}if(f.name.toLowerCase().endsWith('.pdf')){if(pdfUrl)URL.revokeObjectURL(pdfUrl);pdfUrl=URL.createObjectURL(f);const area=$('pdf-area');area.innerHTML='';const link=document.createElement('a');link.href=pdfUrl;link.target='_blank';link.rel='noopener';link.textContent='Abrir PDF em outra aba ↗';const frame=document.createElement('iframe');frame.src=pdfUrl;frame.title='Partitura PDF de referência';frame.style.cssText='width:100%;height:600px;border:1px solid #ddd;margin-top:15px';area.append(link,frame);message('PDF aberto somente para referência visual.');return;}if(!/\.(txt|pro|cho|chordpro|json)$/i.test(f.name)||f.size>1024*1024){message('Use TXT, ChordPro ou arranjo JSON de até 1 MB.');return;}if($('song-source').value.trim()&&!confirm('Substituir o texto atual pelo arquivo importado?'))return;try{const text=await f.text();if(disposed||mode!=='editor')return;let info={},title=f.name.replace(/\.[^.]+$/,''),source=text,next={shapes:{},transpose:0};if(f.name.toLowerCase().endsWith('.json')){const data=JSON.parse(text);if(data.format!=='mestre-song-arrangement'||data.version!==1||typeof data.text!=='string')throw Error();title=String(data.title||title).slice(0,120);source=data.text;info=data;next=cleanArrangement(data.arrangement);}if(source.length>100000){message('Texto muito longo: limite de 100 mil caracteres.');return;}dirty=true;back='shelf';queue=[];$('restore-song-backup').hidden=$('delete-song').hidden=true;fill(info);$('video-url').value=videoLink(info.video);$('song-source').value=source;$('song-title').value=title;$('saved-songs').value='';arrangement=next;$('transpose').value=String(next.transpose);undo=null;$('undo-arrangement').disabled=true;preview();message('Arquivo importado. Revise e salve na biblioteca.');}catch{message('Não foi possível ler o arquivo ou reconhecer seu formato.');}};
 const handleChord=e=>{if(e.target.closest('[data-close-lookup]')){$('lookup-area').replaceChildren();$('chart').focus();return;}const choose=e.target.closest('[data-use-song-shape]');if(choose){const symbol=activeSymbol||choose.dataset.primarySymbol,data=findVoicings(symbol),frets=choose.dataset.useSongShape.split(',').map(Number),shape=data.results.find(v=>v.frets.join()===frets.join())||accompanimentShape(symbol,frets);if(!shape)return;const key=songShapeKey(symbol,Number($('transpose').value));if(!displayedSymbols().some(s=>songShapeKey(s,Number($('transpose').value))===key)){message('Esse acorde não consta na leitura atual. Para mudar a harmonia, edite a cifra primeiro.');return;}const before=copy(arrangement);arrangement.shapes[key]=shape.frets;if(!dirty&&!saveArrangement()){arrangement=before;return;}undo=before;$('undo-arrangement').disabled=false;const top=$('chart').scrollTop;preview();$('chart').scrollTop=top;openDictionary(symbol);return;}
 const action=handlePrimaryButton(e,$('lookup-area'));if(action){if(action.saved)openDictionary(action.chord);return;}
 const example=e.target.closest('[data-chord-example]');if(example){openDictionary(example.dataset.chordExample);return;}const page=e.target.closest('[data-chord-page]');if(page){openDictionary(activeSymbol,Number(page.dataset.chordPage),Number(page.dataset.pageSize)||12);return;}const b=e.target.closest('[data-lookup],[data-open-chord]');if(!b)return;const symbol=b.dataset.lookup||b.dataset.openChord;$('lookup-area').replaceChildren();openPopup(symbol,b);};
 $('chart').onclick=handleChord;$('song-diagrams').onclick=handleChord;$('lookup-area').onclick=handleChord;
 $('close-chord-popover').onclick=()=>{closePopup();activeButton?.focus({preventScroll:true});};$('choose-song-shape').onclick=()=>{closePopup();openDictionary(activeSymbol);$('lookup-area').scrollIntoView({behavior:'smooth',block:'start'});};
 function keydown(e){if(e.key==='Escape'){closePopup();activeButton?.focus({preventScroll:true});}}
 document.addEventListener('keydown',keydown);
 $('adapt-song').onclick=()=>{const symbols=displayedSymbols();if(!symbols.length){message('Atualize a leitura com uma cifra que contenha acordes.');return;}proposal=proposeArrangement(symbols,$('arrangement-style').value);$('arrangement-preview').innerHTML=`<div class="note"><strong>Prévia para cavaquinho · ${proposal.choices.length} acordes com sugestões</strong><p>A letra e os símbolos serão preservados. As escolhas consideram as primeiras aparições dos acordes e preferem fundamental presente quando há posição disponível. Não avaliam a melodia nem o tom adequado à sua voz.</p>${proposal.choices.map(c=>`<p><strong>${esc(c.symbol)}</strong>: ${c.shape.frets.map(f=>f<0?'×':f).join('–')} · ${c.shape.notes.join('–')}${c.shape.omitted.length?' · omitidas: '+c.shape.omitted.map(t=>esc(t.note)).join(', '):''}</p>`).join('')}${proposal.issues.map(i=>`<p><strong>Conferir ${esc(i.symbol)}</strong>: ${esc(i.reason)}</p>`).join('')}<button type="button" class="primary" id="apply-arrangement" ${proposal.choices.length?'':'disabled'}>Aplicar estas formas na música</button></div>`;};
 $('arrangement-preview').onclick=e=>{if(e.target.id!=='apply-arrangement'||!proposal)return;const before=copy(arrangement);for(const c of proposal.choices)arrangement.shapes[songShapeKey(c.symbol,Number($('transpose').value))]=c.shape.frets;if(!dirty&&!saveArrangement()){arrangement=before;return;}undo=before;$('undo-arrangement').disabled=false;preview();};
 $('undo-arrangement').onclick=()=>{if(!undo)return;const before=copy(arrangement);arrangement={...undo,cues:arrangement.cues};if(!dirty&&!saveArrangement()){arrangement=before;return;}undo=null;$('undo-arrangement').disabled=true;$('transpose').value=String(arrangement.transpose);preview();};
 function stop(){cancelAnimationFrame(scroll);scroll=null;if($('scroll-toggle'))$('scroll-toggle').textContent='Rolar';}
 $('scroll-toggle').onclick=()=>{if(scroll){stop();return;}closePopup();const el=$('chart');if(el.scrollHeight<=el.clientHeight){message('A cifra cabe na área de leitura; não é necessário rolar.');return;}last=performance.now();let position=el.scrollTop;function tick(now){const elapsed=Math.min(now-last,100);last=now;position+=elapsed/1000*Number($('scroll-speed').value);el.scrollTop=position;if(el.scrollTop+el.clientHeight>=el.scrollHeight-1){stop();return;}scroll=requestAnimationFrame(tick);}scroll=requestAnimationFrame(tick);$('scroll-toggle').textContent='Pausar';};
 const sidebar=document.querySelector('.sidebar'),nav=sidebar.querySelector('nav');
 const menu=document.createElement('button');
 menu.className='book-menu';menu.setAttribute('aria-expanded','false');
 menu.textContent='Menu';
 menu.onclick=()=>{const expanded=nav.classList.toggle('menu-open');menu.setAttribute('aria-expanded',String(expanded));menu.textContent=expanded?'Fechar':'Menu';};
 sidebar.prepend(menu);
 let queue=[],mode='shelf',dirty=false,back='shelf',listY=0;
 function show(next){
 stop();closePopup();mode=next;
 for(const part of ['player','editor','shelf'])$(part).hidden=part!==next;
 $('song-status').textContent='';
 if(next!=='player')sync.release();
 if(next==='editor'){
 $('edit-name').textContent=$('saved-songs').value?'Editar cifra':'Nova cifra';
 $('delete-song').hidden=!$('saved-songs').value;
 }
 if(next==='player'){document.querySelector('#player .back-list').textContent=dirty?'‹ Voltar à edição':'‹ Repertório';
 const i=queue.findIndex(s=>s.id===$('saved-songs').value);
 $('transport').hidden=i<0||dirty;
 $('prev-song').disabled=i<=0;
 $('counter').textContent=(i+1)+' / '+queue.length;
 $('next-song').textContent=queue[i+1]?'Próxima · '+queue[i+1].title+' ›':'Concluir roda';
 $('prev-song').onclick=()=>openSong(queue[i-1].id,queue);
 $('next-song').onclick=()=>queue[i+1]?openSong(queue[i+1].id,queue):leave();
 $('preferences').hidden=true;
 $('settings').setAttribute('aria-expanded','false');
 $('chart').scrollTop=$('chart').scrollLeft=0;
 }
 if(next==='player')window.scrollTo(0,0);else if(next==='shelf')window.scrollTo(0,listY);
 else $('book').scrollIntoView({block:'start'});
 }
 function keyLabel(){
 const n=Number($('transpose').value),key=keyOf({key:metadata().key,arrangement:{transpose:n}});
 $('current-key').textContent=key||(n?(n>0?'+':'')+n+' st':'Tom');
 const lyricsOnly=!displayedSymbols().length;for(const id of ['up','down','current-key'])$(id).hidden=lyricsOnly;
 $('down').disabled=n<=-12;$('up').disabled=n>=12;
 $('byline').textContent=[metadata().artist,metadata().bpm&&metadata().bpm+' BPM',!displayedSymbols().length?'Letra sem acordes':!key&&'Tom a definir'].filter(Boolean).join(' · ');
 }
 function openSong(id,order){
 if(mode==='shelf')listY=window.scrollY;
 sync.release();queue=order;dirty=false;
 if(pdfUrl){URL.revokeObjectURL(pdfUrl);pdfUrl=null;$('pdf-area').replaceChildren();}
 $('song-file').value='';
 for(const d of $('editor').querySelectorAll('details'))d.open=false;
 $('saved-songs').value=id;
 if(id){$('saved-songs').dispatchEvent(new Event('change'));show('player');}
 else{clearEditor();back='shelf';show('editor');$('song-title').focus();}
 }
 function canLeave(){return !dirty||confirm('Descartar as alterações que ainda não foram salvas?');}
 function leave(){
 if(mode==='player'&&dirty){show('editor');return;}
 if(!canLeave())return;
 dirty=false;
 if(mode==='editor'&&back==='player'&&$('saved-songs').value)openSong($('saved-songs').value,queue);
 else show('shelf');
 }
 function guard(e){
 if(sync.active()&&e.target.closest('#edit,.back-list,#next-song,#prev-song,[data-view],#up,#down,#scroll-toggle,#apply-arrangement,#undo-arrangement,[data-use-song-shape]')){
 if(!sync.canExit()){e.preventDefault();e.stopPropagation();return;}
 sync.release();
 }
 
 if(e.target.closest('[data-view]')&&!canLeave()){e.preventDefault();e.stopPropagation();}
 }
 function unload(e){if(dirty||sync.pending()){e.preventDefault();e.returnValue='';}}
 document.addEventListener('click',guard,true);window.addEventListener('beforeunload',unload);
 $('editor').oninput=()=>{dirty=true;};
 document.querySelectorAll('#book .back-list').forEach(b=>b.onclick=leave);
 $('edit').onclick=()=>{if(!dirty)back='player';show('editor');};
 $('settings').onclick=()=>{
 $('preferences').hidden=!$('preferences').hidden;
 $('settings').setAttribute('aria-expanded',String(!$('preferences').hidden));
 };
 $('fontsize').oninput=e=>$('chart').style.fontSize=e.target.value+'px';
 for(const id of ['up','down'])$(id).onclick=()=>{
 $('transpose').value=String(Number($('transpose').value)+(id==='up'?1:-1));
 $('transpose').onchange();
 };
 repaint=catalog(()=>songs,openSong);
 function clearEditor(){
 stop();message('');

 fill();$('video-url').value='';$('song-title').value=$('song-source').value=$('song-file').value='';
 arrangement={shapes:{},transpose:0};$('transpose').value='0';undo=null;
 $('undo-arrangement').disabled=$('restore-song-backup').hidden=true;preview();
 };
 refresh();if(requestedSong&&songs.some(s=>s.id===requestedSong))openSong(requestedSong,[]);else if(migratedSongId&&songs.some(s=>s.id===migratedSongId)){$('saved-songs').value=migratedSongId;$('saved-songs').onchange({target:$('saved-songs')});message('Ainda bem atualizada nesta biblioteca: introdução proposta em Lá inserida; cifra anterior preservada em cópia de segurança.');}return ()=>{sync.release();menu.remove();nav.classList.remove('menu-open');document.removeEventListener('click',guard,true);window.removeEventListener('beforeunload',unload);disposed=true;cancelAnimationFrame(scroll);document.removeEventListener('keydown',keydown);if(pdfUrl)URL.revokeObjectURL(pdfUrl);};
}

