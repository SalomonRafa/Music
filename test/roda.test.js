import test from 'node:test';
import assert from 'node:assert/strict';
import {keyOf,sequence,mountStudies} from '../src/roda.js';
import {parseChord,tuning} from '../src/chords.js';
test('Tom tocado, equivalências e legado sem tom',()=>{
 assert.equal(keyOf({key:'C',arrangement:{transpose:-2}}),'Bb');
 assert.equal(keyOf({key:'F#m',arrangement:{transpose:2}}),'Abm');
 assert.equal(keyOf({key:'G#m'}),keyOf({key:'Abm'}));
 assert.equal(keyOf({}),'');
});
test('Ignora cabeçalho e preserva repetições, baixo e ordem',()=>{
 assert.deepEqual(sequence({text:'Tom: C\n[C/E]texto [G7]a\nC',arrangement:{transpose:2}}),['D/F#','A7','D']);
 assert.deepEqual(sequence({text:'G7 C G7'}),['G7','C','G7']);
});
test('Diagramas do diminuto conferem nas quatro cordas',()=>{
 for(const start of [3,6]){
 const notes=[0,1,0,3].map((n,i)=>(tuning[i]+n+start)%12);
 assert.deepEqual(notes.sort(),parseChord('G#dim7').tones.map(t=>t.pc).sort());
 }
});
test('Estudos abrem e pontuam uma troca transposta',()=>{
 const dom={},db={'mestre-songbook-v1':JSON.stringify([{id:'id',title:'Treino',text:'C G7',arrangement:{transpose:2}}])};
 globalThis.document={getElementById:id=>dom[id]??={value:''}};
 globalThis.localStorage={getItem:k=>db[k],setItem:(k,v)=>db[k]=v};
 mountStudies();assert.match(dom.lesson.innerHTML,/Pestana na 6ª/);
 dom['study-song'].value='0';dom.pair.value='0';dom['study-song'].onchange();
 assert.match(dom.pair.innerHTML,/D → A7/);
 assert.doesNotMatch(dom.lesson.innerHTML,/Omissões/);
 dom.lesson.onclick({target:{dataset:{score:'4'}}});assert.match(dom.feedback.textContent,/4\/5/);
});
