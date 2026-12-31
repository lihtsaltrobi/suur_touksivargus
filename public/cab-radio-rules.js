// B2114: what the radio in a lorry's cab plays: three made-up stations with tunes of our own (bar-music.js song), a host's dry line between
// them, and news of the road that is true (the forecast, the rush hour, the way to go). Everybody hears the same bar: the server's clock. Pure.
import {song} from './bar-music.js'
import {rush} from './jams-rules.js'

const on=(s,...l)=>l.includes(s)
const humppa=(s,c)=>[...on(s,0,8)?[{v:'bass',n:c.r-12+(s?7:0),d:3,g:.24}]:[],...on(s,4,12)?[{v:'pluck',n:c.n,d:3,strum:.008,g:.055},{v:'hat',g:.08}]:[]]
const soft=(s,c)=>[...s===0?[{v:'pad',n:c.n,d:16,g:.045},{v:'bass',n:c.r-12,d:10,g:.17}]:[],...on(s,3,6,10,14)?[{v:'keys',n:c.n[(s>>1)%3]+12,g:.03}]:[],...on(s,4,12)?[{v:'hat',g:.035}]:[]]
const drive=(s,c)=>[...on(s,0,6,8)?[{v:'kick',g:.6}]:[],...on(s,4,12)?[{v:'snare',g:.2}]:[],...s%2===0?[{v:'hat',g:.07},{v:'bass',n:c.r-12,d:2,g:.22}]:[],...on(s,0,6,10)?[{v:'pluck',n:[c.r,c.r+7,c.r+12],d:5,g:.06}]:[]]
export const stations=[
  {id:'korval',name:'Raadio Kõrvaltee',host:'Aksel',songs:{
    porilaud:song(112,'G C D G Em C D G','b4:2 d5:2 g5:4 d5:2 b4:2 g4:4 c5:2 e5:2 g5:4 e5:4 c5:4 d5:2 f#5:2 a5:4 f#5:2 d5:2 a4:4 b4:4 d5:4 g4:8',{v:'whistle',g:.08,every:2,beat:humppa}),
    kruus:song(96,'C F C G C F G C','e4:4 g4:4 c5:6 a4:2 a4:4 c5:4 a4:8 g4:4 e4:4 g4:6 e4:2 d4:12 -:4',{v:'pluck',g:.1,every:2,beat:humppa})},
    says:['Kes veel magab, sellel on õigus. Kes veel sõidab, sellel on koorem.','Kuulaja küsib, kas otsetee tasub ära. Ei tasu. Küsis see, kes juba kraavis on.','Järgmine lugu on kõigile, kelle kohv on külm ja maandumine pehme.','Meie stuudio aknast paistab üks kuusk. Seis on muutumatu.','Naabri koer kuulas eile terve saate ära. Aitäh, Pontu.']},
  {id:'sirge',name:'Öine Sirge',host:'Leelo',songs:{
    valge:song(74,'Am F C G','e5:6 d5:2 c5:8 a4:12 -:4 g4:6 a4:2 c5:8 b4:12 -:4',{v:'keys',g:.07,every:2,beat:soft}),
    udu:song(66,'Dm A F C','f4:8 a4:8 e4:12 -:4 c5:6 a4:2 f4:8 g4:12 -:4',{v:'voice',g:.045,every:3,beat:soft})},
    says:['Kui tee on sirge ja mõte ka, siis on kõik hästi.','Sina seal, kes sa praegu kiirusemõõdikut vaatasid: tubli.','Üks põder seisab metsa ääres ja kuulab ka. Las ta seisab.','Vaikus on ka muusika, aga selle eest autoritasu ei maksta.','Meil on stuudios üks lamp ja üks tee. Tee on piparmündiga.']},
  {id:'mutter',name:'Raadio Kuuskantmutter',host:'Tarvo',songs:{
    haagis:song(128,'E E G A E E B A','e4:2 e4:2 g4:2 e4:2 a4:4 g4:4 e4:2 e4:2 g4:2 e4:2 b4:4 a4:4',{v:'voice',g:.075,every:4,beat:drive}),
    diisel:song(118,'A C G D','a4:3 a4:3 c5:2 a4:8 g4:3 g4:3 a4:2 g4:4 e4:4',{v:'pluck',g:.1,every:2,beat:drive})},
    says:['Kui midagi logiseb, keera raadio kõvemaks. See on ametlik nõuanne.','Kümnene võti on jälle kadunud. Kui leiad, siis sa valetad.','Lugu kestis kolm minutit, kitarri häälestamine kaks päeva.','Täna on eetris kõik, mis käima läks.','Reklaami meil ei ole. Keegi pole küsinud.']}
]
// One turn of a station: a tune, then its host.
export const TURN=78,PLAY=66
const fold=(n,k)=>((n%k)+k)%k
// What station i has at a moment (seconds of the server's clock): {song, key, from, n, talks}. The stations do not talk at the same time.
export function onAir(i,now){
  const s=stations[i],off=i*26,n=Math.floor((now+off)/TURN),from=n*TURN-off,ids=Object.keys(s.songs),id=ids[fold(n,ids.length)]
  return {song:s.songs[id],key:s.id+':'+id+':'+n,from,n,talks:now-from>=PLAY}
}
export const nextStation=i=>i>=stations.length-1?-1:i+1
// True words about the road, or '': rain, later: the forecast's 0..1 now and in some minutes; left: metres to go; to: the place ("Tartusse").
export function road({rain=0,later=0,snow=false,minutes=720,weekend=false,left=null,to=''}={}){
  const what=snow?'lund':'vihma',out=[]
  if(rain>.2)out.push(later<.08?`Praegu sajab ${what}, aga varsti jääb järele.`:`Sajab ${what} ja sajab edasi. Hoia pikemat vahet.`)
  else if(later>.2)out.push(`Varsti hakkab ${what} sadama. Kes pesu õues kuivatab, see teab nüüd.`)
  if(!weekend&&rush(minutes)>.5)out.push('Linnas on tipptund. Suurtel teedel seistakse, väikestel vaadatakse, kuidas seistakse.')
  if(left>3000&&to)out.push(`Kes sõidab ${to}: jäänud on ${Math.round(left/1000)} kilomeetrit ja teeservas ootab pirukas.`)
  return out
}
// What the host says in turn n: every other time the road, if there is something to say of it.
export function line(i,n,about={}){
  const s=stations[i],news=road(about),text=news.length&&fold(n,2)===0?news[fold(n>>1,news.length)]:s.says[fold(n*3+i,s.says.length)]
  return s.host+': „'+text+'“'
}
