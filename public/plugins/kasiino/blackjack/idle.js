// B2081: a blackjack table at which no player sits: the house's guests play by themselves. Pure. The rounds follow from the shared clock, so everybody sees the
// same cards; they are the game's own rules with a chance that repeats, and no money.
import {deal,act,current,wise,hide,dealing,showing} from '../../../blackjack-rules.js'

export const PERIOD=66000
const chance=a=>n=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return Math.floor(((t^t>>>14)>>>0)/4294967296*n)}
const copy=o=>structuredClone(o)
// Which round of table `index` (1…4) goes on at `now`.
export const roundAt=(index,now)=>Math.floor((now-index*15700)/PERIOD)
// The round k: [{at, g}…], g as the server would send it, from `at` on. All five seats play; who does not sit there is left out where it is drawn.
export function round(index,k){
  const pick=chance(index*7919+k*104729),start=k*PERIOD+index*15700,n='i'+k,steps=[],bets=[];let at=start+600
  const put=(st,r=null,until=0)=>steps.push({at,g:{n,st,until,bets:copy(bets),r}})
  put('open');for(const seat of [3,0,4,1,2]){at+=500+pick(1100);bets.push({key:seat+1,seat,on:'k0',n:[5,10,15,25,50][pick(5)]});put('open')}
  at+=1500;let r=deal(bets,pick);const say=()=>current(r)?put('play',hide(copy(r))):put('show',copy(r),at+showing(r))
  say();at+=dealing(r)+500
  while(current(r)){const h=current(r);at+=900+pick(900);const a=act(r,h.key,wise(h,r.dealer[0]),pick);r=a.r;if(a.more)bets.push({key:h.key,seat:h.seat,...a.more});say()}
  at=steps.at(-1).g.until;bets.length=0;put('open');return steps
}
