// B2223: the game of number plates: in each big town one collects the numbers 001 to 999 in their order, each with a picture taken. Pure, for the
// page, the server (server/plate-hunt.mjs) and the simulation (dev/plate-odds.mjs).
// How the next number turns up: a car's own number may be it by chance; besides that the server gives it to a car nobody has read yet, the likelier
// the more cars one has read since the last, and to the thousandth at the latest (rob, #24004). Or one asks somebody who plays too: they know of a yard.
import {project} from './projection.js'

export const last=999,sure=1000
const at=(lon,lat,r,name,inn)=>{const [x,z]=project([lon,lat]);return {name,inn,x:Math.round(x),z:Math.round(z),r}}
export const towns={
  tallinn:at(24.7536,59.4370,9500,'Tallinn','Tallinnas'),tartu:at(26.7225,58.3776,5000,'Tartu','Tartus'),narva:at(28.1903,59.3772,4000,'Narva','Narvas'),
  parnu:at(24.4971,58.3859,4500,'Pärnu','Pärnus'),viljandi:at(25.5900,58.3639,2800,'Viljandi','Viljandis'),rakvere:at(26.3559,59.3464,2800,'Rakvere','Rakveres'),
  kuressaare:at(22.4869,58.2525,2800,'Kuressaare','Kuressaares'),voru:at(27.0195,57.8339,2800,'Võru','Võrus')
}
export const townAt=(x,z)=>{for(const k in towns)if(Math.hypot(x-towns[k].x,z-towns[k].z)<towns[k].r)return k;return null}

// The chance that the next car one reads is given the number, after k cars read in vain: small at first, growing with every one, 1 at the last.
// Half of the numbers come within 165 cars, nine of ten within 460 (dev/plate-odds.mjs).
export const chance=k=>k>=sure-1?1:Math.min(1,3/(sure-k))
// Whether a number read counts: how wide it is on the screen (a share of its width), how squarely it is seen.
export const sharp={wide:.055,face:.42,middle:.8}
export const readable=(q,tan,aspect)=>q.face>=.2&&q.w*q.face/(2*q.d*tan*aspect)>=.012 // seen well enough to say what it is
export const goodPicture=(q,tan,aspect)=>q.face>=sharp.face&&q.w*q.face/(2*q.d*tan*aspect)>=sharp.wide

// Prizes on the way, by the work: about 4 minutes a number on foot with a tip, more without (dev/plate-odds.mjs).
export const prizes=[[10,60],[50,250],[100,400],[250,1200],[500,2500],[750,3000],[999,5000]]
export const title='Numbrikuningas'
export const prizeAt=n=>prizes.find(([m])=>m===n)?.[1]||0
export const nextPrize=n=>prizes.find(([m])=>m>n)||null
// What reading may bring at the most, whoever says how much: cars in a minute.
export const pace=90
// A tip: a car with the number stands in a yard so far away, and stays there so long.
export const tip={from:150,to:900,keeps:20*60e3,again:60e3}
export const yard=45 // metres from a yard's middle within which its car stands
export const three=n=>String(n).padStart(3,'0')
// Who plays too and knows of a yard: one in each town, always in the same place (one of helper-places.js, where there is room to stand).
export const hunters=[
  {town:'tallinn',name:'Numbri-Neeme',x:-694,z:-796,look:3},{town:'tartu',name:'Märgi-Maret',x:117531,z:115004,look:8},
  {town:'narva',name:'Plaadi-Pavel',x:196696,z:-333,look:5},{town:'parnu',name:'Ranna-Rita',x:-12512,z:117104,look:12},
  {town:'viljandi',name:'Järve-Jaak',x:51266,z:118599,look:7},{town:'rakvere',name:'Tarva-Triin',x:92389,z:8073,look:10},
  {town:'kuressaare',name:'Lossi-Leemet',x:-130604,z:131354,look:9},{town:'voru',name:'Tamula-Tiia',x:136735,z:173504,look:6}
]
