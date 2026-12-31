// B2110: weeks on the mafia road of the waste firm by the rules alone: node dev/waste-family-year.mjs [--days 60] [--seeds 5]
// careful: washes what the books bear and does what is best about each visit; greedy: every job, every order, washes all there is; loose: tells
// everybody everything and washes a little over; idle: orders alone; lazy: jobs alone, never washes. tests/waste-family.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import * as F from '../public/waste-family-rules.js'
const H=36e5,DAY=24*H
const dice=seed=>()=>{seed=Math.imul(seed^seed>>>15,seed|1);seed^=seed+Math.imul(seed^seed>>>7,seed|61);return ((seed^seed>>>14)>>>0)/4294967296}
// sales: what the firm's customers pay a day, euros. tell: whom one tells of a job; out: what one washes of a day's limit; visits: the way taken.
export const kinds={
  careful:{jobs:true,orders:true,out:1,tell:'keegi',visits:{pealt:'ilm',otsing:'jata',reid:'auto'}},
  greedy:{jobs:true,orders:true,out:99,tell:'keegi',visits:{pealt:'ilm',otsing:'jata',reid:'raha'}},
  loose:{jobs:true,orders:true,out:1.4,tell:'all',visits:{pealt:'vale',otsing:'kolk',reid:'leping'}},
  idle:{orders:true,out:1,tell:'keegi',visits:{pealt:'telefon',otsing:'jata',reid:'auto'}},
  lazy:{jobs:true,out:0,tell:'keegi',visits:{pealt:'ilm',otsing:'jata',reid:'auto'}}
}
export function run(k,{days=60,seed=1,sales=400,raha='virve'}={}){
  const luck=dice(seed*7919),chose={raha,kasi2:'leida',amet:'leida',tasu:'raha',kastid:'alles'},done=F.order.slice(0,-1),out={clean:0,till:0,down:0,contracts:0,visits:{},most:0,best:0,minutes:0}
  let p={...F.fresh(0),traitor:F.draw(chose,luck())},t=0
  for(let d=0;d<days;d++)for(const h of [9,14,20]){
    t=d*DAY+h*H;const b=F.back(p,chose,false,t);if(b)p=b.p
    p=F.notice(F.cool(p,t),t);out.most=Math.max(out.most,p.heat)
    if(p.event){const id=p.event.id,r=F.meet(p,k.visits[id],t);p=r.p;out.till-=r.till/100;if(r.down)out.down++;if(r.contract)out.contracts++;out.visits[id]=(out.visits[id]||0)+1}
    if(k.jobs&&h===20)for(const id of Object.keys(F.jobs))if(F.mayAgain(p,id,done,t)){
      const who=k.tell==='all'?Object.keys(F.suspects)[Math.floor(luck()*3)]:k.tell;p=F.done(p,id,{...chose,teab1:who,teab2:who},false,t).p;out.minutes+=8
    }
    if(k.orders&&h===9){const r=F.send(p,{job:'kaup',who:Object.keys(F.suspects)[Math.floor(luck()*3)]},done,t);if(r.p)p=r.p}
    if(h===14&&k.out){
      const limit=F.bears(Array(7).fill(sales*100),chose),n=Math.min(p.black,Math.round(limit*k.out));if(n>=10){const r=F.wash(p,n,{day:d,limit,chose,now:t});if(r.p){p=r.p;out.clean+=r.cents/100;out.best=Math.max(out.best,r.cents/100)}}
    }
  }
  return {...out,aDay:Math.round((out.clean+out.till)/days),black:p.black}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:{days,seeds}}=parseArgs({options:{days:{type:'string',default:'60'},seeds:{type:'string',default:'5'}}})
  for(const [name,k] of Object.entries(kinds))for(let s=1;s<=+seeds;s++){const r=run(k,{days:+days,seed:s});console.log(name.padEnd(8),s,'€'+r.aDay+' a day','most heat '+Math.round(r.most),'lorries '+r.down,'contracts '+r.contracts,JSON.stringify(r.visits),'left in the jar '+r.black)}
}
