// B2135 part 5: Laksuameti töö, the officer's job (laks-job.js). At counter 4 of the Amet's house (plugins/laksuamet) one takes a
// round: a made-up debtor waits somewhere round Liivalaia; find them, give a laks at the right moment (the beat of the swing), and
// bring the receipt back to the counter for the pay. Pure, for the page and the tests.
import {amet} from './amet-rules.js'
// Where the debtors stand: open ground beside a path, 180–420 m round the Amet (dev check: off buildings, roads, tracks and the sea).
export const spots=[{x:1230.5,z:1213.5},{x:1399.6,z:1115.8},{x:1395.3,z:943.8},{x:1202.5,z:851.5},{x:1063.9,z:993.8},{x:1068.8,z:1091}]
export const debtors=['Võlgnik Vello Võlg','Võlgnik Riina Rahatu','Võlgnik Peeter Põgenik','Võlgnik Silvi Sentimeeter','Võlgnik Kalju Kuluvõlg','Võlgnik Ülle Ülekulu']
export const excuses=['Raha on pangas puhkusel.','Ma maksan homme. Või ülehomme.','Kas te olete kindel, et see olen mina?','Mu kass sõi deklaratsiooni ära.','Ma olen vaba hing, mitte maksumaksja.','Kas võtate kõrvitsaid ka?']
// The swing: a mark goes to and fro over `width` steps in `period` ms; E in the middle `sweet` steps is a laks, one step off a weak one.
export const swing={width:9,period:1400,sweet:1}
export const tries=3
// Pay: a laks at the first try is worth most; the receipt is paid at the counter.
export const pay={first:45,later:30,weak:20}
export const reach=2.2
export const counter=amet // the Amet's door: the book leads there; the job is taken at counter 4 inside
// Where the mark is at time t, 0 … width-1, and how good a press there is: 'laks', 'weak' or 'miss'.
export function markAt(t){const k=(t%swing.period)/swing.period,u=k<.5?k*2:2-k*2;return Math.min(swing.width-1,Math.floor(u*swing.width))}
export function hit(t){const mid=(swing.width-1)/2,d=Math.abs(markAt(t)-mid);return d<=swing.sweet-1+.5?'laks':d<=swing.sweet+.5?'weak':'miss'}
export const bar=t=>{const m=markAt(t),mid=(swing.width-1)/2;return Array.from({length:swing.width},(_,i)=>i===m?'●':i===mid?'│':'·').join('')}
// The pay of a round: by the try that hit and how well.
export const payFor=(tryNo,how)=>how==='weak'?pay.weak:tryNo<=1?pay.first:pay.later
export const pick=n=>({spot:spots[n%spots.length],name:debtors[(n*5)%debtors.length],excuse:excuses[(n*7)%excuses.length]})
