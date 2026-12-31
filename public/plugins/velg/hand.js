// B2232: a car mended by one's own hands: five moves, each with a mark that goes to and fro in the prompt (the swing of laks-job-rules.js): E as it
// passes the middle. Three keys to learn less: the same on the keyboard, under a finger and on a controller. A miss costs time, two in a row and the
// move is done badly. What comes out, 0..1, only says how much of the work is done; the server has the last word (repair-rules.js hand). Pure.
import {bar,hit} from '../../laks-job-rules.js'
import {steps} from '../../repair-lines.js'
export const moves=['poldid','poldid','osa','pinguta','pinguta']
export const REST=650,LEAST=9400 // ms after each move, and the least the whole takes (a little over the server's)
export const begin=t=>({n:0,miss:0,got:0,from:t+500,start:t,last:'',at:0})
const time=(h,t,quick)=>(t-h.from)*(quick?.72:1)
export const moving=(h,t)=>h.n<moves.length&&t>=h.from
export const over=(h,t)=>h.n>=moves.length&&t>=h.start+LEAST
export const quality=h=>h.got/moves.length
export function press(h,t,quick){
  if(!moving(h,t))return ''
  const how=hit(time(h,t,quick)),s=steps[moves[h.n]];h.at=t
  if(how==='miss'&&!h.miss){h.miss=1;h.last=s.miss;h.from=t+350;return 'miss'}
  h.got+=how==='laks'?1:how==='weak'?.7:.15;h.last=how==='miss'?s.miss:s.hit;h.miss=0;h.n++;h.from=t+REST;return how==='miss'?'miss':'hit'
}
export const label=(h,t,quick)=>h.n>=moves.length?'Pühin käed puhtaks…':steps[moves[h.n]].name+' '+(h.n+1)+'/'+moves.length+'  '+(t<h.from?h.last||'…':bar(time(h,t,quick)))
