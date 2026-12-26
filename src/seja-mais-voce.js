const song={
 id:'grupo-raca-seja-mais-voce',
 title:'Seja Mais Você',artist:'Grupo Raça',
 video:'https://www.youtube.com/watch?v=H268fuhajsQ',
 key:'',bpm:null,arrangement:{transpose:0,shapes:{}},
 text:`Se o teu amor fosse maior
Melhor seria o teu viver
E esquecer o amor menor
Seria fácil pra você
E aquela dor que hoje ainda te alucina
E faz temer a vida

Se alguém viesse perguntar
Você iria responder
Ela já foi esquecida
Se alguém viesse perguntar
Você iria responder
Ela já foi esquecida

No teu coração habitaria a paz
E a tua paixão sempre querendo mais
Quando se é feliz
A gente só pensa em amar
É o teu desejo quem diz
Que o teu grande amor ainda pode aumentar

Então se fechar pra que?
Seja mais você
Peço por favor
Solte o seu amor
Pra sorrir depois
E pra ser sincero tudo o que mais quero
É enfim nós dois

Então se fechar pra que?
Seja mais você
Peço por favor
Solte o teu amor
Pra sorrir depois
E pra ser sincero tudo que mais quero
É enfim nós dois

No teu coração habitaria a paz
E a tua paixão sempre querendo mais
Quando se é feliz
A gente só pensa em amar
É o teu desejo quem diz
Que o teu grande amor ainda pode aumentar

Então se fechar pra que?
Seja mais você
Peço por favor
Solte o seu amor
Pra sorrir depois
E pra ser sincero tudo o que mais quero
É enfim nós dois

Laia lalaia laia
Lalaia laia
La laia laia
Lalaia laia
La laia laia
E pra ser sincero tudo que mais quero
É enfim nós dois
É enfim nós dois`
};
export function installLyrics(storage){
 const key='mestre-songbook-v1',flag='added:'+song.id;
 try{
  const songs=JSON.parse(storage.getItem(key)??'[]');
  if(!Array.isArray(songs))return null;
  const match=songs.find(s=>s?.id===song.id||s?.video===song.video&&s?.text?.trim());
  if(match)return match.id;
  if(storage.getItem(flag))return null;
  storage.setItem(key,JSON.stringify([...songs,song]));
  storage.setItem(flag,'1');
  return song.id;
 }catch{return null;}
}
