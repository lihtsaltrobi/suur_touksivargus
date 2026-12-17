import {T,sign} from './art.js'
// B939: the board over a chain's door in its familiar colours: a plain box, a pill, or a pill with a
// round badge that holds the first letter. Other places get the usual sign in the given colours.
export function brandSign(g,place,x,y,z,w,h,bg,fg){
  if(!place.sign)return sign(g,place.name,x,y,z,w,h,bg,fg)
  const [back,ink,shape]=place.sign,H=160,W=Math.round(H*w/h),c=document.createElement('canvas');c.width=W;c.height=H
  const ctx=c.getContext('2d'),left=shape==='disc'?H*1.05:0
  ctx.fillStyle=back;ctx.beginPath();ctx.roundRect(0,0,W,H,shape==='box'?8:H/2);ctx.fill()
  ctx.textAlign='center';ctx.textBaseline='middle'
  if(left){
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(H/2,H/2,H*.39,0,Math.PI*2);ctx.fill()
    ctx.fillStyle=back;ctx.font='1000 '+H*.6+'px DM, Arial';ctx.fillText(place.name[0],H/2,H*.53)
  }
  ctx.fillStyle=ink;ctx.font='1000 '+H*.66+'px DM, Arial';ctx.fillText(place.name,(W+left*.8)/2,H*.53,W-left-H*.6)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true}))
  mesh.userData.own=true;mesh.position.set(x,y,z);mesh.scale.set(w,h,1);g.add(mesh);return mesh
}
