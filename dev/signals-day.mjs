// B1190: one junction (Pärnu mnt with a side street) across a city day on the shared clock: per city hour the plans
// of the cycles that start in it (over DAYS city days, as an hour is less than two cycles) (mode and green split), the seconds of green, amber and red of each phase and of the
// walk heads, and the walkers who would wait, simulated as at the kerb every 4 s. node dev/signals-day.mjs [weekend]
import {plan,timing,walkOf,cycleOf} from '../public/signals-rules.js'
import {cityMinutes,cityEpoch} from '../public/clock.js'
import {offsetOf,CYCLE} from '../public/jams-rules.js'

const weekend=process.argv[2]==='weekend',offset=offsetOf('Pärnu mnt'),minutesAt=t=>cityMinutes(t*1000,cityEpoch)
// Shared seconds from the epoch (noon of day one): start at midnight of day two.
const day=45*60,start=cityEpoch/1000+day/2,DAYS=20
const rows=[]
for(let h=0;h<24;h++){
  const sec={0:{green:0,amber:0,red:0,flash:0,walk:0},1:{green:0,amber:0,red:0,flash:0,walk:0}},splits=new Set(),modes=new Set()
  let kerb=0,arrivals=0
  let span=0
  for(let n=0;n<DAYS;n++){
  const a=start+n*day+h*day/24,b=a+day/24
  span+=b-a
  for(let t=a;t<b;t+=.25){
    const pl=plan(t,offset,minutesAt,'main','street',weekend),{u}=cycleOf(t,offset)
    splits.add(pl.split.toFixed(3));modes.add(pl.mode)
    for(const ph of [0,1]){const s=timing(u,ph,pl).state;sec[ph][s]+=.25;if(walkOf(u,ph,pl)==='walk')sec[ph].walk+=.25}
    // A walker comes to the kerb of the side street crossing (beside the main road) every 4 s.
    if(Math.abs(t*4%16)<1e-6){arrivals++;if(walkOf(u,0,pl)==='stop')kerb++}
  }}
  const share=x=>(x/span*100).toFixed(0).padStart(3)+'%'
  rows.push(`${String(h).padStart(2,'0')}:00  ${[...modes].join('/').padEnd(12)} split ${(()=>{const v=[...splits].map(Number);const lo=Math.min(...v),hi=Math.max(...v);return (lo===hi?lo.toFixed(2):lo.toFixed(2)+'-'+hi.toFixed(2)).padEnd(9)})()} main g${share(sec[0].green)} a${share(sec[0].amber)} r${share(sec[0].red)} f${share(sec[0].flash)} walk beside${share(sec[0].walk)} | side g${share(sec[1].green)} r${share(sec[1].red)} walk beside${share(sec[1].walk)} | walkers along main waiting ${(kerb/arrivals*100).toFixed(0)}%`)
}
console.log(`Pärnu mnt x side street, offset ${offset} s, cycle ${CYCLE} s, ${weekend?'weekend':'weekday'}; a city hour is ${day/24} s`)
console.log('averaged over '+DAYS+' city days')
for(const r of rows)console.log(r)
