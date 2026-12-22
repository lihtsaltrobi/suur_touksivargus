// B1438: riding a Vikerrong train the long way: its sets, the inside of each car and the seat and aisle rules.
// Pure, so node tests, the server (buswalk-rules.js) and tools/build-trains.mjs import it. The cabin frame is
// buswalk-rules.js's: the train faces -z, x to the right, z back from the middle of the first car, car i at
// z+i*(L+gap). The cars are laid out after the Elron ones: 2+2 seats facing each other in bays, an aisle, a
// vestibule at each pair of wide doors, a WC and a bike and wheelchair corner in one car.
export const gap=.4
// look: trains-art.js shape; L car length over the gangways, n cars, nose: the cab at each end.
export const trainSets={
  16:{name:'Škoda',look:'skoda',L:26.4,n:3,nose:3,doors:[-6.2,5.4]},
  32:{name:'FLIRT',look:'flirt',L:18.6,n:4,nose:2,doors:[-4.3,4.3]}
}
for(const s of Object.values(trainSets))s.length=s.n*s.L+(s.n-1)*gap
export const isTrain=mode=>!!trainSets[mode]
// The floor over the rail top and the ceiling; half the inside width.
export const floor=.62,ceil=2.95,half=1.3,aisle=.32,pitch=1.9
// trains-art.js builds a car with its cab towards +x: the first car turns it to the front (-z), the others to the back.
export const flip=(set,i)=>i===0?-1:1
// One car: doors (z in the car), its seats (each facing -1 to the front or 1 to the back, side -1 left, 1 right),
// the benches they make, the WC and the bike corner, and the cab walls at the ends of the train.
export function car(set,i){
  const {L,n,nose}=set,f=flip(set,i),doors=set.doors.map(x=>x*f).sort((a,b)=>a-b)
  const front=i===0?-L/2+nose+.8:-L/2+.15,back=i===n-1?L/2-nose-.8:L/2-.15
  // The middle car (the second of a FLIRT) has the WC at one door and the bike corner at the other.
  const special=i===(n>>1),zones=[[front,doors[0]-1],[doors[0]+1,doors[1]-1],[doors[1]+1,back]]
  const seats=[],benches=[],o={i,doors,front,back,seats,benches,racks:[],wc:null,bikes:null}
  zones.forEach(([u,v],k)=>{
    if(special&&k===0){o.wc={x:-(half+aisle)/2,z:(u+v)/2,hx:(half-aisle)/2,hz:Math.min(1.1,(v-u)/2)}}
    if(special&&k===2){o.bikes={z0:u,z1:Math.min(v,u+3.4)};u=Math.min(v,u+3.4)}
    const bays=Math.floor((v-u+.05)/pitch)
    if(bays<1)return
    const z0=(u+v)/2-bays*pitch/2
    for(let b=0;b<bays;b++)for(const [z,face] of [[z0+b*pitch+.32,1],[z0+(b+1)*pitch-.32,-1]])for(const side of [-1,1]){
      // The WC takes the left side of its zone.
      if(o.wc&&k===0&&side<0)continue
      const w=(half-aisle)/2
      benches.push({x:side*(aisle+w),z,hx:w,hz:.3})
      for(const s of [0,1])seats.push({x:side*(aisle+w*(s+.5)),z,face,side,window:s===1})
    }
    o.racks.push([u,v])
  })
  return o
}
// The whole train as a walking cabin for buswalk-rules.js (cabins[16], cabins[32]).
export function trainCabin(mode){
  const set=trainSets[mode],cars=[...Array(set.n)].map((_,i)=>car(set,i)),seats=[],blocks=[],doorsAt=[],step=set.L+gap
  cars.forEach((c,i)=>{
    const at=i*step
    for(const s of c.seats)seats.push({...s,z:s.z+at,hx:(half-aisle)/4,hz:.24})
    for(const b of c.benches)blocks.push({...b,z:b.z+at})
    if(c.wc)blocks.push({...c.wc,z:c.wc.z+at})
    for(const d of c.doors)doorsAt.push(d+at)
    // The gangway is a metre wide.
    if(i)for(const side of [-1,1])blocks.push({x:side*(half-.2),z:at-step/2,hx:.55,hz:.3})
  })
  const end=(set.n-1)*step+set.L/2
  return {train:true,mode,L:set.L,n:set.n,floor,ceil,half,aisle,r:.2,seats,blocks,doorsAt,doors:set.doors,cars,
    front:cars[0].front,back:(set.n-1)*step+cars.at(-1).back,end,walls:{x:half+.02,front:cars[0].front-.1,back:(set.n-1)*step+cars.at(-1).back+.1,top:ceil-.12}}
}
// Which car a cabin z is in, and that car's own z.
export function carAt(set,z){
  const step=set.L+gap,i=Math.max(0,Math.min(set.n-1,Math.floor((z+set.L/2+gap/2)/step)))
  return {i,z:z-i*step}
}
// A seat for someone boarding: a free window seat in the car nearest the middle, by the id so friends spread out.
export function boardSeat(c,id=0,taken=[]){
  const mid=(c.n>>1)*(c.L+gap),free=c.seats.filter(s=>s.window&&!taken.some(t=>Math.hypot(t.x-s.x,t.z-s.z)<.3))
  const list=(free.length?free:c.seats).slice().sort((a,b)=>Math.abs(a.z-mid)-Math.abs(b.z-mid))
  return list[Math.abs(+id||0)%Math.min(6,list.length)]
}
// The eye of someone sitting in seat s, looking `look` away from the way the seat faces and turned
// towards the window; yaw in the cabin (0 is the front).
export function seatEye(s,look=0,pitch=.126){
  const base=s.face<0?0:Math.PI,toWindow=s.side*(s.face<0?-1:1)*.4
  return {x:s.x,y:floor+1.22,z:s.z+s.face*-.05,yaw:base+toWindow+look,pitch:-(pitch-.126)*.9-.06}
}
// Standing in the vestibule against an open door on the platform side: that is stepping out.
export function atDoor(c,s,side){
  return c.doorsAt.some(d=>Math.abs(d-s.z)<.65)&&s.x*side>c.half-c.r-.05
}
// B1840: the train standing at stop i of line r with the doors that open there: at a platform shorter than the train
// only those at it (r.doors, counted from the front).
export const opens=(r,i,n)=>!r.doors?.[i]||r.doors[i].includes(n)
export const openAt=(c,r,i)=>r.doors?.[i]?{...c,doorsAt:r.doors[i].map(n=>c.doorsAt[n])}:c
// The point on the platform outside the door nearest z, in the cabin frame.
export function doorStep(c,z,side=1){
  const d=c.doorsAt.reduce((m,u)=>Math.abs(u-z)<Math.abs(m-z)?u:m,c.doorsAt[0])
  return {x:side*(c.half+1.2),z:d}
}
