// B2248: nothing that works without the player brings more than the scale lets it (docs/money.md "The scale", docs/economy.md rule 1).
// Every reason money comes in under (server/economy.mjs) is either `played`, earned by doing it, or stands in `waits` with what it brings in a
// real day at the most. A new reason in neither fails here: say which it is, and when it waits, work its day out from its own rules.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {reasons} from '../server/economy.mjs'
import {books} from '../server/market-model.mjs'
import {firms,every} from '../public/firms.js'
import {none,fill,perDay,risks} from '../public/interest-rules.js'
import {rates as more} from '../public/invest-more-rules.js'
import {coin,buyCost,sellPay,coinsFor} from '../public/invest-rules.js'
import {insure,payAll,premium,streetOf} from '../public/insure-rules.js'
import {rules as friends} from '../public/friends-rules.js'
import {kinds as projects,oddsOf,allPicks,lastsOf} from '../public/project-rules.js'
import {R as clips} from '../public/vilks-rules.js'
import {R as crew,districts} from '../public/crew-rules.js'
import {rates} from '../public/business-rates.js'
import {year as hall} from '../dev/business-year.mjs'
import * as yard from '../dev/yard-year.mjs'
import * as cafe from '../dev/cafe-year.mjs'
import * as repair from '../dev/repair-year.mjs'
import * as bar from '../dev/bar-year.mjs'
import * as plough from '../dev/plough-year.mjs'
import * as waste from '../dev/waste-firm-year.mjs'
import * as haulage from '../dev/haul-firm-year.mjs'
import * as homes from '../dev/rent-year.mjs'

// The scale: euros a real day of one source, its part of the money in it, a million by itself, and everything that needs nobody together:
// two hours of play that takes a hand or a head (800 an hour).
const one=700*1.1,share=.05,alone=1600
const cityDays=864e5/insure.day,sum=l=>l.reduce((a,b)=>a+b,0)

const played=new Set(('arena laksuamet benefit blocks burglary canvass cider daam ctf diamond duel event exam finns gang glider haul hobuvaras tale deal horse jaakeegel jasper kevadtuli kilekott lembitu laulupidu pickup police nature plates '+
  'poker casino-won casino-wheel rap santa singalong smuggle salakaup kaup standup tunnel turniir varbola varvitehas vosu gift start carried game server car-sell home-sale furniture-sell crew-sell business-close test explorer unseen unsorted '+
  'parcel taxi work errand chores care favour hitch codriver fishing desk kapajev thief mission mob seaboss farm sniper race vargamae vabaohu zoo island lumi nightplough waste sorting kutse crewjob').split(' '))

const bank=n=>perDay(fill(none(),n))
const holdings=firms.filter(f=>f.rate>0).map(f=>{const start=f.most*books[f.id].base/100;return {id:f.id,start,day:start*f.rate/100}})
const street=()=>{ // the best twelve shops there are, on streets held whole
  const by=new Map();for(const s of JSON.parse(gunzipSync(readFileSync(new URL('../server/shops.json.gz',import.meta.url)))).shops){const k=streetOf(s.address);if(k)by.set(k,[...by.get(k)||[],s])}
  const mean=l=>sum(l.map(premium))/l.length,out=[]
  for(const l of [...by.values()].filter(l=>l.length>=insure.least).sort((a,b)=>mean(b)-mean(a)))if(out.length+l.length<=insure.most)out.push(...l)
  return out.map(s=>({id:s.id,shop:s.shop,owned:true}))
}
const bond=()=>Math.max(...Object.values(more.bond.kinds).map(k=>(k.rate*(1-1/k.odds)-(1-more.bond.back)/k.odds)/k.days))*more.bond.most*more.bond.unit
const project=id=>{const best=Math.max(...allPicks(id).flatMap(p=>[0,1,2].map(v=>oddsOf(id,p,v).mean)));return projects[id].goal*(best-10000)/10000/lastsOf(projects[id])}
const run=(sim,id,till)=>sim.run({...sim.owners[id],days:60,till}).day
const firm={hall:id=>hall(id,{days:60}).running,yard:id=>run(yard,id,600),cafe:id=>run(cafe,id,300),bar:id=>run(bar,id,300),repair:id=>run(repair,id,300),
  plough:id=>run(plough,id,rates.sahk?.till||600),waste:id=>run(waste,id,300),haulage:id=>run(haulage,id,300),homes:id=>homes.mean(homes.sets['viis luksust'],homes.owners[id],{seeds:2,days:60}).day}

// reason: [{name, day, start: the money in it, nobody: comes also while the player never looks}]
const waits={
  interest:()=>[{name:'bank',day:bank(1e6),start:1e6,nobody:true},{name:'bank, a little money',day:bank(1000),start:1000}],
  'risk-won':()=>Object.entries(risks).map(([id,r])=>({name:'risk deposit '+id,day:bank(1e6)*r.times,start:1e6})),
  dividend:()=>[...holdings.map(h=>({name:h.id,...h})),{name:'all shares',day:sum(holdings.map(h=>h.day)),start:sum(holdings.map(h=>h.start)),nobody:true}],
  bourse:()=>[{name:'bonds',day:bond(),start:more.bond.most*more.bond.unit,nobody:true},{name:'fund',day:more.fund.most*more.fund.start/100*(more.fund.yield-more.fund.fee),start:more.fund.most*more.fund.start/100,nobody:true}],
  insurance:()=>[{name:'insured shops',day:sum([...payAll(street()).values()])/100*cityDays}],
  friends:()=>[{name:'friends in the Riigikogu',day:friends.cash+Math.max(friends.bonus,friends.behind)*cityDays}],
  business:()=>Object.entries(firm).flatMap(([id,f])=>[{name:id+', well kept',day:f(id==='homes'?'careful':'good')},{name:id+', by phone',day:f(id==='homes'?'evening':'phone')}]),
  project:()=>Object.keys(projects).map(id=>({name:'project '+id,day:project(id),start:projects[id].goal})),
  clip:()=>[{name:'clips',day:clips.money}],
  crewday:()=>[{name:'districts of a gang',day:Object.keys(districts).length*crew.daily}]
}
const rows=Object.values(waits).flatMap(f=>f())
if(process.env.TABLE)console.log(rows.map(r=>r.name.padEnd(30)+String(Math.round(r.day)).padStart(6)+(r.start?String(Math.round(r.start)).padStart(9)+(100*r.day/r.start).toFixed(2).padStart(7)+' %':'')).join('\n'))

test('every reason money comes in under is known here as played or waiting',()=>{
  for(const why in reasons)if(reasons[why].kind==='in')
    assert.ok(played.has(why)!==Object.hasOwn(waits,why),why+(played.has(why)?' stands in both':' is new: put it in `played`, or work out its day in `waits`'))
  for(const why of [...played,...Object.keys(waits)])assert.equal(reasons[why]?.kind,'in',why+' is no longer a reason')
})
test('one source brings no more a day than the scale, nor more than its part of the money in it',()=>{
  for(const r of rows){
    assert.ok(Number.isFinite(r.day),r.name)
    assert.ok(r.day<=one,r.name+' brings '+Math.round(r.day)+' a day')
    if(r.start)assert.ok(r.day<=r.start*share,r.name+' brings '+(100*r.day/r.start).toFixed(1)+' % a day')
  }
})
test('all that comes to somebody who never looks is no more than two hours of play',()=>{
  const n=sum(rows.filter(r=>r.nobody).map(r=>r.day));assert.ok(n<=alone,'together '+Math.round(n))
})
test('every kind of firm is weighed here, every share that pays, and later firms pay no better',()=>{
  assert.deepEqual(Object.keys(rates).filter(k=>rates[k]?.price&&rates[k].rent).sort(),['baar','cafe','jaatmed','remont','sahk','veod','yard'],'a new firm needs its line in `firm`')
  assert.ok(every.every(f=>f.rate<=Math.max(...firms.map(q=>q.rate))))
})
test('an advert brings the maker less than it costs, however it is bought and sold',()=>{
  assert.ok(coin.pump.share<1)
  for(const spend of [coin.pump.min,100,333,coin.pump.max])for(let rounds=1;rounds<=20;rounds+=19){
    let supply=coin.premine,pool=0
    for(let i=0;i<rounds;i++){let left=Math.floor(spend*coin.pump.share);for(;;){const n=coinsFor(supply,left);if(n<1)break;const c=buyCost(supply,n);supply+=n;pool+=c;left-=c;if(left<1)break}}
    assert.ok(pool<spend*rounds);assert.ok(sellPay(supply,coin.premine,pool)<spend*rounds)
  }
})
