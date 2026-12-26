import test from 'node:test';
import assert from 'node:assert/strict';
import {renderChart,chartRows} from '../src/lyrics.js';
import {validTimes,cueAt} from '../src/cues.js';
test('alinha por coluna, preserva a letra após transpor',()=>{
 const s='C       G7\nEm cada passo';
 assert.deepEqual(chartRows(s)[0].segments.map(p=>p.value||p.symbol),['C','Em cada ','G7','passo']);
 assert.match(renderChart(s,1),/Ab7<\/button><span class="lyric-text">passo/);
});
test('sílabas, repetições e texto seguro',()=>{
 const html=renderChart('[C]ca[C]sa <img>');
 assert.equal(html.match(/data-cue=/g).length,2);assert.ok(html.includes('&lt;img&gt;'));
 assert.ok(!renderChart('Em casa').includes('data-cue'));
});
test('intro sem letra e linha com tabulação',()=>{
 assert.equal(chartRows('C G\nF C').length,2);
 assert.equal(chartRows('D\tA\nUm  som')[0].segments.at(-1).value,'som');
});
test('tempo de entrada, pausa e busca para trás',()=>{
 const a=[0.1,1,4];assert.deepEqual([0,1,2,4,0.5].map(t=>cueAt(a,t)),[-1,1,1,2,0]);
 for(const x of [[-1],[0,0],[1,0],[null],[1,2,3,4]])assert.deepEqual(validTimes(x,3),[]);
});
import {videoLink} from '../src/lyrics.js';
test('compassos com colchetes ficam na mesma linha',()=>{
 const html=renderChart('[C] | [G7] |');
 assert.match(html,/instrumental/);assert.doesNotMatch(html,/lyric-word/);
 assert.equal(html.match(/data-cue=/g).length,2);
});
test('links de vídeo são normalizados e limitados ao YouTube',()=>{
 assert.equal(videoLink('https://youtu.be/abc12345678?t=27&si=teste'),'https://www.youtube.com/watch?v=abc12345678&t=27');
 for(const invalid of ['javascript:alert(1)','https://youtube.com.example.org/watch?v=abc12345678','https://youtube.com/playlist?list=123'])assert.equal(videoLink(invalid),'');
});
import {installLyrics} from '../src/seja-mais-voce.js';
test('a letra entra uma vez, sem apagar edições ou reinserir após exclusão',()=>{
 const k='mestre-songbook-v1',m=new Map(),store={getItem:x=>m.get(x),setItem:(x,y)=>m.set(x,y)};
 const id=installLyrics(store),songs=JSON.parse(m.get(k));
 assert.equal(songs[0].id,id);assert.doesNotMatch(renderChart(songs[0].text),/data-cue=/);
 assert.equal(songs[0].text.split('\n').filter(Boolean).length,53);
 songs[0].text='edição';m.set(k,JSON.stringify(songs));installLyrics(store);
 assert.deepEqual(JSON.parse(m.get(k)),songs);
 m.set(k,'[]');installLyrics(store);assert.equal(m.get(k),'[]');
});
