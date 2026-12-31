// B2223: how long the next number of public/plate-hunt-rules.js takes: node dev/plate-odds.mjs [--cars 25]   (cars read in a minute)
import {parseArgs} from 'node:util'
import {chance,sure,last,prizes,tip} from '../public/plate-hunt-rules.js'
const {values:o}=parseArgs({options:{cars:{type:'string',default:'25'},n:{type:'string',default:'200000'}}}),rate=+o.cars,N=+o.n
// Cars read until the number: by the server's gift or by its own chance, one in 999.
const one=()=>{for(let k=0;;k++)if(Math.random()<chance(k)||Math.random()<1/last)return k+1}
const a=Array.from({length:N},one).sort((x,y)=>x-y),q=s=>a[Math.floor(s*(N-1))],mean=a.reduce((s,v)=>s+v,0)/N
console.log(`ilma vihjeta: autosid keskmiselt ${mean.toFixed(0)}, pool ${q(.5)}, 90% ${q(.9)}, kõige rohkem ${a.at(-1)} (piir ${sure})`)
console.log(`${rate} autot minutis: keskmiselt ${(mean/rate).toFixed(1)} min, pool ${(q(.5)/rate).toFixed(1)}, 90% ${(q(.9)/rate).toFixed(1)}, kõige kauem ${(sure/rate).toFixed(0)} min`)
// With a tip: the way there, 4.7 to 8 m/s on foot and 1.3 times as long as the straight line, half a minute for asking and one for looking about; what one reads on the way counts too.
const way=Array.from({length:N},()=>{const m=tip.from+Math.random()*(tip.to-tip.from),min=1.5+m*1.3/6.3/60,k=one()/rate;return Math.min(min,k)}).sort((x,y)=>x-y),w=way.reduce((s,v)=>s+v,0)/N
console.log(`vihjega jalgsi: keskmiselt ${w.toFixed(1)} min, 90% ${way[Math.floor(.9*N)].toFixed(1)} min`)
let before=0,sum=0;for(const [n,pay] of prizes){const h=(n-before)*w/60,free=(n-before)*mean/rate/60;console.log(`${String(n).padStart(3)}: €${pay}, vahe ${h.toFixed(1)} h vihjetega (€${(pay/h).toFixed(0)}/h), ${free.toFixed(1)} h ilma`);before=n;sum+=pay}
console.log(`kokku €${sum}, ${(last*w/60).toFixed(0)} h vihjetega`)
