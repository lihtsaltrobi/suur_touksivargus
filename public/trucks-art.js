// B1396: the bodies of the lorries, their trailers and the bulldozer, as patrol.js adds its own to `bodies`. They face
// -z like every vehicle. All makes and firms are made up.
import {T,box,cyl,form,group,wheel,wipers,bodies,ink,white} from './art.js'
import {blender,addParts} from './sport-model.js'
import {wheelSpots} from './tyres.js'
import {firm} from './trucks-rules.js'

const glass=0x1d3a52,steel=0x8e979f,dark=0x2b3038,rim=0xc9d0d6,bark=0x6d4a30,wood=0xe0b27a,signal=0xff9a1f
// axles: [z, steers] of each pair. twin: double tyres.
function axles(o,track,list,size,twin=0){
  for(const [z,front] of list)for(const d of [-1,1]){
    const hub=wheel(o,d*track,size/2,z,size/2,Math.PI/4,front),wide=front?.32:.32+twin
    cyl(hub,0x191b1f,0,0,0,size,wide,size).rotation.z=1.57
    cyl(hub,rim,0,0,0,size*.58,wide+.014,size*.58).rotation.z=1.57;cyl(hub,0x596068,0,0,0,size*.28,wide+.07,size*.28).rotation.z=1.57
    for(let i=0;i<4;i++)box(hub,0x596068,d*(wide/2+.012),0,0,.02,size*.5,.07).rotation.x=i*Math.PI/4
  }
}
const frame=(o,from,to,y=.82)=>{for(const d of [-1,1])box(o,dark,d*.42,y,(from+to)/2,.14,.26,to-from);for(let z=from+.5;z<to;z+=1.4)box(o,dark,0,y,z,.8,.16,.12)}
// B1820: made in Blender (tools/blender/lorry.py): one cab, low, high or long, what stands on the frame behind it, and two
// wheels. The hand-built ones below stand in when the file cannot be had. packs: [name, its paint]; cab: [the front of the
// cab, the packs in its frame, its windscreen for the wipers]; lod: 'lod1' for the plainer ones; far: the wheels as drums.
const low=[[1.66,2.5,0,-.02],[2.46,0,0,.16]],high=[[1.82,2.5,0,-.02],[2.74,0,0,.16]]
function made(o,color,cab,packs,list,size,lod=''){
  const parts=blender.Lorry,pack=(to,[name,paint])=>addParts(to,parts,lod+name+(lod||name?'_':''),paint??color)
  if(cab){
    const [z,own,screen]=cab,front=group(o,0,0,z)
    for(const name of ['',...own])pack(front,[name])
    if(!lod)wipers(front,...screen)
  }
  for(const q of packs)pack(o,q)
  for(const [z,front,dual] of list)for(const d of [-1,1]){
    const hub=wheel(o,d*1.06,size/2,z,size/2,Math.PI/5,front)
    if(lod){const w=dual?.5:.33,x=dual?-d*.1:0;cyl(hub,ink,x,0,0,size,w,size).rotation.z=1.57;cyl(hub,rim,x,0,0,size*.6,w+.03,size*.6).rotation.z=1.57;continue}
    addParts(hub,parts,dual?'dual_':'wheel_');for(const m of hub.children){m.scale.setScalar(size);if(d<0)m.rotation.y=Math.PI}
  }
}
// B1820: the army's supply lorry (camps-rules.js olive) is olive all over.
const olive=0x4f5b33,cargoOf=color=>color===firm?0x2f9d8f:color===olive?olive:0xf1f2ee,edgeOf=color=>color===firm?0xf1f2ee:color===olive?0x3d4628:color
const lorries={
  Truck:(o,color,lod)=>made(o,color,[-4.1,['low','dam'],low],[['box',cargoOf(color)],['boxedge',edgeOf(color)]],[[-2.95,true],[2.35,false,true]],wheelSpots.Truck[3],lod),
  Rig:(o,color,lod)=>made(o,color,[-3.04,['high'],high],[['tractor']],[[-2,true],[1.75,false,true]],1,lod),
  Timber:(o,color,lod)=>made(o,color,[-4.64,['high'],high],[['timber'],['load']],[[-3.5,true],[1.75,false,true],[3.05,false,true]],1,lod)
}
// B2362: the empty number plates, which the plainer ones have not of themselves: [the front's z, the rear's height and z].
const sheets={Truck:[-4.12,.86,4.085],TruckTeal:[-4.12,.86,4.085],Rig:[-3.06,.86,3.025],Timber:[-4.66,.95,4.585]}
// The plainer one for afar (car-lite.js): TruckTeal is the box lorry with the teal box (trucks-rules.js firm).
export const liteLorry=(o,type,color)=>{
  const [front,y,rear]=sheets[type];box(o,white,0,.555,front,.52,.11,.02);box(o,white,0,y,rear,.52,.11,.02)
  return type==='TruckTeal'?made(o,color,[-4.1,['low','dam'],low],[['box',0x2f9d8f],['boxedge',0xf1f2ee]],[[-2.95,true],[2.35,false,true]],wheelSpots.Truck[3],'lod1'):lorries[type](o,color,'lod1'),o
}
// A cab over the engine with its front at z; tall: with a sleeping cabin and an air dam.
function cab(o,color,z,tall){
  const l=tall?2.25:1.95,m=z+l/2,top=tall?3.55:2.72
  form(o,color,[[.62,2.34,l-.1,m],[1.2,2.46,l,m],[2.1,2.46,l-.04,m+.02],[top-.25,2.4,l-.22,m+.1],[top,2.2,l-.5,m+.14]],-8)
  if(tall)form(o,color,[[top-.06,2.1,1.5,m+.35],[top+.22,1.9,.9,m+.6]],-8)
  box(o,ink,0,.55,z+.5,2.36,.34,.9);box(o,0x3a4048,0,.5,z+.02,2.4,.36,.16)
  box(o,ink,0,1.36,z-.015,1.7,.62,.06);for(let i=0;i<4;i++)box(o,steel,0,1.13+i*.15,z-.04,1.6,.035,.04)
  const screen=box(o,glass,0,tall?2.36:2.16,z+.035,2.16,tall?.98:.86,.07);screen.rotation.x=.05
  if(tall)box(o,ink,0,2.98,z-.06,2.2,.16,.34)
  for(const d of [-1,1]){
    box(o,glass,d*1.222,tall?2.35:2.14,z+.78,.05,.74,.92);box(o,ink,d*1.226,tall?2.35:2.14,z+1.27,.05,.8,.06)
    box(o,ink,d*1.235,1.6,z+1.18,.03,.05,.2);box(o,ink,d*1.2,.78,z+.72,.1,.5,.8);box(o,steel,d*1.23,.6,z+.72,.1,.04,.7);box(o,steel,d*1.23,.95,z+.72,.1,.04,.7)
    box(o,ink,d*1.36,tall?2.5:2.25,z+.16,.1,.62,.26);box(o,ink,d*1.28,tall?2.86:2.6,z+.16,.22,.05,.06)
    box(o,ink,d*.93,.88,z-.02,.46,.26,.1);box(o,0xe6eef5,d*.93,.88,z-.05,.36,.17,.08);box(o,signal,d*1.18,.88,z+.03,.06,.16,.12)
  }
}
const tail=(o,z,y=.86)=>{box(o,dark,0,y,z,2.3,.16,.1);for(const d of [-1,1]){box(o,0xd2262c,d*1.03,y,z+.04,.3,.18,.08);box(o,signal,d*.8,y,z+.04,.14,.18,.08)}box(o,white,0,y-.02,z+.06,.5,.12,.02)}
bodies.Truck=(o,color)=>{
  if(blender.Lorry)return lorries.Truck(o,color)
  const cargo=cargoOf(color),edge=edgeOf(color)
  cab(o,color,-4.1,false);frame(o,-3.8,4);
  box(o,cargo,0,2.22,1.02,2.5,2.36,6.1);box(o,0xd3d8db,0,3.42,1.02,2.44,.06,6.04);box(o,dark,0,1,1.02,2.4,.1,6.1)
  for(const d of [-1,1]){
    for(const z of [-2.02,4.05])box(o,steel,d*1.235,2.22,z,.06,2.4,.07)
    box(o,edge,d*1.262,1.55,1.02,.02,.5,5.9);box(o,edge,d*1.262,2.45,-.9,.02,1.1,1.1).rotation.x=.785;box(o,cargo,d*1.272,2.45,-.9,.02,.62,.62).rotation.x=.785
    for(let i=0;i<3;i++)box(o,edge,d*1.262,2.2+i*.26,1.4+i*.2,.02,.1,2.2-i*.5)
    box(o,steel,d*1.12,.72,.1,.05,.12,2.6);box(o,steel,d*1.12,.48,.1,.05,.12,2.6)
  }
  box(o,ink,0,2.22,4.085,.04,2.2,.03);for(const d of [-1,1])for(const x of [.35,.8])box(o,steel,d*x,2.1,4.1,.04,2,.03)
  cyl(o,steel,-.9,.75,-1.2,.5,.9,.5).rotation.x=1.57
  axles(o,1.05,[[-2.95,true],[2.35,false]],.96,.2);tail(o,4.08)
}
// B1194: the rescue service's fire engine (rescue.js): a red cab and locker body with a white band and roller
// shutters, a ladder on the roof and a hose reel at the back. Its blue lights flash on their own (rescue.js).
bodies.FireEngine=(o,color)=>{
  if(blender.Lorry)return made(o,color,[-4.1,['crew','crewbar'],low],[['fire']],[[-2.95,true],[2.35,false,true]],.96)
  cab(o,color,-4.1,false);frame(o,-3.8,3.6)
  box(o,color,0,1.86,.8,2.5,1.9,5.7);box(o,0xd3d8db,0,2.83,.8,2.44,.06,5.64);box(o,dark,0,1,.8,2.4,.1,5.7)
  for(const d of [-1,1]){
    box(o,white,d*1.262,1.45,.8,.02,.22,5.6);box(o,0xffd23f,d*1.264,1.27,.8,.02,.08,5.6)
    for(const z of [-1.2,.55,2.3]){box(o,0xb9c1c8,d*1.258,2.15,z,.02,1.05,1.55);for(let i=0;i<5;i++)box(o,0x9aa3ab,d*1.262,1.72+i*.2,z,.02,.03,1.5)}
    box(o,steel,d*.42,2.98,.6,.07,.07,6.2)
  }
  for(let z=-2.4;z<3.6;z+=.42)box(o,steel,0,2.98,z,.84,.05,.05)
  box(o,dark,0,2.9,-2.2,.3,.12,.3);box(o,dark,0,2.9,3.2,.3,.12,.3)
  cyl(o,0x8a1d22,0,1.7,3.72,.9,.24,.9).rotation.x=1.57;cyl(o,dark,0,1.7,3.72,.4,.27,.4).rotation.x=1.57
  axles(o,1.05,[[-2.95,true],[2.35,false]],.96,.2);tail(o,3.66)
}
bodies.Rig=(o,color)=>{
  if(blender.Lorry)return lorries.Rig(o,color)
  cab(o,color,-3.04,true);frame(o,-2.7,3)
  box(o,dark,0,1.12,1.55,1.1,.1,1.3);cyl(o,steel,0,1.2,1.55,.95,.08,.95)
  for(const d of [-1,1]){
    cyl(o,steel,d*1,.78,.05,.62,1.1,.62).rotation.x=1.57;box(o,color,d*1.1,1.05,1.75,.4,.06,1.2)
    cyl(o,steel,d*.95,2.1,-.55,.16,2.2,.16)
  }
  axles(o,1.05,[[-2,true],[1.75,false]],1,.2);tail(o,3)
}
// B2107: the bin lorry of Kolm Kotti: a box with ribs, a hopper open at the back and two steps to ride on. The comb of its lift, the
// plate of its press and its lamps move and are drawn by waste-lorry.js.
bodies.BinLorry=(o,color)=>{
  const body=0xeceae2
  const front=group(o,0,0,-4.1)
  if(blender.Lorry){addParts(front,blender.Lorry,'',color);addParts(front,blender.Lorry,'low_',color);wipers(front,...low)}
  else{form(front,color,[[.62,2.34,1.85,1],[2.1,2.46,1.9,1],[2.72,2.2,1.5,1.1]],-8);box(front,0x1d3a52,0,2.16,.03,2.16,.86,.07)}
  for(const d of [-1,1])box(o,dark,d*.42,.82,0,.14,.26,7.6)
  for(let z=-3.2;z<3.6;z+=1.4)box(o,dark,0,.82,z,.8,.16,.12)
  // The box that holds the rubbish, round at its corners, with ribs, and a stripe in the colour of the firm.
  form(o,body,[[1.04,2.36,4.5,.3],[1.24,2.48,4.62,.3],[2.96,2.48,4.62,.3],[3.3,2.2,4.5,.3]],-12)
  for(const d of [-1,1]){
    for(let z=-1.55;z<2.4;z+=.92)box(o,0xd5d3ca,d*1.245,2.1,z,.05,1.72,.09)
    box(o,color,d*1.25,1.36,.3,.045,.24,4.55);box(o,dark,d*1.16,.86,-.35,.1,.42,2.7);box(o,steel,d*1.215,.86,-.35,.03,.06,2.7);box(o,steel,d*1.215,1.02,-.35,.03,.05,2.7)
    // The tailgate: cheeks on both sides of the hopper.
    form(group(o,d*1.13,0,3.42),color,[[.92,.22,1.5,.02],[1.3,.24,1.72,.08],[2.3,.24,1.5,-.03],[3.38,.22,.95,-.28]],-8)
    cyl(o,steel,d*1.02,2.62,3.62,.09,1.35,.09).rotation.x=-.42;box(o,dark,d*1.24,2.3,3.05,.05,1.9,.07)
    // The step one rides on, with a grip to hold.
    box(o,ink,d*.98,.56,4.52,.52,.06,.42);box(o,signal,d*.98,.56,4.735,.52,.07,.02);box(o,dark,d*.98,.72,4.3,.08,.36,.08)
    cyl(o,0xf2c230,d*1.2,1.95,4.42,.045,.95,.045);for(const y of [1.5,2.4])box(o,0xf2c230,d*1.2,y,4.34,.05,.05,.18)
    box(o,0xd2262c,d*1.03,.72,4.4,.24,.13,.05);box(o,signal,d*.8,.72,4.4,.12,.13,.05);box(o,dark,d*.94,.72,4.35,.5,.18,.06)
  }
  // The hopper: its floor and back, open behind; the lip the bins come up to.
  box(o,0x3a4046,0,1.02,3.4,2.1,.08,1.6);box(o,0x3a4046,0,1.9,2.64,2.1,1.7,.08);const lip=box(o,color,0,1.17,4.12,2.1,.36,.12);lip.rotation.x=.3;box(o,ink,0,1.37,4.13,2.04,.05,.1)
  box(o,color,0,3.24,3.1,2.1,.3,.86);box(o,white,0,.72,4.44,.52,.113,.02);box(o,dark,0,.6,4.34,1.3,.1,.1)
  for(const z of [-2.95,2.35])for(const d of [-1,1]){
    const s=.96,hub=wheel(o,d*1.06,s/2,z,s/2,Math.PI/5,z<0),dual=z>0
    if(blender.Lorry){addParts(hub,blender.Lorry,dual?'dual_':'wheel_');for(const m of hub.children){m.scale.setScalar(s);if(d<0)m.rotation.y=Math.PI}}
    else{cyl(hub,ink,0,0,0,s,dual?.5:.32,s).rotation.z=1.57;cyl(hub,steel,0,0,0,s*.6,dual?.53:.35,s*.6).rotation.z=1.57}
  }
  for(const z of [-2.95,2.35])for(const d of [-1,1])box(o,ink,d*1.1,1.09,z,.34,.05,1.24)
  box(o,dark,0,2.84,-3.1,.36,.08,.3)
}
const trailerPaint={0xd23b2e:0xf2f3f4,0x1f4e8c:0xf2c230,0xf2f3f4:0x2f7d5b,0x2f7d5b:0xf2f3f4,0x3a3f47:0xd98a2b}
bodies.Trailer=(o,color)=>{
  const tarp=trailerPaint[color]??0xf2f3f4
  if(blender.Lorry)return made(o,color,null,[['semi',tarp],['semiedge']],[[7.6],[8.9],[10.2]],1)
  box(o,tarp,0,2.6,5.52,2.5,2.66,13.5);box(o,0xc9ced2,0,3.95,5.52,2.42,.06,13.4);box(o,dark,0,1.2,5.52,2.46,.16,13.5);frame(o,1.5,12.2,.98)
  for(const d of [-1,1]){
    for(let z=-1.1;z<=12.3;z+=1.9)box(o,0x000000+((tarp>>1)&0x7f7f7f),d*1.256,2.6,z,.015,2.5,.03)
    box(o,color,d*1.262,1.5,5.52,.02,.34,13.4);box(o,steel,d*1.15,.62,3.9,.05,.5,3);box(o,ink,d*.9,.55,1.6,.14,1.1,.14)
  }
  box(o,steel,0,2.6,12.29,2.4,2.5,.04);box(o,ink,0,2.6,12.315,.04,2.4,.03);for(const d of [-1,1])for(const x of [.3,.85])box(o,0x5c646c,d*x,2.6,12.325,.04,2.3,.03)
  axles(o,1.05,[[7.6,false],[8.9,false],[10.2,false]],1,.06);tail(o,12.28)
}
// Logs lying along z between two ends, piled up between the stakes.
function logs(o,from,to,seed){
  const l=to-from,r=.215
  for(let row=0,k=seed;row<4;row++)for(let i=0;i<5-(row%2);i++,k++){
    const s=1-((k*7)%5)*.05,x=(i-(4-(row%2))/2)*.45,y=1.52+row*.39,long=l-((k*11)%7)*.09
    cyl(o,k%3?bark:0x8a6444,x,y,(from+to)/2,r*2*s,long,r*2*s).rotation.x=1.57
    for(const e of [-1,1])cyl(o,wood,x,y,(from+to)/2+e*(long/2+.004),r*1.72*s,.02,r*1.72*s).rotation.x=1.57
  }
}
const stakes=(o,list)=>{for(const z of list){box(o,dark,0,1.24,z,2.44,.16,.16);for(const d of [-1,1])box(o,steel,d*1.17,2.15,z,.1,1.9,.1)}}
bodies.Timber=(o,color)=>{
  if(blender.Lorry)return lorries.Timber(o,color)
  cab(o,color,-4.64,true);frame(o,-4.2,4.5,.98);box(o,steel,0,2.1,-2.1,2.4,1.9,.1);for(let i=0;i<5;i++)box(o,dark,-1+i*.5,2.1,-2.03,.06,1.8,.06)
  // The crane folded behind the cab.
  cyl(o,color,0,1.5,-1.55,.5,1.1,.5);const arm=box(o,color,0,3,-.6,.26,.3,2.7);arm.rotation.x=-.5;box(o,color,0,3.55,-.9,.2,.24,2.5).rotation.x=.12;box(o,steel,0,2.45,-1.75,.16,1.7,.16)
  for(const d of [-1,1])box(o,dark,d*.16,3.15,.45,.12,.75,.4)
  stakes(o,[-.8,1.3,3.9]);logs(o,-1,4.4,1)
  for(const d of [-1,1]){cyl(o,steel,d*1,.82,-1.6,.6,1,.6).rotation.x=1.57;box(o,color,d*1.1,1.12,2.4,.4,.06,2.6)}
  box(o,dark,0,.75,4.55,.2,.16,.4);axles(o,1.05,[[-3.5,true],[1.75,false],[3.05,false]],1,.2);tail(o,4.56,.95)
}
bodies.LogTrailer=(o,color)=>{
  if(blender.Lorry){
    made(o,color,null,[['pole']],[[3.1,false,true],[4.75,false,true],[6.05,false,true]],1)
    const load=group(o,0,0,3.06);load.scale.z=6.8/5.4;addParts(load,blender.Lorry,'load_');return // the lorry's logs, longer: from 1.8 to 8.6
  }
  box(o,dark,0,.8,.95,.16,.16,2.1);for(const d of [-1,1])box(o,dark,d*.2,.85,1.5,.12,.14,1.2).rotation.y=-d*.28
  frame(o,1.7,8.7,.98);stakes(o,[2.4,4.4,6.4,8.3]);logs(o,1.8,8.6,4);box(o,color,0,1.12,5.4,2.3,.05,2.6)
  axles(o,1.05,[[3.1,false],[4.75,false],[6.05,false]],1,.2);tail(o,8.74,.95)
}
bodies.Dozer=(o,color)=>{
  const yellow=color===0xffb21c?color:0xffb21c
  if(blender.Machine){ // B1820: tools/blender/machines.py
    addParts(o,blender.Machine,'dozer_',yellow)
    for(const d of [-1,1])for(const z of [-1.35,1.35]){
      const hub=wheel(o,d*1.18,.485,z,.45,Math.PI/6)
      addParts(hub,blender.Machine,'sprocket_',yellow);for(const m of hub.children){m.scale.set(1,.8,.8);if(d<0)m.rotation.y=Math.PI}
    }
    return
  }
  for(const d of [-1,1]){
    const x=d*1.18
    // The track: two rounds with a band above and below, plates across it and rollers on the side.
    box(o,0x24272c,x,.9,0,.5,.1,2.7);box(o,0x24272c,x,.07,0,.5,.12,2.5);box(o,0x3a3f46,x,.48,0,.34,.5,2.4)
    for(const z of [-1.35,1.35])cyl(o,0x24272c,x,.48,z,.94,.5,.94).rotation.z=1.57
    for(let i=0;i<9;i++){box(o,0x15171a,x,.965,-1.2+i*.3,.54,.05,.1);box(o,0x15171a,x,.03,-1.2+i*.3,.54,.05,.1)}
    for(const z of [-1.35,1.35]){const hub=wheel(o,x,.48,z,.45,Math.PI/4);for(let i=0;i<4;i++)box(hub,i?0xd99412:0xffd166,d*.262,0,0,.03,.66,.12).rotation.x=i*Math.PI/4;cyl(hub,steel,d*.26,0,0,.28,.08,.28).rotation.z=1.57}
    for(const z of [-.6,0,.6])cyl(o,steel,x+d*.2,.24,z,.3,.14,.3).rotation.z=1.57
    // The arms of the blade.
    box(o,yellow,d*1.52,.55,-1.45,.12,.26,2.6);const ram=box(o,steel,d*.62,1.05,-1.95,.09,.09,1.3);ram.rotation.x=-.35
  }
  form(o,yellow,[[.55,1.6,2.9,-.3],[1.05,1.6,2.9,-.3],[1.62,1.5,1.7,-.95],[1.74,1.34,1.5,-.95]],-8)
  box(o,ink,0,1.2,-1.78,1.1,.62,.05);for(let i=0;i<4;i++)box(o,steel,0,1+i*.14,-1.81,1,.04,.03);cyl(o,dark,.42,2.05,-1.1,.13,.7,.13)
  // Cab.
  box(o,yellow,0,1.35,.55,1.55,.6,1.5);form(o,glass,[[1.64,1.42,1.36,.55],[2.55,1.3,1.22,.56]],-8)
  for(const d of [-1,1])for(const z of [-.12,1.22])box(o,yellow,d*.7,2.1,z,.09,1,.09);box(o,yellow,0,2.66,.55,1.6,.14,1.7);cyl(o,signal,.5,2.82,.9,.2,.2,.2)
  for(const d of [-1,1]){box(o,ink,d*.55,2.78,-.22,.24,.14,.12);box(o,0xe6eef5,d*.55,2.78,-.29,.18,.1,.04);box(o,0xd2262c,d*.5,2.78,1.3,.16,.1,.08)}
  // The blade, hollow in front, and the ripper behind.
  for(const [y,z,a] of [[.28,-2.62,.34],[.66,-2.72,.06],[1.04,-2.66,-.28]])box(o,0xe59c14,0,y,z,3.5,.46,.12).rotation.x=a
  box(o,steel,0,.1,-2.56,3.5,.16,.1);for(const d of [-1,1])box(o,0xc98510,d*1.73,.62,-2.6,.08,1.1,.34)
  box(o,dark,0,.95,1.75,1.1,.3,.5);for(const x of [-.4,.4]){const t=box(o,steel,x,.55,2.15,.14,.95,.16);t.rotation.x=.25}
}
// The firms' names on the trailers: one picture and one mesh of two sides for each.
export const firms=['KOLLANE KAST','PÕDRA VEOD','LÕUNATUUL','TERE KAUP','ÖÖKULL TRANS']
const signs=new Map()
export function lettering(i){
  if(signs.has(i))return signs.get(i)
  const c=document.createElement('canvas');c.width=1024;c.height=160;const x=c.getContext('2d')
  x.font='900 118px DM, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=14;x.strokeStyle='#ffffffcc';x.strokeText(firms[i],512,84,980);x.fillStyle='#1e2a44';x.fillText(firms[i],512,84,980)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const at=[],uv=[];for(const d of [-1,1]){const p=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];for(const [u,v] of p){at.push(d*1.275,2.95+v*.62,5.5-d*u*4);uv.push((u+1)/2,(v+1)/2)}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  const s={geo,paint:new T.MeshStandardMaterial({map,transparent:true})};signs.set(i,s);return s
}
// B1820: PÄÄSTE across the middle shutter of the fire engine on both sides, one mesh.
let rescueSign=null
export function rescueLetters(){
  if(!rescueSign){
    const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d')
    x.font='900 112px DM, Arial';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#c81d25';x.fillText('PÄÄSTE',256,68,500)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    const at=[],uv=[];for(const d of [-1,1])for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){at.push(d*1.272,2.22+v*.17,1.35-d*u*.68);uv.push((u+1)/2,(v+1)/2)}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
    rescueSign={geo,paint:new T.MeshStandardMaterial({map,transparent:true,depthWrite:false})}
  }
  const m=new T.Mesh(rescueSign.geo,rescueSign.paint);m.receiveShadow=true;return m
}
