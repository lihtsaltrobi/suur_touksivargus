// B1595: a summer house (suvila) by the beach promenade at Võsu, Lääne-Viru (Karl #21235), where a made-up band,
// Pudelipost, records in a home studio seen through the window, drinks the made-up Laineviin at the yard table and
// now and then comes out to throw hoops at the yard basket. The band, its people, its song and the vodka label are
// invented for the game. The player can challenge Liis, the bassist, at "viis miinust" on exactly the rules of the
// Varbola court (plugins/horse/rules.js court(), played by horse-court.js); a win puts the player's name in the
// band's next song. Pure rules, so node tests can import them; vosu-art.js builds the house, vosu.js plays it.
// Their lines are voiced (tools/voice-lines.mjs lists `voiced`, each with its speaker's voice).
import {project} from './projection.js'
import {court} from './plugins/horse/rules.js'
import {dayOf} from './varbola-court-rules.js'
import {earn} from './earn.js'

// The plot: the grass between Ranna tänav and the houses to its east, just south of the beach promenade (OSM footway,
// paving stones, in server/rural.bin tile 230,-56; © OpenStreetMap contributors, ODbL 1.0), about 59.5780 N 25.9599 E.
// The frame: u along the promenade to the east (it runs 8° north of east here), v across it, +v inland (south).
export const centre=project([25.95995,59.57803])
const C={x:centre[0],z:centre[1]},th=8*Math.PI/180,U=[Math.cos(th),-Math.sin(th)],V=[-U[1],U[0]]
export const frame={...C,a:Math.atan2(-U[1],U[0])}
export const world=(u,v)=>({x:C.x+u*U[0]+v*V[0],z:C.z+u*U[1]+v*V[1]})
export const local=(x,z)=>{const dx=x-C.x,dz=z-C.z;return {u:dx*U[0]+dz*U[1],v:dx*V[0]+dz*V[1]}}
export const owns=(t,x=C.x,z=C.z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
export const clear=[C.x,C.z,24] // trees, benches and parked scooters keep off the plot
export const built=180

// ---- The suvila: one storey of painted boards under a gable roof (ridge along u), the studio window and the door in
// the wall to the yard (-v). Inside: the studio, foam on the walls.
export const house={u0:7.5,u1:16.5,v0:2.8,v1:9.2,h:2.7,ridge:1.7,wall:.15}
export const window_={u0:8.6,u1:12.4,y0:.95,y1:2.25}
export const door={u0:13.9,u1:14.9,h:2.05}
export const studio={drums:{u:10.3,v:7.6},keys:{u:12.4,v:4.3},mic:{u:10.4,v:4.4},amp:{u:8.4,v:8.4},desk:{u:15,v:7.6}}
// The yard table and its two benches, the Laineviin on it.
export const table={u:3,v:-.2,w:1.9,d:.85,h:.76}
export const bottles=[[-.6,-.15,1],[-.32,.12,1],[-.05,-.1,0],[.28,.16,1],[.55,-.05,1],[.8,.2,0]] // [du,dv,standing]
export const crate={u:4.6,v:1.1}
// The basket on its pole at the west end of the yard, the board facing east over the grass.
export const pole={u:-12,v:-2},reachOut=1.2,rimHeight=3.05
export const hoop={u:pole.u+reachOut,v:pole.v}
export const rim=(()=>{const q=world(hoop.u,hoop.v);return {x:q.x,y:rimHeight,z:q.z}})()
// The yard's grass for the match, and the bot's spots [du,dv] from the rim, on it.
export const yard={u0:-16,u1:0,v0:-10,v1:6}
export const onYard=({u,v},m=0)=>u>yard.u0+m&&u<yard.u1-m&&v>yard.v0+m&&v<yard.v1-m
const ring=[[2.2,0],[4.2,0],[4.2,-2.4],[4.2,2.4],[3,3.6],[6.2,0],[4.6,-4.4],[1.2,4.2]]
export const spotsUV=ring.map(([du,dv])=>({u:hoop.u+du,v:hoop.v+dv}))
export const spots=spotsUV.map(q=>world(q.u,q.v))
// The match: the shared court of plugins/horse/rules.js with Liis as the bot, the same throw, gold spot and minuses.
export const match=court({rim,spots,bot:'liis',keep:q=>onYard(local(q.x,q.z),.3)})
export const waitSpot=world(-3,4)
export const talkSpot=world(6.4,.6),reach=3

// ---- The band. Made up: the name, the people, the song. Pudelipost: a message in a bottle, which is also what they drink.
export const band='Pudelipost',vodka='Laineviin'
export const members=[
  {id:'kriss',name:'Kriss',role:'laul ja kitarr',voice:'m',look:3,profile:{model:0,skin:2,hair:1,hairColor:3,gear:0,bag:3,jewel:0,fit:[1,4,1,2,1,2]}},
  {id:'liis',name:'Liis',role:'bass',voice:'w',look:1,profile:{model:1,skin:0,hair:3,hairColor:5,gear:0,bag:3,jewel:0}},
  {id:'marko',name:'Marko',role:'trummid',voice:'m2',look:2,profile:{model:0,skin:0,hair:0,hairColor:1,gear:3,bag:3,jewel:0}},
  {id:'siim',name:'Siim',role:'klahvpillid',voice:'m2',look:0,profile:{model:0,skin:1,hair:2,hairColor:0,gear:0,bag:3,jewel:0}},
]
export const memberOf=id=>members.find(m=>m.id===id)
// Where each one is: in the studio while they record (facing the window), round the table or at the basket on a break.
export const inside={kriss:{u:10.4,v:4.9,pose:'guitar'},liis:{u:8.7,v:5.6,pose:'guitar'},marko:{u:10.3,v:8.2,pose:'drums'},siim:{u:12.4,v:4.9,pose:'keys'}}
export const onBreak={kriss:{u:-7,v:-1.4},siim:{u:-6.4,v:1.2},liis:{u:2.2,v:-1.75},marko:{u:3.6,v:1.5}}
// While the player plays Liis, Kriss and Siim step off the court to watch from its south side.
export const watch={kriss:{u:-8.4,v:5.3},siim:{u:-6.4,v:5.6}}
export const doorStep={u:(door.u0+door.u1)/2,v:house.v0-.7}
// Those bound west of the table go round its north side, by this point, to and from the door.
export const gate={u:6,v:-3.2},byGate=['kriss','siim','liis']

// ---- Time: the server clock in seconds. Every 7 minutes they record for 5 and take a 2-minute break in the yard.
export const period=420,recording=300
export function phase(t){
  const into=((t%period)+period)%period
  return into<recording?{kind:'rec',into,left:recording-into,start:t-into}:{kind:'break',into:into-recording,left:period-into,start:t-into+recording}
}
// On a break Kriss and Siim throw hoops in turns from where they stand, one throw every `every` seconds; whether it goes
// in comes from the throw's number, so every player sees the same. u: how far the ball is on its way (null: in the hand).
export const every=3.4,flight=1.1
const mix=k=>{const s=Math.sin(k*91.7+13.1)*43758.5;return s-Math.floor(s)}
export function breakThrow(into){
  const k=Math.floor(into/every),t=into-k*every
  return {k,who:k%2?'siim':'kriss',made:mix(k)<.55,u:t<flight?t/flight:null}
}

// ---- The song, "Laineviin ja liiv" (made up), on the stage bus: 112 bpm, E minor, Em C G D, a strummed guitar, bass,
// keys and drums, the tune sung "aa" from the fifth bar. 32 bars, then 4 quiet ones while they talk it over.
export const bpm=112,step=15/bpm,bars=36,playBars=32
const chords={Em:[52,55,59,64],C:[48,52,55,60],G:[43,50,55,59],D:[50,54,57,62]},roots={Em:40,C:36,G:43,D:38},prog=['Em','C','G','D']
// The tune: [step in the bar, midi, sixteenths] over two bars, the second answering the first.
const tune=[[[0,71,4],[4,71,2],[6,69,2],[8,67,4],[12,66,4]],[[0,64,6],[6,66,2],[8,67,4],[12,69,4]],
  [[0,71,4],[4,74,2],[6,72,2],[8,71,4],[12,69,4]],[[0,67,8],[8,66,4],[12,64,4]]]
export function beat(n){
  if(n<0)return []
  const k=n%16,bar=Math.floor(n/16)%bars,out=[]
  if(bar>=playBars)return out
  const c=prog[bar%4],intro=bar<4,end=bar===playBars-1
  if(k===0||k===8||k===10&&!intro)out.push({v:'kick',g:.5})
  if(!intro&&(k===4||k===12))out.push({v:'snare',g:.32})
  if(k%2===0)out.push({v:'hat',g:k%4?.05:.08})
  if(k===0||k===6||k===10||k===14)out.push({v:'pluck',n:chords[c],d:k?4:6,g:.12,strum:.012})
  if(k===0||k===8||(!intro&&k===14))out.push({v:'bass',n:roots[c],d:k===14?2:5,g:.32})
  if(!intro&&k===0&&bar%2===0)out.push({v:'pad',n:chords[c].map(m=>m+12),d:32,g:.04})
  if(!intro&&!end)for(const [s,m,d] of tune[bar%4])if(s===k)out.push({v:'voice',n:m,d,g:.12})
  return out
}
export const songStart=t=>phase(t).start // the song starts with the recording, on the shared clock
// Loudness out in the yard, through the walls: full by the window, gone at `hearing` metres.
export const hearing=55
export const level=d=>d>=hearing?0:Math.min(1,(1-d/hearing)**1.6*1.25)
// The words sung over Kriss's head, a line every 4 bars once the tune comes in.
export const lyrics=['♪ Laineviin ja liiv, öö on pikk ja soe ♪','♪ Pudel liival, sõnum sees ♪',
  '♪ Võsu tuled kustuvad, meie mitte ♪','♪ Homme hommikul ei mäleta keegi ♪']
export const nameLine=n=>'♪ '+n+', su vise on täpsem kui meie rütm ♪'
export function lyricAt(into,named=''){
  const bar=Math.floor(into/(16*step))%bars
  if(bar<4||bar>=playBars)return ''
  const i=Math.floor((bar-4)/4)
  return named&&i%2===1?nameLine(named):lyrics[i%lyrics.length]
}

// ---- What they say. Bubbles on a break: one of them every few seconds while the player is near.
export const banter={
  kriss:['Veel üks võte ja siis ujuma.','See refrään vajab rohkem kajakaid.','Võsu on nagu Malibu, ainult külmem.'],
  siim:['Mu süntesaator kardab liiva.','Laineviin on meie ainus sponsor.','Kes viimase korvi viskab, see toob jääd.'],
  liis:['Bass oli täna nii madal, et naabri kass kolis ära.','Ärge jooge kogu Laineviina ära, meil on veel kolm lugu.','Viis miinust, kes julgeb?'],
  marko:['Trummid kõlavad suvilas paremini kui stuudios.','Ma lõin taldriku jälle katki.'],
}
export const speakEvery=6,hail=14
// The match: Liis talks; Kriss adds a word at the end.
export const say={
  invite:['liis','Tere! Meie oleme Pudelipost. Viskame viis miinust? Kui võidad, laulame sinust järgmise loo.'],
  busy:['kriss','Psst, me salvestame! Aga viis miinust jõuab alati. Liis tuleb välja.'],
  again:['liis','Sinust on laul juba kirjas. Aga visata võib ikka, niisama.'],
  start:['liis','Hea küll, mina viskan teisena. Sina alustad.'],
  win:['liis','Said mu kätte! Sinust tuleb meie järgmise loo refrään.'],
  winToo:['kriss','Kirjutan su nime kohe vihikusse. Riimub vist sõnaga Võsu.'],
  lose:['liis','Ha-haa! Viis miinust! Tahad revanši?'],
  loseToo:['kriss','Sellest teeme ka laulu. Kurva laulu.'],
  rematch:['liis','Revanš? Pudel on veel pooleldi täis.'],
}
// Every line they say aloud, for the voice clips, with the speaker's voice.
export const voiced=[...Object.entries(banter).flatMap(([id,list])=>list.map(text=>({voice:memberOf(id).voice,text}))),
  ...Object.values(say).map(([id,text])=>({voice:memberOf(id).voice,text}))]
export const lineAt=(list,n)=>list[((n%list.length)+list.length)%list.length]

// ---- The reward: once a city day a win pays and puts the player's name in the song (sung on the next recordings).
export const pay=25
export const fresh=()=>({won:-1,song:''})
export function revive(s){
  const o=fresh()
  if(!s||typeof s!=='object')return o
  if(Number.isSafeInteger(s.won))o.won=s.won
  if(typeof s.song==='string')o.song=s.song.slice(0,24)
  return o
}
export {dayOf}
export const paid=(s,day)=>s.won===day
// A won match: the money once a day, and the name in the song from now on.
export function won(s,stats,day,name){
  s.song=String(name||'sõber').slice(0,24)
  if(paid(s,day))return 0
  s.won=day;earn(stats,pay,'vosu')
  return pay
}
