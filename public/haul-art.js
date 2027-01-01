// B2113: how the trailers of the long-haul drivers look (haul-rules.js loads), in the trailer's own frame: the pin at z 0, its nose at −1.25,
// its back at 12.3, the ground at y 0. Each is one baked body, three axles that turn, its legs, the hoses and the lamps: nine draws at most.
// All firms on them are made up.
import {T,box,cyl,orb,spire,group,bake,sign,dispose,white} from './art.js'
import {lift} from './road-layers.js'
import {T as M,yard,toWorld,headOut} from './haul-rules.js'
import {outside,floor} from './game.js'

const dark=0x2b3038,steel=0x8e979f,ink=0x202838,red=0x7a1b1f,cream=0xe9e3d3,teal=0x1f6f78,signal=0xb86a18
const mid=(M.from+M.to)/2,long=M.to-M.from
function chassis(o,skirt=true){
  for(const d of [-1,1])box(o,dark,d*.48,1,mid+.7,.16,.3,long-1.6)
  for(let z=.2;z<12;z+=1.5)box(o,dark,0,1,z,2.2,.12,.14)
  box(o,ink,0,1.1,M.from+.5,2.4,.16,1);cyl(o,steel,0,.98,0,.12,.2,.12)
  if(skirt)for(const d of [-1,1]){box(o,steel,d*1.17,.62,4.2,.05,.1,3.4);box(o,steel,d*1.17,.92,4.2,.05,.1,3.4);for(const z of [2.7,5.7])box(o,steel,d*1.17,.8,z,.06,.5,.07)}
  // The back: bumper, dark lamps, the plate.
  box(o,ink,0,.62,M.to-.12,2.36,.16,.14);box(o,dark,0,.95,M.to-.06,2.44,.24,.1);box(o,white,0,.95,M.to+.001,.52,.113,.02)
  for(const d of [-1,1]){box(o,red,d*.98,.95,M.to,.42,.15,.03);box(o,signal,d*.66,.95,M.to,.18,.15,.03);box(o,ink,d*1.12,.42,9.9,.04,.55,.03)}
  for(const d of [-1,1])for(const z of [1.2,4,7,10.4])box(o,signal,d*1.252,1.16,z,.02,.07,.16)
}
// A skin over rings of [x, y, z] points, all with as many.
function skin(o,color,rings){
  const n=rings[0].length,pos=[],index=[],geo=new T.BufferGeometry()
  for(const r of rings)for(const q of r)pos.push(...q)
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n;index.push(a,b,a+n,b,b+n,a+n)}
  for(const [i,back] of [[0,true],[rings.length-1,false]])for(let k=1;k<n-1;k++)index.push(i*n,i*n+(back?k+1:k),i*n+(back?k:k+1))
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index)
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));o.add(m);return m
}
const bodies={
  tent(o){
    box(o,cream,0,2.6,mid,2.48,2.62,long-.1);box(o,0xf6f2e6,0,3.93,mid,2.4,.05,long-.2)
    for(const d of [-1,1]){box(o,teal,d*1.247,1.46,mid,.02,.34,long-.12);for(let z=-.7;z<12.2;z+=1.43){box(o,0xcfc7b3,d*1.25,2.72,z,.012,2.3,.05);box(o,dark,d*1.26,1.36,z,.012,.2,.05)}}
    doors(o,0xd9d2bf)
  },
  kylm(o){
    box(o,0xf4f6f7,0,2.6,mid,2.5,2.66,long-.06);for(const d of [-1,1]){box(o,0xd9dee2,d*1.252,1.34,mid,.015,.1,long-.1);box(o,0xd9dee2,d*1.252,3.86,mid,.015,.1,long-.1)}
    // The cooler on the nose, and berries nobody could overlook.
    box(o,0x4b545e,0,2.9,M.from-.18,1.9,1.5,.42);for(let i=0;i<5;i++)box(o,ink,0,2.45+i*.2,M.from-.4,1.6,.06,.03)
    for(const d of [-1,1])for(const [z,s] of [[1.6,1],[3.5,.75],[9.9,.9]]){
      orb(o,0xd2303a,d*1.26,2.55,z,.06,1.15*s,1.05*s);orb(o,0xd2303a,d*1.26,2.2,z,.06,.8*s,.62*s)
      for(const a of [-.7,0,.7])box(o,0x3c8f3f,d*1.29,2.55+.62*s,z+a*.42*s,.03,.14*s,.4*s).rotation.x=a
      for(const [y,k] of [[.2,-.22],[.2,.22],[-.12,0],[-.4,.12]])box(o,0xf5d76a,d*1.292,2.55+y*s,z+k*s,.02,.07,.05)
    }
    doors(o,0xe6eaed)
  },
  klaas(o){
    flat(o)
    // Panes on two slanting racks, with straps.
    for(const d of [-1,1])for(let z=0;z<11.8;z+=2.95){for(let i=0;i<4;i++){const q=box(o,[0x9fc9d3,0xb6dbe2,0x8bbac6,0xc6e6ea][i],d*(.38+i*.1),2.6,z+1.3,.035,2.35,2.6);q.rotation.z=d*.16}box(o,0xc98a25,d*.95,1.52,z+1.3,.3,.18,2.5)}
    for(let z=-.2;z<12.2;z+=2.95){for(const d of [-1,1]){const q=box(o,steel,d*.2,2.6,z,.1,2.6,.1);q.rotation.z=d*.16;box(o,0xe0a02c,d*.72,2.75,z+1.45,.02,2.3,.07).rotation.z=d*.16}box(o,steel,0,3.86,z,.5,.08,.1)}
    box(o,steel,0,2.6,M.from+.12,2.4,2.5,.08);for(const x of [-.8,0,.8])box(o,dark,x,2.6,M.from+.18,.07,2.5,.06)
  },
  // B2115: ice cream: the same cold box in mint, a cone taller than a man on each side.
  jaa(o){
    box(o,0xdff1ea,0,2.6,mid,2.5,2.66,long-.06);for(const d of [-1,1])for(const y of [1.34,3.86])box(o,0x6fb7a4,d*1.252,y,mid,.015,.12,long-.1)
    box(o,0x4b545e,0,2.9,M.from-.18,1.9,1.5,.42);for(let i=0;i<5;i++)box(o,ink,0,2.45+i*.2,M.from-.4,1.6,.06,.03)
    for(const d of [-1,1])for(const [z,s] of [[1.5,1],[10,.82]]){
      for(let i=0;i<6;i++)box(o,i%2?0xc98f4e:0xdba868,d*1.262,1.62+i*.15*s,z,.03,.155*s,(.12+i*.15)*s)
      orb(o,0xf3e3b8,d*1.26,2.68*s+(1-s)*1.5,z-.26*s,.07,.72*s,.72*s);orb(o,0xe58fa5,d*1.265,2.68*s+(1-s)*1.5,z+.26*s,.07,.72*s,.72*s);orb(o,0x6a4632,d*1.27,3.08*s+(1-s)*1.5,z,.07,.72*s,.72*s);orb(o,0xc8242f,d*1.29,3.48*s+(1-s)*1.5,z,.07,.2*s,.2*s)
    }
    doors(o,0xd4eae2)
  },
  siirup(o){tank(o,0xb98a52,0xa87b47,0x7a4a22)},
  bensiin(o){
    tank(o,0xe3e6e8,0xc9ced2,0xc8242f)
    // The plates everybody keeps away from: orange behind and before, a flame on its point at the sides.
    box(o,0xf08a1c,-.45,1.55,M.to-.02,.5,.36,.03);box(o,ink,-.45,1.55,M.to,.46,.02,.03);box(o,0xf08a1c,0,1.75,M.from+.06,.5,.36,.03)
    for(const d of [-1,1])for(const z of [2,10.2]){box(o,0xc8242f,d*1.235,2.42,z,.02,.5,.5).rotation.x=Math.PI/4;box(o,0xf6f2e6,d*1.248,2.4,z,.012,.2,.12);box(o,0xf6f2e6,d*1.248,2.52,z,.012,.12,.05)}
  },
  // Fireworks: a dark tilt with stars that burst on it, and the same orange plates.
  raketid(o){
    box(o,0x27335c,0,2.6,mid,2.48,2.62,long-.1);box(o,0x323f6e,0,3.93,mid,2.4,.05,long-.2);box(o,0xf08a1c,-.7,1.55,M.to+.02,.5,.36,.03);box(o,0xf08a1c,0,1.75,M.from+.03,.5,.36,.03)
    const tones=[0xf2c230,0xe5533d,0x7fd0c0,0xf1f1ec]
    for(const d of [-1,1]){
      for(let z=-.7;z<12.2;z+=1.43)box(o,0x1d2747,d*1.25,2.72,z,.012,2.3,.05)
      for(const [i,[z,y,s]] of [[.9,3.05,.9],[3.1,2.3,.6],[9.4,2.95,1],[11.3,2.2,.62]].entries())for(let k=0;k<10;k++){const a=k/10*Math.PI*2,r=(.42+.16*(k%2))*s,q=box(o,tones[(i+(k%2))%4],d*1.262,y+Math.sin(a)*r,z+Math.cos(a)*r,.02,.055*s,.34*s);q.rotation.x=-a}
    }
    doors(o,0x323f6e)
  },
  // The boiler: riveted rings, a domed end, a chimney lying beside it; it stands out over the edge on both sides.
  katel(o){
    flat(o);const w=M.wide+.9,y=1.42+w*.44
    for(const z of [1.6,4.4,7.2,10]){box(o,0x6b4a2f,0,1.5,z,2.4,.34,.4);for(const d of [-1,1]){const q=box(o,0x7b5a3c,d*1,1.76,z,.5,.3,.36);q.rotation.z=d*.6}}
    cyl(o,0x3a3f45,0,y,5.8,w*.9,9.6,w*.88).rotation.x=Math.PI/2;for(const e of [-1,1])orb(o,0x474d54,0,y,5.8+e*4.8,w*.87,w*.85,1.1)
    for(let z=1.4;z<10.6;z+=1.46)cyl(o,0x555c64,0,y,z,w*.925,.09,w*.905).rotation.x=Math.PI/2
    cyl(o,0xa3632f,0,y+w*.46,3.2,.7,.5,.7);cyl(o,0x8a5227,0,y+w*.46,8.4,.42,.42,.42);cyl(o,0x2a2e33,0,y-.1,11.15,.95,.1,.95).rotation.x=Math.PI/2
    for(const z of [2.4,9.2])for(const d of [-1,1]){const q=box(o,0xe0a02c,d*w*.36,y-w*.3,z,.03,1.5,.1);q.rotation.z=d*.62}
    broads(o,w/2)
  },
  // The sailing boat on her cradle, keel down, mast along the deck.
  purjekas(o){
    flat(o);const w=M.wide+.8,hull=0xf3f1ea,stripe=0x24507a
    for(let i=0;i<14;i++){
      const u=i/13,z=.1+u*11.4,b=w*Math.sin(Math.min(1,.18+u*1.05)*Math.PI*.62)**.8*(u>.9?1-(u-.9)*2.2:1) // the bow to the front
      box(o,stripe,0,2.28,z,b*.92,.16,.9);box(o,hull,0,2.72,z,b,.78,.9);box(o,0xb23a32,0,1.98,z,b*.74,.5,.9);box(o,0xb23a32,0,1.72,z,b*.42,.3,.9)
      box(o,0xc79a5b,0,3.14,z,b*.94,.06,.9);if(i%3===1)for(const d of [-1,1])box(o,steel,d*b*.46,3.36,z,.03,.44,.03)
    }
    box(o,hull,0,3.36,6.6,1.5,.42,3.6);box(o,ink,0,3.4,6.6,1.53,.16,2.9);box(o,0xb23a32,0,1.5,6.2,.24,.5,3)
    cyl(o,0xcfd5da,.35,3.72,5.9,.14,12.6,.14).rotation.x=Math.PI/2;cyl(o,0x24507a,.05,3.7,7.4,.26,5.4,.26).rotation.x=Math.PI/2
    for(const z of [2.4,6.2,9.8])for(const d of [-1,1]){const q=box(o,0x7b5a3c,d*1,1.85,z,.14,1.3,.3);q.rotation.z=-d*.45}
    broads(o,w/2)
  },
  // B2116: for the zoo: an open side with stout bars, straw and hay; who stands in it is put there by haul-guest.js.
  elevant(o){
    const c=0x5f8a4e,deep=0x3f6238
    box(o,0x5b4a35,0,1.3,mid,2.4,.12,long-.1);box(o,0xe2c063,0,1.4,mid,2.2,.12,long-.5);box(o,c,0,4.02,mid,2.5,.12,long-.02);box(o,c,0,2.65,M.from+.06,2.5,2.7,.12)
    for(const d of [-1,1]){
      box(o,c,d*1.2,1.62,mid,.1,.62,long-.04);box(o,c,d*1.2,3.8,mid,.1,.4,long-.04);for(const z of [M.from+.1,1.6,8.2,M.to-.1])box(o,deep,d*1.2,2.7,z,.13,2.7,.3)
      for(let z=2.3;z<8;z+=.92)cyl(o,steel,d*1.2,2.75,z,.07,1.7,.07);box(o,c,d*1.2,2.75,.2,.09,1.8,2.7);box(o,c,d*1.2,2.75,10.2,.09,1.8,3.9)
    }
    for(const [x,z] of [[-.5,1.1],[.55,1.2],[0,9.2]]){box(o,0xd9b44a,x,1.75,z,1,.6,.7);box(o,0x8a6a2a,x,1.75,z,1.02,.62,.06)}
    for(let i=0;i<5;i++)orb(o,0xe07a28,-.3+i*.15,2.12,1+(i%2)*.2,.12,.12,.34)
    box(o,deep,0,2.65,M.to-.06,2.4,2.6,.08);for(let y=1.7;y<3.8;y+=.4)box(o,c,0,y,M.to,2.3,.08,.05)
  },
  // The blade of a wind turbine in one piece: a round root before, a thin edge behind, red at the tip, in two cradles.
  tiivik(o){
    flat(o)
    const ring=u=>{
      const f=Math.min(1,Math.max(0,(u-.08)/.2)),e=f*f*(3-2*f),w=1.8+e*1.05-Math.max(0,u-.26)*3.2,t=Math.max(.1,1.8-e*1.15-Math.max(0,u-.26)*.78),a=.42*e-u*.3,c=Math.cos(a),n=Math.sin(a),l=[]
      for(let k=0;k<14;k++){const q=k/14*Math.PI*2,x=Math.cos(q)*w/2-e*.12,y=Math.sin(q)*t/2*(1-e*.82*Math.max(0,Math.cos(q)));l.push([x*c-y*n,2.45+u*u*.5+x*n+y*c,.2+u*11.9])}
      return l
    }
    for(const [from,to,c] of [[0,.84,0xf2f4f3],[.84,.92,0xc8242f],[.92,1,0xf2f4f3]]){const l=[],m=Math.ceil((to-from)*20);for(let i=0;i<=m;i++)l.push(ring(from+(to-from)*i/m));skin(o,c,l)}
    cyl(o,0x9aa3aa,0,2.45,.1,1.8,.24,1.8).rotation.x=Math.PI/2;for(let i=0;i<12;i++){const a=i/12*Math.PI*2;box(o,ink,Math.cos(a)*.76,2.45+Math.sin(a)*.76,-.04,.08,.08,.08)}
    for(const z of [1.5,7.4]){box(o,0xc98a25,0,1.45,z,2.5,.24,.34);for(const d of [-1,1]){box(o,0xc98a25,d*1.12,2.1,z,.14,1.5,.3);box(o,0xe0a02c,d*.95,2.9,z,.5,.05,.1).rotation.z=-d*.5}}
    broads(o,(M.wide+.7)/2)
  },
  // The stage of the night song festival, folded: arches, steps for the choir, loudspeakers, lamps of many colours.
  lava(o){
    flat(o);const tones=[0xf2c230,0xe5533d,0x4fb3a5,0x5c78c9,0xe58fa5]
    for(let i=0;i<4;i++){box(o,i%2?0x9b6f43:0xb1824f,0,1.45+i*.3,1.5+i*.12,2.3,.24,3.2-i*.3);box(o,0x5c4024,0,1.45+i*.3,-.12+i*.27,2.32,.26,.06)}
    for(const d of [-1,1])for(let i=0;i<3;i++){box(o,ink,d*.7,1.83+i*.84,4.1,.95,.78,1.1);for(const e of [-1,1]){cyl(o,0x4b545e,d*1.185,1.83+i*.84,4.1+e*.25,.4,.04,.4).rotation.z=Math.PI/2;cyl(o,0x8e979f,d*1.2,1.83+i*.84,4.1+e*.25,.14,.05,.14).rotation.z=Math.PI/2}}
    for(let k=0;k<3;k++)for(const [z0,z1] of [[5.1,11.9]]){
      const x=-.8+k*.8,y=1.6;for(const [u,v] of [[-.2,0],[.2,0],[0,.36]])cyl(o,steel,x+u,y+v,(z0+z1)/2,.07,z1-z0,.07).rotation.x=Math.PI/2;for(let z=z0;z<z1;z+=.62)box(o,steel,x,y+.17,z,.38,.05,.05).rotation.z=z%1.24<.62?.8:-.8
    }
    // The arch of the stage in three pieces, one within the other.
    for(let k=0;k<3;k++)for(let i=0;i<9;i++){const a=(i+.5)/9*Math.PI,r=1.02,z=6+k*2.2;const q=box(o,k===1?0xf6f2e6:0xe9e3d3,Math.cos(a)*r,2.3+Math.sin(a)*1.5,z,.1,.62,1.9);q.rotation.z=a*.92+.12}
    for(let k=0;k<3;k++)for(let i=0;i<7;i++){const a=(i+.5)/7*Math.PI;orb(o,tones[(i+k)%5],Math.cos(a)*1.12,2.3+Math.sin(a)*1.62,5.1+k*2.2,.18,.18,.18)}
    for(const d of [-1,1])for(let i=0;i<4;i++){box(o,ink,d*1.1,1.68,8.2+i*.95,.24,.3,.34);cyl(o,tones[i],d*1.235,1.68,8.2+i*.95,.22,.03,.22).rotation.z=Math.PI/2}
  },
  paak(o){tank(o,0xdfe4e8,0xcfd6db,0x3f7fb0)},
  palk(o){
    const bark=[0x6d4a30,0x7a5638,0x5d4029],wood=0xe0b27a
    box(o,steel,0,2.3,M.from+.15,2.4,2.2,.1);for(let i=0;i<5;i++)box(o,dark,-1+i*.5,2.3,M.from+.22,.06,2.1,.06)
    for(const z of [.4,3.2,5.2,7.6,9.6,11.7]){box(o,dark,0,1.26,z,2.46,.16,.18);for(const d of [-1,1])box(o,steel,d*1.18,2.45,z,.1,2.35,.12)}
    for(const [a,b,seed] of [[-.7,5.6,1],[5.9,12.05,5]]){
      const r=.22
      for(let row=0,k=seed;row<5;row++)for(let i=0;i<5-(row%2);i++,k++){
        const s=1-((k*7)%5)*.05,x=(i-(4-(row%2))/2)*.45,y=1.56+row*.4,l=b-a-((k*11)%7)*.08
        cyl(o,bark[k%3],x,y,(a+b)/2,r*2*s,l,r*2*s).rotation.x=Math.PI/2
        for(const e of [-1,1])cyl(o,wood,x,y,(a+b)/2+e*(l/2+.004),r*1.72*s,.02,r*1.72*s).rotation.x=Math.PI/2
      }
    }
  },
  loom(o){
    const side=0xb9483e,slat=0xd8dde0
    box(o,0x3a2f28,0,2.4,mid,2.2,2.2,long-.3);box(o,side,0,1.52,mid,2.5,.62,long-.06);box(o,side,0,3.72,mid,2.5,.34,long-.06);box(o,0xe5e2da,0,3.92,mid,2.44,.06,long-.1)
    for(const d of [-1,1]){
      for(let z=M.from+.1;z<12.3;z+=1.68)box(o,side,d*1.2,2.65,z,.1,2,.16)
      for(const y of [2.02,2.5,2.98,3.4])box(o,slat,d*1.235,y,mid,.03,.13,long-.2)
      // Who looks out: heads between the slats, each its own.
      for(let i=0;i<7;i++){
        const z=.1+i*1.72+(d>0?.4:0),y=2.27+((i*5)%3)*.03,c=i%3===0?0x2b2623:i%3===1?0x8a4f2c:0xe9e4da
        box(o,c,d*1.24,y,z,.34,.3,.3);box(o,i%3===2?0x2b2623:0xe9e4da,d*1.42,y-.03,z,.1,.2,.2);box(o,0xd99a92,d*1.475,y-.07,z,.03,.11,.18)
        for(const e of [-1,1]){box(o,c,d*1.2,y+.1,z+e*.22,.06,.08,.16);box(o,ink,d*1.4,y+.08,z+e*.12,.04,.05,.04)}
      }
    }
    for(let y=1.4;y<3.6;y+=.3)box(o,0x9aa3ab,0,y,M.to-.02,2.3,.05,.03);box(o,side,0,2.55,M.to-.05,2.4,2.4,.05)
  }
}
const tank=(o,c,ends,band)=>{
  const l=long-1.1;cyl(o,c,0,2.42,mid,2.4,l,2.3).rotation.x=Math.PI/2
  for(const e of [-1,1])orb(o,ends,0,2.42,mid+e*l/2,2.28,2.18,.9)
  for(let z=.9;z<12;z+=2.7)cyl(o,0xb7c0c7,0,2.42,z,2.44,.1,2.34).rotation.x=Math.PI/2
  for(const d of [-1,1]){box(o,band,d*1.19,2.42,mid,.05,.46,l-.5);for(let z=1.4;z<11.6;z+=1.9)box(o,dark,d*.62,1.28,z,.5,.32,.18)}
  // The walkway with its manholes and the ladder at the back.
  box(o,steel,0,3.6,mid,.7,.05,l-.8);for(const z of [2.2,5.6,9]){cyl(o,steel,0,3.7,z,.52,.18,.52);cyl(o,dark,0,3.8,z,.4,.04,.4)}
  for(const x of [-.24,.24])box(o,steel,x,2.4,M.to-.12,.05,2.6,.05);for(let y=1.3;y<3.7;y+=.32)box(o,steel,0,y,M.to-.12,.48,.04,.05)
  box(o,0x4a5560,-.9,1,M.to-.7,.4,.5,.8)
}
// What stands out over the edge is marked: red and white boards at its four corners, a lamp on each.
const broads=(o,out)=>{for(const d of [-1,1])for(const z of [M.from+.3,M.to-.1]){for(let i=0;i<4;i++)box(o,i%2?0xf1f1ec:0xd2262c,d*(out-.02),1.5+i*.14,z,.34,.14,.05);orb(o,0xf08a1c,d*(out-.02),2.12,z,.14,.14,.14)}}
const flat=o=>{box(o,0x7b5a3c,0,1.26,mid,2.48,.14,long-.04);for(const d of [-1,1])box(o,teal,d*1.245,1.24,mid,.03,.2,long-.04)}
const doors=(o,c)=>{box(o,c,0,2.6,M.to-.01,2.4,2.5,.03);box(o,ink,0,2.6,M.to+.008,.035,2.4,.02);for(const d of [-1,1]){for(const x of [.3,.86])box(o,0x5c646c,d*x,2.55,M.to+.03,.04,2.3,.03);for(const y of [1.7,2.6,3.5])box(o,dark,d*1.19,y,M.to+.012,.08,.12,.03)}}
// The words on each side: [text, y, z, long, high, paper, ink, x].
const words={tent:['OTSE JA EDASI',2.85,mid,6.6,.82,'#e9e3d3','#1f6f78'],kylm:['MAASIKAS EI OOTA',2.85,6.8,4.6,.82,'#f4f6f7','#b32530'],paak:['PIIM',2.42,mid,2.2,.4,'#3f7fb0','#ffffff',1.225],
  jaa:['SULAB VARSTI',2.85,5.75,5,.82,'#dff1ea','#2f7565'],siirup:['SIIRUP',2.42,mid,2.6,.4,'#7a4a22','#ffe9c4',1.225],bensiin:['BENSIIN · HOIA EEMALE',2.42,mid,5.4,.4,'#a01c25','#ffffff',1.225],raketid:['ÄRA KOPUTA',2.75,6.25,4.4,.86,'#1d2747','#f2c230'],
  elevant:['ELEVANT PARDAL',3.8,mid,4.2,.36,'#5f8a4e','#fff6dc'],lava:['ÖÖLAULUPIDU',1.46,mid-1.4,3,.26,'#1f6f78','#ffffff']} // B2116

// The lamps that burn: plain light, one material each, shared by all.
let lamp=null
function lamps(){
  if(lamp)return lamp
  const quads=(list)=>{const at=[],index=[];for(const [x,y,w,h,z=M.to+.03] of list){const b=at.length/3;for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])at.push(x+u*w/2,y+v*h/2,z);index.push(b,b+1,b+2,b,b+2,b+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setIndex(index);g.computeBoundingSphere();return g}
  const glow=c=>new T.MeshBasicMaterial({color:c,toneMapped:false})
  return lamp={red:[quads([[-.98,.95,.4,.13],[.98,.95,.4,.13]]),glow(0xff3b30)],left:[quads([[-.66,.95,.17,.13]]),glow(0xffa21f)],right:[quads([[.66,.95,.17,.13]]),glow(0xffa21f)],white:[quads([[-.3,.72,.2,.1],[.3,.72,.2,.1]]),glow(0xfff6dc)]}
}
// {g, set(o)}: g stands with its pin at the origin; o: {legs 0 down … 1 up, hoses 0…3, red, left, right, white, lean, lie, roll: metres driven}.
export function trailer(parent,kind){
  const g=group(parent),o=group(g);g.name='haagis';g.rotation.order='YXZ'
  const body=group(o);chassis(body,!['paak','siirup','bensiin'].includes(kind));(bodies[kind]||bodies.tent)(body);if(kind==='palk')box(body,0xd2262c,0,1.62,M.to+.02,.4,.3,.02);bake(body,'haul-'+kind)
  const wheels=[7.6,8.9,10.2].map(z=>{const a=group(o,0,.5,z);for(const d of [-1,1]){for(const [x,w] of [[1.03,.36]]){cyl(a,0x191b1f,d*x,0,0,1,w,1).rotation.z=Math.PI/2;cyl(a,0xc9d0d6,d*x,0,0,.58,w+.014,.58).rotation.z=Math.PI/2;cyl(a,0x596068,d*x,0,0,.28,w+.06,.28).rotation.z=Math.PI/2}for(let i=0;i<4;i++)box(a,0x596068,d*1.22,0,0,.02,.5,.07).rotation.x=i*Math.PI/4}return bake(a,'haul-telg')})
  const legs=group(o,0,0,1.6);for(const d of [-1,1]){box(legs,0x59626b,d*.86,.62,0,.13,1.1,.13);box(legs,ink,d*.86,.05,0,.34,.1,.3)}box(legs,steel,0,.78,0,1.7,.08,.08);box(legs,steel,1.06,.95,0,.3,.05,.05);box(legs,steel,1.2,.85,0,.04,.24,.04);bake(legs,'haul-jalad')
  const hoses=[0xc0262c,0x2257a8,0xe0b020].map((c,i)=>{const h=group(o,(i-1)*.22,1.32,-.95);for(const [y,z,r] of [[.1,-.2,.7],[-.06,-.55,0],[.1,-.9,-.7]])cyl(h,c,0,y,z,.045,.44,.045).rotation.x=Math.PI/2+r;box(h,ink,0,.2,0,.09,.1,.08);h.visible=false;return bake(h,'haul-voolik'+i)})
  if(words[kind])for(const d of [-1,1]){const [say,y,z,wide,high,paper,tone,x=1.262]=words[kind];sign(o,say,d*x,y,z,wide,high,paper,tone).rotation.y=d*Math.PI/2}
  const L=lamps(),on={};for(const k in L){const m=on[k]=new T.Mesh(...L[k]);m.visible=false;m.userData.shared=true;o.add(m)}
  let was=0
  return {g,o,set(q){
    legs.position.y=.42*q.legs;for(let i=0;i<3;i++)hoses[i].visible=i<q.hoses
    for(const k in on)on[k].visible=!!q[k]
    const turn=(q.roll-was)/.5;was=q.roll;if(turn&&Math.abs(turn)<9)for(const a of wheels)a.rotation.x-=turn
    // Leaning it hangs on its springs; lying it has gone over the edge of its wheels.
    const a=q.lie?-q.lie*1.5*(q.fall??1):q.lean||0,x=q.lie?q.lie*1.25:0,y=q.lie?0:.9
    o.rotation.z=a;o.position.set(x-(x*Math.cos(a)-y*Math.sin(a)),y-(x*Math.sin(a)+y*Math.cos(a)),0)
  },drop(){for(const k in on)on[k].removeFromParent();dispose(g)}}
}

// The driver's lines behind the trailer in the picture of the camera: green far, yellow, red near; half a metre is told by the bars.
let lines=null
export function guide(){
  if(lines)return lines
  const at=[],rgb=[],index=[],quad=(x0,x1,z0,z1,c)=>{const b=at.length/3;for(const [x,z] of [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){at.push(x,0,z);rgb.push(...c)}index.push(b,b+2,b+1,b,b+3,b+2)}
  const green=[.1,.8,.25],yellow=[1,.72,.05],hot=[1,.1,.06]
  for(const [a,b,c] of [[.05,1,hot],[1,3,yellow],[3,7,green]])for(const d of [-1,1]){quad(d*1.25-.05,d*1.25+.05,a,b,c);quad(d*1.25-d*.6,d*1.25,b-.08,b,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(index)
  lines=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.85,depthTest:false,side:T.DoubleSide,toneMapped:false}));lines.renderOrder=20;lines.name='Tagakaamera jooned';lines.frustumCulled=false;lines.visible=false
  return lines
}
// The bay one has to reach, lit on the ground: its two sides, how far one may go, and the way in. q: the place, null puts it out.
let mark=null
export function bayMark(q,bay=0){
  if(!q){if(mark)mark.visible=false;return}
  if(!mark){
    const at=[],index=[];for(const [x0,x1,z0,z1] of [[-1.75,-1.5,.2,15],[1.5,1.75,.2,15],[-1.75,1.75,14.8,15.05],[-.4,.4,3,3.25],[-.4,.4,6,6.25],[-.4,.4,9,9.25],[-.4,.4,12,12.25]]){const b=at.length/3;at.push(x0,0,z0,x1,0,z0,x1,0,z1,x0,0,z1);index.push(b,b+2,b+1,b,b+3,b+2)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setIndex(index)
    mark=new T.Mesh(g,new T.MeshBasicMaterial({color:0x3ddc7a,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-400,toneMapped:false}));mark.name='Laadimissilla koht'
  }
  if(mark.parent!==outside)outside.add(mark)
  const u=yard.bays[bay],a=toWorld(q,u,yard.dock),b=toWorld(q,u,yard.dock-15),y=floor(a.x,a.z),e=floor(b.x,b.z)
  // From the dock towards the street: its z runs out of the yard.
  mark.visible=true;mark.position.set(a.x,y+lift.surface+.05,a.z);mark.rotation.set(-Math.atan2(e-y,15),headOut(q)+Math.PI,0,'YXZ')
}
