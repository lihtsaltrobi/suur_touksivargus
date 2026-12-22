// B1807: the player drives into a police car (the state police's estate or van, or a MUPO car: in traffic or parked). How
// they take it goes by who gave the blow and how fast the two met: a touch gets an angry shout, a hit from about
// 10 km/h stops the car and an officer gets out, and from 30 km/h it is a crime (chase.js ram) that the server counts
// (server/wanted.mjs); from 60 km/h it counts twice. Pure, for police-ram.js, accident.js and the tests.
export const HIT=10/3.6,RAM=30/3.6,HEAVY=60/3.6
// Below this (m/s) a car that leans on the other one is not a touch.
export const LEAN=.3
// Seconds before the same car minds the next blow, unless that one is worse, and between two shouts at a touch.
export const again=2,nag=5
// Seconds the car stands stunned after a ram before it takes up the chase, before its driver would get out otherwise.
export const STUN=1.5

// A police or MUPO car as drive() meets it: one of the traffic (car) or a parked one. Not one another player drives.
export const official=v=>{const c=v?.car||v;return !!c&&typeof c.ride!=='string'&&!!(c.police||c.mupo)}
// The speed (m/s) at which a vehicle at heading a comes along the contact's normal n (from it towards the player).
export const coming=(speed,a,nx,nz)=>(-Math.sin(a||0)*nx-Math.cos(a||0)*nz)*(speed||0)
// mine: the player's own speed into the contact, theirs: the police car's towards the player (negative: it drives away
// from the blow). Null when the police drove into the player, or nobody was moving into anybody.
export function verdict(mine,theirs=0){
  const met=mine+theirs
  if(!(met>=LEAN)||!(mine>theirs))return null
  return met<HIT?'shout':met<RAM?'stop':'ram'
}
// How many times a ram counts as a crime: once, or twice when hard.
export const counts=(mine,theirs=0)=>verdict(mine,theirs)!=='ram'?0:mine+theirs>=HEAVY?2:1
const rank={shout:1,stop:2,ram:3}
// Whether they react to this blow, last being {kind, at} of the one before: to a worse one at once, else after a while.
export const minds=(last,kind,t)=>!last||rank[kind]>rank[last.kind]||t-last.at>=(kind==='shout'?nag:again)

// What they say: over the car at the blow, and the officer who got out (accident-rules.js stage).
export const words={
  shout:['Kuule, pikivahe!','Ära nüsi siin!','See pole mingi põrkeauto!','Tasa-tasa, värv tuleb maha!'],
  stop:['Kes see müksas?!','Pidurit tunned?!','Noh, mis see siis oli?!','Seisa! Räägime juttu!'],
  ram:['Seis! Politseiautot ei rammita!','No nüüd sa said küll jutule!','Kohe seisa! Kõik nägid!'],
  look:['Oi-oi, alles pesust tuli…','Vaata nüüd seda stanget!'],
  blame:['Sina seal! Pikivahest oled kuulnud?','Kas rool on kaunistuseks?','Seda siis ülemusele seletada…'],
  call:['Keskus, meile sõideti tagant sisse.']
}
export const say=(kind,n=0)=>{const l=words[kind]||words.blame;return l[Math.abs(Math.floor(n))%l.length]}
