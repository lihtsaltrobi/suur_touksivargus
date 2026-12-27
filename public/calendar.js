// B2025: the game's date on the screen (calendar-rules.js): beside the clock, on the phone, and who has a set of clothes
// for the new season (season-wear.js) is in it when the season changes. The season itself is changed by climate.js.
import {dateAt,dateText} from './calendar-rules.js'
import {onSeason} from './season.js'
import {sets,wearing} from './season-wear.js'
import {clothesOf} from './season-wear-rules.js'
import {onSetup,onFrame,testApi,p,net,inTime} from './game.js'

const make=(id,before)=>{const el=document.createElement('time');el.id=id;before.before(el);return el}
let bar=null,own=null,second=0
onSetup(()=>{
  const clock=document.getElementById('clock'),phone=document.getElementById('phoneClock')
  if(clock){bar=make('date',clock);bar.lang='et';bar.title='Kuupäev mängus'}
  if(phone){own=document.createElement('small');own.id='phoneDate';own.lang='et';const cell=document.createElement('span');phone.before(cell);cell.append(phone,own)} // one cell of the status row
})
onFrame(311,()=>{
  const now=net.now()/1000,s=Math.floor(now);if(s===second)return inTime(s+1-now)
  second=s
  const text=dateText(dateAt(s*1000))
  for(const el of [bar,own])if(el&&el.textContent!==text)el.textContent=text
})
let worn=sets()
onSeason(()=>{
  // Only clothes: the hair and the gym stay. With no sets the clothes are the same all year.
  const had=Object.keys(worn).length;worn=sets()
  if(!p.profile||!had&&!Object.keys(worn).length)return
  let base=null;try{base=JSON.parse(localStorage.getItem('appearance'))}catch{}
  if(!base)return
  p.profile={...p.profile,...clothesOf(wearing(base))};net.update()
})
testApi({calendar:{get date(){return dateAt(net.now())}}})
