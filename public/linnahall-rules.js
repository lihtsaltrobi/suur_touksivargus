// B2001: Linnahall (1980) as it is: a low, wide stepped mass of limestone and concrete one walks over from the city to
// the sea. Broad steps from Mere puiestee, a terrace over Rumbi street and its tram, two walkways up over the hall's
// roof and down again, terraces, a pool, a pad for helicopters and steps down to the shore. The measures are the Land
// Board's LoD2 model of the building (etak 28944) and OpenStreetMap's outline (relation 10599398).
// Pure: the drawing (linnahall.js), the ground one stands on (city.js height), the walls and the tests all come from
// the one list of parts here, so what is drawn is what carries.
//
// The frame: w metres across (east), v metres along, from the foot of the city steps towards the sea. Heights are metres
// above sea level, as measured; the game's are `datum` lower.
export const datum=14.8
const A=4.605*Math.PI/180,c=Math.cos(A),s=Math.sin(A)
export const angle=A,origin=[1098.657,-699.626]
export const local=(x,z)=>{const dx=x-origin[0],dz=z-origin[1];return [dx*c-dz*s,-dx*s-dz*c]}
export const world=(w,v)=>[origin[0]+w*c-v*s,origin[1]-w*s-v*c]

// ---- The parts ----
// {w0,w1,v0,v1,h0,h1} a flat or sloping top; along: 'v' or 'w', the way h0 goes to h1; steps: how many treads; under: the
// height of its underside where it is hollow below (a street or a service road runs through); hole: open down to the
// ground; look: how linnahall.js paints it. A later part lies over an earlier one.
const riser=.16
export const parts=[]
const cm=q=>Math.round(q*100)/100
const put=(w0,w1,v0,v1,h,more={})=>{parts.push({w0:cm(w0),w1:cm(w1),v0:cm(v0),v1:cm(v1),h0:h,h1:h,along:'v',steps:0,under:null,hole:false,look:'floor',...more})}
const slope=(w0,w1,v0,v1,h0,h1,more={})=>put(w0,w1,v0,v1,h0,{h1,...more})
const flight=(w0,w1,v0,v1,h0,h1,more={})=>slope(w0,w1,v0,v1,h0,h1,{steps:Math.max(1,Math.round(Math.abs(h1-h0)/riser)),...more})
const hole=(w0,w1,v0,v1)=>put(w0,w1,v0,v1,0,{hole:true})
const rim=.75,PLAZA=10.4,STREET=9.3,ROAD=9.6 // a parapet's height; the terrace; the undersides over Rumbi street and the service road
const lip={look:'coping'}

// The hall: lower terrace, rings, roofs. What the grass banks lean on stands down to the ground.
put(-79,79,160,286,10.35)
for(const [w0,w1] of [[-79,-78.4],[78.4,79]])put(w0,w1,160,286,10.35+rim,lip)
for(const [w0,w1] of [[-79,-27.6],[27.6,79]]){put(w0,w1,160,160.6,10.35+rim,lip);put(w0,w1,285.4,286,10.35+rim,lip)}
// The service yard south of the hall: the road comes in through a gap in the terrace and runs on under the middle.
hole(-70,-22.2,166,176);hole(22.6,70,166,176)
hole(-37,-28.2,160,166)
hole(28.2,36,160,166)
for(const [w0,w1] of [[-70,-37],[36,70]])put(w0,w1,165.4,166,10.35+rim,lip)
for(const w of [-37.6,-28.2,27.6,36])put(w,w+.6,160,166,10.35+rim,lip)
put(-27.6,-22.2,165.4,166,10.35+rim,lip);put(22.6,27.6,165.4,166,10.35+rim,lip)
put(-70,-69.4,166,176,10.35+rim,lip);put(69.4,70,166,176,10.35+rim,lip)
put(-70,70,176,271,13.75)
put(-70,-69.4,176,271,14.35,lip);put(69.4,70,176,271,14.35,lip)
for(const [w0,w1] of [[-70,-21.6],[22.2,70]]){put(w0,w1,176,176.6,14.35,lip);put(w0,w1,270.4,271,14.35,lip)}
put(-61.5,62,181.5,265,16.05)
put(-55,56,186,259.5,18.9)
for(const [w0,w1] of [[-55,-54.6],[55.6,56]])put(w0,w1,186,259.5,19.15,lip)
for(const v of [186,259.1])for(const [w0,w1] of [[-55,-21.6],[22.2,56]])put(w0,w1,v,v+.4,19.15,lip)

// Steps up from the ground at the sides, in the banks.
flight(-90,-79,217,226,4.2,10.35,{along:'w'});flight(79,90,217,226,10.35,4.2,{along:'w'})
put(-79,-78.4,217,226,10.35);put(78.4,79,217,226,10.35)
for(const v of [216.4,226]){slope(-90,-79,v,v+.6,4.2+rim,10.35+rim,{along:'w',...lip});slope(79,90,v,v+.6,10.35+rim,4.2+rim,{along:'w',...lip})}

// The city steps, 54 m wide, and the slot between them where the lower doors are.
flight(-27,27,-1.8,4.5,2.4,5.9);put(-27,27,4.5,6,5.9);flight(-27,27,6,10,5.9,8.1);put(-27,27,10,11.2,8.1);flight(-27,27,11.2,15.2,8.1,PLAZA)
hole(-3,4,-1.8,14)
put(-3,4,14,15.2,PLAZA)
for(const [w0,w1] of [[-27.6,-27],[27,27.6],[-3.6,-3],[4,4.6]])slope(w0,w1,-1.8,15.2,2.4+rim,PLAZA+rim,lip)
put(-3.6,4.6,14.6,15.2,PLAZA+rim,lip)
// The terrace: over the street, the tram and the paths beside them it is a bridge.
put(-27,27,15.2,160,PLAZA)
put(-27.6,27.6,24,54,PLAZA,{under:STREET})
for(const [w0,w1] of [[-27.6,-27],[27,27.6]]){put(w0,w1,15.2,24,PLAZA+rim,lip);put(w0,w1,24,54,PLAZA+rim,{under:STREET,...lip});put(w0,w1,54,160.6,PLAZA+rim,lip)}
// Two flights from the terrace down to the street under it.
export const pits=[[-20,-12],[14,22]]
for(const [w0,w1] of pits){
  flight(w0,w1,54.6,67,3,PLAZA)
  for(const [a,b] of [[w0-.6,w0],[w1,w1+.6]])put(a,b,54,67,PLAZA+rim,lip)
  put(w0-.6,w1+.6,53.4,54,PLAZA+rim,{under:STREET,...lip})
  hole(w0,w1,54,54.6)
}
// The planters down the middle, each a low stone box of soil.
export const planters=Array.from({length:9},(_,k)=>143-12*k)
for(const v of planters){const more=v<54?{under:STREET}:{};put(-3,3,v-3,v+3,PLAZA+.55,{...more,...lip});put(-2.6,2.6,v-2.6,v+2.6,PLAZA+.45,{...more,look:'soil'})}

// ---- Over the hall ----
// The court between the walkways, the service road under it.
put(-22.2,22.6,160,164.5,PLAZA);put(-22.2,22.6,164.5,176,PLAZA,{under:ROAD})
const mid=[-12.4,13.4]
put(...mid,174.4,186,15.55);put(...mid,174.4,176,15.55,{under:ROAD})
put(...mid,186,193.5,18.85);put(...mid,193.5,217.5,22.75);put(...mid,217.5,259.5,18.85);put(...mid,259.5,271,15.45);put(...mid,271,286,10.35)
for(const [v0,v1] of [[193.5,193.9],[217.1,217.5]])put(...mid,v0,v1,23,lip)
// The walkways' profile along v: steps and level stretches.
export const profile=[[153,10.4],[159,13.75,1],[171,13.75],[174,15.55,1],[177,15.55],[185.5,20.6,1],[259.5,20.6],[268.5,15.5,1],[271,15.5],[274.5,13.7,1],[286.5,13.7],[292.5,10.25,1]]
export const walks=[[-21.6,-12.4],[13.4,22.2]]
const roadway=v=>v>=164.5&&v<176?{under:ROAD}:{}
for(const [w0,w1] of walks)for(let k=1;k<profile.length;k++){
  const [va,ha]=profile[k-1],[vb,hb,stepped]=profile[k]
  // Cut where the service road's tunnel begins and ends.
  const cuts=[va,...[164.5,176].filter(v=>v>va&&v<vb),vb]
  for(let i=1;i<cuts.length;i++){
    const [p,q]=[cuts[i-1],cuts[i]],at=v=>ha+(hb-ha)*(v-va)/(vb-va),more=roadway(p)
    ;(stepped?flight:slope)(w0,w1,p,q,at(p),at(q),more)
    for(const w of [w0,w1-.6])slope(w,w+.6,p,q,at(p)+rim,at(q)+rim,{...more,...lip})
  }
}
// Gaps in the parapets: into the courts between the walkways, and steps down onto the roofs beside them.
for(const w of [-13,13.4]){put(w,w+.6,174.6,176,15.55,{under:ROAD});put(w,w+.6,268.7,270.8,15.5)}
export const gates=[222,227]
{const [v0,v1]=gates
  put(-13,-12.4,v0,v1,20.6);put(13.4,14,v0,v1,20.6);put(-21.6,-21,v0,v1,20.6);put(21.6,22.2,v0,v1,20.6)
  flight(-12.4,-8.4,v0,v1,20.6,18.85,{along:'w'});flight(9.4,13.4,v0,v1,18.85,20.6,{along:'w'})
  flight(-25.6,-21.6,v0,v1,18.9,20.6,{along:'w'});flight(22.2,26.2,v0,v1,20.6,18.9,{along:'w'})
  for(const v of [v0-.6,v1])for(const [w0,w1,h0,h1] of [[-12.4,-8.4,20.6,18.85],[9.4,13.4,18.85,20.6],[-25.6,-21.6,18.9,20.6],[22.2,26.2,20.6,18.9]])slope(w0,w1,v,v+.6,h0+rim,h1+rim,{along:'w',...lip})
}

// ---- The sea side ----
put(-27,27.6,286,298,10.25);put(-27,-22.2,286,292.5,10.35);put(22.6,27.6,286,292.5,10.35)
for(const [w0,w1] of walks){ // the last of the walkways again, over the cross terrace
  flight(w0,w1,286.5,292.5,13.7,10.25);put(w0,w1,286,286.5,13.7)
  for(const w of [w0,w1-.6]){slope(w,w+.6,286.5,292.5,13.7+rim,10.25+rim,lip);put(w,w+.6,286,286.5,13.7+rim,lip)}
}
flight(-27,27.6,298,307,10.25,5.4)
put(-27,27.6,307,400,5.4)
flight(...mid,286,296,10.35,5.4);put(...mid,296,307,5.4)
for(const [a,b] of [[-13,-12.4],[13.4,14]]){put(a,b,292.5,298,10.25+rim,lip);slope(a,b,298,307,10.25+rim,5.4+rim,lip)}
for(const [a,b] of [[-27.6,-27],[27.6,28.2]]){
  put(a,b,286,298,10.3+rim,lip);slope(a,b,298,307,10.25+rim,5.4+.5,lip);put(a,b,307,400,5.9,lip);slope(a,b,400,408.5,5.9,1.9+.5,lip)
}
// The pool between the terraces, a hand's breadth of dark water; steps out of it in every corner.
export const pool={w0:-10,w1:11,v0:320,v1:356,water:4.8}
put(pool.w0,pool.w1,pool.v0,pool.v1,pool.water,{look:'water'})
for(const [v0,v1,a,b] of [[320,322,5.4,pool.water],[354,356,pool.water,5.4]])flight(pool.w0,pool.w1,v0,v1,a,b)
export const pad={w:.5,v:379,r:11} // the helicopters' circle
// Down to the shore, as wide as the city steps.
flight(-27,27.6,400,408.5,5.4,1.9)
// The quay by the basin west of the terraces: a low stone bank with deep steps down to the water's edge.
export const quay={w0:-50.5,w1:-39,v0:358,v1:394}
{const {v0,v1}=quay
  flight(-50.5,-44.5,v0,v1,2.1,3.15,{along:'w'});put(-44.5,-41,v0,v1,3.15);flight(-41,-39,v0,v1,3.15,2.1,{along:'w'})
  for(const v of [v0-.6,v1]){slope(-50.5,-44.5,v,v+.6,2.1+.3,3.15+.3,{along:'w',...lip});put(-44.5,-41,v,v+.6,3.45,lip);slope(-41,-39,v,v+.6,3.45,2.4,{along:'w',...lip})}
}
export const onQuay=(x,z)=>{const [w,v]=local(x,z);return w>quay.w0-1&&w<quay.w1+1&&v>quay.v0-1.5&&v<quay.v1+1.5}

// ---- Asked by place ----
export const reach={w0:-90,w1:90,v0:-1.8,v1:408.5}
const lines=(a,b)=>[...new Set(parts.flatMap(p=>[p[a],p[b]]))].sort((x,y)=>x-y)
export const ws=lines('w0','w1'),vs=lines('v0','v1')
// Which part is on top of every cell of the plan, as its number + 1 (0: none).
export const plan=new Uint16Array((ws.length-1)*(vs.length-1))
{const at=new Map(ws.map((w,k)=>[w,k])),along=new Map(vs.map((v,k)=>[v,k])),W=ws.length-1
  parts.forEach((p,n)=>{for(let j=along.get(p.v0);j<along.get(p.v1);j++)plan.fill(n+1,j*W+at.get(p.w0),j*W+at.get(p.w1))})}
const cellOf=(list,q)=>{let a=0,b=list.length-1;while(b-a>1){const m=(a+b)>>1;if(list[m]<=q)a=m;else b=m}return a}
export function partAt(w,v){
  if(!(w>=reach.w0&&w<reach.w1&&v>=reach.v0&&v<reach.v1))return null
  const n=plan[cellOf(vs,v)*(ws.length-1)+cellOf(ws,w)]
  return n?parts[n-1]:null
}
// The height of a part's top at a point. On a flight one walks along a line half a step over the treads' feet, so wheels
// and soles are never more than half a step off the stone; tread: the step itself.
export function topOf(p,w,v,tread=false){
  if(p.h0===p.h1)return p.h0
  const [a,b]=p.along==='w'?[p.w0,p.w1]:[p.v0,p.v1],f=Math.min(1,Math.max(0,((p.along==='w'?w:v)-a)/(b-a)))
  if(!p.steps)return p.h0+(p.h1-p.h0)*f
  const rise=(p.h1-p.h0)/p.steps
  if(tread)return p.h0+rise*Math.min(p.steps,rise>0?Math.floor(f*p.steps)+1:Math.floor(f*p.steps))
  return Math.min(Math.max(p.h0,p.h1),p.h0+(p.h1-p.h0)*f+Math.abs(rise)/2)
}
// The ground a point has where the elevation model is not there (a tile without heights lies at the game's 0): the whole
// building is raised so that it still stands on it.
export const flat=3.4
export const liftOf=known=>known?-datum:-flat

export const climb=1.2 // streets.js: how high above the feet a floor may lie and still be stepped onto
// The floor for one at x,z whose feet are at y, where the ground without the building is `ground`: over the hollow parts it
// is the terrace for whoever is up there or sets out along it, the street for whoever is down there. Without a height (a
// thing placed once) the terrace carries where it is solid, the street where it is a bridge.
export function floorAt(x,z,y,heading,ground,known=true){
  if(x<975||x>1215||z<-1130||z>-685)return ground
  const [w,v]=local(x,z),p=partAt(w,v)
  if(!p||p.hole)return ground
  const top=topOf(p,w,v)+liftOf(known)
  if(top<=ground)return ground
  if(y!=null&&y!==-Infinity){
    if(top<=y+climb)return top
    return p.under===null&&y+3<ground?top:ground // fallen out of the world under it: up again
  }
  if(p.under===null)return top
  return Number.isFinite(heading)&&Math.abs(Math.sin(heading)*-s+Math.cos(heading)*-c)>.7?top:ground
}
// The step of a flight a foot stands on, or null off the flights (foot-plant.js).
export function treadAt(x,z,y,known=true){
  if(x<975||x>1215||z<-1130||z>-685)return null
  const [w,v]=local(x,z),p=partAt(w,v)
  if(!p?.steps)return null
  const h=topOf(p,w,v,true)+liftOf(known)
  return Math.abs(h-y)<.6?h:null
}
export const onSteps=(x,z,y,known=true)=>treadAt(x,z,y,known)!==null

// ---- Built from it ----
// The plan's cells of one part put together into as few rectangles as a sweep gives: {p,w0,w1,v0,v1}.
export function rects(want=()=>true){
  const W=ws.length-1,V=vs.length-1,done=new Uint8Array(plan.length),out=[]
  for(let j=0;j<V;j++)for(let i=0;i<W;i++){
    const n=plan[j*W+i]
    if(!n||done[j*W+i]||parts[n-1].hole||!want(parts[n-1]))continue
    let k=i;while(k<W&&plan[j*W+k]===n&&!done[j*W+k])k++
    let m=j+1;for(;m<V;m++){let same=true;for(let q=i;q<k&&same;q++)same=plan[m*W+q]===n&&!done[m*W+q];if(!same)break}
    for(let a=j;a<m;a++)done.fill(1,a*W+i,a*W+k)
    out.push({p:parts[n-1],w0:ws[i],w1:ws[k],v0:vs[j],v1:vs[m]})
  }
  return out
}
// The upright faces: along every line of the plan, the runs between the same two parts, and what of the one part's mass
// shows (and stands in the way) beside the other: {p the part whose face it is, from, to [w,v], in: which way its mass
// lies [dw,dv], lo, hi: the face's foot and top at both ends; a foot of null is the ground}.
export function faces(){
  const W=ws.length-1,V=vs.length-1,out=[]
  const cell=(i,j)=>i<0||j<0||i>=W||j>=V?0:plan[j*W+i],solid=n=>n&&!parts[n-1].hole?parts[n-1]:null
  const show=(p,q,from,to,into)=>{
    if(!p)return
    const top=r=>[topLine(r,from),topLine(r,to)],hi=top(p),bottom=p.under===null?null:[p.under,p.under]
    const add=(lo,hi)=>{
      if(!lo)return out.push({p,from,to,in:into,lo,hi})
      let [d0,d1]=[hi[0]-lo[0],hi[1]-lo[1]],[f0,f1]=[0,1]
      if(d0<.01&&d1<.01)return
      if(d0<0)f0=d0/(d0-d1);else if(d1<0)f1=d0/(d0-d1)
      const at=(l,f)=>l[0]+(l[1]-l[0])*f,spot=f=>[from[0]+(to[0]-from[0])*f,from[1]+(to[1]-from[1])*f]
      out.push({p,from:spot(f0),to:spot(f1),in:into,lo:[at(lo,f0),at(lo,f1)],hi:[at(hi,f0),at(hi,f1)]})
    }
    if(!q)return add(bottom,hi)
    const over=top(q)
    add(bottom?bottom.map((h,k)=>Math.max(h,over[k])):over,hi)          // over the other's top
    if(q.under!==null)add(bottom,hi.map(h=>Math.min(h,q.under)))        // under the other, where that is hollow
  }
  const run=(n,a,b,point,into)=>{
    let from=0
    for(let q=1;q<=n;q++){
      if(q<n&&a(q)===a(from)&&b(q)===b(from))continue
      if(a(from)!==b(from)){const x=solid(a(from)),y=solid(b(from));show(x,y,point(from),point(q),into);show(y,x,point(from),point(q),into.map(d=>-d))}
      from=q
    }
  }
  for(let i=0;i<=W;i++)run(V,q=>cell(i-1,q),q=>cell(i,q),q=>[ws[i],vs[q]],[-1,0])
  for(let j=0;j<=V;j++)run(W,q=>cell(q,j-1),q=>cell(q,j),q=>[ws[q],vs[j]],[0,-1])
  return out
}
const topLine=(p,[w,v])=>{
  if(p.h0===p.h1)return p.h0
  const [a,b,q]=p.along==='w'?[p.w0,p.w1,w]:[p.v0,p.v1,v]
  return p.h0+(p.h1-p.h0)*(q-a)/(b-a)
}
const thin=p=>p.look==='coping'&&Math.min(p.w1-p.w0,p.v1-p.v0)<.61
// What stands in the way: the parapets whole (a sloping one with its own height along it), of the big masses only the
// outer .6 m behind each face, so that a vehicle whose nose is over a flight's last steps does not meet the landing it is
// about to be on. The floors carry by floorAt(). base: free below that height. The terrace over the street and the court
// over the service road are whole, for the rain and the camera under them.
export function walls(known=true){
  const lift=liftOf(known),out=[],deep=.6
  const add=(p,w0,w1,v0,v1,h,base)=>{
    const [x,z]=world((w0+w1)/2,(v0+v1)/2),b={x,z,w:w1-w0,d:v1-v0,h:h+lift,a:A,c,s}
    if(p.h0!==p.h1&&h>Math.min(p.h0,p.h1))b.roofAt=(x,z)=>Math.min(h,topOf(p,...local(x,z)))+lift
    if(base!=null){
      b.base=base+lift
      const around=[[w0,v0],[w1,v0],[w1,v1],[w0,v1]].map(q=>world(...q))
      Object.assign(b,{minX:Math.min(...around.map(q=>q[0])),maxX:Math.max(...around.map(q=>q[0])),minZ:Math.min(...around.map(q=>q[1])),maxZ:Math.max(...around.map(q=>q[1]))})
    }
    out.push(b)
  }
  const whole=p=>thin(p)||p.under!==null&&p.h0===PLAZA&&p.h1===PLAZA
  for(const {p,w0,w1,v0,v1} of rects(whole))add(p,w0,w1,v0,v1,topLine(p,p.h1>p.h0?[p.along==='w'?w1:w0,v1]:[w0,v0]),p.under)
  for(const f of faces()){
    if(whole(f.p)||f.p.steps||f.lo&&Math.max(f.hi[0]-f.lo[0],f.hi[1]-f.lo[1])<.32)continue
    const [dw,dv]=f.in,w0=Math.min(f.from[0],f.to[0]),w1=Math.max(f.from[0],f.to[0]),v0=Math.min(f.from[1],f.to[1]),v1=Math.max(f.from[1],f.to[1])
    add(f.p,w0+Math.min(0,dw*deep),w1+Math.max(0,dw*deep),v0+Math.min(0,dv*deep),v1+Math.max(0,dv*deep),Math.max(...f.hi),f.p.under)
  }
  return out
}
// The bare ground round it as the game's elevation model has it, in decimetres above the sea: every 20 m from w -100 and
// v -20 on. The building lies in four tiles; the one that draws it does not know the others' heights.
const bare=[[40,38,35,35,36,35,30,28,28,26,7],[36,35,34,34,36,35,29,26,26,23,19],[33,33,34,35,36,34,30,26,26,25,23],[32,32,32,32,34,34,31,28,27,26,24],[34,33,34,34,34,34,34,33,32,31,31],[36,37,37,37,38,37,37,38,37,35,36],[38,40,41,41,42,42,40,41,40,38,38],[41,43,43,43,44,45,43,44,43,42,44],[49,51,49,46,46,47,45,46,46,44,47],[67,67,64,49,48,48,67,80,76,48,52],[70,82,62,55,49,49,51,60,91,46,55],[68,84,64,51,49,49,51,60,86,46,57],[55,78,66,53,50,49,56,70,70,55,65],[53,70,66,54,50,49,56,70,62,64,53],[56,80,65,54,51,50,55,73,63,56,49],[60,86,58,50,48,49,57,73,68,48,48],[57,80,75,54,39,42,52,63,61,46,43],[28,33,38,44,39,42,41,44,44,39,40],[0,0,23,35,22,26,32,24,34,38,38],[0,0,19,23,18,20,23,14,12,21,33],[0,0,16,22,20,21,23,18,1,2,9],[0,0,15,23,23,23,23,22,0,0,1],[0,0,12,22,21,24,22,4,0,0,0]]
export function groundAt(w,v,known=true){
  if(!known)return flat
  const a=Math.min(10,Math.max(0,(w+100)/20)),b=Math.min(bare.length-1,Math.max(0,(v+20)/20)),i=Math.min(9,Math.floor(a)),j=Math.min(bare.length-2,Math.floor(b)),f=a-i,g=b-j
  return ((bare[j][i]*(1-f)+bare[j][i+1]*f)*(1-g)+(bare[j+1][i]*(1-f)+bare[j+1][i+1]*f)*g)/10
}
// The posts the terrace rests on between the tram and the street's path.
export const posts=[-24,-12,0,12,24].map(w=>({w,v:35.1,r:.45}))
// Low lamps along both sides: down the terrace, by the pool and at the shore.
export const lamps=[...[70,97,125,150].flatMap(v=>[-25,25].map(w=>[w,v])),...[20].flatMap(v=>[-25,25].map(w=>[w,v])),
  ...[311,338,366,397].flatMap(v=>[-25,25.6].map(w=>[w,v]))]

// The outline on the ground, for landmarks.json (what stands there in other data gives way to this).
export const outline=()=>[[-28,-2],[28,-2],[28,160],[80,160],[80,287],[28.4,287],[28.4,409],[-28,409],[-28,287],[-80,287],[-80,160],[-28,160]].map(([w,v])=>world(w,v).map(n=>Math.round(n*10)/10))

// ---- Far off ---- (tools/skyline-linnahall.mjs puts them into public/skyline.bin): plain boxes [w0,w1,v0,v1,from,to].
export const far=[[-27.5,27.5,8,160,2,10.4],[-27.5,27.5,0,8,2,6.5],[-79,79,160,286,3,10.35],[-70,70,176,271,10.3,13.75],[-61.5,62,181.5,265,13.7,16.05],[-55,56,186,259.5,16,18.9],
  [-21.6,-12.4,182,264,18.8,21],[13.4,22.2,182,264,18.8,21],[-12.4,13.4,193.5,217.5,18.8,22.75],[-27,27.6,286,302,3,10.25],[-27,27.6,302,404,1.5,5.4]]
