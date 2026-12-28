// B1144, B1145: the driving aids (ABS, traction and stability control) as a row in the settings (H), like the
// aim assist: off, normal (the car as it always drove) or strong. Kept in this browser; motion.js reads aid.level.
import {levels,labels,known} from './driving-aids-rules.js'
import {setting} from './settings-list.js' // B2040
import {aid} from './motion.js'
import {testApi} from './game.js'

try{aid.level=known(localStorage.getItem('aids'))}catch{}
export function choose(l){
  aid.level=known(l)
  try{localStorage.setItem('aids',aid.level)}catch{}
}
setting({id:'aids',tab:'juhtimine',order:10,name:'Sõiduabi',help:'ABS, veojõu- ja stabiilsuskontroll. Väljas libiseb auto kergemini.',
  items:levels.map(l=>[l,labels[l]]),now:()=>aid.level,pick:choose,reset:()=>choose(null)})
testApi({aids:{get level(){return aid.level},choose}})
