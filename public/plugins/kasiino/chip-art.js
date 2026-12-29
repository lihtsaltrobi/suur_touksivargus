// B2070: the chips one sees on the tables and the counters: round, a colour for each value (casino-rules.js chips), stripes on the edge. All chips of one
// table are two draws. Also the same chip as a small drawing for the windows, and the click of chips.
import {T} from '../../art.js'
import {chips as coins,pileOf} from '../../casino-rules.js'
import {audio} from '../../sound.js'

const R=.045,H=.0125,by=new Map(coins.map(c=>[c.n,c])),M=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),V=new T.Vector3(),ONE=new T.Vector3(1,1,1),C=new T.Color()
let shapes=null
const shaded=(g,f)=>{const n=g.attributes.normal,a=new Float32Array(n.count*3);for(let i=0;i<n.count;i++)a.fill(f(n.getY(i)),i*3,i*3+3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g}
function make(){
  const body=shaded(new T.CylinderGeometry(R,R,H,18),y=>y>.5?1:.72),pos=[],nor=[],put=(x,y,z,a,b,c)=>{pos.push(x,y,z);nor.push(a,b,c)}
  // Six marks round the edge and over the rim, and a ring on top.
  const r1=R*1.03,r0=R*.74,top=H/2+.0009,at=(r,t)=>[Math.sin(t)*r,Math.cos(t)*r]
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,b=a+.4,[x1,z1]=at(r1,a),[x2,z2]=at(r1,b),[x3,z3]=at(r0,b),[x4,z4]=at(r0,a)
    for(const [x,z] of [[x1,z1],[x2,z2],[x3,z3],[x1,z1],[x3,z3],[x4,z4]])put(x,top,z,0,1,0)
    for(const [x,y,z] of [[x1,-H/2,z1],[x2,-H/2,z2],[x2,top,z2],[x1,-H/2,z1],[x2,top,z2],[x1,top,z1]])put(x,y,z,Math.sin(a+.2),0,Math.cos(a+.2))}
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,b=(i+1)/16*Math.PI*2,p=[at(R*.5,a),at(R*.5,b),at(R*.42,b),at(R*.42,a)];for(const j of [0,1,2,0,2,3])put(p[j][0],top,p[j][1],0,1,0)}
  const marks=new T.BufferGeometry();marks.setAttribute('position',new T.Float32BufferAttribute(pos,3));marks.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  return {body,marks:shaded(marks,y=>y>.5?1:.72),material:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})}
}
// max: chips at most. begin(), stack(x,y,z,n) for each pile, end(). Dispose with free().
export function chipPiles(root,max=160){
  // B2080: each table has a copy of the shape: two in one picture with the same one were now and then drawn with each other's places.
  shapes??=make();const g=new T.Group(),two=[shapes.body,shapes.marks].map(q=>{const m=new T.InstancedMesh(q.clone(),shapes.material,max);m.frustumCulled=false;m.count=0;m.setColorAt(0,C.set(0xffffff));m.userData.own=m.userData.shared=true;g.add(m);return m});g.name='Žetoonid';root.add(g)
  let n=0
  const one=(x,y,z,value,turn,size,colour,edge)=>{if(n>=max)return;const c=by.get(value)||{colour,edge};M.compose(V.set(x,y+H/2*size,z),Q.setFromAxisAngle(UP,turn),ONE.setScalar(size));two[0].setMatrixAt(n,M);two[1].setMatrixAt(n,M);two[0].setColorAt(n,C.set(c.colour));two[1].setColorAt(n,C.set(c.edge));n++}
  return {g,height:H,
    begin(){n=0},
    // Columns by value, eight at most in one; split: at least that many chips, so that a round sum is a pile too.
    stack(x,y,z,sum,{split=6,most=32,a=0,size=1}={}){
      let col=0,row=0,last=0,i=0
      for(const v of pileOf(sum,split).slice(0,most)){
        if(i&&(v!==last||row===8)){col++;row=0}
        const u=(col%2?-1:1)*Math.ceil(col/2)*R*2.12*size,w=(i*7%5-2)*.0014;one(x+u*Math.cos(a)+w,y+row*H*size,z-u*Math.sin(a)+w,v,i*1.7+sum,size);last=v;row++;i++
      }
      return i
    },
    // k chips of one colour, for a game in which every player has a colour (roulette).
    pile(x,y,z,k,colour,edge,size=1,from=0){for(let i=0;i<k;i++)one(x+((i*7+from*3)%5-2)*.0012,y+(from+i)*H*size,z+((i*3+from)%5-2)*.0012,null,i*1.7+from,size,colour,edge);return from+k},
    end(){for(const m of two){m.count=n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}},
    free(){g.removeFromParent();for(const m of two){m.geometry.dispose();m.dispose()}}
  }
}
// The chip as a drawing, `size` px: for a window or the corner of the screen.
const hex=c=>'#'+c.toString(16).padStart(6,'0')
export function chipSvg(value,size,text=true){
  const c=by.get(value),dark=value===1||value===1000
  return '<svg viewBox="0 0 40 40" width="'+size+'" height="'+size+'" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="'+hex(c.colour)+'" stroke="#172233" stroke-width="2"/><circle cx="20" cy="20" r="15.5" fill="none" stroke="'+hex(c.edge)+'" stroke-width="5" stroke-dasharray="7 9.23"/>'+
    (text?'<text x="20" y="25" text-anchor="middle" font-family="DM,Arial" font-weight="900" font-size="'+(value>99?12:15)+'" fill="'+(dark?'#172233':'#fff')+'">'+value+'</text>':'')+'</svg>'
}
// Chips that click together: n short clicks.
export function click(n=1,from=0){
  const a=audio();if(!a)return
  for(let i=0;i<Math.min(n,9);i++){
    const t=a.ctx.currentTime+from+i*.055+(i*37%11)/900
    for(const [f,v] of [[2900+i*53%400,.05],[4700+i*91%600,.03]]){const o=a.ctx.createOscillator(),g=a.ctx.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0004,t+.045);o.connect(g).connect(a.master);o.start(t);o.stop(t+.06)}
  }
}
