import {T,sign} from './art.js'
import {spot,quadOf,materialOf,hold} from './sign-atlas.js'
import {signPixels} from './sign-atlas-rules.js'
// B939: the board over a chain's door in its familiar colours: a plain box, a pill, or a pill with a
// round badge that holds the first letter. Other places get the usual sign in the given colours.
export function brandSign(g,place,x,y,z,w,h,bg,fg){
  const name=place.board||place.name // B1698: what stands on the board, when it is not the name on the map
  if(!place.sign)return sign(g,name,x,y,z,w,h,bg,fg)
  // B1706: a spot of the sign atlas (sign-atlas.js), as tall as a plain sign of its size gets.
  const [back,ink,shape]=place.sign,[W,H]=signPixels(w,h)
  // In the colours sign-atlas.js asks for, the badge's letter cut out of its ink.
  const paint=(ctx,W,H,back,ink)=>{
    const left=shape==='disc'?H*1.05:0
    ctx.fillStyle=back;ctx.beginPath();ctx.roundRect(0,0,W,H,shape==='box'?8*H/160:H/2);ctx.fill()
    ctx.textAlign='center';ctx.textBaseline='middle'
    if(left){
      ctx.fillStyle=ink;ctx.beginPath();ctx.arc(H/2,H/2,H*.39,0,Math.PI*2);ctx.fill()
      ctx.fillStyle=back;ctx.font='1000 '+H*.6+'px DM, Arial';ctx.fillText(name[0],H/2,H*.53)
    }
    ctx.fillStyle=ink;ctx.font='1000 '+H*.66+'px DM, Arial';ctx.fillText(name,(W+left*.8)/2,H*.53,W-left-H*.6)
  }
  const s=spot(['brand',name,back,ink,shape,W,H].join('|'),W,H,paint,{back,ink})
  const mesh=new T.Mesh(quadOf(s),materialOf(s));hold(mesh,[s])
  mesh.position.set(x,y,z);mesh.scale.set(w,h,1);g.add(mesh);return mesh
}
