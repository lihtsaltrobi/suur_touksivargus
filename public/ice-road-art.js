// B2379: how the winter road over the ice looks (where all of it is: ice-road-rules.js): the two ploughed ways with their banks, the juniper
// and spruce tops in the snow, the red and yellow posts, the signs, the planks over a seam, and at each end the hut, the bar and the board.
// The signs are those of the regulation (docs/ice-road.md), drawn here on one picture.
import {T,group,box,cyl,spire,orb,batch,bake,sign} from './art.js'
import {noiseAt} from './snow-bank-rules.js'
import {dice} from './ice-rules.js'
import * as R from './ice-road-rules.js'
import {skins} from './ice.js'
import {clockText,cityMinutes} from './clock.js'

// ---- The ploughed ways: one mesh for a stretch. top(x,z): the height under it.
const across=[[-5.7,0,1],[-5,.34,.97],[-4.3,.1,.9],[-2.1,.015,.7],[-1.45,.01,.52],[-.9,.01,.55],[-.3,.02,.74],[.3,.02,.74],[.9,.01,.55],[1.45,.01,.52],[2.1,.015,.7],[4.3,.1,.9],[5,.34,.97],[5.7,0,1]]
export function strip(points,wide,top,mid,name,from=0,to=0){ // from, to: the first or the last of it is an end, where the banks run out; of a point: its own half width, and how high the left and the right bank are (0 to 1)
  const {line}=skins(),at=[],rgb=[],index=[],n=across.length
  points.forEach(([x,z,w=wide,left=1,right=1],j)=>{
    const [a,b]=points[Math.max(0,j-1)],[c,d]=points[Math.min(points.length-1,j+1)],l=Math.hypot(c-a,d-b)||1,nx=-(d-b)/l,nz=(c-a)/l
    const end=Math.min(1,from?j/5:1,to?(points.length-1-j)/5:1)
    across.forEach(([o,h,t],i)=>{
      const k=o*w/4.2,e=noiseAt(x+nx*k,z+nz*k,3.2,i>1&&i<n-2?4:9),u=x+nx*k,v=z+nz*k,lift=(h>.05?h*(.75+.6*e):h)*end*(i<4?left:i>n-5?right:1)
      at.push(u-mid.x,top(u,v)+.03+lift-mid.y,v-mid.z);const q=t*(.9+.14*e);rgb.push(q*.86,q*.93,q*.98)
    })
    if(j)for(let i=1;i<n;i++){const q=(j-1)*n+i;index.push(q-1,q,q+n,q-1,q+n,q+n-1)}
  })
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index);geo.computeVertexNormals()
  const N=geo.attributes.normal;if(N.getY(n*2+4)<0){const I=geo.index;for(let k=0;k<I.count;k+=3){const b=I.getX(k+1);I.setX(k+1,I.getX(k+2));I.setX(k+2,b)}geo.computeVertexNormals()}
  const m=new T.Mesh(geo,line);m.name=name;m.userData.tileGeometry=true;m.receiveShadow=true;m.position.set(mid.x,mid.y,mid.z);return m
}

// ---- The signs: one picture, a cell each.
const CELL=128,faces={none:0,mass:1,apart:2,noStop:3,noEntry:4,oneway:5,onewayEnd:6,v20:7,bumps:8,v70:9,back:10,backTri:11,backSquare:12}
let sheet=null
function signSheet(){
  if(sheet)return sheet
  const c=document.createElement('canvas');c.width=CELL*8;c.height=CELL*2;const g=c.getContext('2d'),red='#d3202a',blue='#1f5bb5',white='#f6f6f2'
  const at=(k,fn)=>{g.save();g.translate(k%8*CELL,Math.floor(k/8)*CELL);fn();g.restore()},disc=(r,f)=>{g.fillStyle=f;g.beginPath();g.arc(64,64,r,0,7);g.fill()}
  const ring=inner=>{disc(61,white);disc(58,red);disc(44,inner)},words=(t,size,y=66,f='#111')=>{g.fillStyle=f;g.font='bold '+size+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,64,y,84)}
  const square=(a,b)=>{g.fillStyle=a;g.beginPath();g.roundRect(6,6,116,116,10);g.fill();g.fillStyle=b;g.beginPath();g.roundRect(10,10,108,108,8);g.fill()}
  const arrow=()=>{g.fillStyle=white;g.beginPath();for(const [x,y] of [[64,20],[94,56],[74,56],[74,108],[54,108],[54,56],[34,56]])g.lineTo(x,y);g.fill()},bar=(w,a,b,d,e)=>{g.strokeStyle=red;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(d,e);g.stroke()}
  const tri=(i,f)=>{g.fillStyle=f;g.beginPath();g.moveTo(64,10+i*1.9);g.lineTo(122-i*1.7,114-i);g.lineTo(6+i*1.7,114-i);g.closePath();g.fill()}
  const mass=t=>at(faces.mass,()=>{g.clearRect(0,0,CELL,CELL);ring(white);words(t,t.length>4?28:34)})
  at(0,()=>ring(white));mass('2,5t')
  // Two cars and the metres between them.
  at(2,()=>{ring(white);words('250 m',23,88);g.fillStyle='#111';for(const x of [32,74]){g.fillRect(x,56,22,11);g.fillRect(x+4,48,13,9);g.fillRect(x+2,66,5,5);g.fillRect(x+15,66,5,5)}g.fillRect(58,60,12,3)})
  at(3,()=>{ring(blue);bar(10,32,32,96,96);bar(10,96,32,32,96)});at(4,()=>{disc(60,white);disc(57,red);g.fillStyle=white;g.fillRect(22,54,84,20)})
  at(5,()=>{square(white,blue);arrow()});at(6,()=>{square(white,blue);arrow();bar(11,20,108,108,20)});at(7,()=>{ring(white);words('20',52)});at(9,()=>{ring(white);words('70',52)})
  at(8,()=>{tri(0,white);tri(2,red);tri(13,white);g.fillStyle='#111';g.beginPath();g.moveTo(34,98);g.quadraticCurveTo(48,66,62,92);g.quadraticCurveTo(78,66,94,98);g.fill()})
  at(10,()=>disc(60,'#9aa0a6'));at(11,()=>tri(0,'#9aa0a6'));at(12,()=>{g.fillStyle='#9aa0a6';g.beginPath();g.roundRect(6,6,116,116,10);g.fill()})
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return sheet={material:Object.assign(new T.MeshBasicMaterial({map,alphaTest:.5,color:0xe8e8e8}),{name:'Jäätee märgid'}),limit(t){const s=String(t).replace('.',',')+'t';if(s===sheet.was)return;sheet.was=s;mass(s);map.needsUpdate=true}}
}
export const limitSign=t=>signSheet().limit(t)
// list: {x,y,z,a: the heading of who reads it, face, size}
export function plates(list,mid){
  const at=[],uv=[],nor=[],index=[]
  for(const q of list){
    const fx=-Math.sin(q.a),fz=-Math.cos(q.a),rx=-fz,rz=fx,h=(q.size||.72)/2,back=q.face==='bumps'?'backTri':q.face==='oneway'||q.face==='onewayEnd'?'backSquare':'back'
    for(const [k,o] of [[faces[q.face],1],[faces[back],-1]]){
      const b=at.length/3,u0=k%8/8,v1=1-Math.floor(k/8)/2
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){at.push(q.x-mid.x+rx*h*i*o-fx*.045*o,q.y-mid.y+h*j,q.z-mid.z+rz*h*i*o-fz*.045*o);uv.push(u0+(i>0?.1245:.0005),v1-(j>0?.001:.499));nor.push(-fx*o,0,-fz*o)}
      index.push(b,b+1,b+2,b,b+2,b+3)
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
  const m=new T.Mesh(geo,signSheet().material);m.name='Jäätee märgid';m.userData.tileGeometry=true;m.position.set(mid.x,mid.y,mid.z);return m
}

// ---- What stands in the snow.
const green=[0x2f4a34,0x38523a,0x2a4030]
export function branch(g,x,y,z,seed){
  const o=group(g,x,y,z,dice(seed,1)*6),h=1.25+.7*dice(seed,2),c=green[Math.floor(dice(seed,3)*3)];o.rotation.z=(dice(seed,4)-.5)*.3;o.rotation.x=(dice(seed,5)-.5)*.24
  if(seed%3){ // a juniper: narrow, like a flame
    spire(o,c,0,h*.62,0,.6,h*1.25,.6);spire(o,c,.11,h*.45,.05,.44,h*.85,.44);spire(o,c,-.1,h*.4,-.06,.4,h*.75,.4)
  }else{ // the top of a spruce
    cyl(o,0x5b4330,0,h*.3,0,.06,h*.9,.06);for(const [u,w,t] of [[.5,.95,.5],[.82,.72,.46],[1.1,.46,.44]])spire(o,c,0,h*u,0,w,t,w)
  }
  orb(o,0xf1f5f8,0,.02,0,.62,.24,.62)
}
export function post(g,x,y,z){
  for(let k=0;k<5;k++)cyl(g,k%2?0xf2c230:0xd3202a,x,y+.2+k*.4,z,.085,.4,.085)
}
const pole=(g,x,y,z,h=2.3)=>cyl(g,0x9aa0a6,x,y+h/2,z,.07,h,.07)
// A stretch of the road from s0 to s1. top(x,z): the ground there. Steps of a job; gives the group.
export function* stretch(parent,s0,s1,top){
  const g=group(parent),c=R.spot((s0+s1)/2),mid={x:c.x,y:top(c.x,c.z),z:c.z},o=group(g,mid.x,mid.y,mid.z),signs=[];g.name='Jäätee';const shore=s0<400||s1>R.length-400
  const Y=(x,z)=>top(x,z)-mid.y
  for(const e of [1,-1]){
    const points=[];for(let s=s0;s<=s1+.1;s+=shore?2.5:5){const t=Math.min(s1,s),f=R.off(t),near=Math.min(t,R.length-t)
      // By the shore the two ways grow out of the one that comes from the land: as wide as it at first, and no bank between them until there is room.
      const k=Math.min(1,near/25),out=3.5+(f+R.LANE.half-3.5)*k*k*(3-2*k),inn=Math.max(-.2,f-R.LANE.half),q=R.spot(t,e*(out+inn)/2),b=Math.max(0,Math.min(1,(f-R.LANE.half-1.4)/2));points.push([q.x,q.z,(out-inn)/2,e>0?b:1,e>0?1:b])}
    // There they lie over one another: each a little higher than the one below it, or they flicker.
    const over=shore?(x,z)=>{const q=R.locate(x,z);return top(x,z)+Math.max(0,1-Math.min(q.s,R.length-q.s)/60)*(e>0?.045:.03)}:top
    g.add(strip(points,R.LANE.half,over,mid,'Jäätee rada',s0<=0,s1>=R.length));yield
  }
  for(let k=Math.ceil(s0/R.MARK);k*R.MARK<s1;k++){
    const s=k*R.MARK,w=R.off(s)
    for(const e of [1,-1]){
      const out=R.spot(s,e*(w+R.LANE.half+.9)),inn=R.spot(s,e*(w-R.LANE.half-.9))
      if(R.branchAt(k)){branch(o,out.x-mid.x,Y(out.x,out.z),out.z-mid.z,k*4+(e>0?1:0));if(w>9&&!R.postAt(k))branch(o,inn.x-mid.x,Y(inn.x,inn.z),inn.z-mid.z,k*4+(e>0?3:2))}
      if(R.postAt(k)&&w>9)post(o,inn.x-mid.x,Y(inn.x,inn.z),inn.z-mid.z)
      // The kilometres, to both ends, for who drives this way.
      if(s%1000===0&&s>0&&R.length-s>400){
        const q=R.spot(s+8,e*(w+R.LANE.half+2)),a=e>0?q.a:q.a+Math.PI,h=group(o,q.x-mid.x,Y(q.x,q.z),q.z-mid.z,a);pole(h,0,0,-.05,1.9)
        const km=[Math.round((R.length-s)/1000),Math.round(s/1000)];sign(h,'Heltermaa '+km[0]+' km',0,1.75,0,1.7,.34,'#1f5bb5','#f6f6f2');sign(h,'Rohuküla '+km[1]+' km',0,1.38,0,1.7,.34,'#1f5bb5','#f6f6f2')
        box(h,0x9aa0a6,0,1.56,-.03,1.74,.74,.02)
      }
    }
    if(k%2)yield
  }
  const put=(s,e,d,face,y=2,size)=>{const q=R.spot(s,e*(R.off(s)+R.LANE.half+d)),a=e>0?q.a:q.a+Math.PI,h=Y(q.x,q.z);signs.push({x:q.x,y:mid.y+h+y,z:q.z,a,face,size});return [q.x-mid.x,h,q.z-mid.z]}
  for(const m of R.seams)for(const e of [1,-1])for(const [far,list] of [[200,['bumps']],[110,['v20']]]){const s=m.s-e*far;if(s>=s0&&s<s1)list.forEach((f,i)=>{const at=put(s,e,1.9,f,2.1,f==='bumps'?.84:.72);if(!i)pole(o,...at,2.4)})}
  for(const m of R.seams)if(m.s>=s0&&m.s<s1){seam(g,o,m,mid,top);yield}
  // Where each way ends and begins: one-way signs, and no entry for who would drive up the wrong one.
  for(const e of [1,-1]){
    const first=e>0?330:R.length-330,last=e>0?R.length-330:330
    if(first>=s0&&first<s1){pole(o,...put(first,e,1.9,'oneway',2.15),2.6)}
    if(last>=s0&&last<s1){pole(o,...put(last,e,1.9,'onewayEnd',2.15),2.6);const q=R.spot(last,e*(R.off(last)-R.LANE.half-1.9)),a=e>0?q.a+Math.PI:q.a,h=Y(q.x,q.z);signs.push({x:q.x,y:mid.y+h+2.15,z:q.z,a,face:'noEntry'});pole(o,q.x-mid.x,h,q.z-mid.z,2.6)}
  }
  yield;batch(o);yield
  if(signs.length)g.add(plates(signs,mid))
  return g
}
// A seam: open water a hand wide right across, with planks where the ways go.
function seam(g,o,m,mid,top){
  const {line}=skins(),at=[],rgb=[],index=[]
  for(let k=0;k<=80;k++){
    const d=(k-40)*3,w=.1+.3*noiseAt(k*3,m.s,9,2),q=R.spot(m.s+5*Math.sin(d*.05+m.i)+1.6*(noiseAt(d,m.s,5,3)-.5),d),y=top(q.x,q.z)-mid.y,fx=-Math.sin(q.a),fz=-Math.cos(q.a)
    for(const [e,t] of [[-w-.12,1],[-w,0],[w,0],[w+.12,1]]){at.push(q.x-mid.x+fx*e,y+.055,q.z-mid.z+fz*e);rgb.push(...t?[.72,.84,.92]:[.015,.08,.12])}
    if(k){const b=at.length/3-8;for(let e=0;e<3;e++)index.push(b+e,b+e+5,b+e+1,b+e,b+e+4,b+e+5)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index);geo.computeVertexNormals()
  const c=new T.Mesh(geo,line);c.name='Jääõmblus';c.userData.tileGeometry=true;c.position.set(mid.x,mid.y,mid.z);g.add(c)
  for(const e of [1,-1]){
    const q=R.spot(m.s,e*R.off(m.s)),h=group(o,q.x-mid.x,top(q.x,q.z)-mid.y,q.z-mid.z,q.a)
    for(let k=0;k<9;k++)box(h,[0x9a7a52,0x8a6a45,0xa98960][Math.floor(dice(m.i*9+k,e+3)*3)],(k-4)*.82,.1,(dice(k,m.i)-.5)*.3,.74,.07,11+dice(k+3,m.i))
    for(const u of [-4.4,4.4])box(h,0x7a5c3a,0,.05,u,7.4,.07,.24)
  }
}

// ---- The two ends. gate: of ice-road-rules.js, y: the ground at a point. Gives {g, arm, board(road), solids}.
const why={jaa:'JÄÄ ALLES KÜLMUB',sula:'JÄÄ SULAB',pime:'PIME AEG',tuisk:'TUISK, NÄHTAVUS ALLA 300 m',suvi:'JÄÄD EI OLE'}
export function postAt(parent,gate,floor){
  const g=group(parent);g.name='Jäätee valvepost · '+R.ends[gate.end].name
  const o=group(g,gate.x,0,gate.z,gate.a),Y=(u,v)=>{const q=R.gatePoint(gate,u,v);return floor(q.x,q.z)},loc=(u,v)=>[v,Y(u,v),-u]
  // The hut: a site cabin with a window to the way, a stove pipe and a lamp, on two beams.
  const h=group(o,...loc(-3,7.4));for(const z of [-1.3,1.3])box(h,0x6d4c35,0,.1,z,2.5,.2,.2);box(h,0xe07b39,0,1.4,0,2.4,2.4,4);box(h,0xf1f5f8,0,2.7,0,2.7,.22,4.3);box(h,0x2b3a4a,-1.21,1.75,-.5,.04,.85,1.5);box(h,0x93b5c4,-1.235,1.75,-.5,.02,.7,1.34)
  box(h,0x6d4c35,-1.22,1.2,1.25,.05,1.9,.8);cyl(h,0x3d434b,.6,3.2,1.2,.16,1,.16);box(h,0xffe2a0,-1.3,2.45,-.5,.1,.1,.5);box(h,0xfff9e9,-1.22,2.35,.35,.04,.3,1.9)
  const t=group(h,-1.25,2.35,.35,-Math.PI/2);sign(t,'JÄÄTEE VALVE',0,0,.01,1.8,.27,'#fff9e9','#172537')
  // Wood for the stove, a sledge, life buoys and a pole: what one needs when somebody has gone in.
  for(let k=0;k<6;k++)cyl(h,0x8a6242,1.45+.18*(k%3),.35+.2*Math.floor(k/3),.6,.17,1.3,.17).rotation.x=Math.PI/2
  cyl(h,0xe2513a,0,1.3,2.06,.72,.1,.72).rotation.x=Math.PI/2;cyl(h,0xf1f5f8,0,1.3,2.1,.4,.1,.4).rotation.x=Math.PI/2
  cyl(h,0xd9a441,1.3,1.5,-1.6,.05,3.4,.05).rotation.x=.25
  // The bar on its post; its weight on the near end. Shut it bears the sign that nobody drives.
  const p=group(o,...loc(0,gate.half+.5));box(p,0xd3202a,0,.55,0,.34,1.1,.34);box(p,0xf1f5f8,0,1.14,0,.38,.1,.38)
  const arm=group(g,...(q=>[q.x,Y(0,gate.half+.5)+1.02,q.z])(R.gatePoint(gate,0,gate.half+.5)),gate.a),turn=group(arm)
  for(let k=0;k<8;k++)box(turn,k%2?0xf6f6f2:0xd3202a,-.5-k*.98,0,0,.98,.13,.08);box(turn,0x3d434b,.55,0,0,.7,.26,.2);bake(turn,'jaatee-tokkepuu')
  const mid={x:0,y:0,z:0},stop=plates([{x:-4,y:.02,z:.03,a:0,face:'none',size:.8}],mid),q=plates([{x:-4,y:.02,z:-.03,a:Math.PI,face:'none',size:.8}],mid);turn.add(stop,q)
  // The board and the four signs on the right of who goes on the ice, before the bar.
  const b=group(o,...loc(-11,5.6));b.rotation.y=-.18;for(const x of [-1.25,1.25])cyl(b,0x9aa0a6,x,1.3,-.12,.09,2.6,.09);box(b,0x9aa0a6,0,1.95,-.05,2.9,1.9,.03)
  const c=document.createElement('canvas');c.width=1160;c.height=760;const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const face=new T.Mesh(new T.PlaneGeometry(2.9,1.9),new T.MeshBasicMaterial({map,color:0xececec}));face.name='Jäätee teabetahvel';face.userData.own=true;face.position.set(0,1.95,-.03);
  const list=[],signs=[['mass',-7.5,2.35],['apart',-7.5,1.58],['noStop',-5.2,2.35],['v70',-5.2,1.58]];for(const [f,u,y] of signs){const w=R.gatePoint(gate,u,4.9);list.push({x:w.x,y:Y(u,4.9)+y,z:w.z,a:gate.a,face:f})}
  for(const u of [-7.5,-5.2])cyl(o,0x9aa0a6,...loc(u,4.9).map((v,i)=>i===1?v+1.4:v),.07,2.8,.07)
  // And for who comes ashore.
  const s=group(o,...loc(5,-5),Math.PI);pole(s,0,0,-.04,2.2);sign(s,gate.end?'Tere tulemast Hiiumaale!':'Tere tulemast mandrile!',0,1.9,0,2.6,.42,'#1f5bb5','#f6f6f2')
  batch(o);b.add(face);g.add(plates(list,{x:gate.x,y:Y(0,0),z:gate.z}))
  const w=R.gatePoint(gate,-3,7.4),box4={x:w.x,z:w.z,w:2.5,d:4.1,h:Y(-3,7.4)+2.8,a:gate.a,c:Math.cos(gate.a),s:Math.sin(gate.a),prop:true}
  let drawn=''
  return {g,turn,solids:[box4],board(road){
    const until=road.next?clockText(cityMinutes(road.next)):'',rows=[['Rohuküla – Heltermaa, '+(R.length/1000).toFixed(1).replace('.',',')+' km',46,'#172537'],['10–25 km/h või 40–70 km/h, vahepeal MITTE',44,'#172537'],['Pikivahe vähemalt 250 m, peale kahe minuti tagant',38,'#172537'],['Turvavöö LAHTI, uksed kergesti avatavad',44,'#b3202a'],
      ['Ära peatu, ära sõida tähiste vahelt välja',38,'#172537'],['Jää ragiseb: hoia hoogu ja sõida edasi. Praguneb: minema!',34,'#172537'],['Täna kuni '+String(road.limit).replace('.',',')+' t · jää '+road.cm+' cm',48,'#172537']]
    const head=road.open?'AVATUD'+(until?' kella '+until+'-ni':''):'SULETUD: '+(why[road.why]||''),key=head+rows.at(-1)[0];if(key===drawn)return;drawn=key
    ctx.fillStyle='#f6f6f2';ctx.fillRect(0,0,1160,760);ctx.fillStyle='#1f5bb5';ctx.fillRect(0,0,1160,120);ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 84px sans-serif';ctx.fillText('JÄÄTEE',580,64)
    ctx.fillStyle=road.open?'#1e7d46':'#b3202a';ctx.fillRect(0,120,1160,92);ctx.fillStyle='#ffffff';ctx.font='bold 54px sans-serif';ctx.fillText(head,580,168,1100)
    rows.forEach(([t,size,f],i)=>{ctx.fillStyle=f;ctx.font='bold '+size+'px sans-serif';ctx.fillText(t,580,256+i*71,1100)});map.needsUpdate=true
  }}
}
// What lies about somebody who fishes: a hole, a box to sit on, a sledge and the catch.
export function angler(parent,x,y,z,a,seed){
  const g=group(parent,x,y,z,a);cyl(g,0x0a2a36,0,.012,-.95,.34,.02,.34);cyl(g,0xdfeaf0,0,.02,-.95,.62,.03,.62);cyl(g,0x06202b,0,.03,-.95,.34,.02,.34)
  box(g,0x3f6e8c,0,.24,.62,.55,.48,.38);box(g,0x2b3a4a,0,.5,.62,.58,.06,.42);const s=group(g,1.1,0,.3,.5);for(const e of [-1,1])box(s,0x8a6242,e*.24,.06,0,.06,.08,1.5);for(let k=0;k<5;k++)box(s,0xb98a56,0,.16,-.5+k*.25,.6,.04,.16);box(s,0xd3202a,0,.34,.15,.4,.3,.5)
  for(let k=0;k<4;k++)orb(g,k%2?0x8c9a8a:0x9fb0b4,-.75+.16*k,.05,-.45+.12*(k%2),.1,.06,.34).rotation.y=.4+k*.5+seed;cyl(g,0xd9a441,-1.1,.5,.5,.06,1,.06).rotation.z=.5
  bake(g,'jaakalur-'+seed);return g
}
