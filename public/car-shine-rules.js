// B1537: glass, lamps and paint of the cars. Pure rules for car-shine.js, so node tests check them. Every part of a
// car's baked model is one of these kinds; the shared car material reads it per vertex (no extra draw call):
// glass is dark and glossy with a streak of sky in it, lamps glow by their own colour from dusk on, paint shines a little.
// B1821: ROOM is the inside of a bus, tram, coach or train seen through its open doors: it glows by its own colour from dusk
// on, as the lamps in there are lit. LIT is the glass of their windows: by day as any glass, in the evening with that light behind it.
import {fixed3} from './round.js' // B1982
import {LEFT,RIGHT,HIGH,BACKING} from './light-kit-rules.js'
export const PLAIN=0,GLASS=1,HEAD=2,TAIL=3,PAINT=4,ROOM=5,LIT=6
// B1251: an animal's ear, thin enough for the sun behind it to shine through (back-light-rules.js).
export const THIN=7
// B1228: bare metal: bolts, levers, chrome and where the paint is worn off. bare: how much of a metal it is with the sky to
// mirror and without, and its roughness.
export const METAL=8,bare={metal:.75,plain:.35,rough:.32}
// B2410: an indicator's amber glass, or the clear one of a day light, a fog lamp, a reversing lamp: which one and when it is lit is in its
// corners (lensCorners), as in the head and tail lamps'.
export const SIGNAL=9
export const isLens=kind=>kind===HEAD||kind===TAIL||kind===SIGNAL
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}

// B1772: how bright the lamps of a car with somebody at the wheel glow by the share of night (1 - clock.js daylightAt).
// core: the lamp in the middle of a headlight, on by day too (a small bright point); head: the lens round it, coming on
// through the dusk (20:30-21:40); tail: the tail lamps, off by day; brake: the same lamps when braking, day and night.
export function lensGlow(night){
  const k=smooth((clamp(night)-.15)/.75),v=x=>fixed3(x)
  return {core:v(.7+1.3*k),head:v(.95*k),tail:v(.6*k),brake:v(1.4+.8*k)}
}
// B1772: what the lamps of one car do. OFF: nobody in it (a parked car); the shared levels above are for the others.
export const OFF=0,RUNNING=1,BRAKING=2
// B2410: on top of that it says which indicators are lit just now and whether the high beams are, also in a car nobody drives (light-kit-rules.js).
export const lampState=(engine,braked,{back=false,left=false,right=false,high=false}={})=>(!engine?OFF:braked?BRAKING:back?BACKING:RUNNING)+(left?LEFT:0)+(right?RIGHT:0)+(engine&&high?HIGH:0)
// An instanced car carries the state in the same number as its share of a cross-fade (fade-art.js standFade, -1..1), so
// it takes no attribute more: share + 4 × state.
export const withLamps=(share,state)=>share+4*state
export const lampsOf=v=>Math.floor((v+2)/4),shareOf=v=>v-4*lampsOf(v)
// B1772: where in its lens each corner of a lamp is, across and up from its middle, -1..1 (the shader draws the lamp, the
// reflector's ribs and the dark edge by it). It goes into the green and blue of the baked colour in even steps: colour +
// 2 × step, as the kind is in the red. coords and colors: the baked numbers, three a corner; from, to: the lamp's
// corners. One part may hold several lamps (a pair, the high brake light, a van's upper and lower ones): what hangs
// together, corner on corner, is one lens.
// B2410: above its place (0 to 32, so 6 bits) each corner has what the lens is: code([x0,x1,y0,y1,z0,z1,fill]) answers light-kit-rules.js codeOf(), or null for glass
// that is no lamp. fill: how much of its box it covers. red: what goes to the red of a lamp that had no kind yet (an indicator).
export const LENS=16
export function lensCorners(coords,colors,from,to,code=null,red=0){
  const first=new Map(),up=[],top=k=>{while(up[k]!==k)k=up[k]=up[up[k]];return k},of=[],boxes=[]
  for(let i=from;i<to;i++){
    // Its place to 2 mm as one number, 17 bits a side (131 m).
    const key=((Math.round(coords[i*3]*500)+65536)*131072+Math.round(coords[i*3+1]*500)+65536)*131072+Math.round(coords[i*3+2]*500)+65536
    let n=first.get(key)
    if(n===undefined){n=up.length;first.set(key,n);up.push(n)}
    of.push(n)
  }
  for(let t=0;t<of.length;t+=3){up[top(of[t+1])]=top(of[t]);up[top(of[t+2])]=top(of[t])}
  for(let i=from;i<to;i++){
    const b=boxes[top(of[i-from])]??=[Infinity,-Infinity,Infinity,-Infinity],x=coords[i*3],y=coords[i*3+1]
    b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x);b[2]=Math.min(b[2],y);b[3]=Math.max(b[3],y)
  }
  const step=(v,a,b)=>b-a<1e-6?LENS:Math.round((v-a)/(b-a)*2*LENS),deep=[],flat=[]
  if(code){
    for(let i=from;i<to;i+=3){
      const k=top(of[i-from]),d=deep[k]??=[Infinity,-Infinity],[a,b,c]=[i*3,i*3+3,i*3+6]
      for(const q of [a,b,c]){d[0]=Math.min(d[0],coords[q+2]);d[1]=Math.max(d[1],coords[q+2])}
      flat[k]=(flat[k]||0)+Math.abs((coords[b]-coords[a])*(coords[c+1]-coords[a+1])-(coords[c]-coords[a])*(coords[b+1]-coords[a+1]))/2
    }
    boxes.forEach((b,k)=>{b.code=code([...b,...deep[k],flat[k]/((b[1]-b[0])*(b[3]-b[2])||1)])})
  }
  for(let i=from;i<to;i++){
    const b=boxes[top(of[i-from])],[m,n]=b.code||[0,0]
    if(code&&!b.code&&red)continue
    colors[i*3]+=red;colors[i*3+1]+=2*(step(coords[i*3],b[0],b[1])+64*m);colors[i*3+2]+=2*(step(coords[i*3+1],b[2],b[3])+64*n)
  }
}
// B1245: the inside of a car seen through its glass (car-shine.js cabinFragment). The shader has to know where the windows
// begin and end: the box of all the car's glass goes into the green and blue of the glass's own colour, whole steps of 2 as
// above: green belt + 64 × top (steps of 5 cm above the road), blue front + 128 × back (steps of 10 cm along the car, from
// `ahead` before its middle) + 16384 when there is a window behind. A shape whose glass is no cabin (a motorbike's screen, a tram's driver's window) gets none.
// near, far: where the inside gives way to the plain dark glass of before; through: how much light two panes let by;
// glass: what the pane mirrors straight on once one sees into it (mirror-rules.js PANE.car: when not); flat: what is left
// of the even blue shine then; seat: the backs, high over the belt line, half as wide and thick as this, the middles of a pair this far
// from the car's middle; rows: where they stand along the glass, and short: a cab shorter than this has one row, at cab.
// B2427: streak: what is left of the drawn streak of sky when one sees in; driver: who sits behind the wheel of a car that is driven (metres from
// the seat's middle and the belt line, half sizes).
export const CABIN={step:.05,along:.1,ahead:6.3,wide:.5,near:16,far:30,through:.8,glass:.1,flat:.2,streak:.12,
  driver:{head:[.1,.13,.115],at:[.2,-.07],body:[.23,.34,.15],low:.44,arm:[.06,.07,.2],wheel:[.18,.18,.025],hair:[.13,.19,.12]}, // B2426: hair: long hair, round the head
  seat:{high:.08,wide:.25,thick:.08,out:.37},head:{high:.26,wide:.12,thick:.05},rows:[.43,.74],short:2.1,cab:.66,
  shade:.55, // B2426: of people's own colours, as light as it is in a car
  colour:{seat:[.075,.075,.085],trim:[.03,.03,.034],roof:[.16,.155,.15]}}
// B2006: a tram's cab in the same two numbers: driver (one flag more) says that what stands in it is not seats but a driver
// at a desk with the saloon's wall and its glass door behind (car-shine.js cabinDriver). near, far: seen from further than a car's inside,
// as its screen is as big as a car. Metres: at.head over the belt and at.back before the wall, r the half sizes of what is round.
export const DRIVER={flag:32768,near:32,far:55,side:1.16,desk:.34,at:{back:.62,high:1.72,belt:.5},
  head:[.105,.14,.12],body:[.25,.36,.17],arm:[.075,.09,.25],night:.32,
  colour:{skin:[.78,.52,.36],hair:[.03,.022,.018],coat:[.022,.055,.15],seat:[.03,.032,.04],desk:[.028,.03,.036],wall:[.15,.158,.166],door:[.045,.06,.07],lamp:[1,.78,.46]}}
// B2443: seatBox: a small cab of an ordinary driver, whom their own number says (car-people-rules.js); cabBox: a tram's with its desk.
export const seatBox=q=>{const [a,b]=cabBox(q);return [a,b-DRIVER.flag]}
export const cabBox=({belt,top,front,back})=>{
  const [low,high]=[belt,top].map(v=>Math.round(v/CABIN.step)),[from,to]=[front,back].map(v=>Math.round((v+CABIN.ahead)/CABIN.along))
  return [low+64*high,from+128*to+DRIVER.flag]
}
// How far one sees into the cars, as a share of near and far: all of it on the sharpest tier, half on the next two (a phone's), not at all below.
export const cabinOn=level=>[1,.5,.5][level??0]??0
export function cabinBox(coords,ranges){
  const b=[Infinity,-Infinity,Infinity,-Infinity];let wide=0
  for(const [from,to] of ranges)for(let i=from;i<to;i++){
    const y=coords[i*3+1],z=coords[i*3+2];wide=Math.max(wide,Math.abs(coords[i*3]))
    b[0]=Math.min(b[0],y);b[1]=Math.max(b[1],y);b[2]=Math.min(b[2],z);b[3]=Math.max(b[3],z)
  }
  // A lorry's or a van's cab has a wall behind it: a back window has corners near the car's middle.
  let open=0;for(const [from,to] of ranges)for(let i=from;i<to;i++)if(coords[i*3+2]>b[3]-.6&&Math.abs(coords[i*3])<wide*.8&&b[3]-b[2]>1)open=1
  const [low,high]=[b[0],b[1]].map(v=>Math.round(v/CABIN.step)),[front,back]=[b[2],b[3]].map(v=>Math.round((v+CABIN.ahead)/CABIN.along))
  if(wide<CABIN.wide||low<1||high>63||high-low<4||front<0||back>127||back-front<6)return null
  return [low+64*high,front+128*back+16384*open]
}
export function cabinCorners(coords,colors,ranges){
  const box=ranges.length&&cabinBox(coords,ranges)
  if(box)for(const [from,to] of ranges)for(let i=from;i<to;i++){colors[i*3+1]+=2*box[0];colors[i*3+2]+=2*box[1]}
  return !!box
}
// B1716: the light people, cars and animals keep of their own in the deep night (light-rules.js deep, 0-1), when the sky's
// fill hardly lights them: flat, this share of their own colour, and rim, a cool edge of the night sky where a
// surface turns away from the eye. So a walker or a patrol car off the lamps' pools still stands out from the road.
// soft and paint: the power the rim falls off by; on a car's paint it keeps to the very edge, or a black roof looks grey.
export const FIGURE={flat:.045,rim:[.018,.024,.045],soft:2,paint:6}
// The sky the glass mirrors: pale blue by day, the dark blue of the evening at night.
export const skyIn=day=>{const d=clamp(day);return [.04+.14*d,.05+.18*d,.09+.24*d].map(v=>fixed3(v))}

// The window colours of the car models (vehicles-art.js, porsas-art.js, varbola-cars-art.js, patrol.js, parked-cars.js).
export const glassy=new Set([0x23476c,0x323d61,0x214065,0x264f71,0x344964,0x1f3346,0x26384a,0x1d2a3a,0x23303f])

// [hue 0-360, saturation, lightness] of an 0xrrggbb colour.
export function hsl(hex){
  const r=(hex>>16&255)/255,g=(hex>>8&255)/255,b=(hex&255)/255,max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2,d=max-min
  if(!d)return [0,0,l]
  const s=d/(1-Math.abs(2*l-1)),h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4
  return [h*60,s,l]
}
const lightLens=([,,l])=>l>.78 // white or pale blue glass; the amber indicators stay dark
const redLens=([h,s,l])=>(h<14||h>340)&&s>.5&&l>.3&&l<.75
// The kind of one part of a body that faces -z: hex its colour, centre and size its box in the model's frame, low and
// high the model's box (vectors {x,y,z}), paint the body colour, single when the vehicle has one lamp in the middle.
// A lamp sits at the very end of the body, at the side of the plate and the grille (unless single), and is small.
export function kindOf(hex,centre,size,low,high,paint=null,single=false){
  if(hex===paint)return PAINT
  if(glassy.has(hex))return GLASS
  const c=hsl(hex),wide=Math.max(size.x,size.y)
  if(centre.z<low.z+.36&&wide<=.9&&(single||Math.abs(centre.x)>.25)&&lightLens(c))return HEAD
  if(centre.z>high.z-.36&&wide<=1.8&&redLens(c))return TAIL
  return PLAIN
}
