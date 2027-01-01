// B2320: what stands in a ferry harbour (ferry-harbour.js builds it): the booths under their roof, the gantry with a light and a number over
// each lane, the terminal with its clock and shelter, the board, lamp masts, flags, a lattice beacon, stones along the shore. Designs and
// signs are our own; the harbours' sizes and manners follow the real ones as anybody sees them there.
import {T,box,cyl,orb,group,bake,bakedGeometry} from './art.js'
import {flag} from './cloth-flags.js' // B2386
import {slab} from './props-rules.js'
import {paint} from './weld.js'
import {harbours,departures,clock,fares,company} from './ferry-rules.js'
import {inYard,quayPoint,quayHalf,laneAt,laneOf,apartFrom,inMinutes,bar,quay} from './ferry-harbour-rules.js'
import {floor} from './game.js'

const navy=0x14284a,yellow=0xf2c230,white=0xf0f0ea,steel=0x7d868e,dark=0x23292f,pane=0x31485a,red=0xc23a2e,concrete=0x9a9a94,wood=0x8b6b47
// The painted numbers, strokes in a box from -.5 to .5, up is ahead.
export const digits=[null,[[[-.25,.25],[.05,.5],[.05,-.5]]],[[[-.4,.3],[-.2,.5],[.2,.5],[.4,.3],[.4,.1],[-.4,-.5],[.4,-.5]]],[[[-.4,.5],[.4,.5],[0,.1],[.4,-.1],[.4,-.35],[.15,-.5],[-.2,-.5],[-.4,-.35]]],
  [[[.2,-.5],[.2,.5],[-.45,-.15],[.45,-.15]]],[[[.4,.5],[-.35,.5],[-.35,.08],[.15,.12],[.4,-.12],[.4,-.35],[.15,-.5],[-.4,-.45]]],[[[.3,.5],[-.1,.3],[-.4,-.1],[-.4,-.35],[-.15,-.5],[.2,-.5],[.4,-.3],[.35,-.08],[.1,.05],[-.35,-.1]]]]
// How each terminal looks: walls, roof, whether the roof is steep.
const houses={virtsu:[0xe4e2da,0x2f6f73,0],kuivastu:[0xd9d3c4,0x3a4b57,0],rohukyla:[0xe9e6dc,0x31506e,0],heltermaa:[0xf0ede4,0xa63a2c,1],sviby:[0xb5483a,0x5c6369,1],munalaid:[0xd8c49a,0x3b3f45,1],kihnu:[0xc9563f,0x3f454b,1]}

// The terminal, its front towards -z of its own group, which stands on the ground there. kit: see things().
export function terminal(o,y,kit){
  const {w,d}=y.house,[wall,roof,steep]=houses[y.berth.harbour],H=steep?2.9:3.6,f=-d/2
  box(o,concrete,0,.02,0,w+1.2,.5,d+1.2);box(o,wall,0,.25+H/2,0,w,H,d);box(o,0x8a867c,0,.45,0,w+.08,.5,d+.08)
  if(steep){
    // Two slopes and the gables between, the ridge along the front.
    const rise=d*.62,l=Math.hypot(d/2+.7,rise),lean=Math.atan2(rise,d/2+.7)
    for(const s of [-1,1]){const r=group(o,0,.25+H+rise/2-.1,s*(d/4+.17));r.rotation.x=s*lean;box(r,roof,0,0,0,w+1.2,.16,l)}
    for(const s of [-1,1])for(let i=0;i<9;i++)box(o,wall,s*(w/2-.1),.25+H+rise*(i+.5)/9-.12,0,.2,rise/9,Math.min(d,(d+1.4)*(1-(i+1)/9)-.3))
    if(w>10){const g=group(o,-w*.22,0,f+.5);box(g,wall,0,.25+H+.5,.4,2.6,1.5,2);for(const s of [-1,1]){const r=group(g,s*.75,.25+H+1.6,.3);r.rotation.z=-s*.75;box(r,roof,0,0,0,2.1,.14,2.6)}} // a dormer
    box(o,0x7a4a3c,w*.28,.25+H+rise*.95,d*.12,.7,1.5,.7)
  }else{box(o,roof,0,.25+H+.2,0,w+1.4,.45,d+1.6);box(o,yellow,0,.25+H+.2,f-.83,w+1.42,.16,.04);box(o,steel,w*.2,.25+H+.8,.6,1.6,.8,1.4)}
  // Windows, the door under a small roof, the clock.
  const n=Math.max(2,Math.floor((w-3)/2)),lit=(x,h,z,wide,high,a)=>kit.glow.push([y.house,x,h,z,wide,high,a])
  for(let i=0;i<n;i++){const x=-w/2+1.3+i*(w-4.4)/(n-1);box(o,pane,x,1.95,f-.03,1.35,1.35,.08);box(o,white,x,1.95,f-.06,.07,1.35,.06);box(o,white,x,1.22,f-.1,1.5,.07,.18);lit(x,1.95,f-.1,1.2,1.2,Math.PI)}
  for(const s of [-1,1]){box(o,pane,s*(w/2+.03),1.95,0,.08,1.3,d*.45);lit(s*(w/2+.09),1.95,0,d*.4,1.1,s*Math.PI/2)}
  const door=w/2-1.3;box(o,dark,door,1.35,f-.04,1.3,2.2,.08);box(o,pane,door,1.55,f-.08,1,1.5,.06);lit(door,1.55,f-.13,.9,1.4,Math.PI);box(o,roof,door,2.75,f-.7,2,.12,1.5);for(const s of [-1,1])cyl(o,steel,door+s*.85,1.45,f-1.3,.07,2.6,.07)
  kit.text.push(['name',y.house,-.7,.25+H-.42,f-.13,Math.min(w-3.4,7.4),.74],['board',y.house,-w/2-2.6,2.1,f+.2,3.6,2.7])
  for(const s of [-1,1])cyl(o,steel,-w/2-2.6+s*1.6,1.7,f+.26,.1,3.4,.1)
  // Benches by the wall, a bin.
  for(const x of [-w*.3,w*.06]){box(o,wood,x,.72,f-.62,1.7,.07,.42);box(o,dark,x-.7,.45,f-.62,.07,.5,.36);box(o,dark,x+.7,.45,f-.62,.07,.5,.36)}cyl(o,dark,door-1.35,.65,f-.5,.42,.85,.42)
  const c=Math.cos(y.house.a),s=Math.sin(y.house.a),W=(x,z)=>[y.house.x+x*c+z*s,y.house.z-x*s+z*c],base=floor(y.house.x,y.house.z)
  const put=(x,z,wide,deep,h)=>kit.solids.push(slab(...W(x,z),wide,deep,base+h,y.house.a))
  put(0,0,w,d,H+1);put(-w/2-2.6,f+.26,3.5,.25,3.4);for(const x of [-w*.3,w*.06])put(x,f-.62,1.7,.42,.75)
}
// Everything else, in a frame along the world's axes with its middle at `at`. kit: {solids, lamps, glow, text} to add to: glow and text
// are plates [frame {x, z, a}, x, height, z, wide, high, turn].
export function* things(o,y,at,kit){
  const {solids,lamps,glow,text}=kit
  // A group on the ground at a point of the world; -z is its heading.
  const on=(q,a)=>{const g=group(o,q.x-at.x,floor(q.x,q.z),q.z-at.z,a);g.userData.at={x:q.x,z:q.z,a};return g}
  const hard=(g,x,z,w,d,h)=>{const {x:X,z:Z,a}=g.userData.at,c=Math.cos(a),s=Math.sin(a),px=X+x*c+z*s,pz=Z-x*s+z*c;solids.push(slab(px,pz,w,d,floor(px,pz)+h,a))}
  const Y=(s,w)=>inYard(y,s,w)
  // ---- The booths on their islands, one roof over all the lanes.
  y.islands.forEach((w,k)=>{
    const g=on(Y(y.booth,w),y.a),wide=y.islands.length>1?1.9:1.9
    box(g,concrete,0,.05,-.6,wide,.36,11);for(const z of [-6,4.8])cyl(g,yellow,0,.5,z,.34,1,.34)
    box(g,white,0,1.55,0,1.7,2.7,3.2);box(g,navy,0,.75,0,1.74,.9,3.24);box(g,yellow,0,1.24,0,1.76,.1,3.26);box(g,navy,0,2.98,0,2.1,.2,3.7)
    for(const s of [-1,1]){box(g,pane,s*.86,1.9,-.1,.06,1,2.1);box(g,steel,s*1,1.36,-.1,.34,.06,1.5);glow.push([g.userData.at,s*.92,1.9,-.1,1.9,.85,s*Math.PI/2])}
    box(g,pane,0,1.9,1.62,1.2,1,.06);glow.push([g.userData.at,0,1.9,1.67,1.05,.85,0]);text.push(['till',g.userData.at,0,2.66,1.88,1.7,.46,0])
    // The machine for a card at the driver's window, the bars' boxes.
    for(const s of [-1,1]){box(g,dark,s*.62,1,2.6,.36,1.5,.4);box(g,0x2fb6a8,s*.81,1.35,2.6,.02,.3,.28);box(g,yellow,s*.6,.75,-5,.42,1.1,.42)}
    cyl(g,steel,0,2.6,-2.3,.3,4.9,.3)
    hard(g,0,-.6,1.9,11,.36);hard(g,0,0,1.75,3.3,3);hard(g,0,-5,1.6,.45,1.4);hard(g,0,2.6,1.6,.4,1.8);hard(g,0,-2.3,.3,.3,5);for(const z of [-6,4.8])hard(g,0,z,.36,.36,1)
  })
  yield
  {const g=on(Y(y.booth,0),y.a),W=2*y.wide+1.2
    box(g,white,0,5.25,0,W,.3,8.4);box(g,0xaeb4b6,0,5.42,0,W-.3,.08,8.1);for(let i=1;i<W/3;i++)box(g,0x8f979b,(i-W/6)*3,5.49,0,.12,.07,8.1);box(g,navy,0,5.35,4.25,W+.1,.85,.12);box(g,navy,0,5.35,-4.25,W+.1,.85,.12);box(g,yellow,0,4.95,4.3,W+.1,.1,.12);for(const s of [-1,1]){box(g,navy,s*W/2,5.35,0,.12,.85,8.5);cyl(g,steel,s*(W/2-.4),2.6,0,.22,5.2,.22);hard(g,s*(W/2-.4),0,.3,.3,5)}
    text.push(['roof',g.userData.at,0,5.37,4.33,Math.min(W-1,11),.72,0]);for(const w of y.gates)glow.push([g.userData.at,w,5.09,0,1.4,.5,0,1]);lamps.push(lampAt(Y(y.booth,0),5))
    // The board, and the sign for the way in.
    const b=on(y.board,y.a);for(const s of [-1.9,1.9]){cyl(b,steel,s,1.7,0,.12,3.4,.12);hard(b,s,0,.2,.2,3.4)}box(b,navy,0,2.5,-.08,4.2,3.1,.08);text.push(['board',b.userData.at,0,2.5,.02,4,3,0])}
  {const g=on(y.sign,y.sign.a);for(const s of [-1.6,1.6]){cyl(g,steel,s,1.8,0,.1,3.6,.1);hard(g,s,0,.18,.18,3.6)}box(g,navy,0,3,-.06,3.8,1.5,.08);text.push(['sign',g.userData.at,0,3,.02,3.7,1.4,0])}
  yield
  // ---- The gantry over the stop line, its boards are laneBoards().
  {const g=on(Y(-1.4,0),y.a),W=y.half+.7;for(const s of [-1,1]){box(g,steel,s*W,3,0,.34,6,.34);box(g,yellow,s*W,.6,0,.4,1.2,.4);hard(g,s*W,0,.4,.4,6)}
    for(const [h,z] of [[5.1,-.3],[5.9,-.3],[5.1,.3],[5.9,.3]])box(g,steel,0,h,z,2*W,.1,.1);for(let x=-W;x<W;x+=1.4)for(const z of [-.3,.3]){const q=group(g,x+.7,5.5,z);q.rotation.z=.52*(Math.round((x+W)/1.4)%2?1:-1);box(q,steel,0,0,0,1.6,.06,.06)}}
  // The rail between the lanes and the traffic that comes ashore, on the side where nobody walks.
  // B2387: and shorter where they cross at the end of the lanes.
  for(let s=3;s<y.long-4-(y.crosses?6:0);s+=6){const g=on(Y(s+3,-y.side*(y.half+.7)),y.a);for(const z of [-3,0])box(g,steel,0,.45,z,.1,.9,.1);box(g,0xa9b1b6,0,.72,0,.07,.3,6);hard(g,0,0,.16,6,.9)}
  yield
  // ---- The quay: the bar's rails, the posts of the ramp, bollards and the stones on its shoulders.
  const clear=q=>apartFrom(y.lead,q.x,q.z)>4.4&&apartFrom(y.come,q.x,q.z)>4.4&&!laneOf(y,q.x,q.z)
  const half=quayHalf(y),big=y.big,b=y.berth.a+Math.PI // looks out to the ferry
  for(const s of [-1,1]){
    const l=half-bar.half-.9,g=on(quayPoint(y,bar.u,s*(bar.half+.7+l/2)),b);box(g,white,0,.95,0,l,.12,.08);box(g,red,0,.55,0,l,.12,.08);for(let i=0;i<=2;i++)box(g,steel,(i/2-.5)*l,.5,0,.1,1.05,.1);hard(g,0,0,l,.16,1.05)
    const k=on(quayPoint(y,1.4,s*(big?7.7:5.4)),b);box(k,yellow,0,1.6,0,.7,3.2,.7);for(let i=0;i<3;i++)box(k,dark,0,.5+i*1.05,0,.74,.32,.74);cyl(k,steel,0,3.6,0,.3,1.2,.3);hard(k,0,0,.75,.75,3.4)
    for(const u of [4.2,15,24])if(u<quay.long-8&&(u<20||s!==y.foot)&&clear(quayPoint(y,u,s*(half-.55)))){ // B2387: the furthest not where the walkers come along the edge
     const m=on(quayPoint(y,u,s*(half-.55)),b);cyl(m,dark,0,.25,0,.42,.5,.42);cyl(m,dark,0,.55,0,.62,.18,.62);hard(m,0,0,.5,.5,.6)}
    for(let i=0;i<(big?12:8);i++){const u=1.5+i*2.4,r=k2=>((Math.sin((i+1)*12.99*k2+y.i*4.1+s)*43758.5)%1+1)%1,m=on(quayPoint(y,u+r(1),s*(half+1+r(2)*1.2)),b);if(floor(m.userData.at.x,m.userData.at.z)>-12.75)continue;const z=1+r(3)*.9,q=orb(m,[0x7e7c76,0x928e86,0x6b6a68][i%3],0,.1,0,z*1.3,z,z*1.1);q.rotation.set(r(4)*3,r(5)*3,0);hard(m,0,0,z,z,z*.45)}
  }
  {const g=on(quayPoint(y,bar.u+.5,-half+1.3),y.berth.a);cyl(g,steel,0,2,0,.14,4,.14);box(g,navy,0,3.6,.0,2.3,1.5,.2);text.push(['quay',g.userData.at,0,3.6,.115,2.2,1.4,0],['quay',g.userData.at,0,3.6,-.115,2.2,1.4,Math.PI]);hard(g,0,0,.2,.2,4)}
  yield
  // ---- Lamp masts along the rail and by the quay, flags by the terminal, the shelter, the ticket machines.
  const mast=(q,a,h=big?9:7)=>{const g=on(q,a);cyl(g,steel,0,h/2,0,.2,h,.2);for(const s of [-1,1]){box(g,steel,s*.6,h-.05,0,1.2,.08,.08);box(g,dark,s*1.2,h-.08,0,.7,.14,.34);glow.push([g.userData.at,s*1.2,h-.16,0,.6,.28,0,1])}hard(g,0,0,.26,.26,h);lamps.push(lampAt(q,h-.2,1))}
  for(let s=6;s<y.end;s+=big?30:22)mast(Y(s,-y.side*(y.wide+1.6)),y.a+Math.PI/2);if(clear(quayPoint(y,bar.u+9,half+1)))mast(quayPoint(y,bar.u+9,half+1),b)
  const H=y.house,hf=[-Math.sin(H.a),-Math.cos(H.a)],hr=[-hf[1],hf[0]],by=(f,r)=>({x:H.x+hf[0]*f+hr[0]*r,z:H.z+hf[1]*f+hr[1]*r})
  ;[[0x2f74c0,0x15171b,0xf0f0ea],[navy,yellow,navy],[0x2fb6a8,0xf0f0ea,0x2fb6a8]].forEach((c,i)=>{const g=on(by(H.d/2+2.4,H.w/2+1.4+i*1.7),H.a);cyl(g,white,0,3.6,0,.1,7.2,.1);orb(g,yellow,0,7.25,0,.18,.18,.18);flag({on:o,from:g,at:[0,7.08,0],size:[1.7,1.02],mast:.05,look:c,high:7});hard(g,0,0,.14,.14,7)})
  {const g=on(by(H.d/2+1.2,-H.w/2-6.4),H.a);box(g,0x3a4a55,0,2.35,0,4,.14,1.9);for(const [x,z] of [[-1.9,.8],[1.9,.8],[-1.9,-.7],[1.9,-.7]])box(g,steel,x,1.15,z,.09,2.3,.09);box(g,0x8fb0bd,0,1.3,.84,3.7,1.7,.05);box(g,0x8fb0bd,-1.9,1.3,.1,.05,1.7,1.3);box(g,wood,0,.52,.5,3,.08,.42);box(g,dark,0,.26,.5,2.4,.44,.1);hard(g,0,.84,3.8,.12,2.3);hard(g,-1.9,.05,.12,1.6,2.3);hard(g,0,.5,3,.42,.55)}
  for(const q of y.machines){const g=on(q,q.a);box(g,concrete,0,.06,0,1.1,.2,.9);box(g,navy,0,1.05,0,.8,1.9,.55);box(g,yellow,0,2.06,0,.86,.14,.62);box(g,0x9fe0d6,0,1.45,-.28,.52,.4,.03);box(g,dark,.16,1.05,-.28,.22,.18,.04);glow.push([q,0,1.45,-.31,.5,.38,Math.PI]);text.push(['machine',q,0,1.8,-.29,.76,.2,Math.PI]);hard(g,0,0,.85,.6,2.1)}
  yield
  // A lattice beacon in red and white by the sea, as many of these harbours have one.
  {const g=on(quayPoint(y,20,(y.beacon||-1)*(half+(big?5:4))),b),h=big?13:9;for(let i=0;i<6;i++){const c=i%2?white:red,u=h*(i+.5)/6,r=1.1-.75*(i+.5)/6;for(const [a,d] of [[-1,-1],[1,-1],[1,1],[-1,1]]){box(g,c,a*r,u,d*r,.12,h/6,.12)}for(const s of [-1,1]){box(g,c,0,h*i/6+.1,s*r,2*r,.08,.08);box(g,c,s*r,h*i/6+.1,0,.08,.08,2*r)}}box(g,white,0,h+.1,0,1.1,.12,1.1);cyl(g,red,0,h+.5,0,.4,.7,.4);if(floor(g.userData.at.x,g.userData.at.z)>-13.5)hard(g,0,0,2.2,2.2,h);else g.removeFromParent()}
  yield;bake(o,'praamisadam-'+y.i)
}
// A lamp's head for the tile's list (night.js): it lights the ground under it from dusk.
const lampAt=(q,h,wide=0)=>[q.x,floor(q.x,q.z)+h,q.z,wide]

// ---- The words of a harbour on one picture and one mesh, the timetable on another, the lit panes on a third. Each shows its front only.
const cells={roof:[0,0,1024,96],name:[0,96,1024,96],sign:[0,192,512,192],quay:[512,192,300,192],till:[812,192,212,60],machine:[812,252,212,60]}
function plate(out,at,[f,x,h,z,w,t,turn=Math.PI,flat],[u0,v0,u1,v1]){
  // A plate that looks along +z of its own, turned by `turn` in a frame at f.x, f.z that is turned by f.a; flat: looks down.
  const c=Math.cos(f.a),s=Math.sin(f.a),y=floor(f.x,f.z),k=Math.cos(turn),l=Math.sin(turn),n=out.pos.length/3
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const X=x+(flat?a*w/2:a*w/2*k),Z=z+(flat?b*t/2:-a*w/2*l)
    out.pos.push(f.x+X*c+Z*s-at.x,y+h+(flat?0:b*t/2),f.z-X*s+Z*c-at.z);out.uv.push(a<0?u0:u1,b<0?v1:v0)
  }
  out.idx.push(n,n+1,n+2,n,n+2,n+3)
}
function made(out,material,g,at,name){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(out.pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(out.uv,2));geo.setIndex(out.idx)
  const m=new T.Mesh(geo,material);m.name=name;m.position.set(at.x,0,at.z);m.userData.own=true;g.add(m);return m
}
const picture=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},texture=c=>{const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m}
export function lettering(g,y,at,kit){
  const q=y.q,to=harbours[q.ends[1-y.berth.end]],c=picture(1024,384),x=c.getContext('2d'),fresh=()=>({pos:[],uv:[],idx:[]})
  const cell=(k,back,draw)=>{const [a,b,w,h]=cells[k];x.save();x.beginPath();x.rect(a,b,w,h);x.clip();x.fillStyle=back;x.fillRect(a,b,w,h);x.translate(a+w/2,b+h/2);x.textAlign='center';x.textBaseline='middle';draw(w,h);x.restore()}
  const write=(text,size,color,dy,most,weight=900)=>{x.font=weight+' '+size+'px DM, Arial';x.fillStyle=color;x.fillText(text,0,dy,most)}
  cell('roof','#14284a',w=>write('⛴ '+to.name.toUpperCase()+' · PILETID',72,'#f2c230',4,w-30))
  cell('name','#14284a',w=>write(y.berth.harbour==='rohukyla'&&q.id==='RS'?'ROHUKÜLA · VORMSI KAI':harbours[y.berth.harbour].name.toUpperCase()+' SADAM',72,'#ffffff',4,w-30))
  cell('sign','#14284a',(w,h)=>{write('⛴ PRAAM',58,'#f2c230',-52,w-30);write(to.name+(to.island?' · '+to.island:''),44,'#ffffff',12,w-30,700);write('↑ kassa ja järjekord',34,'#d7e3f4',64,w-30,600)})
  cell('quay','#f2c230',(w,h)=>{write(quayName(y),58,'#14284a',-38,w-20);write('→ '+to.name,40,'#14284a',34,w-20,700)})
  cell('till','#f2c230',w=>write('KASSA',44,'#14284a',2,w-10));cell('machine','#f2c230',w=>write('PILETID',40,'#14284a',2,w-10))
  const words=fresh(),face=fresh(),panes=fresh()
  for(const [k,...o] of kit.text)if(k==='board')plate(face,at,o,[0,0,1,1]);else{const [a,b,w,h]=cells[k];plate(words,at,o,[(a+1)/1024,1-(b+1)/384,(a+w-1)/1024,1-(b+h-1)/384])}
  for(const o of kit.glow)plate(panes,at,o,[0,0,1,1])
  // v runs down the canvas: plate() was given the top first.
  const flip=o=>{for(let i=1;i<o.uv.length;i+=2)o.uv[i]=o.uv[i]===0?1:0;return o}
  made(words,new T.MeshBasicMaterial({map:texture(c)}),g,at,'Sadama sildid')
  const b=picture(640,480),bx=b.getContext('2d'),map=texture(b);bx.fillStyle='#0f1f3a';bx.fillRect(0,0,640,480);made(flip(face),new T.MeshBasicMaterial({map}),g,at,'Praamide aeg')
  const glow=made(panes,new T.MeshBasicMaterial({color:0xffdf9e,side:T.DoubleSide}),g,at,'Sadama aknad');glow.visible=false
  let was=''
  return {night(on){glow.visible=on},board(t){
    const list=departures(q,y.berth.end,t,5),key=list.map(d=>d.time+inMinutes(d.time-t)).join();if(key===was)return;was=key
    timetable(bx,y,t,list);map.needsUpdate=true
  }}
}
export const quayName=y=>y.berth.harbour==='rohukyla'?(y.line==='RS'?'2. KAI':'1. KAI'):'KAI'
function timetable(x,y,t,list){
  const q=y.q,to=harbours[q.ends[1-y.berth.end]],island=to.island||harbours[y.berth.harbour].island
  x.fillStyle='#0f1f3a';x.fillRect(0,0,640,480);x.fillStyle='#f2c230';x.fillRect(0,0,640,66);x.textBaseline='middle';x.textAlign='left'
  x.fillStyle='#14284a';x.font='900 40px DM, Arial';x.fillText('⛴ '+company.toUpperCase(),20,35,420);x.textAlign='right';x.fillText(quayName(y),622,35,170);x.textAlign='left'
  x.fillStyle='#ffffff';x.font='700 32px DM, Arial';x.fillText(y.name+' → '+to.name+(island?' ('+island+')':''),20,100,600)
  list.forEach((d,i)=>{
    const h=152+i*52;if(i%2===0){x.fillStyle='#182c50';x.fillRect(0,h-26,640,52)}
    x.fillStyle=i?'#ffffff':'#f2c230';x.font='900 38px DM, Arial';x.fillText(clock(d.time),20,h+2);x.font='600 27px DM, Arial';x.fillText(d.name,150,h+2,250)
    x.textAlign='right';x.fillStyle=i?'#d7e3f4':'#7fe0a0';x.font='700 29px DM, Arial';x.fillText(inMinutes(d.time-t),620,h+2,210);x.textAlign='left'
  })
  x.fillStyle='#f2c230';x.font='700 27px DM, Arial';x.fillText('Pilet: jalgsi €'+fares.foot+' · sõidukiga €'+fares.car+' · kassast või automaadist',20,446,600)
}
// The boards over the lanes: number, arrow and OOTA in red or PEALESÕIT in green. show([on, …]) turns them.
export function laneBoards(g,y,at){
  const c=picture(1024,512),x=c.getContext('2d'),W=1024/y.lanes
  for(let n=1;n<=y.lanes;n++)for(const on of [0,1]){
    const a=(n-1)*W,b=on*256;x.fillStyle=on?'#0d5a34':'#5d1518';x.fillRect(a,b,W,256);x.strokeStyle='#ffffff';x.lineWidth=6;x.strokeRect(a+5,b+5,W-10,246);x.fillStyle='#ffffff';x.textAlign='center';x.textBaseline='middle'
    x.font='900 128px DM, Arial';x.fillText(n+(on?' ↑':''),a+W/2,b+92,W-24);x.font='900 48px DM, Arial';x.fillText(on?'PEALESÕIT':'OOTA',a+W/2,b+202,W-24)
  }
  const out={pos:[],uv:[],idx:[]},f={...inYard(y,-1.4,0),a:y.a};for(let n=1;n<=y.lanes;n++)plate(out,at,[f,laneAt(y,n),5.55,.42,2.7,1.55,0],[(n-1)/y.lanes,1,n/y.lanes,.5])
  const m=made(out,new T.MeshBasicMaterial({map:texture(c)}),g,at,'Radade tuled'),uv=m.geometry.attributes.uv;let was=''
  return {show(list){
    const key=list.map(Number).join('');if(key===was)return;was=key
    list.forEach((on,i)=>{const top=on?.5:1,low=on?0:.5;for(const [k,v] of [[0,low],[1,low],[2,top],[3,top]])uv.setY(i*4+k,v)});uv.needsUpdate=true
  }}
}
// The red and white bars, one mesh for all of a harbour: those of the booths, and the two that meet before the ramp. turn(up, dt) moves
// each towards up (true) or down.
let one=null
function arm(){
  if(one)return one
  const g=new T.Group();for(let i=0;i<6;i++)box(g,i%2?white:red,.28+i*.5,0,0,.5,.13,.08);box(g,dark,-.35,-.02,0,.6,.26,.16)
  return one=bakedGeometry([g])
}
export function arms(g,y,at){
  // Where each hinges, which way it lies when it is down, how long: [x, z, turn, length, which bar it belongs to].
  const list=[],wide=y.islands.length>1?3.3:3.5
  y.gates.forEach((w,k)=>{const from=y.islands.reduce((a,b)=>Math.abs(b-w)<Math.abs(a-w)?b:a),s=Math.sign(w-from),q=inYard(y,y.arm,from+s*.75);list.push([q.x,q.z,s>0?y.a:y.a+Math.PI,wide,k])})
  for(const s of [-1,1]){const q=quayPoint(y,bar.u,s*(bar.half+.45));list.push([q.x,q.z,y.berth.a+(s>0?Math.PI:0),bar.half+.2,y.gates.length])}
  const src=arm(),n=src.attributes.position.count,P=new Float32Array(n*3*list.length),N=new Float32Array(n*3*list.length),C=new Float32Array(n*3*list.length),I=[],geo=new T.BufferGeometry()
  const ix=src.index;list.forEach((_,i)=>{for(let k=0;k<(ix?ix.count:n);k++)I.push(i*n+(ix?ix.getX(k):k));for(let k=0;k<n*3;k++)C[i*n*3+k]=src.attributes.color.array[src.attributes.color.itemSize*Math.floor(k/3)+k%3]})
  geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('normal',new T.BufferAttribute(N,3));geo.setAttribute('color',new T.BufferAttribute(C,3));geo.setIndex(I)
  const heights=list.map(l=>floor(l[0],l[1])+1),now=list.map(()=>0),m4=new T.Matrix4(),e=new T.Euler(0,0,0,'YXZ'),v=new T.Vector3(),s3=new T.Vector3(),qn=new T.Quaternion(),o=new T.Vector3()
  const lay=i=>{
    const [x,z,a,l]=list[i];m4.compose(o.set(x-at.x,heights[i],z-at.z),qn.setFromEuler(e.set(0,a,now[i]*1.38)),s3.set(l/3.05,1,1))
    for(let k=0;k<n;k++){v.fromBufferAttribute(src.attributes.position,k).applyMatrix4(m4).toArray(P,(i*n+k)*3);v.fromBufferAttribute(src.attributes.normal,k).applyQuaternion(qn).toArray(N,(i*n+k)*3)}
  }
  list.forEach((_,i)=>lay(i));const m=new T.Mesh(geo,paint);m.name='Tõkkepuud';m.position.set(at.x,0,at.z);m.frustumCulled=false;m.castShadow=true;m.userData.tileGeometry=true;g.add(m)
  return {turn(up,dt){
    let moved=false;list.forEach((l,i)=>{const to=up[l[4]]?1:0;if(now[i]===to)return;now[i]=to>now[i]?Math.min(to,now[i]+dt*.8):Math.max(to,now[i]-dt*.8);lay(i);moved=true})
    if(moved){geo.attributes.position.needsUpdate=true;geo.attributes.normal.needsUpdate=true}
  }}
}
