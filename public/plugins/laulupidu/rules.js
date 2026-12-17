import {tune} from '../../tunes.js'
import {lanes,run} from '../../rhythm.js'
// B894: the song and dance festival. Its song, parts and clock, without Three.js.

// "Koidu kaar", words and music written for this game.
const join=(...a)=>a.join(' | '),rest=n=>Array(n).fill('-:4').join(' | ')
const verse={
  s:'g4:1 g4:.5 a4:.5 g4:1 e4:1 | f4:1 e4:1 d4:2 | e4:1 e4:.5 f4:.5 g4:1 c5:1 | b4:1 a4:1 g4:2 | a4:1 a4:.5 b4:.5 c5:1 a4:1 | g4:1 e4:1 c4:1 e4:1 | f4:1 e4:1 d4:1 d4:1 | c4:4',
  a:'e4:2 e4:1 c4:1 | d4:2 b3:2 | c4:2 e4:2 | d4:1 f4:1 d4:2 | f4:2 f4:2 | e4:2 c4:2 | d4:1 c4:1 b3:2 | c4:4',
  t:'c4:2 c4:1 g3:1 | b3:2 g3:2 | g3:2 c4:2 | b3:1 c4:1 b3:2 | a3:2 c4:1 a3:1 | c4:2 g3:2 | a3:1 g3:1 f3:2 | e3:4',
  b:'c3:2 c3:2 | g2:2 g2:2 | c3:2 c3:2 | g2:1 a2:1 b2:2 | f2:2 f2:2 | c3:2 a2:2 | g2:2 g2:2 | c3:4',
}
const chorus={
  s:'c5:1.5 c5:.5 e5:1 c5:1 | a4:1.5 a4:.5 c5:2 | g4:1 g4:1 c5:1 d5:1 | e5:2 d5:2 | c5:1.5 c5:.5 e5:1 c5:1 | f5:1 e5:1 d5:1 c5:1 | b4:1 a4:1 g4:1 b4:1 | c5:4',
  a:'a4:1.5 a4:.5 a4:1 a4:1 | f4:1.5 f4:.5 f4:2 | e4:1 e4:1 g4:1 g4:1 | g4:2 g4:2 | a4:1.5 a4:.5 a4:1 a4:1 | a4:1 a4:1 f4:1 f4:1 | g4:1 f4:1 d4:1 g4:1 | e4:4',
  t:'e4:2 e4:2 | c4:2 a3:2 | c4:2 e4:2 | c4:2 b3:2 | e4:2 c4:2 | c4:2 a3:2 | d4:2 b3:1 d4:1 | g3:4',
  b:'a2:2 a2:2 | f2:2 f2:2 | c3:2 c3:2 | c3:2 g2:2 | a2:2 a2:2 | f2:2 f2:2 | g2:2 g2:1 g2:1 | c3:4',
}
const whole=v=>join(rest(2),verse[v],chorus[v],verse[v],chorus[v])
const step='kick:1 hat:1 kick:1 snare:1',skip='kick:.5 hat:.5 kick:1 hat:.5 kick:.5 snare:1',turn='tom:2 snare:1 snare:1'
const round=n=>join(n,n,n,turn,n,n,n,turn)
const chords={C:'c3:1 e4+g4:1 g2:1 e4+g4:1',G:'g2:1 d4+g4:1 d3:1 d4+g4:1',F:'f2:1 c4+f4:1 c3:1 c4+f4:1',A:'a2:1 c4+e4:1 e3:1 c4+e4:1'}
const play=text=>[...text].map(c=>chords[c]).join(' | ')
export const song=tune(100,[
  ['sopran',.085,whole('s')],['alt',.075,whole('a')],['tenor',.08,whole('t')],['bass',.1,whole('b')],
  ['steps',.1,join(rest(2),round(step),round(skip),round(step),round(skip))],
  ['accordion',.05,play('CG'+'CGCGFCGC'+'AFCGAFGC'+'CGCGFCGC'+'AFCGAFGC')],
])
export const title='Koidu kaar'
const words=['Tuul tõuseb üle linna,','taevas valgeks läeb.','Jäta tõuks nüüd sinna,','laul on see, mis jääb.']
const refrain=['Laula, laula, et kaar kaasa kõlaks,','laula, laula, kuni päike tõuseb.','Käsi käes ja samm on kerge,','täna oleme kõik koos.']
// The line being sung t seconds into the song: two bars each, after two bars of introduction.
export function lyric(t){
  const i=Math.floor((t*song.bpm/60-8)/8);if(i<0||i>=16)return ''
  return [words,refrain][Math.floor(i/4)%2][i%4]
}

// Four voices stand under the arch from left to right as the hill sees them, dancers on the square.
export const parts=[
  {id:'sopran',name:'Sopran'},{id:'alt',name:'Alt'},{id:'tenor',name:'Tenor'},{id:'bass',name:'Bass'},
  {id:'steps',name:'Tants',moves:['VASAK','PLAKS','PAREM','KEERUTA']},
]
export const partOf=id=>parts.find(p=>p.id===id)
export const begin=(id,from=0)=>run(lanes(song,id),from)
// The note everyone tunes to: the first one of each voice.
export const firstNote=id=>song.notes.find(n=>n.voice===id)?.n
// Letters as choirs here read them: the note below C is H.
export const letter=n=>['C','C♯','D','D♯','E','F','F♯','G','G♯','A','B','H'][n%12]

// The festival starts on every full and half hour by the clock all players share, in seconds.
export const every=1800,lead=8
export const nextFestival=now=>Math.ceil((now+.001)/every)*every
// The song that is on or about to start: a festival, or a rehearsal somebody started.
export function current(now,rehearsal){
  for(const start of [Math.floor(now/every)*every,nextFestival(now)])if(now>start-lead-.5&&now<start+song.seconds+2)return {start,festival:true}
  return rehearsal&&now>rehearsal-lead-1&&now<rehearsal+song.seconds+2?{start:rehearsal,festival:false}:null
}
// A rehearsal must be over before the next festival calls people to their places.
export const mayRehearse=now=>!current(now)&&nextFestival(now)-now>song.seconds+lead*2+10
export const tuning=[-6,-3] // the first note sounds between these seconds
// When everybody in the city hears about it, in seconds before the start.
export const calls=[180,30]
export const callText=s=>'Laulupidu algab '+(s>=60?Math.round(s/60)+' min':s+' s')+' pärast Lauluväljakul · leiad selle kaardilt (M)'

export const pay=percent=>percent<20?0:10+Math.round(percent/5)
const steps=[[1,'Uus laulja'],[3,'Koorilaulja'],[6,'Kaare all kodus'],[12,'Laulupeo legend']]
export const rank=n=>steps.findLast(([least])=>n>=least)?.[1]||'Pealtvaataja'
export const toNext=n=>{const s=steps.find(([least])=>least>n);return s?s[0]-n:0}
