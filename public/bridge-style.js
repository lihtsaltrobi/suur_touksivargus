// B1890: how one bridge looks, from the style of its measured deck (server/grades.json): {girder, rail: colours by name
// (bridge-strip.js TONES), deep: metres of the box girder, legs: [[s at the girder, s at the foot], …] metres along the
// line, text: on both sides of the girder}. Without a style a deck is concrete on piers (road-deck.js).
import {T} from './art.js'
import {spot,quadOf,materialOf,hold} from './sign-atlas.js'
import {signPixels} from './sign-atlas-rules.js'

// The point s metres along a deck's line [x,z,height,s]: x, z, height y and heading ux, uz.
export function along(line,s){
  let i=1;while(i<line.length-1&&line[i][3]<s)i++
  const a=line[i-1],b=line[i],l=b[3]-a[3]||1,f=(s-a[3])/l
  return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,y:a[2]+(b[2]-a[2])*f,ux:(b[0]-a[0])/l,uz:(b[1]-a[1])/l}
}
// The struts of a deck's legs as [[x,y,z],[x,y,z]] from foot to girder: at each place two side by side, close at the
// foot and apart at the girder, with a brace between them half way up. ground(x,z): the ground's height.
export function struts(g,ground){
  const out=[],half=g.width/2-.55
  for(const [top,foot] of g.style?.legs||[]){
    const p=along(g.line,top),q=along(g.line,foot),low=ground(q.x,q.z)-.3,high=p.y-.15-g.style.deep
    const ends=[-1,1].map(k=>[[q.x+q.uz*k*.6,low,q.z-q.ux*k*.6],[p.x+p.uz*k*half,high,p.z-p.ux*k*half]])
    out.push({at:q,legs:ends,brace:ends.map(([a,b])=>a.map((v,i)=>v+(b[i]-v)*.55))})
  }
  return out
}
// The girder's text on both its sides over its middle. edges: the points of the girder's two edges, [[x,z], …] each.
export function lettering(t,g,edges){
  const {text,deep}=g.style,m=along(g.line,g.length/2),h=deep*.75,w=text.length*.9
  if(!text||typeof document==='undefined'||Math.round(m.x/300)*300!==t.x||Math.round(m.z/300)*300!==t.z)return
  const [W,H]=signPixels(w,h),back='rgba(0,0,0,0)',ink='#4a3208'
  const paint=(ctx,W,H,back,ink)=>{
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+H*.86+'px Georgia, serif'
    // Each letter in a place of its own, as they are cut out one by one.
    ;[...text].forEach((c,i)=>ctx.fillText(c,(i+.5)*W/text.length,H*.54))
  }
  for(const [e,k] of [1,-1].entries()){
    const s=spot(['bridge',text,W,H].join('|'),W,H,paint,{back,ink}),mesh=new T.Mesh(quadOf(s),materialOf(s));hold(mesh,[s])
    // Clear of the edge all along the text: a mapped line is never quite straight.
    const nx=m.uz*k,nz=-m.ux*k,out=Math.max(...edges[e].filter(([x,z])=>Math.hypot(x-m.x,z-m.z)<w/2+5).map(([x,z])=>(x-m.x)*nx+(z-m.z)*nz))
    mesh.position.set(m.x+nx*(out+.03),m.y-.1-deep/2,m.z+nz*(out+.03));mesh.rotation.y=Math.atan2(nx,nz);mesh.scale.set(w,h,1)
    t.g.add(mesh)
  }
}
