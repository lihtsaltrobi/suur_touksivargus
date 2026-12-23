// B1011 (andres #19665): two grown men on the platforms of Balti jaam are out of cigarettes. A packet from Alma äri
// round the corner makes them so happy that they sing the Estonian anthem, in Russian. Pure rules.
import {notes,length} from './flag-rules.js'

export const price=5,audible=70,name='Jaama mehed'
// Where the packet is sold: before the door of Alma äri (shop-rules.js).
export const wants='Kas suitsu on? Üks pakk, muidu ei jaksa rongi oodata.'
export const warning='Pakil on kiri: suitsetamine kahjustab sind ja su sõpru.'
// The words are this game's own, after the first verse; the tune is Pacius' of 1848 (flag-rules.js). note: with which
// note of it the line begins.
export const lines=[
  {note:0,text:'Моя отчизна, радость, свет,'},
  {note:8,text:'прекрасна ты, как май!'},
  {note:14,text:'На всей земле мне места нет,'},
  {note:24,text:'ищи хоть сто, хоть двести лет,'},
  {note:34,text:'что сердцу было бы родней,'},
  {note:42,text:'чем ты, любимый край!'}
]
// They breathe in for a moment before the first note.
export const breath=1.2,rest=20
// t: seconds since the packet was handed over. Which line is being sung, -1 when none is.
export function lineAt(t){
  const at=t-breath
  if(!(at>=0&&at<length))return -1
  let i=0;while(i+1<lines.length&&notes[lines[i+1].note].at<=at)i++
  return i
}
export const singing=t=>t>=0&&t<breath+length
// Whether they may sing again: not over their own song, nor at once after it.
export const ready=t=>!(t>=0&&t<breath+length+rest)
export const loudness=d=>Math.max(0,Math.min(1,(audible-d)/(audible-8)))**2
// The two voices of a note: one man an octave under the tune, the other two, a hair late and a hair flat.
export const voices=n=>[{n:n.note-12,late:0,level:.13},{n:n.note-24-.12,late:.045,level:.12}]
// An event of another player, {anthem:t} with the shared time it began, counts while it is still going on.
export const heardAt=(e,now)=>Number.isFinite(e?.anthem)&&now-e.anthem>-2000&&singing(Math.max(0,(now-e.anthem)/1000))?e.anthem:null
// The errand: 'ask' until one agrees, 'buy' until the packet is paid for, 'bring' until it is handed over.
export const objective=(step,d)=>step==='buy'?'Osta Alma ärist pakk suitsu · €'+price+' · '+d:step==='bring'?'Vii suits Balti jaama meestele · '+d:''
