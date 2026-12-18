// B1189 (M122): every driver of the town's traffic has a way of driving, by the car's seed, the same for every player.
// One number, temper (0 calm … 1 hot), says how pushy one is; the kind of driver follows from it, and so do the
// other traits that read it (karl/touks-sandbox: lane changes B1191, running a red B1190), so the hottest drivers
// are the ones that do all of it. A dreamy driver is a trait of its own: now and then on the phone, then it reacts
// late (stands on at a green) and wanders a little in its lane. Pure, for road-art.js and the tests.
import {unit} from './jams-rules.js'

// pace: of the road's speed; gap: of the time gap kept (jams-rules T); accel: of the comfortable acceleration;
// delay: of the reaction delay; amber: of how far before the line one still goes on at amber (jams-rules GO.amber);
// horn: of the wait before it honks.
export const kinds={
  usual:{pace:1,gap:1,accel:1,delay:1,amber:1,horn:1,label:'tavaline'},
  hot:{pace:1.15,gap:.55,accel:1.5,delay:.6,amber:1.6,horn:.4,label:'agressiivne'},
  careful:{pace:.88,gap:1.5,accel:.75,delay:1.2,amber:.45,horn:2.5,label:'ettevaatlik'},
}
export const HOT=.85,CAREFUL=.2,IMPATIENT=.7,RED=.97,DREAMY=.1
export const temper=seed=>unit((seed|0)*31+17)
export const dreamy=seed=>unit((seed|0)*53+5)<DREAMY
export const impatient=seed=>temper(seed)>=IMPATIENT
export const runsRed=seed=>temper(seed)>=RED
export function driver(seed){
  const t=temper(seed),kind=t>=HOT?'hot':t<CAREFUL?'careful':'usual'
  return {temper:t,kind,dreamy:dreamy(seed),impatient:t>=IMPATIENT,runsRed:t>=RED,...kinds[kind]}
}
// A dreamy driver looks at the phone for 2-4 s every 14-24 s, its own rhythm by seed; 1 while it does, else 0.
export function phone(seed,time){
  const every=14+unit(seed*7+1)*10,look=2+unit(seed*11+2)*2,t=(time+unit(seed*13+3)*every)%every
  return t<look?1:0
}
// How far it wanders in its lane meanwhile, metres to the side.
export const wander=(seed,time)=>.35*Math.sin(time*1.3+(seed|0))
