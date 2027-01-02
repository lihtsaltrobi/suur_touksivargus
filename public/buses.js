import {T,box,cyl,group,sign,bake,form,dispose,wheel,ink,white} from './art.js'
import {lines,point,pose,running,vehicleId,parseId,laneSide,doorsOpen,fleetFor,passes} from './transit.js'
import {tripAt} from './transit-late.js' // B2238
import {driverOf} from './bus-take-rules.js' // B2443
import {codeOf,SEATS} from './car-people-rules.js'
import {seatPeople} from './car-shine.js'
import {ghost} from './hung.js'
import {G,camera} from './game.js'
import {post,slab,toWorld} from './props-rules.js'
import {seat} from './bench-rules.js'
import {standing,slackAt} from './standing.js'
import {lineAt} from './special-tram.js' // B2014
import {gap,shapes,bodyOf} from './transit-kinds-rules.js'
import {driven} from './driven-line.js' // B2388
import {busSpec} from './drive-rules.js'
import {bays} from './bus-cabin-rules.js'
import {cabins} from './buswalk-rules.js'
import {models,built,paints} from './transit-model.js'
import {thing,stand,keep} from './thing-rules.js'
import {note,carry} from './traffic-turns.js'
import {reach,claim,claimBoxes,gathered,busTurn} from './transit-yield.js'
import {kind as intercity} from './coach-art.js'
import {trainKinds} from './trainride-art.js'
import {isTrain} from './trainride-rules.js'
import {covers as onLandmark} from './landmark-rules.js'
import {clearStop} from './stop-spots.js'
import {stopPlace,onTrack} from './track-way.js' // B2139
import {spot,quadOf,materialOf,hold} from './sign-atlas.js'
import {signPixels} from './sign-atlas-rules.js'
import {visit} from './flags-rules.js'
import {dress} from './flags-art.js'
import {shelterFeet,FOOT} from './contact-rules.js'
import {place} from './street-model.js' // B1825
import {late,offPage} from './build-steps.js'
import {doorsOn,ahead} from './doorway.js'
import {busDoors} from './doorway-rules.js'

// Bus, trolleybus and tram models face -z with the body centred on the origin.
// Each body (transit-kinds-rules.js bodyOf: B1821, the long bus and the old tram are bodies of their own): its colour, the
// section length, sections, lane offset (top speeds are in transit.js). top: the roof one stands on (rides.js), lamps: its lamps (lamp-rules.js spots), flag: how
// far behind the front the flags of a state visit stand.
const kinds={
  1:{name:'Buss',lamps:'bus',title:'bus',...paints[1],...shapes[1],top:3,flag:.9},
  2:{name:'Troll',lamps:'bus',title:'trolleybus',...paints[2],...shapes[2],top:3,flag:.9},
  long:{name:'Buss',lamps:'long',title:'bus',...paints[1],...shapes.long,top:3,flag:.9},
  4:{name:'Tramm',lamps:'tram',title:'tram',...paints[4],...shapes[4],top:3.1,flag:1.7},
  old:{name:'Tramm',lamps:'old',title:'tram',...paints[4],...shapes.old,top:3.1,flag:1.2},
  8:intercity,...trainKinds
}
const flown={1:true,2:true,4:true} // B1535: the city's own buses, trolleybuses and trams
// B1821: made in Blender (tools/blender/bus.py, tram.py); what follows it here is the hand-built one, which stands in until
// the file is there. i: which section, first and last: whether it has the front and the rear.
export function coach(root,kind,ref,to,first,last,i=first?0:last?kinds[kind].sections-1:1){
  const k=kinds[kind],L=k.length,g=group(root),made=built(g,kind,i)
  if(made){
    g.userData.b1027body=made.mesh // B2362: near-cars.js bodyOf, which would not know it while its doors are open
    g.userData.doors=doorsOn(made.mesh,'transit-doors-'+kind+'-'+i,()=>busDoors(kind,i,true),made.far)
    if(first)display(g,kind,ref,to)
    return g
  }
  const body=group(g)
  const h=L/2,tram=k.title==='tram',glass=0x305477,rim=0xabbccc
  form(body,k.color,[[.28,2.29,L-.28],[.48,2.5,L],[1.41,2.5,L]],-8)
  form(body,ink,[[1.39,2.5,L],[2.67,2.5,L-.15],[2.84,2.39,L-.34]],-8)
  form(body,white,[[2.8,2.46,L-.24],[2.985,2.33,L-.45]],-8)
  box(body,rim,0,3,-.24,1.69,.211,L*.46)
  for(let i=-3;i<=3;i++)box(body,0x596c78,0,3.111,i*.255-.24,1.38,.025,.104)
  for(const d of [-1,1]){
    box(body,white,d*1.25,1.087,0,.03,.591,L*.867)
    box(body,k.trim,d*1.249,2.714,0,.025,.107,L*.864)
    box(body,k.color,d*1.265,.906,0,.021,.083,L*.852)
    for(const {z,w:pitch,door} of bays(cabins[kind],i)){
      if(d===1&&door){
        box(body,ink,1.278,1.429,z,.081,2.265,pitch)
        for(const leaf of [-1,1]){
          box(body,glass,1.326,1.506,z+leaf*pitch*.25,.023,1.911,pitch*.409)
          box(body,0xaccfe8,1.343,2.311,z+leaf*pitch*.25,.012,.06,pitch*.406)
          box(body,0xffcb32,1.341,1.207,z+leaf*.085,.011,.427,.036)
        }
        box(body,0xfcc727,1.33,.364,z,.083,.061,pitch)
      }else{
        box(body,glass,d*1.256,1.98,z,.025,1.015,pitch-.07)
        box(body,0x679cb8,d*1.273,2.309,z,.009,.196,pitch-.072)
        box(body,ink,d*1.279,2.201,z,.007,.043,pitch-.067)
      }
    }
    if(tram){
      // A low skirt conceals the bogies, with a ribbed joint between sections.
      box(body,k.color,d*1.257,.54,0,.052,.69,L*.856)
      box(body,k.trim,d*1.29,.274,0,.015,.083,L*.856)
      for(const z of [-1.76,-1.13,1.13,1.76])cyl(body,0x596573,d*.977,.232,z,.462,.171,.462).rotation.z=Math.PI/2
      if(!first)for(let i=0;i<5;i++)box(body,i%2?ink:0x516172,d*1.164,1.527,-h+.069+i*.117,.184,2.48,.117)
    }else for(const z of [-3.29,3.29]){
      const hub=wheel(body,d*1.186,.48,z,.48,Math.PI/3,first&&z<0)
      cyl(hub,ink,0,0,0,.96,.297,.96).rotation.z=Math.PI/2
      cyl(hub,rim,0,0,0,.614,.314,.614).rotation.z=Math.PI/2
      cyl(hub,ink,0,0,0,.343,.332,.343).rotation.z=Math.PI/2
      // B1302: holes in the rim, so the wheel is seen to turn.
      for(let i=0;i<6;i++)box(hub,ink,d*.155,Math.cos(i*Math.PI/3)*.235,Math.sin(i*Math.PI/3)*.235,.02,.075,.075)
    }
    if(first){
      box(body,ink,d*1.286,2.528,-h+.64,.482,.065,.09)
      box(body,ink,d*1.478,2.3,-h+.64,.133,.45,.185)
      box(body,white,d*.855,.887,-h-.022,.352,.165,.074)
      box(body,0xffc530,d*.991,1.023,-h-.023,.095,.075,.069)
    }
    if(last){
      box(body,0xeb3946,d*.952,.97,h+.013,.139,.623,.057)
      box(body,white,d*.946,1.041,h+.054,.145,.116,.032)
    }
  }
  if(first){
    box(body,glass,0,1.791,-h+.007,2.134,1.125,.109).rotation.x=.057
    box(body,ink,0,2.576,-h+.047,2.146,.421,.137)
    box(body,ink,0,.618,-h-.016,1.208,.19,.037)
    box(body,white,0,.642,-h-.045,.438,.116,.029)
    for(const x of [-.54,.54]){
      const arm=group(body,x+.438,1.319,-h-.096);arm.rotation.z=-.22;arm.userData.part={kind:'wiper',way:-.9}
      box(arm,ink,-.449,0,0,.898,.038,.025)
    }
  }
  if(last){
    box(body,glass,0,1.954,h-.02,2.074,1.026,.105)
    for(let i=0;i<4;i++)box(body,ink,0,.811+i*.123,h+.017,1.426,.07,.049)
    box(body,white,0,.525,h+.027,.453,.125,.043)
  }
  if(kind===2){
    box(body,0x5d6873,0,3.092,-1.68,1.49,.195,2.152)
    for(const d of [-1,1]){
      box(body,k.color,d*1.109,3.092,0,.16,.354,L*.8)
      for(let i=0;i<6;i++)box(body,ink,d*1.197,3.095,2.35+i*.305,.018,.213,.143)
    }
  }
  if(kind===4&&!first&&!last||kind==='old'&&first){
    box(body,0x5d6873,0,3.08,0,1.4,.12,2)
    const arm=box(body,0x39424b,0,3.55,.2,.08,1,.08);arm.rotation.x=.55
    box(body,0x39424b,0,4,-.1,1.5,.06,.12)
  }
  bake(body,'coach-'+kind+'-'+first+'-'+last)
  // B1543: the doors open at a stop (fleet place(), transit.js doorsOpen). B1815: the body itself is open there then and
  // the saloon is seen through it (doorway.js), in the same one mesh.
  g.userData.doors=doorsOn(body.children[0],'coach-doors-'+kind+'-'+first+'-'+last,()=>busDoors(kind,i))
  if(first){
    const front=sign(g,ref+'  '+to,0,2.6,-L/2-.06,2.1,.34,'#151b22','#ffb21e');front.rotation.y=Math.PI
    sign(g,ref,1.292,2.596,-L/2+2.6,.7,.34,'#151b22','#ffb21e').rotation.y=Math.PI/2
  }
  return g
}
// The line's number and its end over the windscreen, the number by the front door too. Where: [y, z before the middle, how wide, how far it leans back].
const boards={1:[2.61,-5.865],2:[2.61,-5.865],long:[2.61,-4.265],4:[2.62,-3.95,1.5,.68],old:[2.70,-4.155,1.42]}
function display(g,kind,ref,to){
  const [y,z,w=1.96,lean=0]=boards[kind],x=kinds[kind].wide||1.285
  sign(g,ref+'  '+to,0,y,z,w,.32,'#151b22','#ffb21e').rotation.set(lean,Math.PI,0)
  sign(g,ref,x,2.60,kind==='old'?-1.2:kind===4?-1.05:-kinds[kind].length/2+2.6,.7,.3,'#151b22','#ffb21e').rotation.y=Math.PI/2
}
// Two trolley poles from the roof back up to the wire, or lowered to the roof without one.
function poles(g){
  const list=[0,1].map(()=>cyl(g,0x2c3339,0,0,0,.07,1,.07))
  const up=new T.Vector3(0,1,0),dir=new T.Vector3()
  return (wire,lift)=>{
    for(const [i,pole] of list.entries()){
      const x0=(i-.5)*.5,y0=3.15,z0=-1.6
      const [x,y,z]=wire?[wire+(i-.5)*.64,lift,4.4]:[x0,3.3,4.6]
      dir.set(x-x0,y-y0,z-z0)
      const len=dir.length()
      pole.scale.set(.07,len,.07);pole.position.set((x+x0)/2,(y+y0)/2,(z+z0)/2)
      pole.quaternion.setFromUnitVectors(up,dir.normalize())
    }
  }
}
const long3=[-3.6,0,3.6],short2=[-2.4,2.4] // where the van sized pieces stand along a body of over 10 m, and a shorter one
// The fleet near the player. Routes come once from /transit. B979: which vehicles exist and where
// they are comes from the shared timetable (transit.js trip()) and the server clock, so every
// player sees the same bus at the same place; only the nearest few are built as models.
// B1438: railAt(x,z) is the rail top, for the trains. B1545: tramAt(x,z,y) where a tram stands, on the deck its track rides.
// ground(): a count that is another one once the ground under them is (city.js).
export function fleet(root,heightAt,wires,railAt=heightAt,tramAt=heightAt,ground=()=>0){
  const net={stops:[],routes:[]},live=[]
  fetch('/transit').then(r=>r.json()).then(d=>{net.stops=d.stops;net.routes=lines(d.routes);for(const i in d.busLanes||{}){const r=net.routes[i];if(r)r.lanes=d.busLanes[i].map(([a,b,s])=>[r.moved?.(a)??a,r.moved?.(b)??b,s])}}).catch(()=>{})
  let near=[],seen=null,nextLook=0,now=0,guest=null,nextVisit=0,meX,meZ,beat=0,made=0,due=[],lead=0
  const at=r=>isTrain(r.mode)?now+lead:now // B2161
  function make(r,dep){
    const body=bodyOf(r,dep),k=r.company?{...kinds[body],name:r.company}:kinds[body],g=group(root),parts=[] // B1404: the operator's name on the ticket
    for(let i=0;i<k.sections;i++)parts.push(k.build?k.build(g,r.ref,r.to,i):coach(g,body,r.ref,r.to,i===0,i===k.sections-1))
    const v={id:vehicleId(r,dep),seat:made++,dep,kind:r.mode,body,made:models.count,r,k,g,parts,d:0,speed:0,wait:0,next:0,x:0,z:0,a:0,y:0,pieces:[]}
    if(r.mode===2)v.poles=poles(parts[0])
    if(r.mode<3)seatPeople(parts[0],codeOf(driverOf(v.id).n,SEATS.driver)) // B2443: who drives it is seen through the windscreen
    live.push(v)
    return v
  }
  // Where the schedule puts v now; false once its trip is over.
  function sync(v){
    const s=tripAt(v.r,v.dep,at(v.r))
    if(!s)return false
    Object.assign(v,s);place(v)
    for(let i=0;i<v.parts.length;i++)note((v.go??=v.parts.map(actor=>({actor})))[i],now)
    return true
  }
  // B1821: what was built before the file of its model came is built again, but for one somebody here rides in.
  function renew(i){
    const v=live[i]
    if(v.made===models.count||v===G.passenger)return
    if(!models.fresh(v.body,v.made)){v.made=models.count;return}
    const {rider,wanted}=v;dispose(v.g);live.splice(i,1)
    const q=make(v.r,v.dep);live.pop();live.splice(i,0,q);Object.assign(q,{rider,wanted,x:v.x,z:v.z});sync(q)
  }
  // Which departures to build: the nearest within 380 m, re-chosen once a second.
  function look(px,pz){
    if(!seen||Math.hypot(px-seen.x,pz-seen.z)>60){seen={x:px,z:pz};near=net.routes.filter(r=>passes(r,px,pz,520))}
    const found=[]
    for(const r of near)for(const dep of running(r,at(r))){
      const s=tripAt(r,dep,at(r)),q=s&&point(r,s.d),g=q&&Math.hypot(q.x-px,q.z-pz)
      if(g<380)found.push({r,dep,g})
    }
    found.sort((a,b)=>a.g-b.g)
    const keep=new Set(),first=!live.length
    due=[]
    for(const {r,dep} of found.slice(0,fleetFor(G.quality))){ // B1543: by the tier
      const id=vehicleId(r,dep);keep.add(id)
      if(!live.some(v=>v.id===id)){if(first)sync(make(r,dep));else due.push({id,r,dep})} // B1982: later on one a picture (update())
    }
    for(let i=live.length-1;i>=0;i--){
      const v=live[i]
      if(!keep.has(v.id)&&!v.rider&&!(now-v.wanted<3)&&Math.hypot(v.x-px,v.z-pz)>420){dispose(v.g);live.splice(i,1)}
    }
  }
  // B2388: a bus is driven along its line by its wheels; the line alone has corners and lanes that begin from one metre to the next.
  const wayOf=(r,k,body)=>driven(busSpec(shapes[body]||shapes[1]),(m,o)=>{
    const on=Math.max(0,Math.min(r.length,m)),q=point(r,on,laneSide(r,on,k.side)),past=m-on
    o.x=q.x+q.dx*past;o.z=q.z+q.dz*past
  }),driveAt={x:0,z:0,a:0,a2:0}
  function bodyAt(v,i){
    const {k}=v;(v.way??=wayOf(v.r,k,v.body)).pose(v.d-k.length/2,driveAt)
    if(!i)return {x:driveAt.x,z:driveAt.z,a:driveAt.a}
    const h=k.length/2+gap/2,{a,a2}=driveAt
    return {x:driveAt.x+(Math.sin(a)+Math.sin(a2))*h,z:driveAt.z+(Math.cos(a)+Math.cos(a2))*h,a:a2}
  }
  function place(v){
    const {r,k}=v
    v.pieces.length=0;v.boxes=[];const placed=v.placed,lane=k.rail?0:laneSide(r,v.d,k.side),along=k.length>10?long3:short2;v.placed=true
    for(let i=0;i<k.sections;i++){
      // A train car stands on its two bogies, a road vehicle on axles 7 m apart.
      const front=v.d-i*(k.length+gap),c=k.rail?pose(r,front-k.length*.16,k.length*.68):r.mode===4?pose(r,front-k.length/2+3.5,7,lane):bodyAt(v,i),o=v.parts[i]
      // B1982: one far off stands on one answer for a metre or so, as the cars do (standing.js slackAt).
      const slack=placed&&meX!==undefined?slackAt(Math.hypot(meX-c.x,meZ-c.z)):0,at=(v.stood??=[])[i]??={y:0,ask:standing(k.rail?railAt:r.mode===4?tramAt:heightAt)}
      at.y=at.ask(ground(),c.x,c.z,placed?at.y:undefined,undefined,slack)
      const y=at.y+(k.rail?.04:0)
      o.position.set(c.x,y+.02,c.z);o.rotation.y=c.a
      if(!i){v.x=c.x;v.z=c.z;v.a=c.a;v.y=y}
      v.boxes.push({x:c.x,y,z:c.z,a:c.a,hl:k.length/2,hw:1.27})
      // Van sized pieces along the body for the existing car collision paths. Hard: an impatient
      // traffic car (spacing.js patience) still never pushes into one (B1001).
      const sin=Math.sin(c.a),cos=Math.cos(c.a)
      for(let j=0;j<along.length;j++){const s=along[j];v.pieces.push({x:c.x+sin*s,y,z:c.z+cos*s,a:c.a,ride:true,flow:true,hard:true,type:'Van',pace:v.speed})}
    }
    // B1001: the road it is about to drive over, which traffic keeps clear.
    // B1438: a train keeps to its rails, no road to claim.
    v.claim=k.rail?[]:claim(r,v.d,reach(v),lane,v.y)
    if(!k.rail)v.boxes.push(...claimBoxes(v.claim))
    k.update?.(v)
    // B1543: the doors stand open from a moment after it stops until a moment before it pulls away (transit.js).
    const open=!k.rail&&(!!v.opened||!v.r.jolts?.[v.next-1]&&doorsOpen(v.r,v)) // B2443: opened: its people get out of it here
    if(open!==!!v.open){v.open=open;for(const o of v.parts)o.userData.doors?.(open,true)}
    if(v.poles&&v.checked!==Math.round(v.d/6)){
      v.checked=Math.round(v.d/6)
      const wire=wires(v.x,v.z,k.side+1.2)
      // Height of the wire over the road, minus the 2 cm the body is raised.
      v.poles(wire?-k.side:0,5.86)
    }
  }
  return {live,network:net,
    // Pieces of every vehicle, for traffic, player cars and walkers to treat as cars.
    // B1982: near: a point {x,z}, for one who asks in every frame what is within a few metres of it: the vehicles that reach
    // to 60 m from there, whole.
    pieces(near){return gathered(live,'pieces',[],near)},
    // B1982: those pieces and then the claims, the stretch ahead of each, put among the traffic's obstacles.
    block(out){gathered(live,'claim',gathered(live,'pieces',out))},
    // B1001: every box traffic must leave: the bodies, and the stretch ahead of each, for traffic cars only.
    boxes(){return gathered(live,'boxes')},
    // Only the bodies, for a player's car (transit-play.js).
    bodies(){return live.flatMap(v=>v.boxes.slice(0,v.k.sections))},
    // The front of each moving vehicle, in the shape contact() expects of a van.
    bumpers(){return live.map(v=>({x:v.x-Math.sin(v.a)*(v.k.length/2-1.5),y:v.y,z:v.z-Math.cos(v.a)*(v.k.length/2-1.5),a:v.a,ride:'Van',speed:v.speed}))},
    // Server seconds; busride.js hands in the ping-synced clock, which agrees across browsers.
    clock:null,
    // B2161: s the trains of this page run ahead of that clock, since the wait for one was skipped (rail-wait.js).
    lead:0,
    // The vehicle a rider elsewhere is in (B979), built here if it is still on its trip.
    ride(id){
      lead=this.lead
      let v=live.find(v=>v.id===id)
      if(!v){
        const q=parseId(id),r=q&&lineAt(net.routes,q.index)
        if(!r||!tripAt(r,q.k,at(r)))return null
        v=make(r,q.k);sync(v)
      }
      v.wanted=now
      return v
    },
    // halves (B1982, city.js drive()): those further off keep to the schedule in every third or sixth picture (transit-yield.js
    // busTurn), going on as they went; those near the player and the one with riders in do in each.
    update(px,pz,time,halves=false){
      const was=now;now=this.clock?.()??time;meX=px;meZ=pz;beat++
      const dt=Math.max(0,Math.min(.1,now-was))
      if(lead!==this.lead){lead=this.lead;nextLook=0}
      if(net.routes.length&&(now>=nextLook||now<nextLook-5)){nextLook=now+1;look(px,pz)}
      const next=due.shift();if(next&&!live.some(v=>v.id===next.id))sync(make(next.r,next.dep))
      else ahead()
      for(let i=live.length-1;i>=0;i--){
        const v=live[i]
        if(halves&&v.go&&!v.rider&&v!==G.passenger){
          const off=Math.max(Math.abs(v.x-px),Math.abs(v.z-pz))
          if(!busTurn(off,v.seat,beat)){for(const o of v.go)carry(o,dt);continue}
        }
        if(!sync(v)){dispose(v.g);live.splice(i,1);continue}
        for(const o of v.parts)(o.userData.doors||o.userData.train?.doors)?.distance?.(o.position.distanceTo(camera.position))
        renew(i)
      }
      // B1535: during a state visit (shared clock, flags-rules.js) city buses, trolleybuses and trams fly the
      // guest's and Estonia's flags on the front roof corners; they come down when the guest leaves.
      if(now>=nextVisit||now<nextVisit-5){nextVisit=now+1;guest=visit(now*1000)?.guest||null}
      for(const v of live){
        if(!flown[v.kind])continue
        if((v.flags?.guest||null)!==guest){
          if(v.flags)dispose(v.flags.g)
          v.flags=guest?dress(v.parts[0],guest,v.k.length,v.k.flag):null
        }
        if(v.flags)v.flags.g.visible=Math.abs(v.x-px)+Math.abs(v.z-pz)<200
      }
    }}
}
// A small two-sided name board. B1706: a solid spot of the sign atlas (sign-atlas.js), its pixels as for a sign, at
// most the 256 px wide it had: the many stops of a town share the pages, and two stops of one name share a spot.
const blank=new T.PlaneGeometry()
export function plateOf(text,w,h,bg,fg){
  const k=Math.min(1,256/signPixels(w,h)[0]),[W,H]=signPixels(w,h).map(n=>Math.max(8,Math.round(n*k)))
  const paint=(ctx,W,H,back,ink)=>{
    ctx.fillStyle=back;ctx.fillRect(0,0,W,H);ctx.fillStyle=ink
    ctx.font='900 '+Math.round(H*.58)+'px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(text,W/2,H*.54,W*.92)
  }
  const s=spot(['board',text,bg,fg,W,H].join('|'),W,H,paint,{back:bg,ink:fg,solid:true}),m=new T.Mesh(quadOf(s),materialOf(s))
  hold(m,[s]);return m
}
function board(g,text,x,y,z,w,h,bg,fg,out=0){
  for(const a of [0,Math.PI]){
    const m=offPage()?ghost(blank,{board:[text,w,h,bg,fg]}):plateOf(text,w,h,bg,fg) // B1982: painted on the page
    m.position.set(x,y,z+(a?-out:out));m.rotation.y=a;m.scale.set(w,h,1);g.add(m)
  }
}
const badge={8:['KAUGLIIN','#3a2563'],1:['BUSS','#1f9e89'],2:['TROLL','#2d6fc8'],4:['TRAMM','#d8432b'],3:['BUSS · TROLL','#2a7fa8'],5:['BUSS · TRAMM','#a8582b']}
// Stops of a tile: a pole with the mode plate and stop name, and a glass shelter where OSM maps one.
// Each turns its sign to the nearest street and steps off the carriageway onto the pavement.
export function* platforms(t,distance){
  t.platforms=[]
  for(const stop of t.stops){
    if(late())yield
    const [,,name,mode]=stop,at0=stopPlace(t,stop)
    const q0=clearStop(t,at0,at0.shelter,(x,z)=>onTrack(t,x,z,.2));if(!q0)continue // B2009: never in a house, B2139: nor before a tram
    const {x,z,a,shelter}=q0
    if(t.platforms.some(p=>Math.hypot(p.x-x,p.z-z)<4))continue
    if(t.marks?.length&&onLandmark(t.marks,x,z))continue // B1454: never a pole inside a mall's walls
    const g=group(t.g,x,t.height(x,z),z,a),[label,colour]=/^Suusabuss/.test(name)?['SUUSABUSS','#c2570f']:badge[mode]||badge[1]
    // The local +z points to the road.
    // B936: the pole and the shelter's back and side glass are solid; the front stays open.
    const at=(u,v)=>toWorld(x,z,a,u,v),y=t.height(x,z),q=at(0,.2)
    // B1825: the model's plates are as thick as the post, so each side has its own quad just before them.
    const plates=place(g,'stop'),[u,out]=plates?[.2,.068]:[.26,0]
    if(!plates){
      cyl(g,0x59636b,0,1.5,.2,.09,3,.09)
      box(g,0xf7f4ea,0,2.78,.2,.5,.5,.06)
    }
    board(g,label,0,2.78,u,plates?.4:.46,plates?.18:.2,colour,'#ffffff',out)
    board(g,name,0,2.3,u,1.5,.32,'#f7f4ea','#18324a',out)
    const pole=stand(t,thing('stop',q.x,y,q.z),[...g.children],post(q.x,q.z,.1,y+3)) // B1384
    const sign=g.children.length
    if(shelter){
      if(!place(g,'shelter',{foot:(u,v)=>{const q=at(u,v),drop=y-t.height(q.x,q.z);return drop>FOOT?drop:0}})){
      box(g,0x3d4a55,0,2.52,-1.1,3.3,.1,1.6)
      for(const d of [-1.55,1.55])box(g,0x3d4a55,d,1.25,-1.8,.08,2.5,.08)
      for(const glass of [box(g,0xa9d4e4,0,1.35,-1.82,3,1.8,.05),box(g,0xa9d4e4,-1.55,1.35,-1.2,.05,1.8,1.1)]){glass.castShadow=false;glass.userData.glass=true}
      // Mullions, safety dots and a timetable behind the bench.
      box(g,0x19584c,0,2.55,-.29,3.38,.16,.12)
      for(const x of [-.55,.55])box(g,0x234f51,x,1.38,-1.78,.045,2.2,.04)
      for(let i=-6;i<=6;i++)box(g,white,i*.22,1.19,-1.78,.11,.056,.02)
      box(g,0x274159,-1.05,1.58,-1.75,.57,.79,.06)
      box(g,white,-1.05,1.55,-1.71,.49,.63,.03)
      for(let i=0;i<5;i++)box(g,i?0x8498a8:0x2872ab,-1.05,1.81-i*.11,-1.69,.42,i?.026:.072,.02)
      for(let i=0;i<3;i++)box(g,0xea9849,0,.48,-1.69+i*.15,2.2,.08,.135)
      for(const x of [-.87,.87])box(g,0x3d4a55,x,.24,-1.55,.08,.48,.3)
      // B1284: on a slope each post and bench foot reaches down to the ground (contact-rules.js shelterFeet).
      shelterFeet.forEach(([u,v],i)=>{
        const q=at(u,v),drop=y-t.height(q.x,q.z)
        if(drop>FOOT)box(g,0x3d4a55,u,.01-drop/2,v,.08,drop+.02,i<2?.08:.3)
      })
      }
      const b=at(0,-1.82),s=at(-1.55,-1.2),r=at(0,-1.1)
      ;(t.covers??=[]).push(slab(r.x,r.z,3.3,1.6,y+2.57,a)) // B1465: the roof keeps rain off the bench
      const house=stand(t,thing('shelter',b.x,y,b.z),g.children.slice(sign),slab(b.x,b.z,3.1,.14,y+2.6,a),slab(s.x,s.z,.14,1.2,y+2.6,a))
      keep(house,t.benches??=[],seat(x,z,a,0,-1.5,y+.52,2.2,Math.PI,{r:1.1}))
    }
    t.platforms.push({x,z,a,y,name,mode,pole})
  }
}

// For the pictures beside one another (docs/blender-models.md): a body by its name in transit-kinds-rules.js.
export const studio=n=>{const body={bus:1,trolley:2,long:'long',tram:4,old:'old'}[n],k=kinds[body];return k&&{length:k.length,sections:k.sections,make:(g,ref,to,i)=>coach(g,body,ref,to,i===0,i===k.sections-1)}}
