// B2444: a real board where a label used to float: it stands on posts or hangs on what is there, has two faces and does not turn with
// the camera (docs/labels.md). One draw for the wood, one for both faces.
import {box,group,sign,joinSigns,batch} from './art.js'
// y: its middle over g's own height · a: which way its first face looks (0: along +z) · post: 'two' legs to the ground, 'one' behind it,
// '' where something already carries it · deep: how thick it is.
export function board(g,text,x,y,z,w,h,bg,fg,{a=0,post='two',deep=.06,wood=0x5a4632}={}){
  const o=group(g,x,0,z,a),timber=group(o),faces=group(o),low=y+h/2
  o.name='Tahvel'
  box(timber,wood,0,y,0,w+.1,h+.1,deep)
  for(const u of post==='two'?[-w/2+.12,w/2-.12]:post==='one'?[0]:[])box(timber,wood,u,low/2,-deep/2-.05,.1,low,.1)
  for(const d of [0,Math.PI]){const s=sign(faces,text,0,y,(d?-1:1)*(deep/2+(d&&post?.11:.012)),w,h,bg,fg);s.rotation.y=d}
  if(post)box(timber,wood,0,y,-deep/2-.05,w+.1,h+.1,.1) // the back face lies over the posts
  batch(timber);joinSigns(faces)
  return o
}
