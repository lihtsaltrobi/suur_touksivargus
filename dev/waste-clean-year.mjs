// B2111: weeks on the honest road of the waste firm's story by the rules alone, beside the family's: node dev/waste-clean-year.mjs [--days 60]
// [--seeds 5] [--both]. careful: reads the day's load, answers cleanly; keen: the same with electric lorries and the last euro; blind: the same
// line every day; dirty: every way somebody warned of; lazy: called out only, never runs the plant. tests/waste-clean.test.mjs keeps the limits.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import * as C from '../public/waste-clean-rules.js'
import {run as familyRun,kinds as familyKinds} from './waste-family-year.mjs'
const H=36e5,DAY=24*H
const orders=(l=>l.flatMap((a,i)=>l.filter((_,j)=>j!==i).flatMap((b,k,m)=>m.filter((_,j)=>j!==k).map((c,_,n)=>[a,b,c,n.find(d=>d!==c)]))))(Object.keys(C.machines))
export const bestLine=load=>orders.reduce((a,b)=>C.sorted(load,b).share>C.sorted(load,a).share?b:a)
const clean={rehvid:'pump',kuuldus:'uksed',sildid:'jaam',alla:'raamat',kontroll:'naita',hoiatus:'peatu'},dirty={rehvid:'vastu',kuuldus:'vastu',sildid:'vastu',alla:'lase',kontroll:'kringel',hoiatus:'edasi'}
export const kinds={
  careful:{line:'best',boiler:true,towns:'koos',out:true,ways:clean,price:'aus',city:'terve',volts:0},
  keen:{line:'best',boiler:true,towns:'osta',out:true,ways:clean,price:'aus',city:'terve',volts:3},
  blind:{line:['kasi','ohk','magnet','soel'],boiler:true,towns:'koos',out:true,ways:clean,price:'aus',city:'pool',volts:0},
  dirty:{line:null,boiler:true,towns:'alla',out:true,ways:dirty,price:'alla',city:'terve',volts:0},
  lazy:{out:true,ways:{...clean,kuuldus:'vaiki',kontroll:'homme'},price:'aus',city:'pool',volts:0}
}
export function run(k,{days=60,seed=1}={}){
  const chose={hind:k.price},done=C.order,out={plant:0,out:0,spent:0,lost:0,down:0,contracts:0,visits:0,risks:0,fame:0,best:0,minutes:0},p0=C.fresh(0);let p={...p0,city:k.city},t=0
  for(let d=0;d<days;d++)for(const h of [9,14,20]){
    t=d*DAY+h*H;const b=C.back(p,chose,k.volts,t);if(b){p=b.p;out.plant+=b.cents/100;out.fame+=b.fame;out.best=Math.max(out.best,b.cents/100)}
    p=C.notice(p,t,seed*31);if(p.event){const r=C.meet(p,k.ways[p.event.id],t,{fame:70,late:0});p=r.p;out.lost+=r.till/100;out.fame+=r.fame;out.visits++;if(r.down)out.down++;if(r.contract)out.contracts++}
    if(h===9&&k.boiler&&!p.boiler&&d>=2){const r=C.buy(p,'katel');p=r.p;out.spent+=r.till/100}
    if(h===9&&k.towns&&d>=6&&d%4===2)for(const id of Object.keys(C.towns))if(!p.towns[id]){const r=C.town(p,{id,how:k.towns},done);p=r.p;out.spent+=r.till/100;break}
    if(h===14&&k.line!==undefined&&(k.line||p.boiler)){
      const day=Math.floor(t/DAY),sell=['soe','vool','oma'].sort((a,b)=>C.energy(b,day,k.volts)-C.energy(a,day,k.volts))[0],r=C.run(p,{line:k.line==='best'?bestLine(C.loadOf(day)):k.line,to:sell},t);if(r.p){p=r.p;out.minutes+=1.5}
    }
    if(h===20&&k.out)for(const id of Object.keys(C.jobs))if(C.mayAgain(p,id,done,t)){const r=C.done(p,id,chose,false,t);p=r.p;out.out+=r.cents/100;out.minutes+=7}
  }
  out.risks=C.risksOf(chose,p).length
  return {...out,aDay:Math.round((out.plant+out.out-out.spent-out.lost)/days)}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:{days,seeds,both}}=parseArgs({options:{days:{type:'string',default:'60'},seeds:{type:'string',default:'3'},both:{type:'boolean',default:false}}})
  for(const [name,k] of Object.entries(kinds))for(let s=1;s<=+seeds;s++){const r=run(k,{days:+days,seed:s});console.log('aus  ',name.padEnd(8),s,'€'+r.aDay+' a day','plant '+Math.round(r.plant/days),'out '+Math.round(r.out/days),'spent '+r.spent,'visits '+r.visits+' €'+Math.round(r.lost),'lorries '+r.down,'contracts '+r.contracts,'risks '+r.risks,'minutes a day '+(r.minutes/days).toFixed(1))}
  if(both)for(const [name,k] of Object.entries(familyKinds))for(let s=1;s<=+seeds;s++){const r=familyRun(k,{days:+days,seed:s});console.log('pere ',name.padEnd(8),s,'€'+r.aDay+' a day','minutes a day '+(r.minutes/days).toFixed(1))}
}
