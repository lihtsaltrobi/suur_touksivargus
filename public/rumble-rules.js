// B2141: what the controller's motors do, without the game or a controller. A feel is [low, high, left, right], 0 to 1 each: the heavy
// motor in the left grip, the light one in the right, and the two in the triggers (Xbox only). What lasts (road, engine, skid) is worked
// out anew each time; what happens once (a shot, a blow) is a pulse that dies away. The strongest of all is felt, they do not add up.
export const NONE=[0,0,0,0],LEAST=.03 // below this no motor turns
const clamp=v=>Math.max(0,Math.min(1,v||0))
const hash=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296}
const STONE=1.1 // metres from one unevenness to the next
// What lasts. d: metres driven, rough: road-surface.js rumble (cobbles .034, asphalt next to nothing), revs and gas 0 to 1, brake 0 to 1,
// stop: m/s² the car slows by, skid 0 to 1 (motion.js), electric: no engine to feel, blades: a helicopter, t: seconds.
export function lasting({d=0,rough=0,speed=0,revs=0,gas=0,brake=0,stop=0,skid=0,electric=false,blades=false,t=0},out=[0,0,0,0]){
  const v=Math.abs(speed)
  let low=0,high=0,left=0,right=0
  // The road: each stone knocks as hard as it stands out, so cobbles are uneven under the hand and a smooth street is still.
  if(rough>.004&&v>.5){const k=.35+.65*hash(Math.floor(d/STONE));low=clamp(rough*11)*k;high=clamp(rough*7)*(1-k*.5)}
  // The engine only when it pulls: a hum that never stops only tires the hand.
  if(!electric&&gas>.3)high=Math.max(high,.05+.13*gas*revs*revs)
  if(blades)low=Math.max(low,.1+.06*Math.sin(t*38))
  if(skid>.15){high=Math.max(high,.12+.4*skid);if(gas>brake)right=.15+.45*skid;else left=.15+.45*skid}
  // Hard on the brake the pedal beats, as with ABS.
  if(brake>.6&&v>4&&stop>6)left=Math.max(left,Math.sin(t*75)>0?.5:.08)
  out[0]=clamp(low);out[1]=clamp(high);out[2]=clamp(left);out[3]=clamp(right);return out
}
// What happens once: [low, high, left, right, ms].
export const shots=[[.32,.5,0,.7,90],[.16,.38,0,.5,60],[.85,.6,0,1,190],[.9,.75,0,1,240]] // pistol, automatic, shotgun, sniper (weapons.js)
export const blow=(strength,ms)=>[strength,strength*.6,0,0,ms]
export const gearChange=[.28,.12,0,.2,60],beat=[.4,0,0,0,90],loaded=[.3,.5,0,.4,60],clink=[.15,.5,0,0,70],note=[0,.35,0,0,170] // a message on the phone
export const bang=metres=>{const k=clamp(1-metres/120);return [k,k*.7,k*.6,k*.6,250+650*k]}
// A pulse is whole for the first 40 % of its time, then fades.
export const left=(q,at)=>at<0||at>=q[4]?0:at<q[4]*.4?1:1-(at-q[4]*.4)/(q[4]*.6)
// The heart with little health left: two beats, sooner the less there is. Whether one falls between two times (s).
export const LOW=30
export function beats(health,before,now){
  if(!(health>0&&health<=LOW))return false
  const every=.75+.45*health/LOW,at=t=>Math.floor(t/every)*2+(t/every%1>=.22?1:0)
  return at(now)!==at(before)
}
// What something heavy that goes by does to the ground under one's feet, 0 to .5: a train more than a tram, a tram more than a bus; at 14 m nothing.
const weight=[[/train|loco/i,1],[/tram/i,.7],[/bus|coach|cargo|truck|dozer/i,.35]]
export function shake(type,kind,speed,metres){
  const m=weight.find(([re])=>re.test(kind||'')||re.test(type||''))?.[1];if(!m||!(metres<14)||!(speed>1))return 0
  return .5*m*Math.min(1,speed/10)*(1-metres/14)
}
// A kerb, a rail or a hole under the wheels: how far the ground's rise from one picture to the next differs from the last one's (m). 0: smooth.
export const jolt=(rise,was,speed)=>{const d=Math.abs(rise-was);return d<.035||d>1||Math.abs(speed)<1.5?0:Math.min(1,.25+d*3)}
