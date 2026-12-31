// B2108: the name, the colour and the sign of a player's waste firm where one sees them in the city: along its lorries and on its bins. One
// picture for each firm, shared by all that wear it, on a few plain squares in one mesh: a lorry's letters are one draw and so are the
// stickers of a customer's bins.
import {T} from './art.js'
import {picture,letters as write} from './business-hall.js'
import {drawSign,colourOf} from './crew-art.js'

export const liveryKey=b=>[b.name,b.colour,b.sign].join('|')
export const paintOf=b=>parseInt(colourOf(b.colour).slice(1),16)
const most=16,pics=new Map(),shapes=new Map()
const lit=(map,glow)=>new T.MeshStandardMaterial({map,roughness:.8,emissive:0xffffff,emissiveMap:map,emissiveIntensity:glow})
function pics_(b){
  const key=liveryKey(b);let q=pics.get(key)
  if(!q){
    const wide=picture(640,128),small=picture(128,128),paint=colourOf(b.colour)
    {const {c,W,H}=wide;c.fillStyle='#eceae2';c.fillRect(0,0,W,H);c.fillStyle=paint;c.fillRect(0,H-12,W,12);drawSign(c,b.sign,b.colour,62,58,48);write(c,b.name,124,60,W-142,74,'#1d242c')}
    {const {c,W,H}=small;c.fillStyle='#f4f2ea';c.fillRect(0,0,W,H);drawSign(c,b.sign,b.colour,W/2,H/2,56)}
    wide.map.needsUpdate=small.map.needsUpdate=true;q={wide:lit(wide.map,.3),small:lit(small.map,.12)}
    if(pics.size>=most){const [k,o]=pics.entries().next().value;for(const m of Object.values(o)){m.map.dispose();m.dispose()}pics.delete(k)}
  }else pics.delete(key)
  pics.set(key,q);return q // the one asked for last goes last
}
// Squares [x, y, z, width, height, the way they face, how far they lean back] in one shape; the shapes are kept by their key.
function squares(key,list){
  let g=shapes.get(key);if(g)return g
  const at=[],nor=[],uv=[],ix=[],v=new T.Vector3(),turn=new T.Euler(0,0,0,'YXZ')
  list.forEach(([x,y,z,w,h,a=0,lean=0],i)=>{
    turn.set(-lean,a,0,'YXZ');for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){v.set((u-.5)*w,(t-.5)*h,0).applyEuler(turn);at.push(x+v.x,y+v.y,z+v.z);v.set(0,0,1).applyEuler(turn);nor.push(v.x,v.y,v.z);uv.push(u,t)}
    ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)
  })
  g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
  if(shapes.size>60){const k=shapes.keys().next().value;shapes.get(k).dispose();shapes.delete(k)}
  shapes.set(key,g);return g
}
const put=(parent,geo,mat)=>{const m=new T.Mesh(geo,mat);m.receiveShadow=true;parent.add(m);return m}
// Along both sides of a lorry, in the lorry's frame.
export const letters=(parent,b)=>put(parent,squares('auto',[-1,1].map(d=>[d*1.287,2.28,.3,3,.6,d*Math.PI/2])),pics_(b).wide)
// On the front and the back of every bin of a row.
export const stickers=(parent,b,spots)=>put(parent,squares(JSON.stringify(spots),spots.flatMap(([x,y,z])=>[[x,y+.56,z+.558,.32,.32,0,-.13],[x,y+.56,z-.056,.32,.32,Math.PI,-.08]])),pics_(b).small)
