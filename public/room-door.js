// B2063: the door of a room. Every room built apart from the city calls way() for each door one can walk out of: it draws
// the door (unless the room has drawn its own: {draw:false}) and tells rooms.js, which lets out whoever walks against it.
// x,z: the middle of the opening on the wall's inner face; a: the way into the room (0 = +z, Math.PI = -z).
import {group,box,sign,batch} from './art.js'

export function way(w,x,z,a,{half=.65,label='VÄLJA',frame=0x3b2f2a,leaf=0x7a4f33,glass=0x9fd3e0,draw=true,high=2.3,signAt=high+.32,bg='#12565a',fg='#ffffff',run=null}={}){
  if(w.ways)w.ways.push({x,z,a,half,run})
  if(!draw)return null
  const g=group(w.root,x,0,z,a),wide=2*half
  for(const d of [-1,1])box(g,frame,d*(half+.06),high/2,.03,.12,high,.14)
  box(g,frame,0,high+.06,.03,wide+.24,.12,.14)
  box(g,leaf,0,high/2,.01,wide,high,.05)
  if(glass!=null)box(g,glass,0,high*.68,.035,wide*.66,high*.4,.02)
  box(g,frame,0,high*.2,.035,wide*.7,high*.2,.015)
  box(g,0xd9b24a,half-.14,1.02,.06,.05,.2,.05)
  box(g,0x4a4f55,0,.012,.62,wide*.95,.022,.7);box(g,0x6d7378,0,.02,.62,wide*.8,.012,.52) // the mat
  batch(g)
  if(label)sign(g,label,0,signAt,.05,Math.min(2.4,.3+label.length*.17),.34,bg,fg)
  return g
}
