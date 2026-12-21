import {T,sign} from './art.js'
import {spot,quadOf,materialOf,hold} from './sign-atlas.js'
import {signPixels} from './sign-atlas-rules.js'
// B939: the board over a chain's door in its familiar colours: a plain box, a pill, or a pill with a
// round badge that holds the first letter. Other places get the usual sign in the given colours.
export function brandSign(g,place,x,y,z,w,h,bg,fg){
  if(!place.sign)return sign(g,place.name,x,y,z,w,h,bg,fg)
  // B1706: a spot of the sign atlas (sign-atlas.js), as tall as a plain sign of its size gets.
  const [back,ink,shape]=place.sign,[W,H]=signPixels(w,h)
  // mono: the ink alone in white, the badge's letter cut out of it in black (sign-atlas.js reads its masks off it).
  const paint=(ctx,W,H,mono)=>{
    const left=shape==='disc'?H*1.05:0,inkStyle=mono?'#fff':ink
    if(!mono){ctx.fillStyle=back;ctx.beginPath();ctx.roundRect(0,0,W,H,shape==='box'?8*H/160:H/2);ctx.fill()}
    ctx.textAlign='center';ctx.textBaseline='middle'
    if(left){
      ctx.fillStyle=inkStyle;ctx.beginPath();ctx.arc(H/2,H/2,H*.39,0,Math.PI*2);ctx.fill()
      ctx.fillStyle=mono?'#000':back;ctx.font='1000 '+H*.6+'px DM, Arial';ctx.fillText(place.name[0],H/2,H*.53)
    }
    ctx.fillStyle=inkStyle;ctx.font='1000 '+H*.66+'px DM, Arial';ctx.fillText(place.name,(W+left*.8)/2,H*.53,W-left-H*.6)
  }
  const s=spot(['brand',place.name,back,ink,shape,W,H].join('|'),W,H,paint,{back,ink})
  const mesh=new T.Mesh(quadOf(s),materialOf(s));hold(mesh,[s])
  mesh.position.set(x,y,z);mesh.scale.set(w,h,1);g.add(mesh);return mesh
}
