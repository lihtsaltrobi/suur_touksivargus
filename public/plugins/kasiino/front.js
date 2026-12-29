// B2084: the casino's street side at the corner of Kreutzwaldi and Gonsiori: the ground floor of the house in bottle-green panels and brass round the
// corner, tall windows with warm light, the door under a canopy with bulbs, the name and an oak of neon over it, a carpet, a forecourt of stone.
import {group,box,cyl,orb,lit,sign,batch} from '../../art.js'
import {LAMP,ROOM,SIGN} from '../../lit-rules.js'
import {solid} from '../../city.js'
import {faces,entrance,spot,marker,H} from './front-rules.js'

const green=0x12402f,deep=0x0c2c20,brass=0xd9a441,pale=0xf0c768,granite=0x2e302f,warm=0xffc070
const bar=(g,c,x,y,z,l,w,turn,kind)=>{const o=kind===undefined?box(g,c,x,y,z,w,l,.05):lit(g,c,kind,x,y,z,w,l,.07);o.rotation.z=turn;return o}
// The oak in neon tubes, about 4 m high: a trunk, boughs and leaves of three strokes.
function oak(g,x,y,z){
  const o=group(g,x,y,z);box(o,deep,0,1.95,-.06,3.5,4.2,.08);for(const u of [-1,1]){box(o,brass,u*1.75,1.95,-.02,.07,4.27,.12);box(o,brass,0,1.95+u*2.1,-.02,3.57,.07,.12)}
  for(const [u,v,l,a] of [[-.1,.75,1.3,.05],[.1,.75,1.3,-.05],[-.42,1.75,.95,.75],[.42,1.75,.95,-.75],[0,1.9,1.1,0],[-.85,2.15,.6,1.15],[.85,2.15,.6,-1.15]])bar(o,0xffa63a,u,v,.03,l,.09,a,LAMP)
  // A leaf: a stem and lobes that grow towards its middle, as an oak's.
  for(const [i,[u,v,a,q]] of [[-1.28,2.12,1.25,1],[-1.1,2.75,.8,1.05],[-.62,2.42,.5,.85],[-.55,3.2,.35,1.1],[0,2.75,0,.9],[0,3.55,0,1.1],[.55,3.2,-.35,1.1],[.62,2.42,-.5,.85],[1.1,2.75,-.8,1.05],[1.28,2.12,-1.25,1]].entries()){
    const l=group(o,u,v,.03),c=i%2?0x46f09a:0xffd45a;l.rotation.z=a;l.scale.set(q,q,1);bar(l,c,0,-.02,0,.7,.07,0,LAMP);for(const [p,y,w] of [[.1,-.12,.2],[.16,.05,.28],[.12,.2,.2]])for(const e of [-1,1])bar(l,c,e*p*.7,y,0,w,.11,-e*.95,LAMP)
  }
  for(const u of [-.75,.1,.8])lit(o,0xfff0c0,LAMP,u,1.62+Math.abs(u)*.2,.03,.13,.2,.08)
}
export function* front(t){
  const h=q=>t.height(q.x,q.z),block=(f,u,v,w,d,top)=>{const q=spot(f,u,v);t.solids.push(solid(q.x,q.z,w,d,h(q)+top,f.a))}
  for(const [i,f] of faces.entries()){
    const door=f===entrance,out=spot(f,0,.14),y=h(spot(f,0,.8)),g=group(t.g,out.x,y,out.z,f.a) // a hand off the wall, over its rain pipe
    const w=f.w+.22;g.name='Kasiino Kuldne Tamm'
    // Panels over the house's own ground floor, a foot of granite, a cornice with a line of light.
    box(g,green,0,H/2-.5,.1,w,H+1,.16);box(g,granite,0,-.1,.17,w,1.1,.2);box(g,brass,0,.47,.2,w,.05,.2);box(g,deep,0,H-.32,.2,w+.05,.62,.2);box(g,brass,0,H+.03,.26,w+.16,.1,.42);box(g,brass,0,H-.66,.24,w+.1,.06,.24);lit(g,0xffd08a,LAMP,0,H-.04,.44,w,.04,.05)
    yield
    // Bays between brass pilasters: windows with a lamp's warm light, brass bars, a leaf over each.
    const n=door?0:Math.round(f.w/2.1),b=f.w/Math.max(1,n)
    const window=(u,wide)=>{lit(g,0x7d4a17,ROOM,u,2.02,.2,wide,2.7,.05);box(g,0x7a1f26,u-wide*.4,2.1,.235,wide*.2,2.6,.03);box(g,0x7a1f26,u+wide*.4,2.1,.235,wide*.2,2.6,.03);box(g,brass,u,3.4,.25,wide+.14,.08,.12);box(g,brass,u,.66,.25,wide+.14,.08,.16);for(const s of [-1,1])box(g,brass,u+s*(wide/2+.03),2.02,.25,.07,2.8,.12);box(g,brass,u,2.75,.25,wide,.045,.06);box(g,brass,u,2.02,.25,.045,2.7,.06)}
    for(let k=0;k<n;k++){window(-f.w/2+(k+.5)*b,b-.62);if(k)pilaster(g,-f.w/2+k*b)}
    for(const s of [-1,1])pilaster(g,s*(f.w/2-.12))
    if(!door&&i!==1)sign(g,i?'KULDNE TAMM':'KASIINO',0,H-.33,.32,i?4.2:2.6,.46,'#0c2c20','#f3cf83')
    if(!i)sign(g,'23',f.w/2-.7,H-.33,.33,.42,.42,'#1c62a8','#ffffff') // the house's number, which the panels cover
    yield
    if(door){
      for(const s of [-1,1]){window(s*2.95,1.25);pilaster(g,s*2.05)}
      // Two leaves of glass and brass; within, the foyer's light.
      lit(g,0x9c5f22,ROOM,0,1.6,.2,3,3.1,.05);for(const s of [-1,1]){box(g,brass,s*1.55,1.6,.26,.12,3.2,.16);box(g,brass,s*.06,1.5,.26,.08,2.95,.1);box(g,0x6a3819,s*.78,.24,.26,1.4,.46,.09);box(g,brass,s*.25,1.3,.34,.05,.9,.07);box(g,brass,s*.78,2.55,.25,1.45,.05,.05)}box(g,brass,0,3.13,.26,3.2,.12,.16)
      yield
      // The canopy: green, a brass edge, rows of bulbs beneath, the name on its front; two posts carry it.
      const c=3.35,d=3.5,wide=5.2;box(g,green,0,c+.32,d/2+.1,wide,.56,d);for(const q of [c+.62,c+.04]){box(g,brass,0,q,d+.12,wide+.14,.07,.09);for(const s of [-1,1])box(g,brass,s*(wide/2+.03),q,d/2+.1,.09,.07,d)}box(g,deep,0,c+.63,d/2+.1,wide-.1,.05,d-.1);box(g,pale,0,c,d/2+.1,wide-.2,.04,d-.2)
      for(let a=0;a<5;a++)for(let e=0;e<4;e++)lit(g,0xffe2ae,LAMP,-wide/2+.55+a*(wide-1.1)/4,c-.04,.6+e*.85,.16,.06,.16)
      for(let a=0;a<15;a++)lit(g,0xffd07a,LAMP,-wide/2+.17+a*(wide-.34)/14,c+.04,d+.19,.09,.09,.07)
      sign(g,'KULDNE TAMM',0,c+.33,d+.115,4.7,.5,'#0c2c20','#ffd98f');for(const s of [-1,1]){const q=sign(g,'KASIINO',s*(wide/2+.012),c+.33,d/2+.1,2.4,.42,'#0c2c20','#ffd98f');q.rotation.y=s*Math.PI/2}
      for(const s of [-1,1]){const x=s*(wide/2-.3),z=d-.25;cyl(g,granite,x,.2,z,.42,.5,.42);cyl(g,brass,x,1.85,z,.17,3,.17);orb(g,pale,x,.5,z,.3,.16,.3);block(f,x,z,.4,.4,3)}
      yield
      // The carpet, posts with ropes, box trees with lights, the mark of the grown-ups; over the canopy the oak.
      box(g,0x6d1420,0,.035,2.6,2,.05,5);for(const s of [-1,1])box(g,brass,s*.96,.045,2.6,.05,.05,5)
      for(const s of [-1,1]){for(const z of [4.1,5]){cyl(g,brass,s*1.35,.5,z,.06,1,.06);cyl(g,brass,s*1.35,.03,z,.3,.05,.3);orb(g,pale,s*1.35,1.02,z,.12,.12,.12)}for(let k=0;k<3;k++)box(g,0x7a1f26,s*1.35,.82-(k===1?.09:0),4.25+k*.3,.06,.06,.32)
        const u=s*2.05,z=.85;box(g,granite,u,.3,z,.62,.62,.62);box(g,brass,u,.6,z,.66,.05,.66);orb(g,0x2f6b3c,u,1.05,z,.72,.8,.72);orb(g,0x3a7c48,u,1.62,z,.52,.6,.52);for(let k=0;k<5;k++)lit(g,0xffe2ae,LAMP,u+Math.sin(k*2.4)*.34,.9+k*.2,z+Math.cos(k*2.4)*.34,.06,.06,.06);block(f,u,z,.65,.65,1.5)}
      for(const s of [-1,1])sign(g,'21+',s*.95,1.95,.31,.5,.3,'#0c2c20','#f3cf83')
      oak(g,0,H+.75,.24);lit(g,0xffc070,SIGN,0,H+.42,.3,3.6,.07,.07)
      // The forecourt: slabs of light and dark stone from the wall to the pavement.
      for(let a=-3;a<=3;a++)for(let e=0;e<5;e++){const u=a*1.1,v=.75+e*1.1,q=spot(f,u,v);box(g,(a+e)%2?0xb9ae9c:0x8f8778,u,h(q)-y-.02,v,1.08,.07,1.08)}
    }
    batch(g);yield
  }
  t.keep.push([marker.x,marker.z,6]);for(const u of [-3.5,3.5]){const q=spot(entrance,u,4);t.keep.push([q.x,q.z,3])}
}
function pilaster(g,u){box(g,deep,u,2.1,.23,.3,3.3,.16);box(g,brass,u,2.1,.33,.08,3.1,.05);box(g,brass,u,.62,.27,.38,.22,.22);box(g,brass,u,3.6,.27,.38,.2,.22);lit(g,warm,LAMP,u,2.95,.4,.1,.3,.08);box(g,brass,u,2.74,.4,.16,.05,.14);box(g,brass,u,3.14,.4,.16,.05,.14)}
